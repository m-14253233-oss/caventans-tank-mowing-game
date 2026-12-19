#!/usr/bin/env node
/**
 * 《战车割草大作战》联机合作服务。
 * 服务器拥有房间、座位、怪物、伤害、击杀、金币与波次；客户端拥有自己的战车移动与射击表现，
 * 只上报姿态和开火意图，命中与收益由服务器裁决。
 */
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { stat, realpath } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const MARKER = 'neon-hunt-v1';
const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT ?? 8787);
const STATIC_ROOT = resolve(process.env.STATIC_ROOT || join(dirname(fileURLToPath(import.meta.url)), '../dist'));
const TICK_HZ = 20;
const SNAPSHOT_HZ = 10;
const STATE_HZ = 4;
const RECONNECT_GRACE_MS = 60_000;
const ROOM_IDLE_MS = 10 * 60_000;
const RESPAWN_MS = 5000;
const COUNTDOWN_MS = 2500;
const WAVE_GAP_MS = 4000;
const END_MS = 12000;
const MAX_PLAYERS = 4;
const MAX_SPECTATORS = 6;
const SEATS = ['p1', 'p2', 'p3', 'p4'];
const ARENA = 42;
const SPAWN = { p1: { x: 0, z: 26 }, p2: { x: 26, z: 0 }, p3: { x: 0, z: -26 }, p4: { x: -26, z: 0 } };
const LEVELS = {
  'neon-city': { name: '霓虹都市', waves: 4, boss: true },
  wasteland: { name: '沙漠废土', waves: 5, boss: true },
  'frozen-base': { name: '冰雪基地', waves: 5, boss: true },
  'lava-core': { name: '熔岩核心', waves: 6, boss: true },
};
const MONSTERS = {
  'helmet-mushroom': { hp: 34, speed: 4.6, damage: 7, radius: 0.85, reward: 12, interval: 1300 },
  'worker-purple': { hp: 58, speed: 2.7, damage: 9, radius: 1.0, reward: 20, range: 18, interval: 2200 },
  'yellow-dudu': { hp: 210, speed: 2.3, damage: 18, radius: 1.7, reward: 55, interval: 1600 },
  'blue-spiral': { hp: 46, speed: 5.4, damage: 8, radius: 0.9, reward: 18, range: 14, interval: 1800 },
  'red-spike': { hp: 92, speed: 6.3, damage: 12, radius: 1.15, reward: 32, interval: 1100 },
  'micro-overlord': { hp: 2600, speed: 2.2, damage: 26, radius: 3.4, reward: 600, range: 30, interval: 1400 },
};
const WEAPONS = {
  cannon: { damage: 9, rate: 7 }, laser: { damage: 6, rate: 12 }, plasma: { damage: 26, rate: 2.2 },
  tesla: { damage: 11, rate: 5 }, missile: { damage: 22, rate: 2.6 }, grenade: { damage: 32, rate: 1.7 },
  railgun: { damage: 46, rate: 1.15 }, void: { damage: 7, rate: 14 },
};
const MAX_SHOT_RANGE = 62;
const MAX_MESSAGES_PER_SECOND = 90;

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'], ['.wasm', 'application/wasm'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'], ['.svg', 'image/svg+xml'], ['.ttf', 'font/ttf'], ['.woff2', 'font/woff2'],
  ['.glb', 'model/gltf-binary'], ['.mp3', 'audio/mpeg'], ['.ogg', 'audio/ogg'], ['.wav', 'audio/wav'],
]);

const rooms = new Map();
const MAX_ROOMS = 128;
const MAX_CLIENTS = 256;
const MAX_BUFFERED_BYTES = 96 * 1024;
const allowedOrigins = new Set([
  'https://m-14253233-oss.github.io',
  ...(process.env.ALLOWED_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean),
]);
if (!Number.isInteger(PORT) || PORT < 0 || PORT > 65535) throw new Error('Invalid PORT');

const finite = v => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function cleanRoomCode(value) {
  const code = String(value || '').toUpperCase();
  return /^[A-Z0-9]{4,8}$/.test(code) ? code : '';
}
function token() { return randomBytes(18).toString('base64url'); }
function sendText(ws, text) {
  if (ws.bufferedAmount > MAX_BUFFERED_BYTES) { ws.terminate(); return; }
  if (ws.readyState === WebSocket.OPEN) ws.send(text);
}
function send(ws, payload) { sendText(ws, JSON.stringify(payload)); }

