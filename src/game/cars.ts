import * as THREE from 'three'
import type { CarUpgrades, Customization } from '../engine/save'

export type Rarity = 'common' | 'rare' | 'legendary' | 'vip'
export type WeaponId = 'cannon' | 'laser' | 'plasma' | 'tesla' | 'missile' | 'grenade' | 'railgun' | 'void'
export type BodyId = 'sport' | 'muscle' | 'suv' | 'buggy' | 'hyper' | 'tank' | 'hover' | 'monster' | 'harvester' | 'truck' | 'quantum'
export type SkillId = 'shield' | 'overdrive' | 'emp' | 'repair'

export type CarDef = {
  id: string
  name: string
  code: string
  rarity: Rarity
  price: number
  base: { speed: number; attack: number; armor: number }
  weapon: WeaponId
  body: BodyId
  paint: string
  skill: SkillId
  tagline: string
  vipOnly?: boolean
}

export const RARITY_INFO: Record<Rarity, { name: string; color: string; glow: string }> = {
  common: { name: '普通', color: '#9aa7c7', glow: 'rgba(154,167,199,0.55)' },
  rare: { name: '稀有', color: '#5ad2ff', glow: 'rgba(90,210,255,0.6)' },
  legendary: { name: '传奇', color: '#ffb020', glow: 'rgba(255,176,32,0.65)' },
  vip: { name: 'VIP 专属', color: '#ff4df0', glow: 'rgba(255,77,240,0.7)' },
}

export const CARS: CarDef[] = [
  {
    id: 'anvil', name: '铁砧', code: 'ANVIL', rarity: 'common', price: 0,
    base: { speed: 5, attack: 5, armor: 6 }, weapon: 'cannon', body: 'muscle', paint: '#7046d8', skill: 'shield',
    tagline: '街区的老伙计。皮实、可靠，双联机炮从不卡壳。',
  },
  {
    id: 'gale', name: '疾风', code: 'GALE', rarity: 'common', price: 900,
    base: { speed: 8, attack: 4, armor: 3 }, weapon: 'laser', body: 'sport', paint: '#5140c9', skill: 'overdrive',
    tagline: '轻量车身配上脉冲激光，靠速度把猎物拖垮。',
  },
  {
    id: 'scorpio', name: '蝎尾', code: 'SCORPIO', rarity: 'rare', price: 3200,
    base: { speed: 6, attack: 7, armor: 5 }, weapon: 'plasma', body: 'buggy', paint: '#8050df', skill: 'emp',
    tagline: '废土改装越野，等离子炮一发就能清空一小片虫群。',
  },
  {
    id: 'thunder', name: '雷暴', code: 'THUNDER', rarity: 'rare', price: 4800,
    base: { speed: 4, attack: 7, armor: 9 }, weapon: 'tesla', body: 'suv', paint: '#5733bd', skill: 'shield',
    tagline: '移动堡垒。链式闪电会在怪物之间跳跃，重甲让它扛得住围攻。',
  },
  {
    id: 'phantom', name: '幻影', code: 'PHANTOM', rarity: 'legendary', price: 12000,
    base: { speed: 9, attack: 8, armor: 5 }, weapon: 'missile', body: 'hyper', paint: '#8b45f5', skill: 'overdrive',
    tagline: '传奇超跑，相位导弹自动追踪。你只需要负责漂移。',
  },
  {
    id: 'magma', name: '熔核', code: 'MAGMA', rarity: 'legendary', price: 16000,
    base: { speed: 5, attack: 9, armor: 8 }, weapon: 'grenade', body: 'tank', paint: '#6938b5', skill: 'repair',
    tagline: '移动熔炉。熔岩榴弹抛物线落点，爆炸范围内寸草不生。',
  },
  {
    id: 'aether', name: '天穹', code: 'AETHER', rarity: 'vip', price: 30000,
    base: { speed: 8, attack: 9, armor: 7 }, weapon: 'railgun', body: 'hover', paint: '#4a2ca5', skill: 'shield',
    tagline: 'VIP 专属反重力战车。轨道炮贯穿一整列目标，护盾替你先扛一轮。', vipOnly: true,
  },
  {
    id: 'abyss', name: '深渊', code: 'ABYSS', rarity: 'vip', price: 45000,
    base: { speed: 9, attack: 10, armor: 6 }, weapon: 'void', body: 'hyper', paint: '#361c78', skill: 'emp',
    tagline: 'VIP 专属虚空猎手。虚空切割像雨点一样落下，电磁脉冲让虫群停摆。', vipOnly: true,
  },
  {
    id: 'aurora-1', name: '旋风极光1号', code: 'AURORA-01', rarity: 'rare', price: 2600,
    base: { speed: 9, attack: 5, armor: 4 }, weapon: 'laser', body: 'sport', paint: '#eef8ff', skill: 'overdrive',
    tagline: '白蓝流线超跑，低风阻车鼻配脉冲轮毂，极速切入怪潮。',
  },
  {
    id: 'crusher-king', name: '粉碎霸王车', code: 'CRUSHER-K', rarity: 'legendary', price: 14000,
    base: { speed: 4, attack: 8, armor: 10 }, weapon: 'cannon', body: 'monster', paint: '#d92d27', skill: 'shield',
    tagline: '红色巨轮越野霸王，重装护架和高底盘专为碾压怪潮而生。',
  },
  {
    id: 'laser-hunter', name: '疾光激光猎手', code: 'LASER-H', rarity: 'rare', price: 5200,
    base: { speed: 9, attack: 7, armor: 4 }, weapon: 'laser', body: 'hyper', paint: '#087ec7', skill: 'overdrive',
    tagline: '蓝黑刀锋猎手，双侧能量刃与高速激光锁定前方目标。',
  },
  {
    id: 'flame-reaper', name: '烈焰焚草机', code: 'FLAME-R', rarity: 'legendary', price: 17000,
    base: { speed: 5, attack: 10, armor: 8 }, weapon: 'grenade', body: 'harvester', paint: '#e63b19', skill: 'repair',
    tagline: '红黄重型割草收割机，前置齿刃横扫草场与怪群。',
  },
  {
    id: 'tesla-storm', name: '特斯拉磁暴号', code: 'TESLA-ST', rarity: 'vip', price: 32000,
    base: { speed: 6, attack: 9, armor: 9 }, weapon: 'tesla', body: 'truck', paint: '#d8e7f7', skill: 'emp', vipOnly: true,
    tagline: '未来电动重卡，磁暴线圈与蓝色电弧让近身怪群无处可逃。',
  },
  {
    id: 'quantum-reaper', name: '量子收割机', code: 'QUANTUM-R', rarity: 'vip', price: 46000,
    base: { speed: 8, attack: 10, armor: 7 }, weapon: 'void', body: 'quantum', paint: '#7b35e8', skill: 'emp', vipOnly: true,
    tagline: '紫色反重力收割机，量子刀轮与虚空炮撕开怪潮。',
  },
]

