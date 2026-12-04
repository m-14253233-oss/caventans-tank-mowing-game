import * as THREE from 'three'
import { MONSTERS, type MonsterKind } from './levels'

const CYL = new THREE.CylinderGeometry(1, 1, 1, 8)
const BOX = new THREE.BoxGeometry(1, 1, 1)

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
    this.bar = new HealthBar(kind === 'boss' ? 5 : kind === 'brute' ? 2.2 : 1.4)
    this.bar.sprite.position.y = def.height + 0.55
    this.root.add(this.bar.sprite)
    this.bar.set(1)
  }

  private build(kind: MonsterKind): void {
    const def = MONSTERS[kind]
    const glow = (color: string, intensity = 2) => {
      const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 })
      this.materials.push(m)
      return m
    }
    const shell = new THREE.MeshStandardMaterial({ color: '#2c2438', roughness: 0.75, metalness: 0.25 })
    const flesh = new THREE.MeshStandardMaterial({ color: '#4a2440', roughness: 0.8 })
    this.materials.push(shell, flesh)
    const eye = glow(def.color, 3)

    if (kind === 'crawler') {
      const torso = mesh(new THREE.IcosahedronGeometry(0.62, 0), flesh, this.body)
      torso.scale.set(1, 0.7, 1.35)
      torso.position.y = 0.75
      const head = mesh(new THREE.ConeGeometry(0.32, 0.7, 6), shell, this.body)
      head.rotation.x = Math.PI / 2
      head.position.set(0, 0.72, 0.85)
      for (const x of [-0.16, 0.16]) {
        const e = mesh(new THREE.SphereGeometry(0.08, 8, 6), eye, this.body)
        e.position.set(x, 0.84, 1.02)
      }
      for (let i = 0; i < 3; i += 1) {
        for (const side of [-1, 1]) {
          const leg = mesh(CYL, shell, this.body)
          leg.scale.set(0.06, 1.1, 0.06)
          leg.position.set(side * 0.55, 0.55, 0.35 - i * 0.4)
          leg.rotation.z = side * 0.7
          leg.rotation.x = 0.3 - i * 0.25
        }
      }
      const spike = mesh(new THREE.ConeGeometry(0.1, 0.5, 5), eye, this.body)
      spike.position.set(0, 1.2, -0.2)
    } else if (kind === 'spitter') {
      const sac = mesh(new THREE.SphereGeometry(0.8, 12, 10), new THREE.MeshStandardMaterial({ color: '#3d5a2a', roughness: 0.5, emissive: '#1a2a10', emissiveIntensity: 0.8 }), this.body)
      sac.scale.set(1, 1.1, 1)
      sac.position.y = 1.05
      const mouth = mesh(new THREE.SphereGeometry(0.26, 10, 8), eye, this.body)
      mouth.position.set(0, 0.95, 0.68)
      for (let i = 0; i < 5; i += 1) {
        const t = mesh(CYL, flesh, this.body)
        t.scale.set(0.07, 1.1, 0.07)
        t.position.set(Math.cos((i / 5) * Math.PI * 2) * 0.4, 0.45, Math.sin((i / 5) * Math.PI * 2) * 0.4)
        t.rotation.z = Math.cos((i / 5) * Math.PI * 2) * 0.5
        t.rotation.x = Math.sin((i / 5) * Math.PI * 2) * 0.5
      }
    } else if (kind === 'brute') {
      const torso = part(this.body, shell, 1.8, 1.5, 1.5, 0, 1.7, 0)
      torso.castShadow = true
      const plate = part(this.body, shell, 2.2, 0.5, 1.8, 0, 2.35, 0)
      plate.rotation.x = 0.05
      for (const side of [-1, 1]) {
        part(this.body, flesh, 0.7, 1.6, 0.7, side * 1.3, 1.7, 0.1)
        part(this.body, shell, 0.9, 0.6, 0.9, side * 1.35, 2.55, 0.1)
      }
      const head = part(this.body, shell, 0.7, 0.55, 0.6, 0, 2.85, 0.5)
      head.castShadow = true
      const core = mesh(new THREE.SphereGeometry(0.26, 10, 8), eye, this.body)
      core.position.set(0, 1.9, 0.78)
      for (const side of [-1, 1]) {
        const fist = mesh(new THREE.DodecahedronGeometry(0.42, 0), flesh, this.body)
        fist.position.set(side * 1.35, 0.95, 0.25)
      }
      for (const side of [-1, 1]) part(this.body, shell, 0.6, 1.1, 0.7, side * 0.55, 0.55, 0)
    } else if (kind === 'drone') {
      const ring = mesh(new THREE.TorusGeometry(0.62, 0.1, 6, 18), shell, this.body)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 2.1
      const core = mesh(new THREE.SphereGeometry(0.32, 10, 8), eye, this.body)
      core.position.y = 2.1
      for (let i = 0; i < 3; i += 1) {
        const fin = part(this.body, shell, 0.12, 0.12, 0.9, 0, 2.1, 0)
        fin.rotation.y = (i / 3) * Math.PI * 2
      }
      const gun = mesh(CYL, shell, this.body)
      gun.scale.set(0.09, 0.5, 0.09)
      gun.rotation.x = Math.PI / 2
      gun.position.set(0, 1.95, 0.45)
    } else {
      // 程序化 Boss：四足机甲（GLB 不可用时的后备）
      part(this.body, shell, 3.4, 1.5, 3.0, 0, 3.1, 0)
      const dome = mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), shell, this.body)
      dome.position.y = 3.8
      const core = mesh(new THREE.SphereGeometry(0.62, 14, 12), eye, this.body)
      core.position.set(0, 3.05, 1.45)
      for (const side of [-1, 1]) {
        const cannon = mesh(CYL, shell, this.body)
        cannon.scale.set(0.26, 2.4, 0.26)
        cannon.rotation.x = Math.PI / 2
        cannon.position.set(side * 1.5, 4.0, 1.4)
        const tip = mesh(CYL, eye, this.body)
        tip.scale.set(0.3, 0.16, 0.3)
        tip.rotation.x = Math.PI / 2
        tip.position.set(side * 1.5, 4.0, 2.62)
      }
      for (const [x, z] of [[-1.5, 1.1], [1.5, 1.1], [-1.5, -1.1], [1.5, -1.1]]) {
        part(this.body, shell, 0.6, 2.2, 0.6, x, 1.6, z)
        part(this.body, flesh, 1.0, 0.5, 1.2, x, 0.4, z)
      }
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
    this.phase += dt * (this.kind === 'drone' ? 3 : 6)
    if (this.kind === 'drone') this.body.position.y = Math.sin(this.phase) * 0.18 + 0.2
    else this.body.position.y = Math.abs(Math.sin(this.phase)) * 0.08 * (this.kind === 'boss' ? 0.4 : 1)
    if (this.kind === 'boss') this.body.rotation.z = Math.sin(this.phase * 0.35) * 0.02
    this.body.rotation.x = Math.min(0.12, bob * 0.02)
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
