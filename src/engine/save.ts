/**
 * 版本化本地存档。玩家的金币、战车、升级、改装、会员状态与任务进度全部保存在一个 JSON 记录中，
 * 损坏或陌生的数据会回退到默认值而不是让游戏崩溃。联机对局的结果由服务器裁决，但个人收益会写回本地。
 */
export type Quality = 'low' | 'medium' | 'high'

export type Customization = {
  paint: string
  rim: 'sport' | 'offroad' | 'blade' | 'neon'
  roof: 'none' | 'rack' | 'antenna' | 'sensor'
  spoiler: 'none' | 'duck' | 'gt' | 'wing'
  neon: string
  decal: 'none' | 'stripes' | 'flame' | 'circuit' | 'skull'
}

export type CarUpgrades = { speed: number; attack: number; armor: number }
export type Stats = {
  kills: number
  bosses: number
  battles: number
  onlineBattles: number
  coinsEarned: number
  upgrades: number
  bestCombo: number
}
export type Missions = { date: string; progress: Record<string, number>; claimed: string[] }
export type Language = 'zh-CN' | 'en-US' | 'ja-JP' | 'ko-KR'
export type GameRecord = { level: string; kills: number; coins: number; bosses: number; combo: number; seconds: number; victory: boolean; at: number }

export type SaveData = {
  version: 2
  coins: number
  owned: string[]
  selected: string
  upgrades: Record<string, CarUpgrades>
  custom: Record<string, Customization>
  vip: boolean
  vipUntil: number
  levelStars: Record<string, number>
  levelUnlocks: string[]
  levelBest: Record<string, number>
  missions: Missions
  stats: Stats
  dailyGiftAt: number
  vipDailyAt: number
  vipPackAt: number
  adAt: number
  quality: Quality
  musicVolume: number
  sfxVolume: number
  muted: boolean
  reducedMotion: boolean
  touchVibration: boolean
  touchSfx: boolean
  language: Language
  records: GameRecord[]
}

export const SAVE_KEY = 'neon_hunt.save.v2'
export const DEFAULT_CAR = 'anvil'
const STOCK_PAINTS: Record<string, string> = {
  anvil: '#7046d8', gale: '#5140c9', scorpio: '#8050df', thunder: '#5733bd',
  phantom: '#8b45f5', magma: '#6938b5', aether: '#4a2ca5', abyss: '#361c78',
  'aurora-1': '#eef8ff', 'crusher-king': '#d92d27', 'laser-hunter': '#087ec7',
  'flame-reaper': '#e63b19', 'tesla-storm': '#d8e7f7', 'quantum-reaper': '#7b35e8',
}
const LEGACY_STOCK_PAINTS: Record<string, string> = {
  anvil: '#ff5c78', gale: '#7ef9ff', scorpio: '#ffb020', thunder: '#9d7bff',
  phantom: '#ff3df0', magma: '#ff7a1a', aether: '#4dffd2', abyss: '#8a2bff',
}

export function defaultCustomization(paint: string): Customization {
  return { paint, rim: 'sport', roof: 'none', spoiler: 'none', neon: '#e8c15c', decal: 'none' }
}