export const carById = (id: string): CarDef => CARS.find(car => car.id === id) ?? CARS[0]

export type WeaponDef = {
  name: string
  desc: string
  damage: number
  rate: number
  speed: number
  color: string
  size: number
  spread: number
  splash: number
  pierce: number
  homing: boolean
  arc: boolean
  chain: number
  sound: 'cannon' | 'laser' | 'heavy'
  barrels: number
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  cannon: { name: '双联机炮', desc: '高射速实弹，稳定输出', damage: 9, rate: 7, speed: 85, color: '#ffd35c', size: 0.16, spread: 0.045, splash: 0, pierce: 0, homing: false, arc: false, chain: 0, sound: 'cannon', barrels: 2 },
  laser: { name: '脉冲激光', desc: '极快的能量束，几乎没有弹道下坠', damage: 6, rate: 12, speed: 120, color: '#7ef9ff', size: 0.1, spread: 0.012, splash: 0, pierce: 0, homing: false, arc: false, chain: 0, sound: 'laser', barrels: 1 },
  plasma: { name: '等离子炮', desc: '缓慢的重型能量球，命中后范围灼烧', damage: 26, rate: 2.2, speed: 46, color: '#ff8a3d', size: 0.4, spread: 0.02, splash: 2.4, pierce: 0, homing: false, arc: false, chain: 0, sound: 'heavy', barrels: 1 },
  tesla: { name: '链式闪电', desc: '电弧在附近怪物之间跳跃', damage: 11, rate: 5, speed: 95, color: '#b388ff', size: 0.13, spread: 0.03, splash: 0, pierce: 0, homing: false, arc: false, chain: 2, sound: 'laser', barrels: 1 },
  missile: { name: '相位导弹', desc: '自动追踪最近目标，爆炸溅射', damage: 22, rate: 2.6, speed: 38, color: '#ff5cf0', size: 0.22, spread: 0.02, splash: 2.6, pierce: 0, homing: true, arc: false, chain: 0, sound: 'heavy', barrels: 2 },
  grenade: { name: '熔岩榴弹', desc: '抛物线落点，大范围爆炸', damage: 32, rate: 1.7, speed: 32, color: '#ff7a1a', size: 0.3, spread: 0.02, splash: 3.8, pierce: 0, homing: false, arc: true, chain: 0, sound: 'heavy', barrels: 1 },
  railgun: { name: '轨道炮', desc: '超高速弹道，贯穿整条直线', damage: 46, rate: 1.15, speed: 220, color: '#4dffd2', size: 0.2, spread: 0.004, splash: 0, pierce: 3, homing: false, arc: false, chain: 0, sound: 'heavy', barrels: 1 },
  void: { name: '虚空切割', desc: '高频虚空弹幕，撕裂护甲', damage: 7, rate: 14, speed: 75, color: '#b06bff', size: 0.14, spread: 0.06, splash: 0, pierce: 1, homing: false, arc: false, chain: 0, sound: 'laser', barrels: 2 },
}

export const SKILLS: Record<SkillId, { name: string; desc: string; cooldown: number }> = {
  shield: { name: '量子护盾', desc: '3 秒内免疫所有伤害', cooldown: 20 },
  overdrive: { name: '超频驱动', desc: '6 秒内射速翻倍、移动更快', cooldown: 22 },
  emp: { name: '电磁脉冲', desc: '眩晕周围所有怪物 4 秒并造成伤害', cooldown: 24 },
  repair: { name: '纳米修复', desc: '立刻回复 40% 生命值', cooldown: 26 },
}

export type CarStats = {
  maxSpeed: number
  maxHp: number
  damageMul: number
  fireRateMul: number
  accel: number
  turnRate: number
}

export function upgradesFor(up: CarUpgrades | undefined): CarUpgrades {
  return up ?? { speed: 1, attack: 1, armor: 1 }
}

export function carStats(def: CarDef, up: CarUpgrades | undefined): CarStats {
  const u = upgradesFor(up)
  const speed = def.base.speed + (u.speed - 1) * 0.75
  return {
    maxSpeed: (10.5 + speed * 0.42) * 1.2,
    maxHp: Math.round(90 + (def.base.armor + (u.armor - 1) * 0.9) * 14),
    damageMul: 1 + (def.base.attack + (u.attack - 1) * 0.8) * 0.045,
    fireRateMul: 1 + (u.attack - 1) * 0.035,
    accel: (12 + speed * 0.55) * 1.2,
    turnRate: 1.5 + speed * 0.05,
  }
}

