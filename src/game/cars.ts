import * as THREE from 'three'
import type { CarUpgrades, Customization } from '../engine/save'

export type Rarity = 'common' | 'rare' | 'legendary' | 'vip'
export type WeaponId = 'cannon' | 'laser' | 'plasma' | 'tesla' | 'missile' | 'grenade' | 'railgun' | 'void'
export type BodyId = 'sport' | 'muscle' | 'suv' | 'buggy' | 'hyper' | 'tank' | 'hover'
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
    base: { speed: 5, attack: 5, armor: 6 }, weapon: 'cannon', body: 'muscle', paint: '#ff5c78', skill: 'shield',
    tagline: '街区的老伙计。皮实、可靠，双联机炮从不卡壳。',
  },
  {
    id: 'gale', name: '疾风', code: 'GALE', rarity: 'common', price: 900,
    base: { speed: 8, attack: 4, armor: 3 }, weapon: 'laser', body: 'sport', paint: '#7ef9ff', skill: 'overdrive',
    tagline: '轻量车身配上脉冲激光，靠速度把猎物拖垮。',
  },
  {
    id: 'scorpio', name: '蝎尾', code: 'SCORPIO', rarity: 'rare', price: 3200,
    base: { speed: 6, attack: 7, armor: 5 }, weapon: 'plasma', body: 'buggy', paint: '#ffb020', skill: 'emp',
    tagline: '废土改装越野，等离子炮一发就能清空一小片虫群。',
  },
  {
    id: 'thunder', name: '雷暴', code: 'THUNDER', rarity: 'rare', price: 4800,
    base: { speed: 4, attack: 7, armor: 9 }, weapon: 'tesla', body: 'suv', paint: '#9d7bff', skill: 'shield',
    tagline: '移动堡垒。链式闪电会在怪物之间跳跃，重甲让它扛得住围攻。',
  },
  {
    id: 'phantom', name: '幻影', code: 'PHANTOM', rarity: 'legendary', price: 12000,
    base: { speed: 9, attack: 8, armor: 5 }, weapon: 'missile', body: 'hyper', paint: '#ff3df0', skill: 'overdrive',
    tagline: '传奇超跑，相位导弹自动追踪。你只需要负责漂移。',
  },
  {
    id: 'magma', name: '熔核', code: 'MAGMA', rarity: 'legendary', price: 16000,
    base: { speed: 5, attack: 9, armor: 8 }, weapon: 'grenade', body: 'tank', paint: '#ff7a1a', skill: 'repair',
    tagline: '移动熔炉。熔岩榴弹抛物线落点，爆炸范围内寸草不生。',
  },
  {
    id: 'aether', name: '天穹', code: 'AETHER', rarity: 'vip', price: 30000,
    base: { speed: 8, attack: 9, armor: 7 }, weapon: 'railgun', body: 'hover', paint: '#4dffd2', skill: 'shield',
    tagline: 'VIP 专属反重力战车。轨道炮贯穿一整列目标，护盾替你先扛一轮。', vipOnly: true,
  },
  {
    id: 'abyss', name: '深渊', code: 'ABYSS', rarity: 'vip', price: 45000,
    base: { speed: 9, attack: 10, armor: 6 }, weapon: 'void', body: 'hyper', paint: '#8a2bff', skill: 'emp',
    tagline: 'VIP 专属虚空猎手。虚空切割像雨点一样落下，电磁脉冲让虫群停摆。', vipOnly: true,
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
    maxSpeed: 10.5 + speed * 0.42,
    maxHp: Math.round(90 + (def.base.armor + (u.armor - 1) * 0.9) * 14),
    damageMul: 1 + (def.base.attack + (u.attack - 1) * 0.8) * 0.045,
    fireRateMul: 1 + (u.attack - 1) * 0.035,
    accel: 12 + speed * 0.55,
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
const TIRE = new THREE.MeshStandardMaterial({ color: '#14151d', roughness: 0.95 })
const HEAD = new THREE.MeshStandardMaterial({ color: '#eaf6ff', emissive: '#bfefff', emissiveIntensity: 3 })
const TAIL = new THREE.MeshStandardMaterial({ color: '#ff2d55', emissive: '#ff2d55', emissiveIntensity: 2.4 })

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
  sport: { len: 4.3, wid: 1.95, bodyH: 0.52, cabinH: 0.44, cabinLen: 1.5, cabinZ: -0.1, nose: 0.32, clearance: 0.34 },
  muscle: { len: 4.6, wid: 2.05, bodyH: 0.62, cabinH: 0.5, cabinLen: 1.6, cabinZ: -0.15, nose: 0.4, clearance: 0.38 },
  suv: { len: 4.6, wid: 2.1, bodyH: 0.85, cabinH: 0.6, cabinLen: 2.1, cabinZ: -0.2, nose: 0.45, clearance: 0.5 },
  buggy: { len: 4.1, wid: 2.0, bodyH: 0.6, cabinH: 0.5, cabinLen: 1.3, cabinZ: -0.2, nose: 0.35, clearance: 0.55 },
  hyper: { len: 4.5, wid: 2.0, bodyH: 0.46, cabinH: 0.4, cabinLen: 1.35, cabinZ: -0.05, nose: 0.24, clearance: 0.3 },
  tank: { len: 4.8, wid: 2.2, bodyH: 0.92, cabinH: 0.5, cabinLen: 1.6, cabinZ: -0.3, nose: 0.5, clearance: 0.46 },
  hover: { len: 4.4, wid: 2.0, bodyH: 0.5, cabinH: 0.42, cabinLen: 1.45, cabinZ: -0.05, nose: 0.22, clearance: 0.42 },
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
  glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  skillRing: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  paint: THREE.MeshStandardMaterial
  radius: number
}