export function todayKey(now = Date.now()): string {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function defaultSave(now = Date.now()): SaveData {
  return {
    version: 2,
    coins: 1500,
    owned: [DEFAULT_CAR],
    selected: DEFAULT_CAR,
    upgrades: {},
    custom: {},
    vip: false,
    vipUntil: 0,
    levelStars: {},
    levelUnlocks: ['neon-city'],
    levelBest: {},
    missions: { date: todayKey(now), progress: {}, claimed: [] },
    stats: { kills: 0, bosses: 0, battles: 0, onlineBattles: 0, coinsEarned: 0, upgrades: 0, bestCombo: 0 },
    dailyGiftAt: 0,
    vipDailyAt: 0,
    vipPackAt: 0,
    adAt: 0,
    quality: 'high',
    musicVolume: 0.55,
    sfxVolume: 0.8,
    muted: false,
    reducedMotion: false,
    touchVibration: true,
    touchSfx: true,
    language: 'zh-CN',
    records: [],
  }
}

const clamp01 = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback)
const num = (v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const RARITY_IDS = ['anvil', 'gale', 'scorpio', 'thunder', 'phantom', 'magma', 'aether', 'abyss', 'aurora-1', 'crusher-king', 'laser-hunter', 'flame-reaper', 'tesla-storm', 'quantum-reaper']

function parseCustom(raw: unknown, paint: string): Customization {
  const d = defaultCustomization(paint)
  const value = obj(raw)
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)
  return {
    paint: typeof value.paint === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.paint) ? value.paint : d.paint,
    rim: pick(value.rim, ['sport', 'offroad', 'blade', 'neon'] as const, d.rim),
    roof: pick(value.roof, ['none', 'rack', 'antenna', 'sensor'] as const, d.roof),
    spoiler: pick(value.spoiler, ['none', 'duck', 'gt', 'wing'] as const, d.spoiler),
    neon: typeof value.neon === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.neon) ? value.neon : d.neon,
    decal: pick(value.decal, ['none', 'stripes', 'flame', 'circuit', 'skull'] as const, d.decal),
  }
}

function parseUpgrades(raw: unknown): CarUpgrades {
  const value = obj(raw)
  return { speed: num(value.speed, 1, 1, 10), attack: num(value.attack, 1, 1, 10), armor: num(value.armor, 1, 1, 10) }
}

/** 将不可信的存档 JSON 解析成合法的 SaveData（纯函数，单元测试覆盖）。 */
export function parseSave(raw: string | null, now = Date.now()): SaveData {
  const base = defaultSave(now)
  if (!raw) return base
  let data: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return base
    data = parsed as Record<string, unknown>
  } catch {
    return base
  }
  if (data.version !== 2) return base
  const owned = Array.isArray(data.owned) ? data.owned.filter((id): id is string => typeof id === 'string' && RARITY_IDS.includes(id)) : []
  if (!owned.includes(DEFAULT_CAR)) owned.unshift(DEFAULT_CAR)
  const upgradesRaw = obj(data.upgrades)
  const customRaw = obj(data.custom)
  const upgrades: Record<string, CarUpgrades> = {}
  const custom: Record<string, Customization> = {}
  for (const id of owned) {
    upgrades[id] = parseUpgrades(upgradesRaw[id])
    const item = parseCustom(customRaw[id], STOCK_PAINTS[id] ?? STOCK_PAINTS[DEFAULT_CAR])
    // 迁移旧版本的原厂默认色；仅当整个改装仍是原厂状态时更换，保留玩家真正改过的涂装与配件。
    const oldPaint = LEGACY_STOCK_PAINTS[id]
    if (oldPaint && item.paint.toLowerCase() === oldPaint && item.neon.toLowerCase() === '#4dffd2'
      && item.rim === 'sport' && item.roof === 'none' && item.spoiler === 'none' && item.decal === 'none') {
      item.paint = STOCK_PAINTS[id]
      item.neon = '#e8c15c'
    }
    custom[id] = item
  }
  const levelStars: Record<string, number> = {}
  const levelBest: Record<string, number> = {}
  for (const [key, value] of Object.entries(obj(data.levelStars))) levelStars[key] = num(value, 0, 0, 3)
  for (const [key, value] of Object.entries(obj(data.levelBest))) levelBest[key] = num(value, 0, 0, 999999)
  const statsRaw = obj(data.stats)
  const missionsRaw = obj(data.missions)
  const progressRaw = obj(missionsRaw.progress)
  const progress: Record<string, number> = {}
  for (const [key, value] of Object.entries(progressRaw)) progress[key] = num(value, 0, 0, 1e9)
  const claimed = Array.isArray(missionsRaw.claimed) ? missionsRaw.claimed.filter((v): v is string => typeof v === 'string').slice(0, 64) : []
  const missionDate = typeof missionsRaw.date === 'string' ? missionsRaw.date : todayKey(now)
  const fresh = missionDate === todayKey(now)
  const vipUntil = num(data.vipUntil, 0)
  return {
    version: 2,
    coins: num(data.coins, base.coins, 0, 1e9),
    owned,
    selected: typeof data.selected === 'string' && owned.includes(data.selected) ? data.selected : DEFAULT_CAR,
    upgrades,
    custom,
    vip: data.vip === true || vipUntil > now,
    vipUntil,
    levelStars,
    levelUnlocks: Array.isArray(data.levelUnlocks) ? [...new Set(['neon-city', ...data.levelUnlocks.filter((id): id is string => typeof id === 'string')])].slice(0, 64) : ['neon-city'],
    levelBest,
    missions: {
      date: fresh ? missionDate : todayKey(now),
      progress: fresh ? progress : {},
      claimed: fresh ? claimed : [],
    },
    stats: {
      kills: num(statsRaw.kills, 0),
      bosses: num(statsRaw.bosses, 0),
      battles: num(statsRaw.battles, 0),
      onlineBattles: num(statsRaw.onlineBattles, 0),
      coinsEarned: num(statsRaw.coinsEarned, 0),
      upgrades: num(statsRaw.upgrades, 0),
      bestCombo: num(statsRaw.bestCombo, 0),
    },
    dailyGiftAt: num(data.dailyGiftAt, 0),
    vipDailyAt: num(data.vipDailyAt, 0),
    vipPackAt: num(data.vipPackAt, 0),
    adAt: num(data.adAt, 0),
    quality: data.quality === 'low' || data.quality === 'medium' || data.quality === 'high' ? data.quality : base.quality,
    musicVolume: clamp01(data.musicVolume, base.musicVolume),
    sfxVolume: clamp01(data.sfxVolume, base.sfxVolume),
    muted: data.muted === true,
    reducedMotion: data.reducedMotion === true,
    touchVibration: data.touchVibration === undefined ? base.touchVibration : data.touchVibration === true,
    touchSfx: data.touchSfx === undefined ? base.touchSfx : data.touchSfx === true,
    language: ['zh-CN', 'en-US', 'ja-JP', 'ko-KR'].includes(data.language as string) ? data.language as Language : base.language,
    records: Array.isArray(data.records) ? data.records.filter((r): r is GameRecord => !!r && typeof r === 'object' && typeof (r as GameRecord).level === 'string').slice(0, 50) : [],
  }
}

