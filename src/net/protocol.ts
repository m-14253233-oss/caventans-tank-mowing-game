/**
 * 与 `server/authoritative_server.mjs` 共享的线上格式。
 * 每个客户端拥有自己的战车并发布姿态；服务器拥有房间、座位、怪物、伤害、击杀与金币结算。
 * 客户端在游戏读取前会校验每一条消息。
 */
export const BUILD = 'neon-hunt-v1'
export const MAX_MESSAGE_BYTES = 8192
export const MULTIPLAYER_ARENA_RADIUS = 42

export type Seat = 'p1' | 'p2' | 'p3' | 'p4'
export type Role = Seat | 'spectator'
export type Phase = 'waiting' | 'live' | 'ended'
export type MonsterKind = 'helmet-mushroom' | 'worker-purple' | 'yellow-dudu' | 'blue-spiral' | 'red-spike' | 'micro-overlord'

export type SeatInfo = {
  connected: boolean
  playing: boolean
  hp: number
  max_hp: number
  kills: number
  coins: number
  car: string
  name: string
  alive: boolean
  respawn_ms: number
}

export type Rules = { arena: number; max_hp: number; wave_total: number; level: string }

export type Welcome = { type: 'welcome'; marker: string; room: string; role: Role; resume_token: string; rules: Rules; spawn: Record<Seat, { x: number; z: number }> }
export type RoomState = {
  type: 'room'; marker: string; room: string; seq: number; phase: Phase; wave: number; wave_total: number
  level: string; seats: Record<Seat, SeatInfo>; event: { seq: number; kind: string; seat: Seat | '' }
}
export type Pose = { type: 'pose'; marker: string; room: string; seat: Seat; x: number; z: number; h: number; vx: number; vz: number; lat: number }
export type Monster = { id: number; kind: MonsterKind; x: number; z: number; hp: number; max_hp: number; heading: number }
export type Monsters = { type: 'monsters'; marker: string; room: string; seq: number; list: Monster[] }
export type GameEvent = {
  type: 'event'; marker: string; room: string; seq: number; kind: 'hit' | 'kill' | 'enemy' | 'wave' | 'end'
  x?: number; z?: number; seat?: Seat | ''; coins?: number; monster?: MonsterKind; wave?: number; total?: number
}
export type Pong = { type: 'pong'; marker: string; room: string; t: number }
export type ServiceError = { type: 'error'; marker: string; room: string; code: 'invalid_message' }
export type Message = Welcome | RoomState | Pose | Monsters | GameEvent | Pong | ServiceError

export const SEATS: readonly Seat[] = ['p1', 'p2', 'p3', 'p4']
const TYPES: readonly string[] = ['welcome', 'room', 'pose', 'monsters', 'event', 'pong', 'error']
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ARENA_RADIUS = MULTIPLAYER_ARENA_RADIUS
const POSITION_LIMIT = ARENA_RADIUS
const SPEED_LIMIT = 100
const MAX_LATENCY_MS = 1000
const KINDS: readonly string[] = ['helmet-mushroom', 'worker-purple', 'yellow-dudu', 'blue-spiral', 'red-spike', 'micro-overlord']
const EVENT_KINDS: readonly string[] = ['hit', 'kill', 'enemy', 'wave', 'end']

type Raw = Record<string, unknown>
const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isUint = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
const within = (value: unknown, limit: number): value is number => isNumber(value) && Math.abs(value) <= limit
const isSeat = (value: unknown): value is Seat => SEATS.includes(value as Seat)

export function validRoom(value: string): boolean {
  return /^[A-Z0-9]{4,8}$/.test(value)
}

export function sanitizeRoom(value: string | null | undefined): string {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

export function generateRoom(random: () => number = Math.random): string {
  let code = ''
  for (let i = 0; i < 6; i += 1) code += ROOM_ALPHABET[Math.floor(random() * ROOM_ALPHABET.length)]
  return code
}

export function sanitizeName(value: string): string {
  return value.replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10)
}