function emptySeat() {
  return {
    token: '', socket: null, disconnectedAt: 0, hp: 120, maxHp: 120, kills: 0, coins: 0,
    car: 'anvil', name: '', alive: true, respawnAt: 0, playing: false, pose: null, poseSeq: 0, poseAt: 0, shotAt: 0,
  };
}

/** 一个房间：座位、怪物、波次与战斗结算。 */
class Room {
  constructor(code) {
    this.code = code;
    this.lastActivity = Date.now();
    this.seq = 0;
    this.eventSeq = 0;
    this.event = { seq: 0, kind: '', seat: '' };
    this.phase = 'waiting';
    this.level = 'neon-city';
    this.wave = 0;
    this.waveTotal = LEVELS[this.level].waves;
    this.phaseEndsAt = 0;
    this.seats = Object.fromEntries(SEATS.map(s => [s, emptySeat()]));
    this.observers = new Set();
    this.monsters = new Map();
    this.nextMonsterId = 1;
    this.monsterSeq = 0;
    this.lastSnapshot = 0;
    this.lastState = 0;
    this.bossSpawned = false;
  }

  connected(side) { return this.seats[side].socket?.readyState === WebSocket.OPEN; }
  connectedSeats() { return SEATS.filter(s => this.connected(s)); }
  activePlayers() { return SEATS.filter(s => this.connected(s) && this.seats[s].alive && this.seats[s].playing); }

  claim(ws, resumeToken, car) {
    this.lastActivity = Date.now();
    let role = 'spectator';
    for (const side of SEATS) {
      const seat = this.seats[side];
      if (resumeToken && seat.token === resumeToken && (!seat.disconnectedAt || Date.now() - seat.disconnectedAt <= RECONNECT_GRACE_MS)) {
        if (seat.socket && seat.socket !== ws && seat.socket.readyState === WebSocket.OPEN) seat.socket.close(4001, 'seat resumed elsewhere');
        role = side;
        seat.socket = ws;
        seat.disconnectedAt = 0;
        if (!seat.alive) { seat.alive = true; seat.hp = seat.maxHp; seat.respawnAt = 0; }
        break;
      }
    }
    if (role === 'spectator') {
      for (const side of SEATS) {
        if (!this.seats[side].token) {
          role = side;
          Object.assign(this.seats[side], { token: token(), kills: 0, coins: 0, hp: 120, maxHp: 120, alive: true, playing: false, pose: null, respawnAt: 0 });
          this.seats[side].socket = ws;
          break;
        }
      }
    }
    if (role === 'spectator') {
      if (this.observers.size >= MAX_SPECTATORS) { ws.close(1013, 'room full'); return; }
      this.observers.add(ws);
    }
    if (car) this.seats[role]?.car && (this.seats[role].car = String(car).slice(0, 32));
    ws.room = this;
    ws.role = role;
    const seat = this.seats[role];
    send(ws, {
      type: 'welcome', marker: MARKER, room: this.code, role,
      resume_token: role === 'spectator' ? '' : seat.token,
      rules: { arena: ARENA, max_hp: 120, wave_total: this.waveTotal, level: this.level },
      spawn: SPAWN,
    });
    this.broadcastState();
  }

  release(ws) {
    this.lastActivity = Date.now();
    if (ws.role in this.seats) {
      const seat = this.seats[ws.role];
      if (seat.socket === ws) {
        seat.socket = null;
        seat.disconnectedAt = Date.now();
        seat.alive = false;
      }
    } else {
      this.observers.delete(ws);
    }
    if (this.phase === 'live' && this.activePlayers().length === 0) {
      this.phase = 'waiting';
      this.phaseEndsAt = 0;
    }
    this.broadcastState();
  }

  setCar(side, car) {
    const seat = this.seats[side];
    if (!seat || this.phase === 'live') return;
    seat.car = String(car || 'anvil').slice(0, 32);
    this.broadcastState();
  }

