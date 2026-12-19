import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';

async function startServer(env = {}) {
  const child = spawn(process.execPath, ['authoritative_server.mjs'], {
    cwd: import.meta.dirname, env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ALLOWED_ORIGINS: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let errors = '';
  child.stderr.on('data', chunk => { errors += chunk; });
  const ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server startup timeout: ' + errors)), 10000);
    child.once('exit', code => { clearTimeout(timer); reject(new Error('server exit ' + code + ': ' + errors)); });
    let output = '';
    child.stdout.on('data', chunk => {
      output += chunk;
      if (output.includes('\n')) {
        try { const value = JSON.parse(output.split('\n')[0]); clearTimeout(timer); resolve(value); } catch (error) { reject(error); }
      }
    });
  }).catch(error => { child.kill(); throw error; });
  return { child, port: ready.port, url: `ws://127.0.0.1:${ready.port}/ws` };
}

async function client(url, room, resume = '', origin = '') {
  const query = new URLSearchParams({ room });
  if (resume) query.set('resume', resume);
  const ws = new WebSocket(`${url}?${query}`, origin ? { origin } : {});
  const messages = [];
  const waiters = new Set();
  ws.on('error', () => {});
  ws.on('message', bytes => {
    const value = JSON.parse(bytes.toString());
    messages.push(value);
    if (messages.length > 400) messages.shift();
    for (const waiter of waiters) if (waiter.predicate(value)) { waiters.delete(waiter); clearTimeout(waiter.timer); waiter.resolve(value); }
  });
  function wait(predicate, timeout = 6000) {
    const existing = [...messages].reverse().find(predicate);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const waiter = { predicate, resolve, timer: setTimeout(() => { waiters.delete(waiter); reject(new Error('packet timeout')); }, timeout) };
      waiters.add(waiter);
    });
  }
  let seq = 0;
  const welcome = await wait(value => value.type === 'welcome');
  const pose = (x, z, extra = {}) => ws.send(JSON.stringify({ type: 'pose', seq: ++seq, x, z, h: 0, vx: 0, vz: 0, lat: 10, ...extra }));
  const shoot = (weapon, x, z, dx, dz) => ws.send(JSON.stringify({ type: 'shoot', weapon, x, z, dx, dz }));
  const send = payload => ws.send(JSON.stringify(payload));
  return { ws, welcome, wait, messages, pose, shoot, send };
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const roomOf = value => value.type === 'room';
const monstersOf = value => value.type === 'monsters';
const live = value => value.type === 'room' && value.phase === 'live';

