/** 关卡主题、波次与怪物数值。单人闯关和联机合作共用同一套定义。 */

export type MonsterKind = 'crawler' | 'spitter' | 'brute' | 'drone' | 'boss'

export type MonsterDef = {
  name: string
  hp: number
  speed: number
  damage: number
  radius: number
  height: number
  reward: number
  color: string
  ranged?: { range: number; interval: number }
  scale: number
}

export const MONSTERS: Record<MonsterKind, MonsterDef> = {
  crawler: { name: '裂爪虫', hp: 34, speed: 4.6, damage: 7, radius: 0.85, height: 1.1, reward: 12, color: '#ff4d6d', scale: 1 },
  spitter: { name: '酸液喷吐者', hp: 58, speed: 2.7, damage: 9, radius: 1, height: 1.6, reward: 20, color: '#a6ff4d', ranged: { range: 18, interval: 2.2 }, scale: 1 },
  brute: { name: '重装巨兽', hp: 210, speed: 2.3, damage: 18, radius: 1.7, height: 2.8, reward: 55, color: '#ff8a3d', scale: 1 },
  drone: { name: '猎杀无人机', hp: 46, speed: 5.4, damage: 8, radius: 0.9, height: 2.4, reward: 18, color: '#5ad2ff', ranged: { range: 14, interval: 1.8 }, scale: 1 },
  boss: { name: '灭世机兵 · 泰坦', hp: 2600, speed: 2.2, damage: 26, radius: 3.4, height: 5.4, reward: 600, color: '#ff3df0', ranged: { range: 30, interval: 1.4 }, scale: 1 },
}

export type Wave = { spawns: Array<{ kind: MonsterKind; count: number }>; delay?: number }

export type Theme = {
  sky: string
  fog: string
  fogNear: number
  fogFar: number
  ground: string
  grid: string
  accent: string
  accent2: string
  prop: string
  sun: string
  ambient: string
}

export type LevelDef = {
  id: string
  name: string
  code: string
  desc: string
  theme: Theme
  waves: Wave[]
  reward: number
  unlockAfter: string
  difficulty: number
}

export const LEVELS: LevelDef[] = [
  {
    id: 'neon-city', name: '霓虹都市', code: 'NEON DISTRICT', difficulty: 1,
    desc: '被虫群占领的赛博街区。霓虹招牌还亮着，路面却只剩爪痕。',
    theme: {
      sky: '#0b0620', fog: '#1a0b3a', fogNear: 55, fogFar: 150, ground: '#1a1136', grid: '#ff3df0', accent: '#4dffd2', accent2: '#ff3df0', prop: '#241a4a', sun: '#ffd7f5', ambient: '#6a4dff',
    },
    waves: [
      { spawns: [{ kind: 'crawler', count: 6 }] },
      { spawns: [{ kind: 'crawler', count: 8 }, { kind: 'spitter', count: 2 }] },
      { spawns: [{ kind: 'crawler', count: 8 }, { kind: 'drone', count: 3 }] },
      { spawns: [{ kind: 'boss', count: 1 }, { kind: 'crawler', count: 4 }] },
    ],
    reward: 320, unlockAfter: '',
  },
  {
    id: 'wasteland', name: '沙漠废土', code: 'WASTELAND', difficulty: 2,
    desc: '沙暴下的旧战场，废弃钻塔成了怪物的巢穴。热浪让瞄准变得困难。',
    theme: {
      sky: '#1a0d08', fog: '#4a2410', fogNear: 45, fogFar: 140, ground: '#3a2418', grid: '#ffb020', accent: '#ff7a1a', accent2: '#ffd35c', prop: '#4d3020', sun: '#ffe0a8', ambient: '#ff8a3d',
    },
    waves: [
      { spawns: [{ kind: 'crawler', count: 9 }, { kind: 'spitter', count: 2 }] },
      { spawns: [{ kind: 'brute', count: 1 }, { kind: 'crawler', count: 8 }] },
      { spawns: [{ kind: 'drone', count: 4 }, { kind: 'spitter', count: 4 }] },
      { spawns: [{ kind: 'brute', count: 2 }, { kind: 'crawler', count: 10 }] },
      { spawns: [{ kind: 'boss', count: 1 }, { kind: 'spitter', count: 3 }] },
    ],
    reward: 620, unlockAfter: 'neon-city',
  },
  {
    id: 'frozen-base', name: '冰雪基地', code: 'FROZEN BASE', difficulty: 3,
    desc: '极地研究站失控，低温让护甲变脆，而机兵的核心依旧滚烫。',
    theme: {
      sky: '#04101c', fog: '#0b2a3d', fogNear: 40, fogFar: 130, ground: '#122c3d', grid: '#7ef9ff', accent: '#a8e8ff', accent2: '#4d8dff', prop: '#1c3f57', sun: '#dff4ff', ambient: '#4d8dff',
    },
    waves: [
      { spawns: [{ kind: 'crawler', count: 10 }, { kind: 'drone', count: 3 }] },
      { spawns: [{ kind: 'brute', count: 2 }, { kind: 'spitter', count: 3 }] },
      { spawns: [{ kind: 'crawler', count: 12 }, { kind: 'drone', count: 5 }] },
      { spawns: [{ kind: 'brute', count: 2 }, { kind: 'drone', count: 4 }, { kind: 'spitter', count: 4 }] },
      { spawns: [{ kind: 'boss', count: 1 }, { kind: 'brute', count: 2 }] },
    ],
    reward: 980, unlockAfter: 'wasteland',
  },
  {
    id: 'lava-core', name: '熔岩核心', code: 'LAVA CORE', difficulty: 4,
    desc: '地底反应堆熔穿，虫群与机兵在这里同流合污。最后的猎场。',
    theme: {
      sky: '#160308', fog: '#3d0710', fogNear: 35, fogFar: 120, ground: '#2a0b12', grid: '#ff3d3d', accent: '#ff7a1a', accent2: '#ffd35c', prop: '#3d1420', sun: '#ffcfa8', ambient: '#ff3d3d',
    },
    waves: [
      { spawns: [{ kind: 'crawler', count: 12 }, { kind: 'spitter', count: 4 }] },
      { spawns: [{ kind: 'brute', count: 2 }, { kind: 'drone', count: 5 }] },
      { spawns: [{ kind: 'crawler', count: 14 }, { kind: 'spitter', count: 6 }] },
      { spawns: [{ kind: 'brute', count: 3 }, { kind: 'drone', count: 6 }] },
      { spawns: [{ kind: 'crawler', count: 16 }, { kind: 'brute', count: 2 }] },
      { spawns: [{ kind: 'boss', count: 1 }, { kind: 'brute', count: 3 }] },
    ],
    reward: 1500, unlockAfter: 'frozen-base',
  },
]

export const levelById = (id: string): LevelDef => LEVELS.find(level => level.id === id) ?? LEVELS[0]

export function waveCount(level: LevelDef): number {
  return level.waves.length
}

/** 联机合作波次：在关卡基础上按玩家人数放大。 */
export function onlineWave(level: LevelDef, waveIndex: number, players: number): Wave {
  const wave = level.waves[Math.min(waveIndex, level.waves.length - 1)]
  const scale = 1 + Math.max(0, players - 1) * 0.55
  return {
    spawns: wave.spawns.map(s => ({ kind: s.kind, count: s.kind === 'boss' ? s.count : Math.max(1, Math.round(s.count * scale)) })),
  }
}