/** 升到下一级的金币价格（1 级起）。 */
export function upgradeCost(def: CarDef, level: number): number {
  return Math.round((220 + def.price * 0.05) * Math.pow(1.5, level - 1))
}

// ─── 程序化车模 ────────────────────────────────────────────────────────────

const GLASS = new THREE.MeshStandardMaterial({ color: '#101828', roughness: 0.15, metalness: 0.9 })
const DARK = new THREE.MeshStandardMaterial({ color: '#1b1e2c', roughness: 0.7, metalness: 0.5 })
const STEEL = new THREE.MeshStandardMaterial({ color: '#8d94a8', roughness: 0.35, metalness: 0.9 })
const GOLD = new THREE.MeshStandardMaterial({ color: '#f1c85b', emissive: '#8a5e12', emissiveIntensity: 0.32, roughness: 0.24, metalness: 0.82 })
const TIRE = new THREE.MeshStandardMaterial({ color: '#14151d', roughness: 0.95 })
const HEAD = new THREE.MeshStandardMaterial({ color: '#eaf6ff', emissive: '#bfefff', emissiveIntensity: 3 })
const TAIL = new THREE.MeshStandardMaterial({ color: '#ff2d55', emissive: '#ff2d55', emissiveIntensity: 2.4 })
const TRIM = new THREE.MeshStandardMaterial({ color: '#303749', roughness: 0.42, metalness: 0.82 })
const STRIPE = new THREE.MeshStandardMaterial({ color: '#e9efff', roughness: 0.28, metalness: 0.68 })
const VENT = new THREE.MeshStandardMaterial({ color: '#090d17', roughness: 0.82, metalness: 0.35 })
const RIM = new THREE.MeshStandardMaterial({ color: '#b9c4d7', roughness: 0.22, metalness: 1 })
const BRAKE = new THREE.MeshStandardMaterial({ color: '#f05a3c', roughness: 0.42, metalness: 0.6 })

const BOX = new THREE.BoxGeometry(1, 1, 1)
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18)