export class SaveStore {
  data: SaveData
  private listeners: Array<(data: SaveData) => void> = []

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage) {
    let raw: string | null = null
    try {
      raw = this.storage?.getItem(SAVE_KEY) ?? null
    } catch {
      raw = null
    }
    this.data = parseSave(raw)
    this.ensureOwned()
    this.rolloverMissions()
  }

  /** 每辆已拥有战车都必须有升级与改装记录，界面才能直接渲染。 */
  private ensureOwned(): void {
    for (const id of this.data.owned) {
      if (!this.data.upgrades[id]) this.data.upgrades[id] = { speed: 1, attack: 1, armor: 1 }
      if (!this.data.custom[id]) this.data.custom[id] = defaultCustomization(STOCK_PAINTS[id] ?? STOCK_PAINTS[DEFAULT_CAR])
    }
  }

  update(patch: Partial<SaveData>): void {
    this.data = { ...this.data, ...patch }
    this.persist()
  }

  /** 修改嵌套字段后调用：保存并通知界面刷新。 */
  commit(mutate?: (data: SaveData) => void): void {
    if (mutate) mutate(this.data)
    this.persist()
  }

  onChange(listener: (data: SaveData) => void): void {
    this.listeners.push(listener)
  }

  /** 每日任务在新的一天归零（金币与战车不受影响）。 */
  rolloverMissions(now = Date.now()): boolean {
    const key = todayKey(now)
    if (this.data.missions.date === key) return false
    this.data.missions = { date: key, progress: {}, claimed: [] }
    this.persist()
    return true
  }

  private persist(): void {
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify(this.data))
    } catch {
      // 隐私模式或配额不足：游戏继续以内存数据运行。
    }
    for (const listener of this.listeners) listener(this.data)
  }
}
