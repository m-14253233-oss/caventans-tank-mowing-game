import * as THREE from 'three'
import type { Customization } from '../engine/save'
import { buildCar, radialGlow, type CarDef, type CarModel } from './cars'

/** 未来科技车库：霓虹灯带、全息展台、旋转展台与粒子。 */
export class Garage {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120)
  private readonly platform = new THREE.Group()
  private readonly carHolder = new THREE.Group()
  private car: CarModel | null = null
  private time = 0
  private orbitYaw = 0
  private orbitPitch = 0
  private targetYaw = 0
  private targetPitch = 0
  private autoSpin = true
  private cameraRadius = 8.6
  private readonly rings: THREE.Mesh[] = []
  private readonly dust: THREE.Points

  constructor(shadowMapSize: number) {
    this.scene.background = new THREE.Color('#070512')
    this.scene.fog = new THREE.Fog('#070512', 18, 48)
    this.scene.add(new THREE.HemisphereLight('#8a7dff', '#120a24', 1.1))
    this.scene.environmentIntensity = 0.6
    const key = new THREE.DirectionalLight('#ffffff', 2.6)
    key.position.set(6, 10, 8)
    key.castShadow = true
    key.shadow.mapSize.set(shadowMapSize, shadowMapSize)
    const cam = key.shadow.camera
    cam.left = cam.bottom = -9
    cam.right = cam.top = 9
    this.scene.add(key)
    const pink = new THREE.PointLight('#ff3df0', 40, 22)
    pink.position.set(-6, 3.5, -5)
    const cyan = new THREE.PointLight('#4dffd2', 40, 22)
    cyan.position.set(7, 3, 4)
    this.scene.add(pink, cyan)

    this.scene.add(this.platform)
    this.buildRoom()
    this.scene.add(this.carHolder)
    this.dust = this.makeDust()
    this.scene.add(this.dust)
    this.camera.position.set(0, 3.2, 9)
  }

  private buildRoom(): void {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: '#121022', roughness: 0.32, metalness: 0.65 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.scene.add(floor)
    const grid = new THREE.GridHelper(30, 30, '#4dffd2', '#2a2050')
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = 0.25
    grid.position.y = 0.01
    this.scene.add(grid)

    // 展台
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.5, 48), new THREE.MeshStandardMaterial({ color: '#1a1630', roughness: 0.4, metalness: 0.8 }))
    base.position.y = 0.25
    base.receiveShadow = true
    base.castShadow = true
    this.scene.add(base)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.07, 8, 64), new THREE.MeshStandardMaterial({ color: '#4dffd2', emissive: '#4dffd2', emissiveIntensity: 2.4 }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.52
    this.scene.add(rim)
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.04, 8, 64), new THREE.MeshStandardMaterial({ color: '#ff3df0', emissive: '#ff3df0', emissiveIntensity: 2 }))
    rim2.rotation.x = Math.PI / 2
    rim2.position.y = 0.53
    this.scene.add(rim2)

    // 背景墙与灯带
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 10, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#0d0a1c', roughness: 0.9, metalness: 0.1, side: THREE.BackSide }))
    wall.position.y = 5
    this.scene.add(wall)
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7, 0.14), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ff3df0' : '#4dffd2', emissive: i % 2 ? '#ff3df0' : '#4dffd2', emissiveIntensity: 1.6 }))
      bar.position.set(Math.cos(angle) * 13.5, 4.2, Math.sin(angle) * 13.5)
      bar.lookAt(0, 4.2, 0)
      this.scene.add(bar)
    }

    // 全息环
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.1 + i * 0.55, 0.035, 6, 72),
        new THREE.MeshBasicMaterial({ color: i === 1 ? '#ff3df0' : '#4dffd2', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      )
      ring.rotation.x = Math.PI / 2
      ring.position.y = 1.2 + i * 0.9
      this.rings.push(ring)
      this.scene.add(ring)
    }

    // 背景工具架与油桶剪影
    const dark = new THREE.MeshStandardMaterial({ color: '#1c1834', roughness: 0.7, metalness: 0.4 })
    for (const [x, z, w, h] of [[-9, -7, 4, 2.6], [8.5, -8, 3, 2], [-11, 2, 2.5, 3.2]]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), dark)
      crate.position.set(x, h / 2, z)
      crate.castShadow = true
      crate.receiveShadow = true
      this.scene.add(crate)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: '#ffd35c' }))
      stripe.position.set(x, h * 0.7, z + 1.02)
      this.scene.add(stripe)
    }
  }

  private makeDust(): THREE.Points {
    const count = 220
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const r = 2 + Math.random() * 12
      const a = Math.random() * Math.PI * 2
      positions.set([Math.cos(a) * r, 0.5 + Math.random() * 7, Math.sin(a) * r], i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#9fd8ff', size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }))
  }

  setCar(def: CarDef, custom: Customization): void {
    if (this.car) {
      this.carHolder.remove(this.car.root)
      this.car.root.traverse(o => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry?.dispose()
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          ;(mat as THREE.MeshStandardMaterial).map?.dispose()
          mat.dispose()
        }
      })
    }
    this.car = buildCar(def, custom)
    this.car.root.position.y = 0.55
    this.car.turret.rotation.y = 0
    this.carHolder.add(this.car.root)
    this.carHolder.position.set(0, 0, 0)
  }

  /** 鼠标/手指拖动旋转展台。 */
  orbit(dx: number, dy: number): void {
    this.autoSpin = false
    this.targetYaw -= dx * 0.008
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.004, -0.35, 0.35)
  }

  /** delta > 0 拉远，delta < 0 拉近；范围限制避免穿过模型或退得过远。 */
  zoom(delta: number): void {
    if (!Number.isFinite(delta) || delta === 0) return
    this.autoSpin = false
    this.cameraRadius = THREE.MathUtils.clamp(this.cameraRadius * Math.exp(delta * 0.0012), 5.2, 14)
  }

  setAutoSpin(on: boolean): void {
    this.autoSpin = on
  }

  applyQuality(): void {
    // 车库灯光固定，画质切换由渲染器统一处理。
  }

  update(dt: number): void {
    this.time += dt
    if (this.autoSpin) this.targetYaw += dt * 0.16
    this.orbitYaw += (this.targetYaw - this.orbitYaw) * Math.min(1, dt * 6)
    this.orbitPitch += (this.targetPitch - this.orbitPitch) * Math.min(1, dt * 6)
    const radius = this.cameraRadius
    const zoomScale = radius / 8.6
    this.camera.position.set(Math.sin(this.orbitYaw) * radius, (3.1 + this.orbitPitch * 4 + Math.sin(this.time * 0.4) * 0.12) * zoomScale, Math.cos(this.orbitYaw) * radius)
    this.camera.lookAt(0, 1.1, 0)
    this.platform.rotation.y = this.time * 0.1
    this.rings.forEach((ring, i) => {
      ring.rotation.z = this.time * (0.3 + i * 0.12) * (i % 2 ? -1 : 1)
      ring.position.y = 1.1 + i * 0.85 + Math.sin(this.time * 1.2 + i) * 0.08
      ;(ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(this.time * 1.6 + i * 2) * 0.15
    })
    this.dust.rotation.y = this.time * 0.03
    if (this.car) {
      this.car.root.position.y = 0.55 + Math.sin(this.time * 1.4) * 0.03
      const glow = this.car.glow.material as THREE.MeshBasicMaterial
      glow.opacity = 0.42 + Math.sin(this.time * 2.2) * 0.1
      this.car.updateVfx(dt, 1.2, 0.22)
    }
  }
}

/** 车库里用来铺底的光晕贴图。 */
export const GARAGE_GLOW = radialGlow
