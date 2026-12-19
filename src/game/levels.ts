/** 关卡主题、波次与怪物数值。单人闯关和联机合作共用同一套定义。 */

export type MonsterKind = 'helmet-mushroom' | 'worker-purple' | 'yellow-dudu' | 'blue-spiral' | 'red-spike' | 'micro-overlord'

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
  icon: string
  role: string
  behavior: string
  description: string
}

export const MONSTERS: Record<MonsterKind, MonsterDef> = {
  'helmet-mushroom': { name: '安全帽瓜瓜菌', icon: '🪖', role: '基础近战', behavior: '快速贴近并撞击战车', description: '戴着工地安全帽的瓜瓜菌，爱成群冲上赛道，是最常见的近身威胁。', hp: 34, speed: 4.6, damage: 7, radius: 0.85, height: 1.1, reward: 12, color: '#8de46d', scale: 1 },
  'worker-purple': { name: '打工紫球菌', icon: '💼', role: '远程投射', behavior: '保持距离投掷紫色能量团', description: '抱着公文包加班到变异的紫球菌，会在中距离发射能量弹骚扰车手。', hp: 58, speed: 2.7, damage: 9, radius: 1, height: 1.6, reward: 20, color: '#c486ff', ranged: { range: 18, interval: 2.2 }, scale: 1 },
  'yellow-dudu': { name: '黄嘟嘟球菌', icon: '🟡', role: '重装坦克', behavior: '缓慢逼近并造成重击', description: '圆滚滚的黄色厚皮菌，移动慢但耐打，撞上来时可别被它的可爱外表骗了。', hp: 210, speed: 2.3, damage: 18, radius: 1.7, height: 2.8, reward: 55, color: '#ffd64a', scale: 1 },
  'blue-spiral': { name: '旋风蓝螺旋', icon: '🌀', role: '空中游击', behavior: '悬浮绕行并发射蓝色脉冲', description: '旋转的蓝色螺旋菌漂浮在赛道上空，以高速脉冲远程攻击。', hp: 46, speed: 5.4, damage: 8, radius: 0.9, height: 2.4, reward: 18, color: '#56cfff', ranged: { range: 14, interval: 1.8 }, scale: 1 },
  'red-spike': { name: '怒火红刺菌', icon: '🔥', role: '高速突袭', behavior: '快速冲撞并连续近战', description: '满身尖刺的红色暴脾气，嗅到引擎声就会高速冲锋，别让它包抄。', hp: 92, speed: 6.3, damage: 12, radius: 1.15, height: 1.9, reward: 32, color: '#ff563d', scale: 1 },
  'micro-overlord': { name: '微观大魔王', icon: '👑', role: '终极首领', behavior: '远程弹幕与近身重击交替', description: '戴着金冠的巨型菌王，统领怪潮并以多发能量弹封锁战场。', hp: 2600, speed: 2.2, damage: 26, radius: 3.4, height: 5.4, reward: 600, color: '#ff55bb', ranged: { range: 30, interval: 1.4 }, scale: 1 },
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
  unlockCost: number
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
      { spawns: [{ kind: 'helmet-mushroom', count: 6 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 8 }, { kind: 'worker-purple', count: 2 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 8 }, { kind: 'blue-spiral', count: 3 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'helmet-mushroom', count: 4 }] },
    ],
    reward: 320, unlockAfter: '', unlockCost: 0,
  },
  {
    id: 'wasteland', name: '沙漠废土', code: 'WASTELAND', difficulty: 2,
    desc: '沙暴下的旧战场，废弃钻塔成了怪物的巢穴。热浪让瞄准变得困难。',
    theme: {
      sky: '#1a0d08', fog: '#4a2410', fogNear: 45, fogFar: 140, ground: '#3a2418', grid: '#ffb020', accent: '#ff7a1a', accent2: '#ffd35c', prop: '#4d3020', sun: '#ffe0a8', ambient: '#ff8a3d',
    },
    waves: [
      { spawns: [{ kind: 'helmet-mushroom', count: 9 }, { kind: 'worker-purple', count: 2 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 1 }, { kind: 'helmet-mushroom', count: 8 }] },
      { spawns: [{ kind: 'blue-spiral', count: 4 }, { kind: 'worker-purple', count: 4 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 2 }, { kind: 'helmet-mushroom', count: 10 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'worker-purple', count: 3 }] },
    ],
    reward: 620, unlockAfter: 'neon-city', unlockCost: 700,
  },
  {
    id: 'frozen-base', name: '冰雪基地', code: 'FROZEN BASE', difficulty: 3,
    desc: '极地研究站失控，低温让护甲变脆，而机兵的核心依旧滚烫。',
    theme: {
      sky: '#04101c', fog: '#0b2a3d', fogNear: 40, fogFar: 130, ground: '#122c3d', grid: '#7ef9ff', accent: '#a8e8ff', accent2: '#4d8dff', prop: '#1c3f57', sun: '#dff4ff', ambient: '#4d8dff',
    },
    waves: [
      { spawns: [{ kind: 'helmet-mushroom', count: 10 }, { kind: 'blue-spiral', count: 3 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 2 }, { kind: 'worker-purple', count: 3 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 12 }, { kind: 'blue-spiral', count: 5 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 2 }, { kind: 'blue-spiral', count: 4 }, { kind: 'worker-purple', count: 4 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'yellow-dudu', count: 2 }] },
    ],
    reward: 980, unlockAfter: 'wasteland', unlockCost: 1200,
  },
  {
    id: 'lava-core', name: '熔岩核心', code: 'LAVA CORE', difficulty: 4,
    desc: '地底反应堆熔穿，虫群与机兵在这里同流合污。最后的猎场。',
    theme: {
      sky: '#160308', fog: '#3d0710', fogNear: 35, fogFar: 120, ground: '#2a0b12', grid: '#ff3d3d', accent: '#ff7a1a', accent2: '#ffd35c', prop: '#3d1420', sun: '#ffcfa8', ambient: '#ff3d3d',
    },
    waves: [
      { spawns: [{ kind: 'helmet-mushroom', count: 8 }, { kind: 'red-spike', count: 4 }, { kind: 'worker-purple', count: 4 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 2 }, { kind: 'blue-spiral', count: 5 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 9 }, { kind: 'red-spike', count: 5 }, { kind: 'worker-purple', count: 6 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 3 }, { kind: 'blue-spiral', count: 6 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 16 }, { kind: 'yellow-dudu', count: 2 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'yellow-dudu', count: 3 }] },
    ],
    reward: 1500, unlockAfter: 'frozen-base', unlockCost: 1800,
  },

  {
    id: 'moon-base', name: '月影基地', code: 'LUNAR OUTPOST', difficulty: 5, unlockAfter: '', unlockCost: 2400,
    desc: '月面前哨站被怪潮占据，在低重力穹顶下迎战重装菌群。',
    theme: { sky:'#071321', fog:'#142b43', fogNear:38, fogFar:145, ground:'#182b3a', grid:'#a8e8ff', accent:'#7ef9ff', accent2:'#a8e8ff', prop:'#22394e', sun:'#d9f4ff', ambient:'#62c5ff' },
    waves: [
      { spawns:[{kind:'blue-spiral',count:5},{kind:'worker-purple',count:4}] },
      { spawns:[{kind:'yellow-dudu',count:3},{kind:'helmet-mushroom',count:12}] },
      { spawns:[{kind:'red-spike',count:7},{kind:'blue-spiral',count:5}] },
      { spawns:[{kind:'micro-overlord',count:1},{kind:'yellow-dudu',count:3}] },
    ], reward:1900,
  },
  {
    id: 'toxic-grove', name: '毒雾雨林', code: 'TOXIC GROVE', difficulty: 6, unlockAfter: '', unlockCost: 3000,
    desc: '荧光孢子覆盖的丛林迷宫，迅捷突袭者会从浓雾中扑出。',
    theme: { sky:'#07170d', fog:'#17351b', fogNear:34, fogFar:125, ground:'#16321c', grid:'#7dff78', accent:'#4dffd2', accent2:'#a6ff4d', prop:'#234327', sun:'#d7ffb4', ambient:'#63d94b' },
    waves: [
      { spawns:[{kind:'red-spike',count:7},{kind:'helmet-mushroom',count:12}] },
      { spawns:[{kind:'worker-purple',count:6},{kind:'blue-spiral',count:5}] },
      { spawns:[{kind:'yellow-dudu',count:4},{kind:'red-spike',count:8}] },
      { spawns:[{kind:'micro-overlord',count:1},{kind:'worker-purple',count:5}] },
    ], reward:2300,
  },
  {
    id: 'orbital-ruins', name: '轨道遗迹', code: 'ORBITAL RUINS', difficulty: 7, unlockAfter: '', unlockCost: 3800,
    desc: '失控的轨道能源环绕古老遗迹，最终首领将倾泻毁灭弹幕。',
    theme: { sky:'#17091e', fog:'#32143f', fogNear:32, fogFar:115, ground:'#251331', grid:'#ff73e7', accent:'#ff3df0', accent2:'#7ef9ff', prop:'#40214c', sun:'#ffe0fb', ambient:'#bd55ff' },
    waves: [
      { spawns:[{kind:'worker-purple',count:7},{kind:'blue-spiral',count:7}] },
      { spawns:[{kind:'yellow-dudu',count:4},{kind:'red-spike',count:9}] },
      { spawns:[{kind:'helmet-mushroom',count:18},{kind:'worker-purple',count:7}] },
      { spawns:[{kind:'micro-overlord',count:2},{kind:'yellow-dudu',count:4}] },
    ], reward:3000,
  },
  {
    id: 'crystal-cavern', name: '晶脉矿洞', code: 'CRYSTAL CAVERNS', difficulty: 8, unlockAfter: '', unlockCost: 2600,
    desc: '晶簇深处回荡着菌群的低语，狭窄矿道里远程怪物格外危险。',
    theme: { sky: '#100c25', fog: '#31225a', fogNear: 30, fogFar: 112, ground: '#21183d', grid: '#7f67ff', accent: '#b69aff', accent2: '#4dffd2', prop: '#38285a', sun: '#f0dcff', ambient: '#8b65ff' },
    waves: [
      { spawns: [{ kind: 'worker-purple', count: 7 }, { kind: 'helmet-mushroom', count: 14 }] },
      { spawns: [{ kind: 'blue-spiral', count: 7 }, { kind: 'yellow-dudu', count: 3 }] },
      { spawns: [{ kind: 'red-spike', count: 8 }, { kind: 'worker-purple', count: 6 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'yellow-dudu', count: 4 }] }
    ], reward: 4100,
  },
  {
    id: 'storm-coast', name: '风暴海岸', code: 'STORM COAST', difficulty: 8, unlockAfter: '', unlockCost: 2800,
    desc: '雷暴席卷废弃海岸，电弧与怪潮在潮湿的黑沙上交织。',
    theme: { sky: '#071823', fog: '#12394a', fogNear: 30, fogFar: 112, ground: '#10303b', grid: '#42d9ff', accent: '#7ef9ff', accent2: '#ffd35c', prop: '#164452', sun: '#d8fbff', ambient: '#43bce8' },
    waves: [
      { spawns: [{ kind: 'blue-spiral', count: 7 }, { kind: 'helmet-mushroom', count: 14 }] },
      { spawns: [{ kind: 'red-spike', count: 8 }, { kind: 'worker-purple', count: 6 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 4 }, { kind: 'blue-spiral', count: 7 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'red-spike', count: 8 }] }
    ], reward: 4400,
  },
  {
    id: 'neon-harbor', name: '霓虹港湾', code: 'NEON HARBOR', difficulty: 9, unlockAfter: '', unlockCost: 3000,
    desc: '货柜迷宫与霓虹吊臂之间，港口守卫菌群正围堵战车。',
    theme: { sky: '#0b1027', fog: '#1c315d', fogNear: 30, fogFar: 112, ground: '#14233d', grid: '#35c8ff', accent: '#4dffd2', accent2: '#ff3df0', prop: '#23385d', sun: '#daf6ff', ambient: '#5a78ff' },
    waves: [
      { spawns: [{ kind: 'helmet-mushroom', count: 18 }, { kind: 'worker-purple', count: 6 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 4 }, { kind: 'blue-spiral', count: 7 }] },
      { spawns: [{ kind: 'red-spike', count: 10 }, { kind: 'worker-purple', count: 7 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'blue-spiral', count: 8 }] }
    ], reward: 4700,
  },
  {
    id: 'ash-volcano', name: '灰烬火山', code: 'ASH VOLCANO', difficulty: 9, unlockAfter: '', unlockCost: 3200,
    desc: '火山灰遮蔽天空，熔岩裂隙让每一次冲锋都充满危险。',
    theme: { sky: '#200904', fog: '#4b1b0c', fogNear: 30, fogFar: 112, ground: '#35150e', grid: '#ff562e', accent: '#ff7a1a', accent2: '#ffd35c', prop: '#572015', sun: '#ffe1ba', ambient: '#ff552b' },
    waves: [
      { spawns: [{ kind: 'red-spike', count: 10 }, { kind: 'helmet-mushroom', count: 16 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 5 }, { kind: 'worker-purple', count: 7 }] },
      { spawns: [{ kind: 'blue-spiral', count: 9 }, { kind: 'red-spike', count: 10 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'yellow-dudu', count: 5 }] }
    ], reward: 5000,
  },
  {
    id: 'sky-rail', name: '云端轨道', code: 'SKY RAIL', difficulty: 9, unlockAfter: '', unlockCost: 3400,
    desc: '悬空列车环线失控，飞行怪菌从云层与轨道间突袭。',
    theme: { sky: '#101934', fog: '#273b68', fogNear: 30, fogFar: 112, ground: '#1a2b4b', grid: '#88d7ff', accent: '#7ef9ff', accent2: '#ff73e7', prop: '#30486d', sun: '#effaff', ambient: '#789fff' },
    waves: [
      { spawns: [{ kind: 'blue-spiral', count: 9 }, { kind: 'worker-purple', count: 8 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 18 }, { kind: 'red-spike', count: 8 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 5 }, { kind: 'blue-spiral', count: 9 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'worker-purple', count: 8 }] }
    ], reward: 5300,
  },
  {
    id: 'bio-lab', name: '生化实验区', code: 'BIO LAB', difficulty: 10, unlockAfter: '', unlockCost: 3600,
    desc: '失控的实验室释放了变异菌群，快速敌人与重装怪物同时来袭。',
    theme: { sky: '#071d1b', fog: '#16483e', fogNear: 30, fogFar: 112, ground: '#12332e', grid: '#42e6aa', accent: '#4dffd2', accent2: '#a6ff4d', prop: '#1e5644', sun: '#d9fff1', ambient: '#38c99a' },
    waves: [
      { spawns: [{ kind: 'worker-purple', count: 9 }, { kind: 'helmet-mushroom', count: 18 }] },
      { spawns: [{ kind: 'red-spike', count: 10 }, { kind: 'yellow-dudu', count: 5 }] },
      { spawns: [{ kind: 'blue-spiral', count: 10 }, { kind: 'red-spike', count: 10 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'yellow-dudu', count: 6 }] }
    ], reward: 5600,
  },
  {
    id: 'cyber-desert', name: '赛博沙海', code: 'CYBER DUNES', difficulty: 10, unlockAfter: '', unlockCost: 3800,
    desc: '数据风暴横扫无边沙海，电子路标引来的怪潮从四面合围。',
    theme: { sky: '#20121a', fog: '#4b2630', fogNear: 30, fogFar: 112, ground: '#35202a', grid: '#ff9a4d', accent: '#ffd35c', accent2: '#ff3df0', prop: '#58313a', sun: '#ffe8c7', ambient: '#ff7447' },
    waves: [
      { spawns: [{ kind: 'red-spike', count: 11 }, { kind: 'worker-purple', count: 9 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 6 }, { kind: 'helmet-mushroom', count: 20 }] },
      { spawns: [{ kind: 'blue-spiral', count: 10 }, { kind: 'red-spike', count: 12 }] },
      { spawns: [{ kind: 'micro-overlord', count: 1 }, { kind: 'worker-purple', count: 10 }] }
    ], reward: 5900,
  },
  {
    id: 'blackout-city', name: '停电都市', code: 'BLACKOUT CITY', difficulty: 10, unlockAfter: '', unlockCost: 4000,
    desc: '全城断电后，只有怪物核心发出微光，街巷间危机四伏。',
    theme: { sky: '#080b18', fog: '#181d36', fogNear: 30, fogFar: 112, ground: '#111726', grid: '#6578b8', accent: '#7ef9ff', accent2: '#ff5c78', prop: '#242b45', sun: '#d7e1ff', ambient: '#6179c7' },
    waves: [
      { spawns: [{ kind: 'helmet-mushroom', count: 22 }, { kind: 'blue-spiral', count: 9 }] },
      { spawns: [{ kind: 'worker-purple', count: 10 }, { kind: 'red-spike', count: 11 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 6 }, { kind: 'blue-spiral', count: 10 }] },
      { spawns: [{ kind: 'micro-overlord', count: 2 }, { kind: 'red-spike', count: 10 }] }
    ], reward: 6200,
  },
  {
    id: 'ancient-core', name: '远古核心', code: 'ANCIENT CORE', difficulty: 11, unlockAfter: '', unlockCost: 4300,
    desc: '沉睡的古代能源核心苏醒，守护它的菌王军团倾巢而出。',
    theme: { sky: '#211525', fog: '#453052', fogNear: 30, fogFar: 112, ground: '#30243d', grid: '#ffbf5e', accent: '#ffcf5c', accent2: '#ff73e7', prop: '#594168', sun: '#fff1cd', ambient: '#d48a55' },
    waves: [
      { spawns: [{ kind: 'yellow-dudu', count: 6 }, { kind: 'helmet-mushroom', count: 20 }] },
      { spawns: [{ kind: 'red-spike', count: 12 }, { kind: 'worker-purple', count: 10 }] },
      { spawns: [{ kind: 'blue-spiral', count: 11 }, { kind: 'yellow-dudu', count: 7 }] },
      { spawns: [{ kind: 'micro-overlord', count: 2 }, { kind: 'worker-purple', count: 10 }] }
    ], reward: 6800,
  },
  {
    id: 'final-frontier', name: '终焉边境', code: 'FINAL FRONTIER', difficulty: 12, unlockAfter: '', unlockCost: 4800,
    desc: '最后的边境防线即将崩溃，迎接最强怪潮与双首领决战。',
    theme: { sky: '#16091e', fog: '#35113f', fogNear: 30, fogFar: 112, ground: '#24102f', grid: '#ff4df0', accent: '#ff3df0', accent2: '#7ef9ff', prop: '#471b52', sun: '#ffe5ff', ambient: '#c13dff' },
    waves: [
      { spawns: [{ kind: 'red-spike', count: 14 }, { kind: 'worker-purple', count: 12 }] },
      { spawns: [{ kind: 'yellow-dudu', count: 8 }, { kind: 'blue-spiral', count: 12 }] },
      { spawns: [{ kind: 'helmet-mushroom', count: 24 }, { kind: 'red-spike', count: 14 }] },
      { spawns: [{ kind: 'micro-overlord', count: 2 }, { kind: 'yellow-dudu', count: 8 }, { kind: 'blue-spiral', count: 8 }] }
    ], reward: 7600,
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
    spawns: wave.spawns.map(s => ({ kind: s.kind, count: s.kind === 'micro-overlord' ? s.count : Math.max(1, Math.round(s.count * scale)) })),
  }
}
