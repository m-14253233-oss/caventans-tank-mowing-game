import * as THREE from 'three'
import { MONSTERS, type MonsterKind } from './levels'

const BOX = new THREE.BoxGeometry(1, 1, 1)
const MOTION_DOT = new THREE.SphereGeometry(0.055, 6, 5)
const MOTION_MATERIALS: Record<MonsterKind, THREE.MeshBasicMaterial> = {
  'helmet-mushroom': new THREE.MeshBasicMaterial({ color: '#d9ff62', transparent: true, opacity: 0.82, depthWrite: false }),
  'worker-purple': new THREE.MeshBasicMaterial({ color: '#df9cff', transparent: true, opacity: 0.72, depthWrite: false }),
  'yellow-dudu': new THREE.MeshBasicMaterial({ color: '#ffe26b', transparent: true, opacity: 0.8, depthWrite: false }),
  'blue-spiral': new THREE.MeshBasicMaterial({ color: '#62efff', transparent: true, opacity: 0.86, depthWrite: false }),
  'red-spike': new THREE.MeshBasicMaterial({ color: '#ff7541', transparent: true, opacity: 0.84, depthWrite: false }),
  'micro-overlord': new THREE.MeshBasicMaterial({ color: '#d894ff', transparent: true, opacity: 0.84, depthWrite: false }),
}
const MOTE_CENTERS: Record<MonsterKind, [number, number, number]> = {
  'helmet-mushroom': [0, 0.78, 0], 'worker-purple': [0, 1.05, 0], 'yellow-dudu': [0, 1.2, 0],
  'blue-spiral': [0, 1.65, 0], 'red-spike': [0, 0.95, 0], 'micro-overlord': [0, 3.2, 0],
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  parent.add(m)
  return m
}

function part(parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(BOX, mat)
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  m.castShadow = true
  parent.add(m)
  return m
}

/** 每个怪物头顶的血条：一张小画布贴图，按血量比例缩放。 */
class HealthBar {
  readonly sprite: THREE.Sprite
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly texture: THREE.CanvasTexture
  private last = -1

  constructor(width: number) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = 128
    this.canvas.height = 20
    this.ctx = this.canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, depthTest: false, depthWrite: false, transparent: true }))
    this.sprite.scale.set(width, width * 0.16, 1)
    this.sprite.renderOrder = 5
  }

  set(frac: number): void {
    const value = Math.max(0, Math.min(1, frac))
    if (Math.abs(value - this.last) < 0.005) return
    this.last = value
    const g = this.ctx
    g.clearRect(0, 0, 128, 20)
    g.fillStyle = 'rgba(8,6,18,0.85)'
    g.fillRect(0, 4, 128, 12)
    g.strokeStyle = 'rgba(255,255,255,0.55)'
    g.lineWidth = 2
    g.strokeRect(1, 5, 126, 10)
    const grad = g.createLinearGradient(0, 0, 128, 0)
    grad.addColorStop(0, value > 0.5 ? '#ff3d6e' : value > 0.25 ? '#ffb020' : '#ff3d3d')
    grad.addColorStop(1, '#ffd35c')
    g.fillStyle = grad
    g.fillRect(3, 7, 122 * value, 6)
    this.texture.needsUpdate = true
  }
}

/** 一个怪物的可视对象：程序化低多边形模型、受击闪白与血条。 */
export class MonsterView {
  readonly root = new THREE.Group()
  readonly body = new THREE.Group()
  private readonly bar: HealthBar
  private readonly materials: THREE.MeshStandardMaterial[] = []
  private readonly motes: THREE.Mesh[] = []
  private flash = 0
  private phase = Math.random() * Math.PI * 2
  readonly kind: MonsterKind