/** 车顶炮塔与专属武器外观。 */
function buildWeapon(def: CarDef, parent: THREE.Group, shape: BodyShape): { turret: THREE.Group; muzzle: THREE.Object3D } {
  const turret = new THREE.Group()
  turret.position.set(0, shape.bodyH + shape.cabinH + 0.24, shape.cabinZ - 0.1)
  parent.add(turret)
  const baseMat = new THREE.MeshStandardMaterial({ color: '#2a2f42', roughness: 0.4, metalness: 0.85 })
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
        : new THREE.MeshStandardMaterial({ color: '#aeb7cc', roughness: 0.25, metalness: 1 })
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
  const paint = new THREE.MeshStandardMaterial({ color: custom.paint, roughness: 0.32, metalness: 0.65 })
  const y = shape.clearance
  const neonColor = new THREE.Color(custom.neon)

  // 主体、底盘与前后包围
  box(root, paint, shape.wid, shape.bodyH, shape.len, 0, y + shape.bodyH / 2, 0)
  box(root, DARK, shape.wid * 1.01, 0.16, shape.len * 0.98, 0, y - 0.02, 0)
  box(root, DARK, shape.wid * 0.96, 0.12, 0.42, 0, y + 0.04, shape.len / 2 - 0.05)
  box(root, DARK, shape.wid * 0.96, 0.2, 0.36, 0, y + 0.06, -shape.len / 2 + 0.06)
  // 引擎盖与前脸楔形
  box(root, paint, shape.wid * 0.92, shape.nose * 0.5, shape.len * 0.26, 0, y + shape.bodyH - shape.nose * 0.18, shape.len * 0.3)
  // 座舱
  const cabin = box(root, GLASS, shape.wid * 0.72, shape.cabinH, shape.cabinLen, 0, y + shape.bodyH + shape.cabinH / 2 - 0.02, shape.cabinZ)
  cabin.scale.x = shape.wid * 0.72
  box(root, paint, shape.wid * 0.76, 0.1, shape.cabinLen * 0.92, 0, y + shape.bodyH + shape.cabinH - 0.02, shape.cabinZ)
  // 侧裙
  for (const x of [-shape.wid / 2, shape.wid / 2]) {
    box(root, DARK, 0.1, 0.12, shape.len * 0.6, x, y + 0.02, 0)
    const strip = new THREE.Mesh(BOX, new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 2 }))
    strip.scale.set(0.04, 0.035, shape.len * 0.55)
    strip.position.set(x, y - 0.02, 0)
    root.add(strip)
  }
  // 灯组
  for (const x of [-shape.wid * 0.32, shape.wid * 0.32]) {
    box(root, HEAD, 0.34, 0.1, 0.08, x, y + shape.bodyH - 0.1, shape.len / 2 - 0.02)
    box(root, TAIL, 0.4, 0.09, 0.06, x, y + shape.bodyH - 0.08, -shape.len / 2 + 0.01)
  }
  // 保险杠霓虹条
  const bar = new THREE.Mesh(BOX, new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 2.4 }))
  bar.scale.set(shape.wid * 0.7, 0.05, 0.06)
  bar.position.set(0, y + 0.08, shape.len / 2 + 0.02)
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

  const { turret, muzzle } = buildWeapon(def, root, shape)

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
  return { root, turret, muzzle, wheels, glow, skillRing, paint, radius: shape.wid * 0.62 }
}
