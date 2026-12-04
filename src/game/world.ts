import * as THREE from 'three'
import type { Theme } from './levels'

const BOUNDS = 42

function gridTexture(theme: Theme): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  g.fillStyle = theme.ground
  g.fillRect(0, 0, size, size)
  g.strokeStyle = theme.grid
  g.globalAlpha = 0.32
  g.lineWidth = 3
  for (let i = 0; i <= size; i += size / 8) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, size); g.stroke()
    g.beginPath(); g.moveTo(0, i); g.lineTo(size, i); g.stroke()
  }
  g.globalAlpha = 0.1
  g.lineWidth = 12
  g.strokeRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(10, 10)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** 战场：地面网格、边界墙、霓虹立柱、远景天际线。换关卡主题时整体重建。 */
export class Battlefield {
  readonly scene = new THREE.Scene()
  readonly sun: THREE.DirectionalLight
  readonly bounds = BOUNDS
  private themeGroup = new THREE.Group()
  private hemi: THREE.HemisphereLight
  private grid?: THREE.Mesh

  constructor(shadowMapSize: number) {
    this.scene.background = new THREE.Color('#0b0620')
    this.scene.fog = new THREE.Fog('#1a0b3a', 55, 150)
    this.hemi = new THREE.HemisphereLight('#6a4dff', '#1a0b3a', 1.4)
    this.sun = new THREE.DirectionalLight('#ffd7f5', 2.6)
    this.sun.position.set(18, 30, 12)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize)
    const cam = this.sun.shadow.camera
    cam.left = cam.bottom = -50
    cam.right = cam.top = 50
    cam.near = 1
    cam.far = 120
    this.scene.add(this.hemi, this.sun, this.sun.target, this.themeGroup)
  }

  setTheme(theme: Theme): void {
    this.disposeGroup()
    this.scene.background = new THREE.Color(theme.sky)
    this.scene.fog = new THREE.Fog(theme.fog, theme.fogNear, theme.fogFar)
    this.hemi.color = new THREE.Color(theme.ambient)
    this.hemi.groundColor = new THREE.Color(theme.ground)
    this.sun.color = new THREE.Color(theme.sun)

    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS * 2 + 8, BOUNDS * 2 + 8), new THREE.MeshStandardMaterial({ map: gridTexture(theme), roughness: 0.85, metalness: 0.1 }))
    this.grid.rotation.x = -Math.PI / 2
    this.grid.receiveShadow = true
    this.themeGroup.add(this.grid)

    // 边界墙：低矮的装甲护栏 + 顶部霓虹条
    const wallMat = new THREE.MeshStandardMaterial({ color: theme.prop, roughness: 0.7, metalness: 0.4 })
    const stripMat = new THREE.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 2.2 })
    const wallH = 2.4
    for (const [x, z, w, d] of [[0, BOUNDS + 1, BOUNDS * 2 + 4, 2], [0, -BOUNDS - 1, BOUNDS * 2 + 4, 2], [BOUNDS + 1, 0, 2, BOUNDS * 2 + 4], [-BOUNDS - 1, 0, 2, BOUNDS * 2 + 4]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat)
      wall.position.set(x, wallH / 2, z)
      wall.receiveShadow = true
      wall.castShadow = true
      this.themeGroup.add(wall)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d + 0.06), stripMat)
      strip.position.set(x, wallH, z)
      this.themeGroup.add(strip)
    }

    // 地面指引环
    const ring = new THREE.Mesh(new THREE.RingGeometry(12, 12.4, 64), new THREE.MeshBasicMaterial({ color: theme.accent, transparent: true, opacity: 0.35, side: THREE.DoubleSide }))
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.02
    this.themeGroup.add(ring)

    let seed = 1337
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

    // 霓虹立柱
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2 + rand() * 0.2
      const radius = 24 + rand() * 14
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const h = 6 + rand() * 10
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), wallMat)
      pillar.position.set(x, h / 2, z)
      pillar.castShadow = true
      this.themeGroup.add(pillar)
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, h * 0.7, 0.18), stripMat)
      bar.position.set(x + 0.82, h * 0.5, z)
      this.themeGroup.add(bar)
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: undefined, color: theme.accent2, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }))
      halo.position.set(x, h + 1.2, z)
      halo.lookAt(0, h, 0)
      this.themeGroup.add(halo)
    }

    // 障碍掩体
    for (let i = 0; i < 10; i += 1) {
      const angle = rand() * Math.PI * 2
      const radius = 8 + rand() * 22
      const w = 2 + rand() * 3
      const h = 1.2 + rand() * 1.8
      const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: theme.prop, roughness: 0.9, metalness: 0.2 }))
      block.position.set(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius)
      block.rotation.y = rand() * Math.PI
      block.castShadow = true
      block.receiveShadow = true
      this.themeGroup.add(block)
    }

    // 远景天际线
    const skylineMat = new THREE.MeshStandardMaterial({ color: theme.prop, roughness: 1, metalness: 0 })
    const windowMat = new THREE.MeshBasicMaterial({ color: theme.accent2 })
    for (let i = 0; i < 46; i += 1) {
      const angle = (i / 46) * Math.PI * 2
      const radius = 62 + rand() * 26
      const h = 10 + rand() * 34
      const w = 5 + rand() * 7
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skylineMat)
      tower.position.set(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius)
      tower.rotation.y = rand() * Math.PI
      this.themeGroup.add(tower)
      for (let k = 0; k < 3; k += 1) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, 0.25), windowMat)
        win.position.set(tower.position.x, 3 + k * (h / 3.4), tower.position.z + w / 2 + 0.05)
        win.rotation.y = tower.rotation.y
        this.themeGroup.add(win)
      }
    }

    // 星空
    const stars = new THREE.BufferGeometry()
    const positions = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i += 1) {
      const dir = new THREE.Vector3().randomDirection()
      dir.y = Math.abs(dir.y) * 0.9 + 0.05
      dir.multiplyScalar(150 + rand() * 80)
      positions.set([dir.x, dir.y, dir.z], i * 3)
    }
    stars.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.themeGroup.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: theme.sun, size: 0.5, fog: false, transparent: true, opacity: 0.8 })))
  }

  setQuality(shadowMapSize: number): void {
    const shadow = this.sun.shadow
    shadow.map?.dispose()
    shadow.map = null
    shadow.mapSize.set(shadowMapSize, shadowMapSize)
    this.scene.traverse(obj => {
      const material = (obj as THREE.Mesh).material
      for (const m of Array.isArray(material) ? material : material ? [material] : []) m.needsUpdate = true
    })
  }

  private disposeGroup(): void {
    for (const child of [...this.themeGroup.children]) {
      this.themeGroup.remove(child)
      child.traverse(o => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          m.geometry.dispose()
          for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
            ;(mat as THREE.MeshStandardMaterial).map?.dispose()
            mat.dispose()
          }
        }
      })
    }
  }
}