function box(parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(BOX, mat)
  mesh.scale.set(w, h, d)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

type BodyShape = { len: number; wid: number; bodyH: number; cabinH: number; cabinLen: number; cabinZ: number; nose: number; clearance: number }

const SHAPES: Record<BodyId, BodyShape> = {
  sport: { len: 4.8, wid: 2.0, bodyH: 0.42, cabinH: 0.34, cabinLen: 1.65, cabinZ: -0.42, nose: 0.5, clearance: 0.34 },
  muscle: { len: 4.9, wid: 2.14, bodyH: 0.5, cabinH: 0.37, cabinLen: 1.7, cabinZ: -0.42, nose: 0.52, clearance: 0.34 },
  suv: { len: 4.85, wid: 2.18, bodyH: 0.58, cabinH: 0.4, cabinLen: 1.85, cabinZ: -0.32, nose: 0.46, clearance: 0.38 },
  buggy: { len: 4.65, wid: 2.06, bodyH: 0.46, cabinH: 0.33, cabinLen: 1.42, cabinZ: -0.42, nose: 0.48, clearance: 0.4 },
  hyper: { len: 4.95, wid: 2.04, bodyH: 0.39, cabinH: 0.32, cabinLen: 1.55, cabinZ: -0.46, nose: 0.58, clearance: 0.31 },
  tank: { len: 5.0, wid: 2.24, bodyH: 0.62, cabinH: 0.4, cabinLen: 1.55, cabinZ: -0.52, nose: 0.45, clearance: 0.4 },
  hover: { len: 4.8, wid: 2.04, bodyH: 0.42, cabinH: 0.33, cabinLen: 1.58, cabinZ: -0.42, nose: 0.52, clearance: 0.36 },
  monster: { len: 5.2, wid: 2.55, bodyH: 0.72, cabinH: 0.52, cabinLen: 1.75, cabinZ: -0.45, nose: 0.42, clearance: 0.62 },
  harvester: { len: 5.4, wid: 2.35, bodyH: 0.75, cabinH: 0.68, cabinLen: 1.6, cabinZ: -0.65, nose: 0.4, clearance: 0.45 },
  truck: { len: 5.35, wid: 2.42, bodyH: 0.68, cabinH: 0.55, cabinLen: 1.75, cabinZ: -0.62, nose: 0.44, clearance: 0.44 },
  quantum: { len: 4.95, wid: 2.22, bodyH: 0.44, cabinH: 0.32, cabinLen: 1.5, cabinZ: -0.42, nose: 0.55, clearance: 0.4 },
}

/** 以多截面椭圆扫掠出低趴、前窄后宽的超跑式装甲车身。 */
function aeroShell(shape: BodyShape, baseY: number, material: THREE.Material): THREE.Mesh {
  const ringSegments = 24
  const halfH = shape.bodyH * 0.5
  const centerY = baseY + halfH
  const stations: [number, number, number][] = [
    [shape.len * 0.5, 0.035, halfH * 0.12],
    [shape.len * 0.4, shape.wid * 0.26, halfH * 0.76],
    [shape.len * 0.22, shape.wid * 0.43, halfH],
    [0, shape.wid * 0.5, halfH * 0.96],
    [-shape.len * 0.24, shape.wid * 0.48, halfH * 0.92],
    [-shape.len * 0.43, shape.wid * 0.36, halfH * 0.76],
    [-shape.len * 0.5, 0.035, halfH * 0.12],
  ]
  const vertices: number[] = []
  const indices: number[] = []
  for (const [z, width, height] of stations) {
    for (let j = 0; j < ringSegments; j += 1) {
      const a = (j / ringSegments) * Math.PI * 2
      vertices.push(Math.cos(a) * width, centerY + Math.sin(a) * height, z)
    }
  }
  for (let i = 0; i < stations.length - 1; i += 1) {
    for (let j = 0; j < ringSegments; j += 1) {
      const a = i * ringSegments + j
      const b = (i + 1) * ringSegments + j
      const c = (i + 1) * ringSegments + ((j + 1) % ringSegments)
      const d = i * ringSegments + ((j + 1) % ringSegments)
      indices.push(a, b, c, a, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** 机翼状装饰鳍：勾勒参考图里的金色刀锋侧翼。 */
function addAeroFins(root: THREE.Group, shape: BodyShape, baseY: number): void {
  for (const side of [-1, 1]) {
    const g = new THREE.BufferGeometry()
    const x0 = side * shape.wid * 0.2
    const x1 = side * shape.wid * 0.54
    const y0 = baseY + shape.bodyH * 0.82
    const y1 = baseY + shape.bodyH * 0.24
    const z = shape.len * 0.19
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      x0, y0, z - 0.48,
      x1, y1, z + 0.35,
      x1 * 0.86, y1 + 0.04, z - 0.58,
      x0 * 1.12, y1 + 0.08, z - 0.72,
    ], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    const fin = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f1c85b', emissive: '#8a5e12', emissiveIntensity: 0.34, roughness: 0.24, metalness: 0.82, side: THREE.DoubleSide }))
    fin.castShadow = true
    root.add(fin)
  }
}

/** 按车身类别添加参考图中的招牌轮廓与机具细节。 */
function addSignatureParts(root: THREE.Group, def: CarDef, shape: BodyShape, y: number): void {
  const red = new THREE.MeshStandardMaterial({ color: '#c92720', roughness: 0.46, metalness: 0.42 })
  const yellow = GOLD
  const blue = new THREE.MeshStandardMaterial({ color: '#19bfff', emissive: '#087ec7', emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.6 })
  const purple = new THREE.MeshStandardMaterial({ color: '#bb72ff', emissive: '#7622ed', emissiveIntensity: 1.2, roughness: 0.22, metalness: 0.65 })
  if (def.body === 'monster') {
    box(root, DARK, shape.wid * 1.12, 0.2, 0.3, 0, y + 0.28, shape.len * 0.49)
    box(root, STEEL, shape.wid * 0.96, 0.13, 0.22, 0, y + 0.45, -shape.len * 0.48)
    for (const side of [-1, 1]) {
      box(root, red, 0.11, 0.62, shape.len * 0.58, side * shape.wid * 0.46, y + 0.52, -0.12)
      for (const z of [-1.4, 1.4]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), HEAD)
        lamp.position.set(side * 0.42, y + shape.bodyH + 0.35, z)
        root.add(lamp)
      }
    }
    box(root, DARK, shape.wid * 0.72, 0.1, 0.1, 0, y + shape.bodyH + shape.cabinH * 0.95, shape.cabinZ)
  }
  if (def.body === 'harvester') {
    const z = shape.len * 0.52
    box(root, red, shape.wid * 1.04, 0.25, 0.32, 0, y + 0.26, z)
    box(root, yellow, shape.wid * 0.98, 0.12, 0.12, 0, y + 0.12, z + 0.19)
    for (const side of [-1, 1]) {
      const guard = box(root, yellow, 0.16, 0.55, 0.22, side * shape.wid * 0.51, y + 0.38, z - 0.02)
      guard.rotation.z = side * -0.16
    }
    for (let i = 0; i < 11; i += 1) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 4), STEEL)
      tooth.rotation.x = Math.PI / 2
      tooth.position.set((i - 5) * shape.wid * 0.087, y + 0.1, z + 0.23)
      root.add(tooth)
    }
  }
  if (def.body === 'truck') {
    box(root, STEEL, shape.wid * 0.76, shape.cabinH * 0.38, shape.cabinLen * 0.38, 0, y + shape.bodyH + shape.cabinH * 0.36, shape.cabinZ + 0.5)
    box(root, DARK, shape.wid * 0.74, shape.bodyH * 0.54, shape.len * 0.3, 0, y + shape.bodyH * 0.48, -shape.len * 0.27)
    for (const side of [-1, 1]) {
      box(root, blue, 0.045, 0.055, shape.len * 0.62, side * shape.wid * 0.48, y + 0.24, -0.05)
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 24), blue)
      coil.rotation.y = Math.PI / 2
      coil.position.set(side * shape.wid * 0.51, y + 0.22, shape.cabinZ - 0.1)
      root.add(coil)
    }
  }
  if (def.body === 'quantum') {
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.075, 8, 28), purple)
      blade.rotation.y = Math.PI / 2
      blade.position.set(side * (shape.wid * 0.56), y + 0.46, shape.len * 0.12)
      root.add(blade)
      for (let i = 0; i < 4; i += 1) {
        const fin = box(root, purple, 0.12, 0.07, 0.7, side * (shape.wid * 0.56), y + 0.46, shape.len * 0.12)
        fin.rotation.x = i * Math.PI / 4
      }
    }
  }
}

/** 径向霓虹光晕贴图（车底灯、技能光环共用）。 */
let glowTexture: THREE.Texture | undefined
export function radialGlow(): THREE.Texture {
  if (glowTexture) return glowTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  glowTexture = new THREE.CanvasTexture(canvas)
  glowTexture.colorSpace = THREE.SRGBColorSpace
  return glowTexture
}

export type CarModel = {
  root: THREE.Group
  turret: THREE.Group
  muzzle: THREE.Object3D
  wheels: THREE.Object3D[]
  /** 每帧更新低成本车尾粒子；speed 为当前速度量级，throttle 建议传 0..1。 */
  updateVfx: (dt: number, speed?: number, throttle?: number) => void
  glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  skillRing: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  paint: THREE.MeshStandardMaterial
  radius: number
}