  constructor(kind: MonsterKind, model?: THREE.Object3D) {
    this.kind = kind
    const def = MONSTERS[kind]
    this.root.add(this.body)
    if (model) {
      const holder = new THREE.Group()
      holder.add(model)
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = def.height / Math.max(0.001, size.y)
      model.scale.setScalar(scale)
      box.setFromObject(model)
      model.position.y -= box.min.y
      this.body.add(holder)
      model.traverse(o => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          m.castShadow = true
          const mat = m.material as THREE.MeshStandardMaterial
          if (mat?.isMeshStandardMaterial) this.materials.push(mat)
        }
      })
    } else {
      this.build(kind)
    }
    this.createMotes(kind)
    this.bar = new HealthBar(kind === 'micro-overlord' ? 5 : kind === 'yellow-dudu' ? 2.2 : 1.4)
    this.bar.sprite.position.y = def.height + 0.55
    this.root.add(this.bar.sprite)
    this.bar.set(1)
  }

  /** A tiny fixed pool: particles live in body-local space and are only repositioned. */
  private createMotes(kind: MonsterKind): void {
    const count = kind === 'micro-overlord' ? 3 : 2
    const material = MOTION_MATERIALS[kind]
    for (let i = 0; i < count; i += 1) {
      const mote = new THREE.Mesh(MOTION_DOT, material)
      mote.frustumCulled = false
      mote.renderOrder = 2
      mote.visible = false
      this.body.add(mote)
      this.motes.push(mote)
    }
  }

  private build(kind: MonsterKind): void {
    const def = MONSTERS[kind]
    const solid = (color: string, roughness = 0.58, metalness = 0) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness, metalness })
      this.materials.push(m)
      return m
    }
    const glow = (color: string, intensity = 2) => {
      const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 })
      this.materials.push(m)
      return m
    }
    const stem = solid('#54aa56', 0.78)
    const cap = solid('#3d9b53', 0.45)
    const metal = solid('#4a5361', 0.34, 0.78)
    const dark = solid('#242138', 0.5, 0.25)
    const white = solid('#fff1d4', 0.35)
    const ink = solid('#302442', 0.55)
    const eye = glow(def.color, 2.5)
    const pink = glow('#ff7194', 0.8)
    const gold = solid('#ffc842', 0.3, 0.7)

    if (kind === 'helmet-mushroom') {
      const trunk = mesh(new THREE.SphereGeometry(0.58, 10, 8), stem, this.body)
      trunk.scale.set(0.92, 0.78, 0.9)
      trunk.position.y = 0.58
      const capTop = mesh(new THREE.SphereGeometry(0.68, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), cap, this.body)
      capTop.scale.set(1.1, 0.7, 1)
      capTop.position.y = 0.93
      const brim = mesh(new THREE.CylinderGeometry(0.69, 0.72, 0.13, 12), metal, this.body)
      brim.position.y = 1.05
      const helmet = mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, this.body)
      helmet.scale.set(1, 0.72, 0.82)
      helmet.position.set(0, 1.32, 0.02)
      const lamp = mesh(new THREE.SphereGeometry(0.12, 8, 6), eye, this.body)
      lamp.position.set(0, 1.38, 0.52)
      for (const x of [-0.2, 0.2]) {
        const e = mesh(new THREE.SphereGeometry(0.075, 8, 6), white, this.body)
        e.position.set(x, 0.68, 0.49)
        const pupil = mesh(new THREE.SphereGeometry(0.035, 6, 5), ink, this.body)
        pupil.position.set(x, 0.68, 0.555)
      }
      const smile = mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 10, Math.PI), ink, this.body)
      smile.position.set(0, 0.5, 0.53)
      for (const x of [-0.52, 0.52]) {
        const foot = mesh(new THREE.SphereGeometry(0.2, 7, 6), dark, this.body)
        foot.scale.set(1, 0.58, 1.3)
        foot.position.set(x, 0.13, 0.05)
      }
    } else if (kind === 'worker-purple') {
      const orb = mesh(new THREE.SphereGeometry(0.72, 12, 10), solid('#9253cc', 0.38), this.body)
      orb.scale.set(0.92, 1, 0.82)
      orb.position.y = 1.02
      const collar = part(this.body, white, 0.42, 0.16, 0.12, 0, 1.54, 0.53)
      collar.rotation.x = -0.3
      const tie = mesh(new THREE.ConeGeometry(0.12, 0.54, 4), solid('#ff566f', 0.35), this.body)
      tie.position.set(0, 1.22, 0.62)
      tie.rotation.x = -Math.PI / 2
      const knot = mesh(new THREE.SphereGeometry(0.09, 7, 6), pink, this.body)
      knot.position.set(0, 1.48, 0.59)
      const caseBody = part(this.body, ink, 0.55, 0.45, 0.32, 0.52, 0.58, 0.13)
      caseBody.rotation.z = -0.12
      part(this.body, gold, 0.28, 0.07, 0.35, 0.52, 0.82, 0.15)
      part(this.body, gold, 0.19, 0.1, 0.05, 0.52, 0.58, 0.31)
      const strap = mesh(new THREE.TorusGeometry(0.55, 0.045, 5, 12, Math.PI), ink, this.body)
      strap.rotation.z = Math.PI / 2
      strap.position.set(0.1, 1.02, -0.02)
      for (const x of [-0.2, 0.2]) {
        const e = mesh(new THREE.SphereGeometry(0.08, 8, 6), white, this.body)
        e.position.set(x, 1.12, 0.64)
        const p = mesh(new THREE.SphereGeometry(0.035, 6, 5), ink, this.body)
        p.position.set(x, 1.12, 0.71)
      }
      // Floating, glowing spit-orbs telegraph this character's ranged attack.
      for (const x of [-0.48, 0.48]) {
        const bead = mesh(new THREE.SphereGeometry(0.11, 8, 6), eye, this.body)
        bead.position.set(x, 1.85, 0.08)
      }
    } else if (kind === 'yellow-dudu') {
      const body = mesh(new THREE.SphereGeometry(0.93, 12, 10), solid('#ffd232', 0.34), this.body)
      body.scale.set(1.08, 0.88, 0.92)
      body.position.y = 1.0
      for (const x of [-0.45, 0.45]) {
        const horn = mesh(new THREE.ConeGeometry(0.16, 0.34, 6), gold, this.body)
        horn.position.set(x, 1.82, 0)
        horn.rotation.z = x < 0 ? 0.35 : -0.35
        const cheek = mesh(new THREE.SphereGeometry(0.13, 8, 6), pink, this.body)
        cheek.position.set(x * 1.2, 0.98, 0.75)
        const e = mesh(new THREE.SphereGeometry(0.09, 8, 6), ink, this.body)
        e.position.set(x * 0.48, 1.18, 0.84)
      }
      const belly = mesh(new THREE.SphereGeometry(0.48, 10, 8), solid('#fff08a', 0.42), this.body)
      belly.scale.set(1.1, 0.8, 0.35)
      belly.position.set(0, 0.8, 0.76)
      for (const x of [-0.52, 0.52]) {
        const arm = mesh(new THREE.SphereGeometry(0.28, 8, 6), gold, this.body)
        arm.scale.set(1, 0.75, 0.8)
        arm.position.set(x, 0.8, 0.2)
        const foot = mesh(new THREE.SphereGeometry(0.31, 8, 6), solid('#e9a82c', 0.5), this.body)
        foot.scale.set(1.2, 0.55, 1.2)
        foot.position.set(x * 0.72, 0.16, 0.04)
      }
      const smile = mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI), ink, this.body)
      smile.position.set(0, 0.97, 0.91)
    } else if (kind === 'blue-spiral') {
      const core = mesh(new THREE.SphereGeometry(0.38, 10, 8), eye, this.body)
      core.position.y = 1.62
      const ring = mesh(new THREE.TorusGeometry(0.58, 0.13, 8, 24), solid('#2999ed', 0.28, 0.2), this.body)
      ring.position.y = 1.62
      ring.rotation.x = Math.PI / 2
      const spiral = mesh(new THREE.TorusGeometry(0.34, 0.075, 6, 20, Math.PI * 1.65), white, this.body)
      spiral.position.set(0, 1.62, 0.11)
      spiral.rotation.x = Math.PI / 2
      for (let i = 0; i < 4; i += 1) {
        const a = i * Math.PI / 2
        const x = Math.cos(a), z = Math.sin(a)
        const blade = mesh(new THREE.ConeGeometry(0.17, 0.62, 5), solid('#56dcff', 0.3, 0.35), this.body)
        blade.position.set(x * 0.78, 1.62, z * 0.78)
        blade.rotation.z = x * 0.9
        blade.rotation.x = -z * 0.9
        const pod = mesh(new THREE.SphereGeometry(0.12, 7, 6), gold, this.body)
        pod.position.set(x * 0.9, 1.62, z * 0.9)
      }
      for (let i = 0; i < 3; i += 1) {
        const wisp = mesh(new THREE.ConeGeometry(0.09, 0.42, 5), eye, this.body)
        wisp.position.set(0, 0.9 - i * 0.22, -0.35)
        wisp.rotation.x = Math.PI
      }
    } else if (kind === 'red-spike') {
      const torso = mesh(new THREE.SphereGeometry(0.62, 10, 8), solid('#df342b', 0.42), this.body)
      torso.scale.set(0.94, 0.82, 1.12)
      torso.position.y = 0.68
      const mane = mesh(new THREE.SphereGeometry(0.75, 10, 8), solid('#f76532', 0.36), this.body)
      mane.scale.set(1.15, 0.96, 1.18)
      mane.position.y = 0.75
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2
        const y = 0.45 + (i % 3) * 0.28
        const spike = mesh(new THREE.ConeGeometry(0.13, 0.48 + (i % 2) * 0.14, 5), i % 2 ? gold : eye, this.body)
        spike.position.set(Math.cos(a) * 0.7, y, Math.sin(a) * 0.7)
        spike.rotation.z = Math.cos(a) * 0.9
        spike.rotation.x = Math.sin(a) * 0.9
      }
      const blaze = mesh(new THREE.ConeGeometry(0.25, 0.58, 5), gold, this.body)
      blaze.position.set(0, 1.4, -0.2)
      for (const x of [-0.2, 0.2]) {
        const e = mesh(new THREE.SphereGeometry(0.085, 8, 6), white, this.body)
        e.position.set(x, 0.83, 0.62)
        const brow = part(this.body, ink, 0.24, 0.075, 0.1, x, 0.98, 0.66)
        brow.rotation.z = x < 0 ? -0.35 : 0.35
      }
      for (const x of [-0.34, 0.34]) {
        const foot = mesh(new THREE.SphereGeometry(0.2, 7, 6), dark, this.body)
        foot.scale.set(1, 0.55, 1.35)
        foot.position.set(x, 0.14, 0.12)
      }
    } else {
      // Micro-overlord fallback: imposing crowned violet monarch, with a compact royal robe.
      const robe = mesh(new THREE.SphereGeometry(1.35, 12, 10), solid('#542c87', 0.4, 0.18), this.body)
      robe.scale.set(1.15, 1.05, 0.95)
      robe.position.y = 2.05
      const chest = mesh(new THREE.SphereGeometry(0.78, 12, 10), solid('#9a57d3', 0.35), this.body)
      chest.scale.set(1, 0.9, 0.62)
      chest.position.set(0, 2.55, 0.83)
      const face = mesh(new THREE.SphereGeometry(0.74, 12, 10), solid('#c78bff', 0.4), this.body)
      face.position.set(0, 3.55, 0.35)
      for (const x of [-0.27, 0.27]) {
        const e = mesh(new THREE.SphereGeometry(0.12, 8, 6), eye, this.body)
        e.position.set(x, 3.62, 0.98)
        const pupil = mesh(new THREE.SphereGeometry(0.045, 6, 5), white, this.body)
        pupil.position.set(x, 3.62, 1.08)
      }
      const crown = mesh(new THREE.CylinderGeometry(0.67, 0.82, 0.42, 8), gold, this.body)
      crown.position.set(0, 4.28, 0.3)
      for (let i = 0; i < 5; i += 1) {
        const spike = mesh(new THREE.ConeGeometry(0.14, 0.48, 4), gold, this.body)
        const x = (i - 2) * 0.29
        spike.position.set(x, 4.69 - Math.abs(i - 2) * 0.1, 0.3)
        const gem = mesh(new THREE.SphereGeometry(0.085, 7, 6), eye, this.body)
        gem.position.set(x, 4.39, 0.72)
      }
      const jewel = mesh(new THREE.OctahedronGeometry(0.3, 0), eye, this.body)
      jewel.position.set(0, 2.8, 1.12)
      for (const x of [-1.12, 1.12]) {
        const arm = mesh(new THREE.SphereGeometry(0.5, 9, 7), solid('#7545a7', 0.4), this.body)
        arm.position.set(x, 2.45, 0.18)
        const cuff = mesh(new THREE.TorusGeometry(0.31, 0.09, 6, 10), gold, this.body)
        cuff.position.set(x * 1.18, 2.08, 0.22)
        const hand = mesh(new THREE.SphereGeometry(0.27, 8, 6), solid('#c78bff'), this.body)
        hand.position.set(x * 1.22, 1.78, 0.24)
      }
      for (const x of [-0.62, 0.62]) {
        const boot = part(this.body, dark, 0.65, 0.42, 0.9, x, 0.3, 0.05)
        boot.rotation.z = x < 0 ? -0.12 : 0.12
      }
      const mantle = mesh(new THREE.ConeGeometry(1.35, 1.45, 8), solid('#351e5a', 0.54), this.body)
      mantle.position.set(0, 1.9, -0.7)
      mantle.rotation.x = Math.PI
    }
    this.root.scale.setScalar(def.scale)
  }

  setHealth(frac: number): void {
    this.bar.set(frac)
  }

  hit(): void {
    this.flash = 0.12
  }

  /** 动画与朝向。`heading` 是模型正面朝向（+Z）。 */
  update(dt: number, x: number, z: number, heading: number, bob: number): void {
    this.root.position.set(x, 0, z)
    this.root.rotation.y = heading
    const hovering = this.kind === 'blue-spiral'
    const boss = this.kind === 'micro-overlord'
    const quick = this.kind === 'red-spike'
    this.phase += dt * (hovering ? 3.4 : quick ? 9 : boss ? 3.5 : 6)
    if (hovering) this.body.position.y = Math.sin(this.phase) * 0.18 + 0.2
    else this.body.position.y = Math.abs(Math.sin(this.phase)) * (quick ? 0.13 : 0.08) * (boss ? 0.45 : 1)
    if (hovering) this.body.rotation.y = Math.sin(this.phase * 0.65) * 0.12
    if (boss) this.body.rotation.z = Math.sin(this.phase * 0.35) * 0.025
    if (this.kind === 'worker-purple') this.body.rotation.z = Math.sin(this.phase * 0.8) * 0.045
    this.body.rotation.x = Math.min(0.12, bob * 0.02)
    // Staggered low-rate loops; body-local coordinates keep effects glued to the model.
    const rate = hovering ? 0.42 : boss ? 0.32 : quick ? 0.38 : 0.28
    const [cx, cy, cz] = MOTE_CENTERS[this.kind]
    for (let i = 0; i < this.motes.length; i += 1) {
      const mote = this.motes[i]
      const age = (this.phase * rate + i / this.motes.length) % 1
      const angle = i * (Math.PI * 2 / this.motes.length) + this.phase * (hovering ? 2.3 : 1.7)
      const radius = boss ? 1.65 : this.kind === 'yellow-dudu' ? 0.92 : hovering ? 0.78 : 0.55
      const pulse = Math.sin(age * Math.PI)
      mote.visible = pulse > 0.12
      const rise = hovering ? 0.42 : boss ? 0.7 : 0.62
      mote.position.set(cx + Math.cos(angle) * radius, cy + age * rise, cz + Math.sin(angle) * radius)
      const size = 0.35 + pulse * (boss ? 1.05 : 0.75)
      mote.scale.setScalar(size)
    }
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt)
      const on = this.flash > 0
      for (const m of this.materials) {
        if (!m.userData.baseEmissive) m.userData.baseEmissive = m.emissive.getHex()
        if (on) m.emissive.setHex(0xffffff)
        else m.emissive.setHex(m.userData.baseEmissive as number)
      }
    }
  }
}

/** 尝试加载 Boss 的 GLB 模型；失败时返回 null，由程序化模型兜底。 */
export async function loadBossModel(url: string): Promise<THREE.Object3D | null> {
  if (!url) return null
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
    const gltf = await new GLTFLoader().loadAsync(url)
    const scene = gltf.scene
    scene.traverse(o => {
      const m = o as THREE.Mesh
      if (m.isMesh) {
        m.castShadow = true
        m.receiveShadow = false
      }
    })
    return scene
  } catch (error) {
    console.warn('Boss 模型加载失败，使用程序化模型', error)
    return null
  }
}

/** 把 GLB 场景安全复制给多个 Boss（静态模型，直接 clone 即可）。 */
export function cloneModel(source: THREE.Object3D): THREE.Object3D {
  return source.clone(true)
}
