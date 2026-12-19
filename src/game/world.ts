import * as THREE from 'three'
import type { Theme } from './levels'

export const BOUNDS = 250

function asphaltTexture(): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  g.fillStyle = '#25272a'
  g.fillRect(0, 0, size, size)
  // Fine aggregate and worn, slightly broken tire streaks keep the repeat subtle.
  let seed = 90210
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 11000; i += 1) {
    const v = 34 + Math.floor(rand() * 42)
    g.fillStyle = `rgba(${v},${v},${v},${0.08 + rand() * 0.2})`
    const r = 0.4 + rand() * 1.5
    g.fillRect(rand() * size, rand() * size, r, r)
  }
  for (let lane = 0; lane < 4; lane += 1) {
    const x = 90 + lane * 95
    g.strokeStyle = 'rgba(8,9,11,0.32)'
    g.lineWidth = 13
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x - 9, 160, x + 11, 330, x, size); g.stroke()
    g.strokeStyle = 'rgba(100,103,105,0.07)'
    g.lineWidth = 2
    g.beginPath(); g.moveTo(x + 3, 0); g.lineTo(x + 3, size); g.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(42, 42)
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
    this.hemi = new THREE.HemisphereLight('#8498c8', '#10151d', 0.72)
    this.sun = new THREE.DirectionalLight('#ffd8b0', 3.1)
    this.sun.position.set(18, 30, 12)
    this.sun.castShadow = true
    this.sun.shadow.bias = -0.00018
    this.sun.shadow.normalBias = 0.025
    this.sun.shadow.radius = 3
    this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize)
    const cam = this.sun.shadow.camera
    cam.left = cam.bottom = -210
    cam.right = cam.top = 210
    cam.near = 1
    cam.far = 720
    this.scene.add(this.hemi, this.sun, this.sun.target, this.themeGroup)
  }

  setTheme(theme: Theme): void {
    this.disposeGroup()
    this.scene.background = new THREE.Color(theme.sky)
    this.scene.fog = new THREE.Fog(theme.fog, 230, 680)
    this.hemi.color = new THREE.Color(theme.ambient)
    this.hemi.groundColor = new THREE.Color(theme.ground)
    this.hemi.intensity = 0.72
    this.sun.color = new THREE.Color(theme.sun)

    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS * 2 + 8, BOUNDS * 2 + 8), new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.78, metalness: 0.06, envMapIntensity: 0.55 }))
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

    // 双道赛道边线、红白路肩，以及横贯路面的起终点格纹。
    const groundMark = (geometry: THREE.BufferGeometry, material: THREE.Material, y = 0.035) => {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.y = y
      this.themeGroup.add(mesh)
      return mesh
    }
    const lineMat = new THREE.MeshBasicMaterial({ color: '#e8e2d1', transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    const edgeMat = new THREE.MeshBasicMaterial({ color: theme.accent, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    for (const radius of [BOUNDS * 0.62, BOUNDS * 0.95]) {
      groundMark(new THREE.RingGeometry(radius - 0.12, radius + 0.12, 128), lineMat)
      groundMark(new THREE.RingGeometry(radius - 1.35, radius + 1.35, 128), edgeMat, 0.025)
    }
    const curbRed = new THREE.MeshBasicMaterial({ color: '#d8473f', side: THREE.DoubleSide })
    const curbWhite = new THREE.MeshBasicMaterial({ color: '#e8dfc8', side: THREE.DoubleSide })
    for (let i = 0; i < 96; i += 1) {
      const start = (i / 96) * Math.PI * 2
      const end = start + Math.PI / 48
      const mat = i % 2 ? curbWhite : curbRed
      groundMark(new THREE.RingGeometry(55.65, 58.35, 3, 1, start, end - start), mat, 0.045)
    }
    const tile = 1.5
    for (let x = -10; x < 10; x += tile) {
      for (let row = 0; row < 2; row += 1) {
        const checker = new THREE.Mesh(new THREE.PlaneGeometry(tile, 0.72), new THREE.MeshBasicMaterial({ color: ((Math.floor((x + 10) / tile) + row) % 2) ? '#ded9ca' : '#202124', side: THREE.DoubleSide }))
        checker.rotation.x = -Math.PI / 2
        checker.position.set(x + tile / 2, 0.06, -0.36 + row * 0.72)
        this.themeGroup.add(checker)
      }
    }
    // Dashed lane markers on the inner loop.
    for (let i = 0; i < 96; i += 1) {
      const a = (i / 96) * Math.PI * 2
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 1.15), lineMat)
      dash.position.set(Math.cos(a) * 46.5, 0.045, Math.sin(a) * 46.5)
      dash.rotation.y = -a
      this.themeGroup.add(dash)
    }

    let seed = 1337
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

    // 霓虹立柱
    for (let i = 0; i < 44; i += 1) {
      const angle = (i / 44) * Math.PI * 2 + rand() * 0.2
      const radius = BOUNDS * (0.58 + rand() * 0.36)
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

    // 废土掩体：混凝土残块、轮胎堆与金属油桶混合，避免方盒重复感。
    for (let i = 0; i < 48; i += 1) {
      const angle = rand() * Math.PI * 2
      const radius = BOUNDS * (0.12 + rand() * 0.66)
      const w = 2 + rand() * 3
      const h = 1.2 + rand() * 1.8
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const debrisMat = new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? '#55504a' : theme.prop, roughness: 0.92, metalness: 0.18 })
      if (i % 3 === 0) {
        for (let tire = 0; tire < 3; tire += 1) {
          const stack = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.25, 8, 16), debrisMat)
          stack.position.set(x + (tire - 1) * 0.45, 0.5 + tire % 2 * 0.9, z)
          stack.rotation.y = angle
          stack.castShadow = true
          this.themeGroup.add(stack)
        }
      } else if (i % 3 === 1) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 1.65, 12), new THREE.MeshStandardMaterial({ color: theme.accent, roughness: 0.62, metalness: 0.58 }))
        barrel.position.set(x, 0.83, z)
        barrel.rotation.z = (rand() - 0.5) * 0.16
        barrel.castShadow = true
        this.themeGroup.add(barrel)
      } else {
        const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.72), debrisMat)
        block.position.set(x, h / 2, z)
        block.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI, (rand() - 0.5) * 0.14)
        block.castShadow = true
        block.receiveShadow = true
        this.themeGroup.add(block)
      }
    }

    // 远景天际线
    const skylineMat = new THREE.MeshStandardMaterial({ color: theme.prop, roughness: 1, metalness: 0 })
    const windowMat = new THREE.MeshBasicMaterial({ color: theme.accent2 })
    for (let i = 0; i < 88; i += 1) {
      const angle = (i / 88) * Math.PI * 2
      const radius = BOUNDS * (1.3 + rand() * 0.48)
      const h = 10 + rand() * 34
      const w = 5 + rand() * 7
      const towerGeometry = i % 4 === 0
        ? new THREE.CylinderGeometry(w * 0.35, w * 0.55, h, 7)
        : new THREE.BoxGeometry(w, h, w * (i % 3 === 0 ? 0.65 : 1))
      const tower = new THREE.Mesh(towerGeometry, skylineMat)
      tower.position.set(Math.cos(angle) * radius, h / 2, Math.sin(angle) * radius)
      tower.rotation.y = rand() * Math.PI
      if (i % 5 === 0) tower.rotation.z = (rand() - 0.5) * 0.12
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
    const positions = new Float32Array(2200 * 3)
    for (let i = 0; i < 2200; i += 1) {
      const dir = new THREE.Vector3().randomDirection()
      dir.y = Math.abs(dir.y) * 0.9 + 0.05
      dir.multiplyScalar(BOUNDS * (1.5 + rand() * 0.6))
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