type VfxParticle = { life: number; maxLife: number; vx: number; vy: number; vz: number }

/** 固定容量的局部坐标发光粒子池；所有粒子复用一份 Points/BufferGeometry。 */
function addCarVfx(root: THREE.Group, def: CarDef, shape: BodyShape): (dt: number, speed?: number, throttle?: number) => void {
  const style: Record<BodyId, { colors: string[]; rate: number; spread: number }> = {
    sport: { colors: ['#65f5ff', '#b8ffff'], rate: 0.035, spread: 0.55 },
    hyper: { colors: ['#48eaff', '#a6ffff'], rate: 0.03, spread: 0.48 },
    muscle: { colors: ['#ff8a32', '#ffd36a'], rate: 0.045, spread: 0.62 },
    monster: { colors: ['#ff632e', '#ffc04d'], rate: 0.055, spread: 0.8 },
    buggy: { colors: ['#d7c18a', '#ffcf68'], rate: 0.045, spread: 0.78 },
    harvester: { colors: ['#ff8d35', '#ffe19a'], rate: 0.05, spread: 0.72 },
    truck: { colors: ['#b8d5e8', '#fff0c2'], rate: 0.055, spread: 0.7 },
    hover: { colors: ['#61f5ff', '#a98aff'], rate: 0.04, spread: 0.56 },
    quantum: { colors: ['#c06bff', '#f1b7ff'], rate: 0.035, spread: 0.6 },
    suv: { colors: ['#72dfff', '#d5f4ff'], rate: 0.05, spread: 0.65 },
    tank: { colors: ['#ff873b', '#ffd16b'], rate: 0.06, spread: 0.72 },
  }
  const preset = style[def.body]
  const capacity = 24
  const positions = new Float32Array(capacity * 3)
  const colors = new Float32Array(capacity * 3)
  const sizes = new Float32Array(capacity)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1).setUsage(THREE.DynamicDrawUsage))
  // PointsMaterial 无 per-point size，使用共享 ShaderMaterial 做简单柔边圆点。
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: {},
    vertexShader: 'attribute float size; varying vec3 vColor; void main(){ vColor=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*(180.0/-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vColor; void main(){ float d=length(gl_PointCoord-vec2(0.5)); if(d>0.5) discard; float a=1.0-smoothstep(0.12,0.5,d); gl_FragColor=vec4(vColor,a); }',
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 2
  root.add(points)
  const particles: VfxParticle[] = Array.from({ length: capacity }, () => ({ life: 0, maxLife: 0, vx: 0, vy: 0, vz: 0 }))
  const palette = preset.colors.map(color => new THREE.Color(color))
  let emitClock = 0
  let cursor = 0
  const rearZ = -shape.len * 0.52
  const intensity = (p: VfxParticle) => Math.max(0, p.life / Math.max(p.maxLife, 0.001))

  return (dt: number, speed = 0, throttle = 0) => {
    const step = Math.min(Math.max(dt, 0), 0.1)
    const drive = THREE.MathUtils.clamp(Math.max(Math.abs(speed) / 12, throttle), 0, 1)
    // 静止展示也保留极轻微的粒子，战斗中则随速度/油门增强。
    const activity = 0.12 + drive * 0.88
    emitClock += step * activity
    while (emitClock >= preset.rate) {
      emitClock -= preset.rate
      const p = particles[cursor]
      const i = cursor
      cursor = (cursor + 1) % capacity
      p.life = p.maxLife = 0.34 + Math.random() * 0.42
      positions[i * 3] = (Math.random() - 0.5) * shape.wid * 0.68
      positions[i * 3 + 1] = shape.clearance * 0.42 + Math.random() * 0.18
      positions[i * 3 + 2] = rearZ
      const c = palette[(Math.random() * palette.length) | 0]
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
      p.vx = (Math.random() - 0.5) * preset.spread
      p.vy = 0.15 + Math.random() * 0.55
      p.vz = -(0.9 + drive * 2.1 + Math.random() * 0.8)
    }
    for (let i = 0; i < capacity; i += 1) {
      const p = particles[i]
      if (p.life > 0) {
        p.life -= step
        positions[i * 3] += p.vx * step
        positions[i * 3 + 1] += p.vy * step
        positions[i * 3 + 2] += p.vz * step
        p.vy -= step * 0.45
      }
      sizes[i] = p.life > 0 ? (0.11 + 0.18 * intensity(p)) : 0
    }
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.color.needsUpdate = true
    geometry.attributes.size.needsUpdate = true
  }
}

