import { describe, expect, it } from 'vitest'
import { BUILD, decode, generateRoom, sanitizeName, sanitizeRoom, validRoom } from '../src/net/protocol'

const seat = (patch: Record<string, unknown> = {}) => ({ connected: true, playing: true, alive: true, hp: 120, max_hp: 120, kills: 0, coins: 0, car: 'anvil', name: '车手', respawn_ms: 0, ...patch })
const room = (patch: Record<string, unknown> = {}) => JSON.stringify({
  type: 'room', marker: BUILD, room: 'ROOM1', seq: 3, phase: 'live', wave: 1, wave_total: 4, level: 'neon-city',
  seats: { p1: seat(), p2: seat({ connected: false }), p3: seat({ connected: false }), p4: seat({ connected: false }) },
  event: { seq: 0, kind: '' }, ...patch,
})
const welcome = (patch: Record<string, unknown> = {}) => JSON.stringify({
  type: 'welcome', marker: BUILD, room: 'ROOM1', role: 'p1', resume_token: 'x'.repeat(32),
  rules: { arena: 42, max_hp: 120, wave_total: 4, level: 'neon-city' },
  spawn: { p1: { x: 0, z: 4 }, p2: { x: 0, z: -4 }, p3: { x: 4, z: 0 }, p4: { x: -4, z: 0 } }, ...patch,
})

describe('protocol', () => {
  it('accepts valid room, welcome, monsters and events', () => {
    expect(decode(welcome(), 'ROOM1', -1, -1)?.type).toBe('welcome')
    expect(decode(room(), 'ROOM1', 2, -1)?.type).toBe('room')
    expect(decode(JSON.stringify({ type: 'monsters', marker: BUILD, room: 'ROOM1', seq: 4, list: [{ id: 1, kind: 'helmet-mushroom', x: 1, z: 2, hp: 10, max_hp: 10, heading: 0.5 }] }), 'ROOM1', -1, 3)?.type).toBe('monsters')
    expect(decode(JSON.stringify({ type: 'event', marker: BUILD, room: 'ROOM1', seq: 1, kind: 'kill', seat: 'p1', x: 1, z: 1, monster: 'helmet-mushroom', coins: 12 }), 'ROOM1', -1, -1)?.type).toBe('event')
    expect(decode(JSON.stringify({ type: 'monsters', marker: BUILD, room: 'ROOM1', seq: 5, list: [{ id: 2, kind: 'micro-overlord', x: 0, z: 0, hp: 999, max_hp: 999, heading: 0 }] }), 'ROOM1', -1, 4)?.type).toBe('monsters')
  })

  it('rejects foreign builds, rooms, malformed fields and stale sequences', () => {
    expect(decode(welcome({ marker: 'other' }), 'ROOM1', -1, -1)).toBeNull()
    expect(decode(welcome(), 'ROOM2', -1, -1)).toBeNull()
    expect(decode(welcome({ rules: { arena: 250, max_hp: 120, wave_total: 4, level: 'neon-city' } }), 'ROOM1', -1, -1)).toBeNull()
    expect(decode(room({ phase: 'paused' }), 'ROOM1', -1, -1)).toBeNull()
    expect(decode(room({ seats: { p1: seat({ hp: -1 }), p2: seat(), p3: seat(), p4: seat() } }), 'ROOM1', -1, -1)).toBeNull()
    expect(decode(room(), 'ROOM1', 3, -1)).toBeNull()
    expect(decode(JSON.stringify({ type: 'monsters', marker: BUILD, room: 'ROOM1', seq: 4, list: [{ id: 1, kind: 'crawler', x: 1, z: 2, hp: 10, max_hp: 10, heading: 0.5 }] }), 'ROOM1', -1, -1)).toBeNull()
    expect(decode('{bad json', 'ROOM1', -1, -1)).toBeNull()
  })

  it('sanitizes rooms, names and generates 6 character codes', () => {
    expect(sanitizeRoom(' ab-12 cd ')).toBe('AB12CD')
    expect(validRoom('ABCD')).toBe(true)
    expect(validRoom('AB')).toBe(false)
    expect(sanitizeName('<b>车手</b>&')).toBe('b车手/b')
    expect(generateRoom(() => 0)).toBe('AAAAAA')
    expect(generateRoom()).toHaveLength(6)
  })
})