  setName(side, name) {
    const seat = this.seats[side];
    if (!seat) return;
    seat.name = String(name || '').replace(/[<>&"'`]/g, '').trim().slice(0, 10) || `车手 ${side.slice(1)}`;
    this.broadcastState();
  }

  start(level) {
    if (this.phase !== 'waiting') return;
    if (LEVELS[level]) this.level = level;
    this.waveTotal = LEVELS[this.level].waves;
    this.wave = 0;
    this.phase = 'live';
    this.phaseEndsAt = 0;
    this.bossSpawned = false;
    for (const side of SEATS) {
      const seat = this.seats[side];
      if (this.connected(side)) {
        Object.assign(seat, { playing: true, alive: true, hp: 120, kills: 0, coins: 0, respawnAt: 0 });
      }
    }
    this.spawnWave(1);
    this.emit('wave', '');
    this.broadcastState();
  }

  spawnWave(wave) {
    this.wave = wave;
    const players = Math.max(1, this.connectedSeats().length);
    const scale = 1 + (players - 1) * 0.3;
    const count = Math.round((2 + wave * 2) * scale);
    const bossWave = wave >= this.waveTotal;
    for (let i = 0; i < count; i += 1) {
      const kinds = wave >= 3 ? ['helmet-mushroom', 'red-spike', 'worker-purple', 'blue-spiral', 'yellow-dudu'] : ['helmet-mushroom', 'helmet-mushroom', 'helmet-mushroom', 'worker-purple', 'blue-spiral'];
      this.spawnMonster(kinds[Math.floor(Math.random() * kinds.length)]);
    }
    if (bossWave && !this.bossSpawned) {
      this.bossSpawned = true;
      this.spawnMonster('micro-overlord');
    }
    this.broadcastMonsters(true);
  }

  spawnMonster(kind) {
    const def = MONSTERS[kind];
    const angle = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * 10;
    const monster = {
      id: this.nextMonsterId++, kind, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius,
      hp: def.hp, maxHp: def.hp, heading: 0, attackAt: 0, alive: true,
    };
    this.monsters.set(monster.id, monster);
    return monster;
  }

  /** 客户端姿态：只做范围与速率校验，然后转发给其他玩家与观察者。 */
  pose(side, msg) {
    const seat = this.seats[side];
    if (!seat || this.phase !== 'live') return;
    if (!Number.isSafeInteger(msg.seq) || msg.seq <= seat.poseSeq) return;
    const { x, z, h, vx, vz, lat } = msg;
    if (![x, z, h, vx, vz].every(finite)) return;
    if (Math.abs(x) > ARENA || Math.abs(z) > ARENA) return;
    if (Math.hypot(vx, vz) > 40 || Math.abs(h) > 100) return;
    if (!Number.isSafeInteger(lat) || lat < 0 || lat > 1000) return;
    seat.poseSeq = msg.seq;
    seat.pose = { x, z, h, vx, vz, lat };
    seat.poseAt = Date.now();
    this.lastActivity = seat.poseAt;
    const text = JSON.stringify({ type: 'pose', marker: MARKER, room: this.code, seat: side, x, z, h, vx, vz, lat });
    for (const other of SEATS) if (other !== side && this.connected(other)) sendText(this.seats[other].socket, text);
    for (const socket of this.observers) sendText(socket, text);
  }

  /** 开火：服务器沿射线判定怪物命中，结算伤害、击杀与金币。 */
  shoot(side, msg) {
    const seat = this.seats[side];
    if (!seat || this.phase !== 'live' || !seat.alive) return;
    const weapon = WEAPONS[msg.weapon];
    if (!weapon) return;
    const now = Date.now();
    if (now - seat.shotAt < 1000 / (weapon.rate * 1.6)) return;
    const { x, z, dx, dz } = msg;
    if (![x, z, dx, dz].every(finite) || Math.abs(x) > ARENA || Math.abs(z) > ARENA) return;
    const len = Math.hypot(dx, dz);
    if (len < 0.01 || len > 1.2) return;
    seat.shotAt = now;
    const nx = dx / len, nz = dz / len;
    let best = null;
    let bestT = MAX_SHOT_RANGE;
    for (const monster of this.monsters.values()) {
      if (!monster.alive) continue;
      const rx = monster.x - x, rz = monster.z - z;
      const t = rx * nx + rz * nz;
      if (t < 0 || t > MAX_SHOT_RANGE) continue;
      const perp = Math.abs(rx * nz - rz * nx);
      if (perp > MONSTERS[monster.kind].radius + 1.2) continue;
      if (t < bestT) { bestT = t; best = monster; }
    }
    if (!best) {
      this.emitEvent({ kind: 'hit', x: x + nx * 30, z: z + nz * 30, seat: '' });
      return;
    }
    const damage = Math.round(weapon.damage * 10) / 10;
    best.hp -= damage;
    if (best.hp > 0) {
      this.emitEvent({ kind: 'hit', x: best.x, z: best.z, seat: '' });
      return;
    }
    best.alive = false;
    this.monsters.delete(best.id);
    seat.kills += 1;
    const coins = Math.round(MONSTERS[best.kind].reward * (best.kind === 'micro-overlord' ? 1 : 0.8));
    seat.coins += coins;
    this.emitEvent({ kind: 'kill', x: best.x, z: best.z, seat: side, coins, monster: best.kind });
    this.broadcastMonsters(true);
    this.broadcastState();
    this.checkWave(now);
  }

  checkWave(now) {
    if (this.phase !== 'live') return;
    const alive = [...this.monsters.values()].filter(m => m.alive);
    if (alive.length > 0) return;
    if (this.wave >= this.waveTotal) {
      this.phase = 'ended';
      this.phaseEndsAt = now + END_MS;
      this.emit('end', '');
      this.broadcastState();
      return;
    }
    this.phaseEndsAt = now + WAVE_GAP_MS;
    this.pendingWave = this.wave + 1;
    this.broadcastState();
  }

  damagePlayer(side, amount) {
    const seat = this.seats[side];
    if (!seat || !seat.alive || this.phase !== 'live') return;
    seat.hp = Math.max(0, seat.hp - amount);
    if (seat.hp > 0) return;
    seat.alive = false;
    seat.respawnAt = Date.now() + RESPAWN_MS;
    this.emitEvent({ kind: 'enemy', x: seat.pose?.x ?? SPAWN[side].x, z: seat.pose?.z ?? SPAWN[side].z, seat: side });
    this.broadcastState();
  }

  tick(now) {
    for (const side of SEATS) {
      const seat = this.seats[side];
      if (seat.token && seat.disconnectedAt && now - seat.disconnectedAt > RECONNECT_GRACE_MS) {
        Object.assign(seat, { token: '', disconnectedAt: 0, playing: false, alive: false, kills: 0, coins: 0, pose: null });
      }
      if (!seat.alive && seat.respawnAt && now >= seat.respawnAt && this.connected(side)) {
        seat.alive = true;
        seat.hp = seat.maxHp;
        seat.respawnAt = 0;
        seat.pose = { x: SPAWN[side].x, z: SPAWN[side].z, h: 0, vx: 0, vz: 0, lat: 0 };
        this.broadcastState();
      }
    }
    if (this.phase === 'waiting') return;
    if (this.phase === 'ended') {
      if (now >= this.phaseEndsAt) {
        this.reset();
      }
      return;
    }
    if (this.phase === 'live') {
      if (this.connectedSeats().length === 0) { this.phase = 'waiting'; this.phaseEndsAt = 0; return; }
      if (this.pendingWave && now >= this.phaseEndsAt) {
        this.spawnWave(this.pendingWave);
        this.pendingWave = 0;
        this.emit('wave', '');
        this.broadcastState();
      }
      this.tickMonsters(now);
      if (now - this.lastSnapshot > 1000 / SNAPSHOT_HZ) this.broadcastMonsters();
      if (now - this.lastState > 1000 / STATE_HZ) this.broadcastState();
    }
  }

  reset() {
    this.phase = 'waiting';
    this.wave = 0;
    this.phaseEndsAt = 0;
    this.pendingWave = 0;
    this.bossSpawned = false;
    this.monsters.clear();
    for (const side of SEATS) {
      const seat = this.seats[side];
      Object.assign(seat, { hp: 120, alive: true, respawnAt: 0, kills: 0, coins: 0, playing: false });
    }
    this.broadcastMonsters(true);
    this.broadcastState();
  }

  tickMonsters(now) {
    const players = this.activePlayers();
    if (players.length === 0) return;
    for (const monster of [...this.monsters.values()]) {
      if (!monster.alive) continue;
      const def = MONSTERS[monster.kind];
      let target = null;
      let best = Infinity;
      for (const side of players) {
        const seat = this.seats[side];
        const p = seat.pose ?? SPAWN[side];
        const d = Math.hypot(p.x - monster.x, p.z - monster.z);
        if (d < best) { best = d; target = { side, x: p.x, z: p.z }; }
      }
      if (!target) continue;
      const dx = target.x - monster.x, dz = target.z - monster.z;
      const d = Math.max(0.001, Math.hypot(dx, dz));
      monster.heading = Math.atan2(dx, dz);
      const range = def.range ? def.range * 0.8 : def.radius + 2.2;
      if (d > range) {
        const step = (def.speed * 1) / TICK_HZ;
        monster.x += (dx / d) * step;
        monster.z += (dz / d) * step;
        monster.x = clamp(monster.x, -ARENA + 2, ARENA - 2);
        monster.z = clamp(monster.z, -ARENA + 2, ARENA - 2);
      }
      if (d <= range + 1.2 && now >= monster.attackAt) {
        monster.attackAt = now + (def.interval ?? 1300);
        if (def.range) {
          this.emitEvent({ kind: 'enemy', x: target.x, z: target.z, seat: target.side });
          this.damagePlayer(target.side, def.damage);
        } else {
          this.damagePlayer(target.side, def.damage);
        }
      }
    }
  }

  emit(kind, seat) {
    this.event = { seq: this.event.seq + 1, kind, seat };
    this.broadcastState();
  }

  emitEvent(payload) {
    this.eventSeq += 1;
    const message = { type: 'event', marker: MARKER, room: this.code, seq: this.eventSeq, ...payload };
    const text = JSON.stringify(message);
    for (const side of SEATS) if (this.connected(side)) sendText(this.seats[side].socket, text);
    for (const socket of this.observers) sendText(socket, text);
  }

  broadcastMonsters(force = false) {
    if (!force && this.phase !== 'live') return;
    this.monsterSeq += 1;
    this.lastSnapshot = Date.now();
    const list = [...this.monsters.values()].filter(m => m.alive).slice(0, 120).map(m => ({
      id: m.id, kind: m.kind, x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10,
      hp: Math.max(0, Math.round(m.hp)), max_hp: m.maxHp, heading: Math.round(m.heading * 100) / 100,
    }));
    const text = JSON.stringify({ type: 'monsters', marker: MARKER, room: this.code, seq: this.monsterSeq, list });
    for (const side of SEATS) if (this.connected(side)) sendText(this.seats[side].socket, text);
    for (const socket of this.observers) sendText(socket, text);
  }

  snapshot() {
    this.seq += 1;
    const seats = {};
    for (const side of SEATS) {
      const s = this.seats[side];
      seats[side] = {
        connected: this.connected(side), playing: s.playing, hp: Math.round(s.hp), max_hp: s.maxHp,
        kills: s.kills, coins: s.coins, car: s.car, name: s.name || `车手 ${side.slice(1)}`,
        alive: s.alive, respawn_ms: s.respawnAt ? Math.max(0, s.respawnAt - Date.now()) : 0,
      };
    }
    return {
      type: 'room', marker: MARKER, room: this.code, seq: this.seq, phase: this.phase,
      wave: this.wave, wave_total: this.waveTotal, level: this.level, seats, event: { ...this.event },
    };
  }

  broadcastState() {
    this.lastState = Date.now();
    const text = JSON.stringify(this.snapshot());
    for (const side of SEATS) if (this.connected(side)) sendText(this.seats[side].socket, text);
    for (const socket of this.observers) {
      if (socket.readyState === WebSocket.OPEN) sendText(socket, text);
      else this.observers.delete(socket);
    }
  }
}

function roomFor(code) {
  if (!rooms.has(code)) rooms.set(code, new Room(code));
  return rooms.get(code);
}

const httpServer = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname === '/healthz') {
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      response.end(JSON.stringify({ ok: true, marker: MARKER, rooms: rooms.size, uptime: process.uptime() }));
      return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const relative = normalize(pathname).replace(/^([/\\])+/, '');
    const filePath = resolve(STATIC_ROOT, relative);
    if (!filePath.startsWith(STATIC_ROOT + '/') && filePath !== STATIC_ROOT) throw new Error('invalid path');
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('not a file');
    const physicalRoot = await realpath(STATIC_ROOT);
    const physicalFile = await realpath(filePath);
    if (!physicalFile.startsWith(physicalRoot + '/') || relative.split('/').some(part => part.startsWith('.'))) throw new Error('invalid path');
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
    response.writeHead(200, {
      'content-type': MIME.get(extname(filePath).toLowerCase()) || 'application/octet-stream',
      'cache-control': filePath.endsWith('index.html') || filePath.endsWith('bootstrap.json') ? 'no-store' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
      'content-length': info.size,
    });
    if (request.method === 'HEAD') response.end();
    else await pipeline(createReadStream(physicalFile), response);
  } catch {
    if (response.headersSent) { response.destroy(); return; }
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
});