/** 车顶炮塔与专属武器外观。 */
function buildWeapon(def: CarDef, parent: THREE.Group, shape: BodyShape): { turret: THREE.Group; muzzle: THREE.Object3D } {
  const turret = new THREE.Group()
  turret.position.set(0, shape.bodyH + shape.cabinH * 0.8 + 0.12, shape.cabinZ - 0.1)
  parent.add(turret)
  const baseMat = new THREE.MeshStandardMaterial({ color: '#342c4d', emissive: '#160c27', emissiveIntensity: 0.16, roughness: 0.48, metalness: 0.72 })
  const w = WEAPONS[def.weapon]
  const glow = new THREE.MeshStandardMaterial({ color: w.color, emissive: w.color, emissiveIntensity: 2.6, roughness: 0.3 })
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.28, 12), baseMat)
  dome.position.y = 0.14
  dome.castShadow = true
  turret.add(dome)
  const muzzle = new THREE.Object3D()

  const barrel = (x: number, len: number, thick: number) => {
    const b = new THREE.Mesh(CYL, baseMat)
    b.scale.set(thick, len, thick)
    b.rotation.x = Math.PI / 2
    b.position.set(x, 0.24, -len / 2 - 0.28)
    b.castShadow = true
    turret.add(b)
    const tip = new THREE.Mesh(CYL, glow)
    tip.scale.set(thick * 1.2, 0.14, thick * 1.2)
    tip.rotation.x = Math.PI / 2
    tip.position.set(x, 0.24, -len - 0.26)
    turret.add(tip)
  }

  switch (def.weapon) {
    case 'cannon':
      barrel(-0.18, 1.5, 0.1); barrel(0.18, 1.5, 0.1)
      muzzle.position.set(0, 0.24, -1.8)
      break
    case 'laser': {
      const emitter = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 8), glow)
      emitter.rotation.x = -Math.PI / 2
      emitter.position.set(0, 0.24, -0.9)
      turret.add(emitter)
      barrel(0, 1.1, 0.13)
      muzzle.position.set(0, 0.24, -1.5)
      break
    }
    case 'plasma': {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), glow)
      orb.position.set(0, 0.3, -0.7)
      turret.add(orb)
      barrel(0, 0.9, 0.2)
      muzzle.position.set(0, 0.3, -1.5)
      break
    }
    case 'tesla': {
      for (let i = 0; i < 3; i += 1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26 + i * 0.05, 0.035, 6, 20), glow)
        ring.rotation.x = Math.PI / 2
        ring.position.set(0, 0.34 + i * 0.16, -0.5)
        turret.add(ring)
      }
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 8), baseMat)
      coil.rotation.x = Math.PI / 2
      coil.position.set(0, 0.3, -0.9)
      turret.add(coil)
      muzzle.position.set(0, 0.34, -1.5)
      break
    }
    case 'missile': {
      const pod = box(turret, baseMat, 0.8, 0.3, 0.9, 0, 0.28, -0.45)
      pod.castShadow = true
      for (let i = 0; i < 4; i += 1) {
        const tube = new THREE.Mesh(CYL, glow)
        tube.scale.set(0.09, 0.1, 0.09)
        tube.rotation.x = Math.PI / 2
        tube.position.set(i % 2 === 0 ? -0.22 : 0.22, 0.28, -0.95 - Math.floor(i / 2) * 0.02)
        turret.add(tube)
      }
      muzzle.position.set(0, 0.28, -1)
      break
    }
    case 'grenade': {
      const tube = new THREE.Mesh(CYL, baseMat)
      tube.scale.set(0.2, 1.2, 0.2)
      tube.rotation.x = Math.PI / 3
      tube.position.set(0, 0.45, -0.6)
      turret.add(tube)
      const tip = new THREE.Mesh(CYL, glow)
      tip.scale.set(0.24, 0.14, 0.24)
      tip.rotation.x = Math.PI / 3
      tip.position.set(0, 0.75, -1.1)
      turret.add(tip)
      muzzle.position.set(0, 0.78, -1.15)
      break
    }
    case 'railgun': {
      for (const x of [-0.16, 0.16]) {
        const rail = box(turret, STEEL, 0.08, 0.1, 2.1, x, 0.28, -1.1)
        rail.castShadow = true
      }
      const core = box(turret, glow, 0.18, 0.08, 1.9, 0, 0.28, -1.05)
      core.castShadow = false
      muzzle.position.set(0, 0.28, -2.2)
      break
    }
    case 'void': {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glow)
      crystal.position.set(0, 0.38, -0.6)
      turret.add(crystal)
      barrel(-0.26, 0.9, 0.08); barrel(0.26, 0.9, 0.08)
      muzzle.position.set(0, 0.32, -1.4)
      break
    }
  }
  turret.add(muzzle)
  return { turret, muzzle }
}

function buildWheels(root: THREE.Group, shape: BodyShape, rim: Customization['rim'], neon: string): THREE.Object3D[] {
  const wheels: THREE.Object3D[] = []
  const r = shape.clearance * 0.92
  const rimMat = rim === 'neon'
    ? new THREE.MeshStandardMaterial({ color: neon, emissive: neon, emissiveIntensity: 1.8, roughness: 0.4 })
    : rim === 'blade'
      ? new THREE.MeshStandardMaterial({ color: '#d6dcf0', roughness: 0.2, metalness: 1 })
      : rim === 'offroad'
        ? new THREE.MeshStandardMaterial({ color: '#5a5f70', roughness: 0.8, metalness: 0.4 })
        : new THREE.MeshStandardMaterial({ color: '#e8c15c', roughness: 0.22, metalness: 1 })
  const axleX = shape.wid / 2 - 0.05
  const axleZ = shape.len / 2 - 0.85
  for (const [x, z] of [[-axleX, axleZ], [axleX, axleZ], [-axleX, -axleZ], [axleX, -axleZ]]) {
    const wheel = new THREE.Group()
    wheel.position.set(x, r, z)
    const tire = new THREE.Mesh(CYL, TIRE)
    tire.scale.set(r, 0.34, r)
    tire.rotation.z = Math.PI / 2
    tire.castShadow = true
    wheel.add(tire)
    const disc = new THREE.Mesh(CYL, rimMat)
    disc.scale.set(r * 0.62, 0.36, r * 0.62)
    disc.rotation.z = Math.PI / 2
    wheel.add(disc)
    if (rim === 'blade') {
      for (let i = 0; i < 5; i += 1) {
        const spoke = box(wheel, rimMat, 0.37, 0.07, r * 1.1, 0, 0, 0)
        spoke.rotation.x = (i / 5) * Math.PI
      }
    }
    root.add(wheel)
    wheels.push(wheel)
  }
  return wheels
}

