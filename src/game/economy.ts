import type { SaveData } from '../engine/save'

export type MissionMetric = 'kills' | 'coins' | 'bosses' | 'upgrades' | 'online' | 'clears'

export type MissionDef = {
  id: string
  name: string
  desc: string
  target: number
  reward: number
  metric: MissionMetric
}

export const MISSIONS: MissionDef[] = [
  { id: 'hunt-30', name: '清道夫', desc: '击杀 30 只怪物', target: 30, reward: 160, metric: 'kills' },
  { id: 'coins-800', name: '拾金者', desc: '赚取 800 金币', target: 800, reward: 220, metric: 'coins' },
  { id: 'boss-1', name: '巨兽终结者', desc: '击败 1 个 Boss', target: 1, reward: 320, metric: 'bosses' },
  { id: 'upgrade-2', name: '改装狂人', desc: '升级战车属性 2 次', target: 2, reward: 140, metric: 'upgrades' },
  { id: 'online-1', name: '并肩作战', desc: '完成 1 场联机合作', target: 1, reward: 260, metric: 'online' },
  { id: 'clear-1', name: '关卡征服者', desc: '通关任意关卡 1 次', target: 1, reward: 300, metric: 'clears' },
]

export const missionById = (id: string): MissionDef | undefined => MISSIONS.find(m => m.id === id)

export function missionProgress(data: SaveData, mission: MissionDef): number {
  return Math.min(mission.target, data.missions.progress[mission.id] ?? 0)
}

export function missionClaimed(data: SaveData, mission: MissionDef): boolean {
  return data.missions.claimed.includes(mission.id)
}

/** 记录任务进度。`metric` 为 coins 时按获得的金币累加。 */
export function trackMission(data: SaveData, metric: MissionMetric, amount = 1): void {
  for (const mission of MISSIONS) {
    if (mission.metric !== metric || missionClaimed(data, mission)) continue
    const current = data.missions.progress[mission.id] ?? 0
    data.missions.progress[mission.id] = Math.min(mission.target, current + amount)
  }
}

/** 领取任务奖励；返回实际获得的金币（未达成或已领取为 0）。 */
export function claimMission(data: SaveData, id: string): number {
  const mission = missionById(id)
  if (!mission || missionClaimed(data, mission)) return 0
  if ((data.missions.progress[id] ?? 0) < mission.target) return 0
  data.missions.claimed.push(id)
  addCoins(data, mission.reward, false)
  return mission.reward
}

export function addCoins(data: SaveData, amount: number, countEarned = true): void {
  const value = Math.max(0, Math.round(amount))
  data.coins += value
  if (countEarned && value > 0) {
    data.stats.coinsEarned += value
    trackMission(data, 'coins', value)
  }
}

export type Pack = {
  id: string
  name: string
  desc: string
  coins: number
  bonus: number
  price: string
  tag?: string
  free?: boolean
  oncePerDay?: boolean
  oncePerWeek?: boolean
  vip?: boolean
}

export const PACKS: Pack[] = [
  { id: 'daily', name: '每日补给', desc: '每天免费领取一次，登录就有油钱', coins: 200, bonus: 0, price: '免费', free: true, oncePerDay: true, tag: '每日' },
  { id: 'starter', name: '新手启动包', desc: '首充双倍，快速解锁第一辆稀有战车', coins: 1200, bonus: 600, price: '¥6', tag: '首充双倍' },
  { id: 'mega', name: '超载军火箱', desc: '一大箱金币，够把传奇战车升上好几级', coins: 6800, bonus: 1200, price: '¥30', tag: '最受欢迎' },
  { id: 'legend', name: '传奇车库基金', desc: '顶级金币包，直接瞄准 VIP 专属战车', coins: 18000, bonus: 4500, price: '¥98', tag: '超值' },
  { id: 'vip-weekly', name: 'VIP 霓虹补给箱', desc: '会员专属每周礼包：1,000 金币基础 + 500 金币赠送', coins: 1000, bonus: 500, price: '会员免费', free: true, oncePerWeek: true, vip: true, tag: 'VIP 每周' },
]

export const MONTHLY = { id: 'monthly', name: '霓虹月卡', price: '¥25', desc: '30 天 VIP：VIP 战车与专属改装、金币 +20%、升级 85 折、每周免费 1,500 金币礼包、每日签到 +300 金币', days: 30, daily: 300 }

export const AD_REWARD = 180
export const AD_COOLDOWN = 120_000

export function isVip(data: SaveData): boolean {
  return data.vipUntil > Date.now()
}

export function vipMultiplier(data: SaveData): number {
  return isVip(data) ? 1.2 : 1
}

export function formatCoins(value: number): string {
  return Math.round(value).toLocaleString('zh-CN')
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.max(0, Math.floor(seconds % 60))
  return `${m}:${String(s).padStart(2, '0')}`
}