test('seats, spectator, isolated rooms, host-only start and wave spawn', { timeout: 20000 }, async () => {
  const { child, url } = await startServer();
  const clients = [];
  const open = async (...args) => { const value = await client(url, ...args); clients.push(value); return value; };
  try {
    const [p1, p2, p3, p4] = [await open('ROOM'), await open('ROOM'), await open('ROOM'), await open('ROOM')];
    const spectator = await open('ROOM');
    const other = await open('ELSE');
    assert.deepEqual([p1, p2, p3, p4, spectator, other].map(value => value.welcome.role), ['p1', 'p2', 'p3', 'p4', 'spectator', 'p1']);
    assert.equal(p1.welcome.marker, 'neon-hunt-v1');
    assert.deepEqual(p1.welcome.rules, { arena: 42, max_hp: 120, wave_total: 4, level: 'neon-city' });
    assert.deepEqual(p1.welcome.spawn, { p1: { x: 0, z: 26 }, p2: { x: 26, z: 0 }, p3: { x: 0, z: -26 }, p4: { x: -26, z: 0 } });
    assert.equal(p1.welcome.resume_token.length > 8, true);
    assert.equal(spectator.welcome.resume_token, '');

    p2.send({ type: 'name', name: '<b>机甲王</b>' });
    p3.send({ type: 'car', car: 'phantom' });
    const named = await p1.wait(value => roomOf(value) && value.seats.p2.name === 'b机甲王/b' && value.seats.p3.car === 'phantom');
    assert.equal(named.seats.p3.car, 'phantom');

    p2.send({ type: 'start', level: 'neon-city' });
    await sleep(400);
    const stillWaiting = p1.messages.filter(roomOf).at(-1);
    assert.equal(stillWaiting.phase, 'waiting');

    p1.send({ type: 'start', level: 'lava-core' });
    const started = await p2.wait(value => live(value) && value.seq > stillWaiting.seq);
    assert.equal(started.wave, 1);
    assert.equal(started.wave_total, 6);
    assert.equal(started.level, 'lava-core');
    assert.deepEqual(Object.values(started.seats).map(seat => seat.playing), [true, true, true, true]);
    assert.deepEqual(Object.values(started.seats).map(seat => seat.hp), [120, 120, 120, 120]);
    assert.deepEqual(Object.values(started.seats).map(seat => seat.name), ['车手 1', 'b机甲王/b', '车手 3', '车手 4']);

    const snapshot = await spectator.wait(monstersOf);
    const scale = 1 + 3 * 0.3;
    assert.equal(snapshot.list.length, Math.round((2 + 1 * 2) * scale));
    for (const monster of snapshot.list) {
      assert.equal(monster.max_hp > 0, true);
      assert.equal(Math.abs(monster.x) <= 44 && Math.abs(monster.z) <= 44, true);
    }

    spectator.send({ type: 'car', car: 'hacker' });
    await sleep(300);
    assert.notEqual(spectator.messages.filter(roomOf).at(-1).seats.p1.car, 'hacker');
  } finally {
    for (const value of clients) value.ws.close();
    child.kill();
  }
});

test('pose relay with validation, and strict room isolation', { timeout: 20000 }, async () => {
  const { child, url } = await startServer();
  const clients = [];
  const open = async (...args) => { const value = await client(url, ...args); clients.push(value); return value; };
  try {
    const p1 = await open('POSE');
    const p2 = await open('POSE');
    const other = await open('WATCH');
    p1.send({ type: 'start' });
    await p2.wait(live);

    p1.pose(1.5, 2, { h: 1.2, vx: 3, vz: -1 });
    const relayed = await p2.wait(value => value.type === 'pose' && value.seat === 'p1');
    assert.deepEqual(relayed, { type: 'pose', marker: 'neon-hunt-v1', room: 'POSE', seat: 'p1', x: 1.5, z: 2, h: 1.2, vx: 3, vz: -1, lat: 10 });

    const count = () => p2.messages.filter(value => value.type === 'pose').length;
    const before = count();
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 99, x: 1, z: 1, h: 0, vx: 0, vz: 0, lat: 5000 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 100, x: 50, z: 1, h: 0, vx: 0, vz: 0, lat: 10 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 101, x: 1, z: 1, h: 150, vx: 0, vz: 0, lat: 10 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 102, x: 1, z: 1, h: 0, vx: 50, vz: 0, lat: 10 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 1.5, x: 1, z: 1, h: 0, vx: 0, vz: 0, lat: 10 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 103, x: 1, z: 1, h: 0, vx: 0, vz: 0, lat: 10 }));
    p1.ws.send(JSON.stringify({ type: 'pose', seq: 102, x: 4, z: 4, h: 0, vx: 0, vz: 0, lat: 10 }));
    await sleep(400);
    assert.equal(count(), before + 1);

    assert.equal(other.messages.filter(value => value.type === 'pose').length, 0);

    other.send({ type: 'start' });
    await sleep(300);
    assert.equal(other.messages.filter(roomOf).at(-1).phase, 'live');
    assert.equal(other.messages.filter(value => value.type === 'pose').length, 0);
  } finally {
    for (const value of clients) value.ws.close();
    child.kill();
  }
});