/** 只解析信封，便于把不同 build 的服务识别为“需要更新”。 */
export function parseEnvelope(text: string): Raw | null {
  if (new TextEncoder().encode(text).length > MAX_MESSAGE_BYTES) return null
  try {
    const raw: unknown = JSON.parse(text)
    return isObject(raw) && TYPES.includes(raw.type as string) ? raw : null
  } catch {
    return null
  }
}

function validSeatInfo(raw: unknown): raw is SeatInfo {
  return isObject(raw) && typeof raw.connected === 'boolean' && typeof raw.playing === 'boolean'
    && typeof raw.alive === 'boolean' && typeof raw.car === 'string' && raw.car.length <= 32
    && typeof raw.name === 'string' && raw.name.length <= 24
    && isUint(raw.hp) && isUint(raw.max_hp) && isUint(raw.kills) && isUint(raw.coins) && isUint(raw.respawn_ms)
}

function validMonster(raw: unknown): raw is Monster {
  return isObject(raw) && isUint(raw.id) && KINDS.includes(raw.kind as string)
    && within(raw.x, POSITION_LIMIT) && within(raw.z, POSITION_LIMIT) && within(raw.heading, 20)
    && isUint(raw.hp) && isUint(raw.max_hp) && raw.max_hp > 0
}

/**
 * 只有游戏读取的每个字段都存在且在范围内才返回消息。`lastSeq` 过滤乱序的房间与怪物快照。
 */
export function decode(text: string, room: string, lastRoomSeq: number, lastMonsterSeq: number): Message | null {
  const raw = parseEnvelope(text)
  if (!raw || raw.marker !== BUILD || raw.room !== room) return null
  if (raw.type === 'error') return raw.code === 'invalid_message' ? (raw as ServiceError) : null
  if (raw.type === 'pong') return isUint(raw.t) ? (raw as Pong) : null
  if (raw.type === 'welcome') {
    if (!(isSeat(raw.role) || raw.role === 'spectator') || typeof raw.resume_token !== 'string') return null
    if (raw.resume_token.length > 128) return null
    const rules = raw.rules
    if (!isObject(rules) || rules.arena !== ARENA_RADIUS || !isUint(rules.max_hp) || !isUint(rules.wave_total) || typeof rules.level !== 'string') return null
    const spawn = raw.spawn
    if (!isObject(spawn) || !SEATS.every(seat => isObject(spawn[seat]) && within(spawn[seat].x, ARENA_RADIUS) && within(spawn[seat].z, ARENA_RADIUS))) return null
    return raw as Welcome
  }
  if (raw.type === 'pose') {
    const valid = isSeat(raw.seat) && within(raw.x, POSITION_LIMIT) && within(raw.z, POSITION_LIMIT) && within(raw.h, 100)
      && within(raw.vx, SPEED_LIMIT) && within(raw.vz, SPEED_LIMIT) && isUint(raw.lat) && raw.lat <= MAX_LATENCY_MS
    return valid ? (raw as Pose) : null
  }
  if (raw.type === 'monsters') {
    if (!isUint(raw.seq) || raw.seq <= lastMonsterSeq || !Array.isArray(raw.list) || raw.list.length > 120) return null
    return raw.list.every(validMonster) ? (raw as Monsters) : null
  }
  if (raw.type === 'event') {
    if (!isUint(raw.seq) || !EVENT_KINDS.includes(raw.kind as string)) return null
    if (raw.x !== undefined && !within(raw.x, POSITION_LIMIT)) return null
    if (raw.z !== undefined && !within(raw.z, POSITION_LIMIT)) return null
    if (raw.monster !== undefined && !KINDS.includes(raw.monster as string)) return null
    return raw as GameEvent
  }
  if (!isUint(raw.seq) || raw.seq <= lastRoomSeq || !['waiting', 'live', 'ended'].includes(raw.phase as string)) return null
  if (!isUint(raw.wave) || !isUint(raw.wave_total) || typeof raw.level !== 'string') return null
  const seats = raw.seats
  if (!isObject(seats) || !SEATS.every(seat => validSeatInfo(seats[seat]))) return null
  if (!isObject(raw.event) || !isUint(raw.event.seq) || typeof raw.event.kind !== 'string') return null
  return raw as RoomState
}