function buildSpoiler(root: THREE.Group, kind: Customization['spoiler'], shape: BodyShape): void {
  if (kind === 'none') return
  const z = -shape.len / 2 + 0.32
  const y = shape.bodyH + shape.clearance + 0.12
  if (kind === 'duck') {
    box(root, DARK, shape.wid * 0.86, 0.08, 0.34, 0, y + 0.12, z)
    return
  }
  const width = kind === 'wing' ? shape.wid * 1.05 : shape.wid * 0.82
  const height = kind === 'wing' ? 0.62 : 0.4
  box(root, STEEL, width, 0.07, 0.36, 0, y + height, z - 0.06)
  for (const x of [-width / 2 + 0.14, width / 2 - 0.14]) {
    box(root, DARK, 0.07, height, 0.2, x, y + height / 2, z - 0.02)
  }
}

function buildRoof(root: THREE.Group, kind: Customization['roof'], shape: BodyShape): void {
  const y = shape.bodyH + shape.cabinH + shape.clearance
  if (kind === 'rack') {
    for (const z of [-0.5, 0.35]) box(root, DARK, shape.wid * 0.8, 0.06, 0.06, 0, y + 0.08, shape.cabinZ + z)
    for (const x of [-shape.wid * 0.38, shape.wid * 0.38]) box(root, DARK, 0.06, 0.06, 1.1, x, y + 0.08, shape.cabinZ - 0.08)
  } else if (kind === 'antenna') {
    const mast = new THREE.Mesh(CYL, STEEL)
    mast.scale.set(0.025, 0.9, 0.025)
    mast.position.set(shape.wid * 0.3, y + 0.45, shape.cabinZ - 0.6)
    root.add(mast)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), HEAD)
    tip.position.set(shape.wid * 0.3, y + 0.92, shape.cabinZ - 0.6)
    root.add(tip)
  } else if (kind === 'sensor') {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), STEEL)
    dish.rotation.x = -Math.PI / 2.6
    dish.position.set(0, y + 0.14, shape.cabinZ - 0.55)
    root.add(dish)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), HEAD)
    eye.position.set(0, y + 0.16, shape.cabinZ - 0.72)
    root.add(eye)
  }
}