const websocketServer = new WebSocketServer({ noServer: true, maxPayload: 8192 });
httpServer.on('upgrade', (request, socket, head) => {
  let url;
  try { url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`); }
  catch { socket.destroy(); return; }
  const origin = request.headers.origin;
  let sameOrigin = false;
  try { sameOrigin = Boolean(origin) && ['http:', 'https:'].includes(new URL(origin).protocol) && new URL(origin).host === request.headers.host; } catch { /* ignore */ }
  if (websocketServer.clients.size >= MAX_CLIENTS || (origin && !sameOrigin && !allowedOrigins.has(origin))) { socket.destroy(); return; }
  if (url.pathname !== '/ws') { socket.destroy(); return; }
  const roomCode = cleanRoomCode(url.searchParams.get('room'));
  if (!roomCode || (!rooms.has(roomCode) && rooms.size >= MAX_ROOMS)) { socket.destroy(); return; }
  websocketServer.handleUpgrade(request, socket, head, ws => {
    websocketServer.emit('connection', ws, request, roomCode, url.searchParams.get('resume') || '', url.searchParams.get('car') || '');
  });
});

websocketServer.on('connection', (ws, _request, roomCode, resumeToken, car) => {
  const room = roomFor(roomCode);
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  let messageWindow = Date.now();
  let messageCount = 0;
  room.claim(ws, resumeToken, car);
  ws.on('message', data => {
    try {
      if (Date.now() - messageWindow >= 1000) { messageWindow = Date.now(); messageCount = 0; }
      if (++messageCount > MAX_MESSAGES_PER_SECOND) { ws.close(1008, 'message rate exceeded'); return; }
      const message = JSON.parse(data.toString());
      const side = ws.role;
      if (message?.type === 'pose' && room.seats[side]?.socket === ws) room.pose(side, message);
      else if (message?.type === 'shoot' && room.seats[side]?.socket === ws) room.shoot(side, message);
      else if (message?.type === 'car' && room.seats[side]?.socket === ws) room.setCar(side, message.car);
      else if (message?.type === 'name' && room.seats[side]?.socket === ws) room.setName(side, message.name);
      else if (message?.type === 'start' && side === 'p1' && room.seats[side]?.socket === ws) room.start(String(message.level || 'neon-city'));
      else if (message?.type === 'ping' && Number.isSafeInteger(message.t) && message.t >= 0) send(ws, { type: 'pong', marker: MARKER, room: room.code, t: message.t });
    } catch {
      send(ws, { type: 'error', marker: MARKER, room: room.code, code: 'invalid_message' });
    }
  });
  ws.on('close', () => room.release(ws));
  ws.on('error', () => room.release(ws));
});

setInterval(() => {
  for (const ws of websocketServer.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 15_000).unref();

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    room.tick(now);
    const hasSockets = room.connectedSeats().length > 0 || room.observers.size > 0;
    if (!hasSockets && now - room.lastActivity > ROOM_IDLE_MS) rooms.delete(code);
  }
}, 1000 / TICK_HZ).unref();

httpServer.listen(PORT, HOST, () => {
  console.log(JSON.stringify({ marker: MARKER, status: 'listening', host: HOST, port: httpServer.address().port, staticRoot: STATIC_ROOT }));
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    for (const room of rooms.values()) {
      for (const side of SEATS) room.seats[side].socket?.close(1012, 'server restart');
      for (const observer of room.observers) observer.close(1012, 'server restart');
    }
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 3000).unref();
  });
}