test('shooting kills monsters, awards coins and updates the leaderboard', { timeout: 25000 }, async () => {
  const { child, url } = await startServer();
  const clients = [];
  try {
    const p1 = await client(url, 'SHOOT');
    const p2 = await client(url, 'SHOOT');
    clients.push(p1, p2);
    p1.send({ type: 'start' });
    await p1.wait(live);
    const first = await p1.wait(monstersOf);
    const target = first.list.find(monster => monster.kind === 'helmet-mushroom' || monster.kind === 'blue-spiral' || monster.kind === 'worker-purple');
    assert.ok(target, 'expected a light monster');

    const len = Math.hypot(target.x, target.z) || 1;
    const ox = target.x - (target.x / len) * 4;
    const oz = target.z - (target.z / len) * 4;
    assert.ok(Math.abs(ox) <= 42 && Math.abs(oz) <= 42);
    const latest = () => {
      const snapshot = p1.messages.filter(monstersOf).at(-1);
      return snapshot?.list.find(monster => monster.id === target.id) ?? null;
    };
    for (let i = 0; i < 8; i += 1) {
      const monster = latest();
      if (!monster) break;
      const mx = monster.x - ox, mz = monster.z - oz;
      const ml = Math.hypot(mx, mz) || 1;
      p1.shoot('railgun', ox, oz, mx / ml, mz / ml);
      await sleep(650);
    }
    const kill = await p1.wait(value => value.type === 'event' && value.kind === 'kill');
    assert.equal(kill.seat, 'p1');
    assert.equal(kill.monster, target.kind);
    assert.equal(kill.coins > 0, true);
    const ranked = await p1.wait(value => roomOf(value) && value.seats.p1.kills >= 1);
    assert.equal(ranked.seats.p1.coins >= kill.coins, true);
    assert.equal(ranked.seats.p2.kills, 0);

    const ghost = await p2.wait(monstersOf);
    assert.equal(ghost.list.some(monster => monster.id === target.id), false);

    p1.shoot('bogus', 0, 0, 1, 0);
    await sleep(200);
    assert.equal(p1.messages.filter(value => value.type === 'event' && value.kind === 'kill').length, 1);
  } finally {
    for (const value of clients) value.ws.close();
    child.kill();
  }
});

test('healthz and GitHub Pages origin connect through /ws', { timeout: 20000 }, async () => {
  const { child, port, url } = await startServer();
  try {
    const health = await fetch(`http://127.0.0.1:${port}/healthz`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).ok, true);

    const ws = new WebSocket(`${url}?room=HEALTH`, { origin: 'https://m-14253233-oss.github.io' });
    const welcome = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('GitHub Pages WebSocket timeout')), 5000);
      ws.once('message', bytes => {
        clearTimeout(timer);
        resolve(JSON.parse(bytes.toString()));
      });
      ws.once('error', reject);
    });
    assert.equal(welcome.type, 'welcome');
    assert.equal(welcome.marker, 'neon-hunt-v1');
    ws.close();
  } finally {
    child.kill();
  }
});

test('resume token restores the seat, invalid tokens are spectators', { timeout: 20000 }, async () => {
  const { child, url } = await startServer();
  const clients = [];
  try {
    const p1 = await client(url, 'BACK');
    clients.push(p1);
    p1.send({ type: 'name', name: '夜行者' });
    p1.send({ type: 'start' });
    await p1.wait(live);
    const token = p1.welcome.resume_token;
    p1.ws.close();
    await sleep(300);

    const again = await client(url, 'BACK', token);
    clients.push(again);
    assert.equal(again.welcome.role, 'p1');
    assert.equal(again.welcome.resume_token, token);
    const state = await again.wait(value => roomOf(value) && value.seats.p1.connected);
    assert.equal(state.seats.p1.name, '夜行者');

    const stranger = await client(url, 'BACK', 'not-a-real-token');
    clients.push(stranger);
    assert.equal(stranger.welcome.role, 'p2');
  } finally {
    for (const value of clients) value.ws.close();
    child.kill();
  }
});