function decalTexture(kind: Customization['decal']): THREE.Texture | null {
  if (kind === 'none') return null
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  g.clearRect(0, 0, size, size)
  g.lineCap = 'round'
  if (kind === 'stripes') {
    g.fillStyle = '#f5f7ff'
    g.fillRect(30, 0, 44, size)
    g.fillRect(150, 0, 22, size)
  } else if (kind === 'flame') {
    const grad = g.createLinearGradient(0, size, 0, 0)
    grad.addColorStop(0, '#ffb020')
    grad.addColorStop(0.6, '#ff4d2d')
    grad.addColorStop(1, 'rgba(255,77,45,0)')
    g.fillStyle = grad
    g.beginPath()
    g.moveTo(40, size)
    g.quadraticCurveTo(120, 150, 90, 30)
    g.quadraticCurveTo(170, 110, 150, size)
    g.closePath()
    g.fill()
  } else if (kind === 'circuit') {
    g.strokeStyle = '#4dffd2'
    g.lineWidth = 6
    for (let i = 0; i < 6; i += 1) {
      g.beginPath()
      g.moveTo(20, 30 + i * 38)
      g.lineTo(90, 30 + i * 38)
      g.lineTo(120, 60 + i * 30)
      g.lineTo(236, 60 + i * 30)
      g.stroke()
    }
    g.fillStyle = '#4dffd2'
    for (let i = 0; i < 6; i += 1) g.fillRect(86, 22 + i * 38, 10, 10)
  } else {
    g.fillStyle = '#f5f7ff'
    g.beginPath()
    g.arc(128, 100, 52, 0, Math.PI * 2)
    g.fill()
    g.fillRect(104, 140, 48, 70)
    g.fillStyle = '#12141f'
    g.beginPath()
    g.arc(106, 92, 14, 0, Math.PI * 2)
    g.arc(150, 92, 14, 0, Math.PI * 2)
    g.fill()
    g.fillRect(116, 112, 24, 8)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function buildCar(def: CarDef, custom: Customization, castShadow = true): CarModel {
  const root = new THREE.Group()
  const shape = SHAPES[def.body]
  const paint = new THREE.MeshStandardMaterial({ color: custom.paint, roughness: 0.2, metalness: 0.88 })
  const y = shape.clearance
  const neonColor = new THREE.Color(custom.neon)

  // 低趴流线主壳、暗色底盘与椭圆座舱
  root.add(aeroShell(shape, y, paint))
  box(root, DARK, shape.wid * 0.82, 0.13, shape.len * 0.82, 0, y + 0.03, 0)
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), GLASS)
  cabin.scale.set(shape.wid * 0.34, shape.cabinH * 0.52, shape.cabinLen * 0.55)
  cabin.position.set(0, y + shape.bodyH * 0.83 + shape.cabinH * 0.42, shape.cabinZ)
  cabin.castShadow = true
  root.add(cabin)
  // 座舱金色脊线与引擎盖双金线
  const canopySpine = new THREE.Mesh(BOX, GOLD)
  canopySpine.scale.set(0.055, 0.035, shape.cabinLen * 0.78)
  canopySpine.position.set(0, cabin.position.y + shape.cabinH * 0.48, shape.cabinZ)
  root.add(canopySpine)
  for (const x of [-shape.wid * 0.19, shape.wid * 0.19]) {
    const stripe = new THREE.Mesh(BOX, GOLD)
    stripe.scale.set(0.045, 0.022, shape.len * 0.3)
    stripe.position.set(x, y + shape.bodyH * 0.91, shape.len * 0.25)
    root.add(stripe)
  }
  // 赛车引擎盖中线、通风口与侧面装甲分缝：共用基础几何和材质，不生成贴图。
  box(root, STRIPE, 0.075, 0.024, shape.len * 0.34, 0, y + shape.bodyH * 0.93, shape.len * 0.25)
  for (const x of [-shape.wid * 0.29, shape.wid * 0.29]) {
    box(root, VENT, shape.wid * 0.14, 0.025, 0.3, x, y + shape.bodyH * 0.94, shape.len * 0.08)
    const armor = box(root, TRIM, 0.045, shape.bodyH * 0.38, shape.len * 0.46, x * 1.62, y + shape.bodyH * 0.45, -0.04)
    armor.castShadow = false
  }
  addAeroFins(root, shape, y)
  addSignatureParts(root, def, shape, y)
  // 纤薄侧裙与前后灯组
  for (const side of [-1, 1]) {
    const skirt = box(root, GOLD, 0.075, 0.055, shape.len * 0.48, side * shape.wid * 0.45, y + 0.1, -0.04)
    skirt.castShadow = false
  }
  for (const x of [-shape.wid * 0.34, shape.wid * 0.34]) {
    const headlamp = box(root, HEAD, 0.34, 0.07, 0.06, x, y + shape.bodyH * 0.62, shape.len * 0.47)
    headlamp.rotation.y = x < 0 ? -0.18 : 0.18
    box(root, TAIL, 0.32, 0.06, 0.05, x * 0.9, y + shape.bodyH * 0.62, -shape.len * 0.47)
  }
  // 清晰的前格栅与贯穿式后灯，强化前后识别和量产赛车观感。
  box(root, VENT, shape.wid * 0.32, 0.11, 0.035, 0, y + shape.bodyH * 0.4, shape.len * 0.485)
  box(root, TAIL, shape.wid * 0.52, 0.045, 0.035, 0, y + shape.bodyH * 0.66, -shape.len * 0.485)
  const frontLip = box(root, GOLD, shape.wid * 0.72, 0.055, 0.18, 0, y + 0.12, shape.len * 0.43)
  frontLip.rotation.x = -0.12
  const bar = new THREE.Mesh(BOX, new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 2.4 }))
  bar.scale.set(shape.wid * 0.62, 0.045, 0.045)
  bar.position.set(0, y + 0.07, shape.len * 0.46)
  root.add(bar)

  buildSpoiler(root, custom.spoiler, shape)
  buildRoof(root, custom.roof, shape)

  const wheels = def.body === 'hover'
    ? (() => {
        const pods: THREE.Object3D[] = []
        for (const [x, z] of [[-shape.wid / 2, shape.len / 2 - 1], [shape.wid / 2, shape.len / 2 - 1], [-shape.wid / 2, -shape.len / 2 + 1], [shape.wid / 2, -shape.len / 2 + 1]]) {
          const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#2a2f42', roughness: 0.3, metalness: 0.9 }))
          pod.position.set(x, y - 0.06, z)
          root.add(pod)
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 18), new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 2.2 }))
          ring.rotation.x = Math.PI / 2
          ring.position.set(x, y - 0.16, z)
          root.add(ring)
          pods.push(pod)
        }
        return pods
      })()
    : buildWheels(root, shape, custom.rim, custom.neon)

  // 金色轮拱圈把战斗轮胎融合进跑车式翼子板。
  if (def.body !== 'hover') {
    const radius = shape.clearance * 0.92 * 1.12
    const z = shape.len / 2 - 0.85
    for (const side of [-1, 1]) for (const front of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 6, 24), GOLD)
      arch.rotation.y = Math.PI / 2
      arch.position.set(side * (shape.wid / 2 - 0.05), shape.clearance * 0.92, front * z)
      root.add(arch)
    }
    // 轮心与制动卡钳采用共享几何/材质，细节随车体宽度自然适配。
    for (const side of [-1, 1]) for (const front of [-1, 1]) {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.375, 12), RIM)
      hub.rotation.z = Math.PI / 2
      hub.position.set(side * (shape.wid / 2 - 0.05), shape.clearance * 0.92, front * z)
      root.add(hub)
      box(root, BRAKE, 0.07, 0.16, 0.11, side * (shape.wid / 2 - 0.05), shape.clearance * 0.92, front * z + 0.14)
    }
  }

  const { turret, muzzle } = buildWeapon(def, root, shape)
  const updateVfx = addCarVfx(root, def, shape)

  // 车底霓虹光晕
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(shape.len * 1.15, shape.wid * 2.1),
    new THREE.MeshBasicMaterial({ map: radialGlow(), color: neonColor, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  )
  glow.rotation.x = -Math.PI / 2
  glow.position.y = 0.05
  root.add(glow)

  // 技能光环（默认隐藏）
  const skillRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.9, 48),
    new THREE.MeshBasicMaterial({ color: neonColor, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  )
  skillRing.rotation.x = -Math.PI / 2
  skillRing.position.y = 0.08
  root.add(skillRing)

  // 车头贴花
  const decal = decalTexture(custom.decal)
  if (decal) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(shape.wid * 0.62, shape.len * 0.42), new THREE.MeshBasicMaterial({ map: decal, transparent: true, depthWrite: false }))
    plane.rotation.x = -Math.PI / 2
    plane.rotation.z = Math.PI
    plane.position.set(0, y + shape.bodyH + 0.02, shape.len * 0.24)
    root.add(plane)
  }

  if (!castShadow) root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = false })
  return { root, turret, muzzle, wheels, updateVfx, glow, skillRing, paint, radius: shape.wid * 0.62 }
}
