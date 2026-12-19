import * as THREE from 'three'
import type { Audio } from '../engine/audio'
import type { Renderer } from '../engine/renderer'
import type { CarUpgrades, Customization, Quality } from '../engine/save'
import { buildCar, carAbility, carById, carStats, radialGlow, WEAPONS, type CarDef, type CarModel } from './cars'
import { Effects } from './fx'
import { levelById, MONSTERS, onlineWave, type LevelDef, type MonsterKind } from './levels'
import { cloneModel, MonsterView } from './monsters'
import { Battlefield } from './world'
import { MULTIPLAYER_ARENA_RADIUS } from '../net/protocol'

export type OnlinePlayer = { seat: string; name: string; car: string; hp: number; maxHp: number; kills: number; coins: number; alive: boolean; connected: boolean; respawn: number }
export type OnlineMonster = { id: number; kind: MonsterKind; x: number; z: number; hp: number; maxHp: number; heading: number }
export type OnlineEvent = { kind: 'hit' | 'kill' | 'enemy' | 'wave' | 'end'; x?: number; z?: number; seat?: string; coins?: number; monster?: MonsterKind; wave?: number; total?: number }

export type BattleHooks = {
  onCoins(amount: number): void
  onKill(kind: MonsterKind, combo: number): void
  onWave(wave: number, total: number): void
  onBoss(): void
  onHp(hp: number, maxHp: number, shield: boolean): void
  onSkill(name: string, cooldown: number): void
  onCombo(combo: number): void
  onEnd(result: { victory: boolean; kills: number; coins: number; bossKills: number; combo: number; seconds: number }): void
  onToast?(text: string): void
}

export type BattleInput = { x: number; y: number; fire: boolean; aim: THREE.Vector3 | null; dash: boolean; skill: boolean }

type Bullet = {
  mesh: THREE.Mesh
  pos: THREE.Vector3
  vel: THREE.Vector3
  life: number
  damage: number
  splash: number
  pierce: number
  homing: boolean
  chain: number
  radius: number
  color: string
  hit: Set<number>
}

type Monster = { id: number; kind: MonsterKind; view: MonsterView; x: number; z: number; hp: number; maxHp: number; heading: number; attackAt: number; stunUntil: number; boss: boolean }

const SEAT_COLORS: Record<string, string> = { p1: '#4dffd2', p2: '#ffd35c', p3: '#ff5cf0', p4: '#7ef9ff' }
const BULLET_GEO = new THREE.SphereGeometry(1, 8, 6)
const glowTex = radialGlow()

function bulletMaterial(color: string): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false })
}

/** 单人/联机共用的战斗场景。怪物归属由服务器或本地导演决定，客户端只负责表现与自身操控。 */
export class Battle {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400)
  readonly field: Battlefield
  readonly online: boolean
  readonly level: LevelDef
  private readonly car: CarModel
  private readonly def: CarDef
  private readonly stats: ReturnType<typeof carStats>
  private readonly fx = new Effects()
  private readonly pos = new THREE.Vector3(0, 0, 0)
  private heading = Math.PI
  private speed = 0
  private turretYaw = 0
  private hp: number
  private shieldUntil = 0
  private overdriveUntil = 0
  private dashReadyAt = 0
  private skillReadyAt = 0
  private fireAt = 0
  private time = 0
  private shake = 0
  private input: BattleInput = { x: 0, y: 0, fire: false, aim: null, dash: false, skill: false }
  private bullets: Bullet[] = []
  private pickups: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; value: number; life: number }> = []
  private monsters = new Map<number, Monster>()
  private nextId = 1
  private state: 'countdown' | 'wave' | 'cleared' | 'victory' | 'defeat' = 'countdown'
  private waveIndex = -1
  private stateUntil = 0
  private kills = 0
  private bossKills = 0
  private coins = 0
  private combo = 0
  private comboTimer = 0
  private bestCombo = 0
  private startedAt = performance.now()
  private bossModel: THREE.Object3D | null
  private bossWarned = false
  private readonly remote = new Map<string, { model: CarModel; target: THREE.Vector3; heading: number; label: THREE.Sprite }>()
  private paused = false
  private onlineMax = 0
  private ended = false
  private readonly hooks: BattleHooks
  private readonly renderer: Renderer
  private readonly audio: Audio
  private trail: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  /** 本客户端在联机房间中的座位（金币与击杀归属）。 */
  ownSeat = 'p1'

  constructor(renderer: Renderer, audio: Audio, levelId: string, def: CarDef, upgrades: CarUpgrades, custom: Customization, bossModel: THREE.Object3D | null, online: boolean, hooks: BattleHooks, quality: Quality) {
    this.renderer = renderer
    this.audio = audio
    this.hooks = hooks
    this.level = levelById(levelId)
    this.online = online
    this.bossModel = bossModel
    this.def = def
    this.stats = carStats(def, upgrades)
    this.hp = this.stats.maxHp
    this.field = new Battlefield(renderer.shadowMapSize)
    this.field.setTheme(this.level.theme)
    this.scene = this.field.scene
    renderer.environment(this.scene)
    this.scene.add(this.fx.mesh)

    this.car = buildCar(def, custom)
    this.car.root.position.copy(this.pos)
    this.car.root.rotation.y = this.heading
    this.scene.add(this.car.root)

    this.trail = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5), new THREE.MeshBasicMaterial({ map: glowTex, color: custom.neon, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
    this.trail.rotation.x = -Math.PI / 2
    this.trail.position.y = 0.06
    this.scene.add(this.trail)

    this.camera.position.set(0, 7, 12)
    this.camera.lookAt(0, 0, 0)
    this.applyQuality(quality)
    this.hooks.onHp(this.hp, this.stats.maxHp, false)
    if (online) this.startedAt = performance.now()
    else this.stateUntil = performance.now() + 2600
  }

  applyQuality(quality: Quality): void {
    this.renderer.applyQuality(quality)
    this.field.setQuality(this.renderer.shadowMapSize)
  }

  get playerPosition(): THREE.Vector3 {
    return this.pos
  }

  get weaponName(): string {
    return WEAPONS[this.def.weapon].name
  }

  get playerHp(): number {
    return this.hp
  }

  get maxHp(): number {
    return this.onlineMax || this.stats.maxHp
  }

  get elapsed(): number {
    return Math.round((performance.now() - this.startedAt) / 1000)
  }

  get runCoins(): number {
    return this.coins
  }

  get runKills(): number {
    return this.kills
  }

  get waveNumber(): number {
    return Math.max(1, this.waveIndex + 1)
  }

  get comboCount(): number {
    return this.combo
  }

  get shieldActive(): boolean {
    return performance.now() < this.shieldUntil
  }

  get skillCooldownLeft(): number {
    return THREE.MathUtils.clamp((this.skillReadyAt - performance.now()) / (carAbility(this.def).cooldown * 1000), 0, 1)
  }

  get dashCooldownLeft(): number {
    return Math.max(0, (this.dashReadyAt - performance.now()) / 1000)
  }

  get bossStatus(): { hp: number; maxHp: number } | null {
    for (const monster of this.monsters.values()) {
      if (monster.boss) return { hp: Math.max(0, monster.hp), maxHp: monster.maxHp }
    }
    return null
  }

  setInput(input: Partial<BattleInput>): void {
    Object.assign(this.input, input)
  }

  setPaused(paused: boolean): void {
    this.paused = paused
  }

  /** 联机：自己的姿态（30Hz 发布）。 */
  ownPose(): { x: number; z: number; h: number; vx: number; vz: number } {
    return { x: this.pos.x, z: this.pos.z, h: this.heading, vx: Math.sin(this.heading) * this.speed, vz: Math.cos(this.heading) * this.speed }
  }

  /** 联机：远端玩家姿态。 */
  remotePose(seat: string, x: number, z: number, h: number): void {
    const view = this.remote.get(seat)
    if (!view) return
    const dx = x - view.target.x
    const dz = z - view.target.z
    if (Math.hypot(dx, dz) > 12) {
      view.model.root.position.set(x, 0, z)
      view.target.set(x, 0, z)
    } else {
      view.target.set(x, 0, z)
    }
    view.heading = h
  }

  /** 联机：服务器下发的怪物快照。 */
  setMonsters(list: OnlineMonster[]): void {
    const seen = new Set<number>()
    for (const data of list) {
      seen.add(data.id)
      let monster = this.monsters.get(data.id)
      if (!monster) {
        monster = this.spawnMonster(data.kind, data.x, data.z, data.id, data.maxHp)
        monster.hp = data.hp
        monster.maxHp = data.maxHp
        if (data.kind === 'micro-overlord') this.onBossSpawn()
      }
      monster.x = data.x
      monster.z = data.z
      monster.heading = data.heading
      if (data.hp < monster.hp) monster.view.hit()
      monster.hp = data.hp
      monster.view.setHealth(data.hp / Math.max(1, data.maxHp))
    }
    for (const [id, monster] of this.monsters) {
      if (seen.has(id)) continue
      this.scene.remove(monster.view.root)
      this.monsters.delete(id)
    }
  }

  setOnlinePlayers(players: OnlinePlayer[]): void {
    for (const player of players) {
      if (!this.remote.has(player.seat)) this.addRemote(player)
      const view = this.remote.get(player.seat)
      if (view) view.label.visible = player.connected
    }
    for (const [seat, view] of this.remote) {
      if (!players.some(p => p.seat === seat)) {
        this.scene.remove(view.model.root, view.label)
        this.remote.delete(seat)
      }
    }
  }

  private addRemote(player: OnlinePlayer): void {
    const custom: Customization = { paint: SEAT_COLORS[player.seat] ?? '#7ef9ff', rim: 'sport', roof: 'none', spoiler: 'gt', neon: SEAT_COLORS[player.seat] ?? '#7ef9ff', decal: 'stripes' }
    const model = buildCar(carById(player.car || this.def.id), custom)
    this.scene.add(model.root)
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const g = canvas.getContext('2d')!
    g.font = 'bold 34px sans-serif'
    g.textAlign = 'center'
    g.fillStyle = 'rgba(8,6,18,0.75)'
    g.fillRect(0, 10, 256, 46)
    g.fillStyle = SEAT_COLORS[player.seat] ?? '#fff'
    g.fillText(player.name.slice(0, 8), 128, 45)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }))
    label.scale.set(3.4, 0.85, 1)
    label.position.y = 3.2
    label.renderOrder = 6
    this.scene.add(label)
    this.remote.set(player.seat, { model, target: new THREE.Vector3(), heading: 0, label })
  }

  /** 联机事件：命中特效、击杀、敌方攻击、波次与结算。 */
  onlineEvent(event: OnlineEvent): void {
    if (event.kind === 'hit' && event.x !== undefined && event.z !== undefined) {
      this.fx.burst(new THREE.Vector3(event.x, 1, event.z), '#ffd35c', 8, 4)
      this.audio.play('hit')
    } else if (event.kind === 'kill') {
      const at = new THREE.Vector3(event.x ?? 0, 1, event.z ?? 0)
      this.fx.burst(at, MONSTERS[event.monster ?? 'helmet-mushroom'].color, 26, 8)
      this.audio.play('explode')
      if (event.seat === this.ownSeat) {
        // 只有击杀者本人把金币写进本地存档。
        if (event.coins) {
          this.coins += event.coins
          this.hooks.onCoins(event.coins)
        }
        this.kills += 1
        this.combo += 1
        this.comboTimer = 3
        this.bestCombo = Math.max(this.bestCombo, this.combo)
        this.hooks.onCombo(this.combo)
        if (event.monster === 'micro-overlord') this.bossKills += 1
        this.hooks.onKill(event.monster ?? 'helmet-mushroom', this.combo)
      }
    } else if (event.kind === 'enemy' && event.x !== undefined && event.z !== undefined) {
      this.fx.burst(new THREE.Vector3(event.x, 0.6, event.z), '#ff3d6e', 10, 5)
      if (event.seat === this.ownSeat) {
        this.shake = Math.min(1, this.shake + 0.5)
        this.audio.play('hit')
      }
    } else if (event.kind === 'wave') {
      this.hooks.onWave(event.wave ?? 1, event.total ?? 5)
    } else if (event.kind === 'end') {
      this.finish(true)
    }
  }

  setOnlineHp(hp: number, maxHp: number): void {
    this.onlineMax = maxHp
    this.hp = hp
    this.hooks.onHp(hp, maxHp, performance.now() < this.shieldUntil)
    if (hp <= 0) this.shake = 1
  }

  /** 联机开火回调由 main 注入：发送 shoot 消息。 */
  onShoot: (data: { x: number; z: number; dx: number; dz: number; weapon: string }) => void = () => undefined

  step(dt: number): void {
    if (this.paused || this.ended) return
    this.time += dt
    this.updatePlayer(dt)
    if (this.online) this.updateOnline(dt)
    else this.updateSolo(dt)
    this.updateBullets(dt)
    this.checkEnemyBullets()
    this.updatePickups(dt)
    this.comboTimer = Math.max(0, this.comboTimer - dt)
    if (this.comboTimer <= 0 && this.combo > 0) {
      this.combo = 0
      this.hooks.onCombo(0)
    }
    this.fx.update(dt)
  }

  render(frameSeconds: number): void {
    this.updateCamera(frameSeconds)
    this.updateVisuals(frameSeconds)
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.fx.clear()
    this.scene.traverse(obj => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.geometry?.dispose()
      const material = mesh.material
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        ;(m as THREE.MeshStandardMaterial).map?.dispose()
        m.dispose()
      }
    })
  }

  // ─── 玩家 ────────────────────────────────────────────────────────────────

  private updatePlayer(dt: number): void {
    const now = performance.now()
    const stats = this.stats
    const overdrive = now < this.overdriveUntil
    const maxSpeed = stats.maxSpeed * (overdrive ? 1.3 : 1)
    const throttle = this.input.y
    this.speed += throttle * stats.accel * dt
    this.speed *= 1 - Math.min(0.9, 1.4 * dt)
    if (Math.abs(throttle) < 0.05) this.speed *= 1 - Math.min(0.9, 2.2 * dt)
    this.speed = THREE.MathUtils.clamp(this.speed, -maxSpeed * 0.55, maxSpeed)
    const steerAuthority = 0.4 + Math.min(1, Math.abs(this.speed) / Math.max(1, maxSpeed))
    this.heading -= this.input.x * stats.turnRate * dt * steerAuthority * (this.speed < -0.5 ? -1 : 1)
    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading))
    this.pos.addScaledVector(forward, this.speed * dt)
    const limit = Math.min(this.field.bounds, this.online ? MULTIPLAYER_ARENA_RADIUS : this.field.bounds) - 1.6
    if (Math.abs(this.pos.x) > limit) { this.pos.x = Math.sign(this.pos.x) * limit; this.speed *= -0.25 }
    if (Math.abs(this.pos.z) > limit) { this.pos.z = Math.sign(this.pos.z) * limit; this.speed *= -0.25 }

    // 冲刺
    if (this.input.dash && now >= this.dashReadyAt) {
      this.dashReadyAt = now + 4200
      this.speed = maxSpeed * 1.55
      this.audio.play('dash')
      this.fx.burst(this.pos.clone().setY(0.5), '#7ef9ff', 16, 6)
      this.hooks.onSkill('dash', 4.2)
    }
    // 技能
    if (this.input.skill && now >= this.skillReadyAt) {
      this.skillReadyAt = now + carAbility(this.def).cooldown * 1000
      this.useSkill(now)
    }
    if (this.online && now < this.shieldUntil) this.hooks.onHp(this.hp, this.stats.maxHp, true)
    this.input.dash = false
    this.input.skill = false
  }

  private useSkill(now: number): void {
    const ability = carAbility(this.def)
    const color = ability.color
    const monsters = [...this.monsters.values()]
    const near = (radius: number) => monsters.filter(monster => Math.hypot(monster.x - this.pos.x, monster.z - this.pos.z) <= radius)
    this.audio.play('skill')
    this.fx.burst(this.pos.clone().setY(1.2), color, 40, 9)
    const ringMaterial = this.car.skillRing.material as THREE.MeshBasicMaterial
    ringMaterial.color.set(color)
    this.car.skillRing.material.opacity = 0.9
    switch (ability.kind) {
      case 'shield':
        this.shieldUntil = now + 3000
        break
      case 'overdrive':
        this.overdriveUntil = now + 6000
        break
      case 'emp':
        for (const monster of monsters) {
          monster.stunUntil = now + 4000
          this.damageMonster(monster, 60 + this.stats.damageMul * 30)
        }
        break
      case 'repair':
        this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.4)
        this.hooks.onHp(this.hp, this.stats.maxHp, false)
        break
      case 'whirlwind': {
        this.overdriveUntil = now + 6500
        this.speed = Math.max(this.speed, this.stats.maxSpeed * 1.45)
        for (const monster of near(8)) this.damageMonster(monster, 72 + this.stats.damageMul * 42)
        break
      }
      case 'breach':
        this.shieldUntil = now + 2500
        for (const monster of near(8.5)) {
          monster.stunUntil = now + 1800
          this.damageMonster(monster, 90 + this.stats.damageMul * 45)
        }
        break
      case 'venom': {
        const targets = near(15).sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z)).slice(0, 6)
        for (const monster of targets) {
          monster.stunUntil = now + 900
          this.fx.burst(new THREE.Vector3(monster.x, 0.9, monster.z), color, 18, 5)
          this.damageMonster(monster, 96 + this.stats.damageMul * 50)
        }
        break
      }
      case 'storm':
        for (const monster of near(16)) {
          monster.stunUntil = now + 2800
          this.fx.burst(new THREE.Vector3(monster.x, 1.1, monster.z), color, 14, 7)
          this.damageMonster(monster, 100 + this.stats.damageMul * 48)
        }
        break
      case 'eruption':
        this.shake = 0.9
        for (const monster of near(9)) {
          monster.stunUntil = now + 1600
          this.fx.burst(new THREE.Vector3(monster.x, 0.45, monster.z), color, 24, 8)
          this.damageMonster(monster, 142 + this.stats.damageMul * 58)
        }
        break
      case 'guardian':
        this.shieldUntil = now + 5500
        this.overdriveUntil = now + 3500
        this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.35)
        this.hooks.onHp(this.hp, this.stats.maxHp, true)
        break
      case 'abyss':
        for (const monster of monsters) {
          monster.stunUntil = now + 3600
          this.fx.burst(new THREE.Vector3(monster.x, 1, monster.z), color, 20, 6)
          this.damageMonster(monster, 126 + this.stats.damageMul * 60)
        }
        break
      case 'phase':
        this.shieldUntil = now + 1800
        this.overdriveUntil = now + 7000
        for (const monster of near(6.5)) this.damageMonster(monster, 82 + this.stats.damageMul * 45)
        break
      case 'prism': {
        const targets = near(18).sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z)).slice(0, 7)
        for (const monster of targets) {
          this.fx.burst(new THREE.Vector3(monster.x, 1, monster.z), color, 16, 7)
          this.damageMonster(monster, 82 + this.stats.damageMul * 42)
        }
        break
      }
      case 'crush':
        this.shieldUntil = now + 3500
        this.shake = 1
        for (const monster of near(10)) {
          monster.stunUntil = now + 2300
          this.fx.burst(new THREE.Vector3(monster.x, 0.35, monster.z), color, 20, 8)
          this.damageMonster(monster, 150 + this.stats.damageMul * 54)
        }
        break
      case 'hunt': {
        const targets = near(20).sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z)).slice(0, 5)
        for (const monster of targets) {
          this.fx.burst(new THREE.Vector3(monster.x, 1, monster.z), color, 14, 9)
          this.damageMonster(monster, 108 + this.stats.damageMul * 60)
        }
        break
      }
      case 'reaper':
        this.shake = 0.85
        for (const monster of near(13)) {
          this.fx.burst(new THREE.Vector3(monster.x, 0.5, monster.z), color, 22, 8)
          this.damageMonster(monster, 126 + this.stats.damageMul * 52)
        }
        break
      case 'magnet': {
        const targets = near(18).sort((a, b) => Math.hypot(a.x - this.pos.x, a.z - this.pos.z) - Math.hypot(b.x - this.pos.x, b.z - this.pos.z)).slice(0, 8)
        for (const monster of targets) {
          monster.stunUntil = now + 3000
          this.fx.burst(new THREE.Vector3(monster.x, 1.1, monster.z), color, 17, 7)
          this.damageMonster(monster, 96 + this.stats.damageMul * 48)
        }
        break
      }
      case 'quantum':
        this.overdriveUntil = now + 4200
        this.shieldUntil = now + 1600
        for (const monster of near(11)) {
          monster.stunUntil = now + 1500
          this.fx.burst(new THREE.Vector3(monster.x, 0.8, monster.z), color, 20, 8)
          this.damageMonster(monster, 132 + this.stats.damageMul * 52)
        }
        break
    }
    this.hooks.onSkill(ability.name, ability.cooldown)
    this.shake = 0.5
  }

  private updateCamera(dt: number): void {
    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading))
    const target = this.pos.clone().addScaledVector(forward, -9.5).add(new THREE.Vector3(0, 6.4, 0))
    const k = 1 - Math.exp(-dt * 5.5)
    this.camera.position.lerp(target, k)
    if (this.shake > 0 && !this.reducedMotion) {
      this.camera.position.x += Math.sin(this.time * 70) * this.shake * 0.35
      this.camera.position.y += Math.sin(this.time * 53 + 2) * this.shake * 0.25
    }
    this.shake = Math.max(0, this.shake - dt * 2.2)
    this.camera.lookAt(this.pos.x + forward.x * 7, 1.4, this.pos.z + forward.z * 7)
    if (Math.abs(this.camera.aspect - window.innerWidth / window.innerHeight) > 1e-3) {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
    }
  }

  reducedMotion = false

  private updateVisuals(dt: number): void {
    this.car.root.position.set(this.pos.x, 0, this.pos.z)
    this.car.root.rotation.y = this.heading
    this.car.root.position.y = Math.sin(this.time * 12) * 0.02
    this.car.root.rotation.z = THREE.MathUtils.lerp(this.car.root.rotation.z, -this.input.x * 0.06, 0.1)
    for (const wheel of this.car.wheels) wheel.rotation.x += this.speed * dt * 2.2
    this.car.updateVfx(dt, this.speed, Math.max(0, this.input.y))

    // 炮塔朝向瞄准点
    const aim = this.input.aim
    if (aim) {
      const dx = aim.x - this.pos.x
      const dz = aim.z - this.pos.z
      const worldYaw = Math.atan2(dx, dz)
      this.turretYaw = worldYaw - this.heading
      this.car.turret.rotation.y = THREE.MathUtils.lerp(this.car.turret.rotation.y, this.turretYaw, 0.25)
    }

    this.trail.position.set(this.pos.x, 0.06, this.pos.z)
    this.trail.material.opacity = Math.max(0, this.trail.material.opacity - dt * 2.5)
    if (this.time % 0.05 < dt) this.car.glow.material.opacity = 0.4 + Math.sin(this.time * 4) * 0.08
    if (this.car.skillRing.material.opacity > 0) {
      this.car.skillRing.material.opacity = Math.max(0, this.car.skillRing.material.opacity - dt * 1.5)
      this.car.skillRing.scale.setScalar(1 + (1 - this.car.skillRing.material.opacity) * 1.4)
    }

    for (const view of this.remote.values()) {
      view.model.root.position.lerp(view.target, 1 - Math.exp(-dt * 10))
      view.model.root.rotation.y = view.heading
      view.label.position.set(view.model.root.position.x, 3.4, view.model.root.position.z)
      for (const wheel of view.model.wheels) wheel.rotation.x += dt * 6
      view.model.updateVfx(dt, 5, 0.45)
    }
    for (const monster of this.monsters.values()) {
      monster.view.update(dt, monster.x, monster.z, monster.heading, 0)
    }
  }

  // ─── 射击 ────────────────────────────────────────────────────────────────

  private tryFire(now: number): void {
    if (!this.input.fire) return
    const weapon = WEAPONS[this.def.weapon]
    const overdrive = now < this.overdriveUntil
    const cooldown = 1000 / (weapon.rate * this.stats.fireRateMul * (overdrive ? 2 : 1))
    if (now < this.fireAt) return
    this.fireAt = now + cooldown
    const aim = this.input.aim ?? this.autoAim()
    if (!aim) return
    const muzzle = new THREE.Vector3()
    this.car.muzzle.getWorldPosition(muzzle)
    const dir = aim.clone().sub(muzzle)
    dir.y = 0
    if (dir.lengthSq() < 0.001) return
    dir.normalize()
    const baseAngle = Math.atan2(dir.x, dir.z)
    const barrels = weapon.barrels
    for (let i = 0; i < barrels; i += 1) {
      const offset = barrels === 1 ? 0 : (i - (barrels - 1) / 2) * 0.16
      const angle = baseAngle + (Math.random() - 0.5) * weapon.spread * 2
      const origin = muzzle.clone().add(new THREE.Vector3(Math.cos(baseAngle) * offset, 0, -Math.sin(baseAngle) * offset))
      this.spawnBullet(origin, angle, weapon, overdrive)
    }
    this.car.glow.material.opacity = 0.9
    this.audio.play(weapon.sound)
    this.fx.burst(muzzle, weapon.color, 5, 3)
    this.shake = Math.min(0.35, this.shake + 0.06)
    if (this.online) this.onShoot({ x: this.pos.x, z: this.pos.z, dx: dir.x, dz: dir.z, weapon: this.def.weapon })
  }

  private autoAim(): THREE.Vector3 | null {
    let best: Monster | null = null
    let bestScore = Infinity
    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading))
    for (const monster of this.monsters.values()) {
      const dx = monster.x - this.pos.x
      const dz = monster.z - this.pos.z
      const dist = Math.hypot(dx, dz)
      if (dist > 55) continue
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist)
      const score = dist - dot * 18
      if (score < bestScore) { bestScore = score; best = monster }
    }
    return best ? new THREE.Vector3(best.x, 1, best.z) : null
  }

  private spawnBullet(origin: THREE.Vector3, angle: number, weapon: (typeof WEAPONS)[keyof typeof WEAPONS], overdrive: boolean): void {
    const mesh = new THREE.Mesh(BULLET_GEO, bulletMaterial(weapon.color))
    mesh.scale.setScalar(weapon.size)
    mesh.position.copy(origin).setY(1.1)
    this.scene.add(mesh)
    const speed = weapon.speed * (overdrive ? 1.15 : 1)
    this.bullets.push({
      mesh,
      pos: mesh.position.clone(),
      vel: new THREE.Vector3(Math.sin(angle) * speed, 0, Math.cos(angle) * speed),
      life: weapon.arc ? 1.4 : 2.2,
      damage: weapon.damage * this.stats.damageMul,
      splash: weapon.splash,
      pierce: weapon.pierce,
      homing: weapon.homing,
      chain: weapon.chain,
      radius: weapon.size * 2.2,
      color: weapon.color,
      hit: new Set(),
    })
  }

  private updateBullets(dt: number): void {
    const now = performance.now()
    this.tryFire(now)
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = this.bullets[i]
      bullet.life -= dt
      if (bullet.homing) {
        let target: Monster | null = null
        let best = 30
        for (const monster of this.monsters.values()) {
          const d = Math.hypot(monster.x - bullet.pos.x, monster.z - bullet.pos.z)
          if (d < best) { best = d; target = monster }
        }
        if (target) {
          const dir = new THREE.Vector3(target.x - bullet.pos.x, 0, target.z - bullet.pos.z).normalize().multiplyScalar(bullet.vel.length())
          bullet.vel.lerp(dir, 1 - Math.exp(-dt * 3.2))
        }
      }
      bullet.pos.addScaledVector(bullet.vel, dt)
      bullet.mesh.position.copy(bullet.pos)
      bullet.mesh.position.y = 1.1
      if (bullet.splash > 0) bullet.mesh.scale.setScalar(WEAPONS[this.def.weapon].size * (1 + Math.sin(this.time * 20) * 0.08))
      if (!this.online) this.collideBullet(bullet)
      if (bullet.life <= 0 || Math.abs(bullet.pos.x) > this.field.bounds + 6 || Math.abs(bullet.pos.z) > this.field.bounds + 6) {
        this.scene.remove(bullet.mesh)
        ;(bullet.mesh.material as THREE.Material).dispose()
        this.bullets.splice(i, 1)
      }
    }
  }

  private collideBullet(bullet: Bullet): void {
    if (this.enemyBullets.has(bullet.mesh)) return
    for (const monster of this.monsters.values()) {
      if (bullet.hit.has(monster.id)) continue
      const radius = MONSTERS[monster.kind].radius
      if (Math.hypot(monster.x - bullet.pos.x, monster.z - bullet.pos.z) > radius + bullet.radius) continue
      bullet.hit.add(monster.id)
      const at = new THREE.Vector3(monster.x, 1, monster.z)
      this.fx.burst(at, bullet.color, 8, 4)
      this.audio.play('hit')
      if (bullet.splash > 0) {
        this.explode(at, bullet.splash, bullet.damage)
        return
      }
      this.damageMonster(monster, bullet.damage)
      if (bullet.chain > 0) this.chain(monster, bullet.chain, bullet.damage * 0.55, new Set([monster.id]))
      if (bullet.pierce > 0) {
        bullet.pierce -= 1
        bullet.damage *= 0.8
      } else {
        bullet.life = 0
        return
      }
    }
  }

  private chain(from: Monster, links: number, damage: number, seen: Set<number>): void {
    let best: Monster | null = null
    let bestDist = 9
    for (const monster of this.monsters.values()) {
      if (seen.has(monster.id)) continue
      const d = Math.hypot(monster.x - from.x, monster.z - from.z)
      if (d < bestDist) { bestDist = d; best = monster }
    }
    if (!best) return
    seen.add(best.id)
    this.fx.burst(new THREE.Vector3(best.x, 1, best.z), '#b388ff', 6, 3)
    this.damageMonster(best, damage)
    if (links > 1) this.chain(best, links - 1, damage * 0.7, seen)
  }

  private explode(at: THREE.Vector3, radius: number, damage: number): void {
    this.fx.burst(at, '#ffb020', 30, 9)
    this.audio.play('explode')
    this.shake = Math.min(1, this.shake + 0.4)
    for (const monster of [...this.monsters.values()]) {
      if (Math.hypot(monster.x - at.x, monster.z - at.z) <= radius) this.damageMonster(monster, damage)
    }
  }

  private damageMonster(monster: Monster, damage: number, silent = false): void {
    if (monster.hp <= 0) return
    monster.hp -= damage
    monster.view.hit()
    if (!silent) monster.view.setHealth(monster.hp / monster.maxHp)
    if (monster.hp > 0) return
    this.killMonster(monster)
  }

  private killMonster(monster: Monster): void {
    const def = MONSTERS[monster.kind]
    const at = new THREE.Vector3(monster.x, 1, monster.z)
    this.fx.burst(at, def.color, monster.boss ? 90 : 26, monster.boss ? 14 : 8)
    this.audio.play(monster.boss ? 'bossDie' : 'explode')
    this.scene.remove(monster.view.root)
    this.monsters.delete(monster.id)
    this.kills += 1
    this.combo += 1
    this.comboTimer = 3.2
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    this.hooks.onCombo(this.combo)
    if (monster.boss) {
      this.bossKills += 1
      this.hooks.onBoss()
    }
    this.hooks.onKill(monster.kind, this.combo)
    const drops = monster.boss ? 14 : 1 + Math.floor(Math.random() * 3)
    const value = Math.max(2, Math.round((def.reward * (monster.boss ? 1 : 0.55)) / drops))
    for (let i = 0; i < drops; i += 1) this.dropCoin(at, value)
    if (monster.boss) this.shake = 1
  }

  private dropCoin(at: THREE.Vector3, value: number): void {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#ffd35c', emissive: '#ffb020', emissiveIntensity: 1.8, metalness: 0.9, roughness: 0.25 }))
    mesh.rotation.x = Math.PI / 2
    mesh.position.copy(at).setY(0.9)
    this.scene.add(mesh)
    const angle = Math.random() * Math.PI * 2
    this.pickups.push({ mesh, vel: new THREE.Vector3(Math.cos(angle) * 4, 3 + Math.random() * 2, Math.sin(angle) * 4), value, life: 14 })
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const pickup = this.pickups[i]
      pickup.life -= dt
      const toPlayer = new THREE.Vector3(this.pos.x - pickup.mesh.position.x, 1 - pickup.mesh.position.y, this.pos.z - pickup.mesh.position.z)
      const dist = toPlayer.length()
      if (dist < 9) {
        toPlayer.normalize().multiplyScalar(26)
        pickup.vel.lerp(toPlayer, 1 - Math.exp(-dt * 8))
      } else {
        pickup.vel.y -= 14 * dt
        pickup.vel.multiplyScalar(1 - dt * 1.5)
      }
      pickup.mesh.position.addScaledVector(pickup.vel, dt)
      pickup.mesh.position.y = Math.max(0.5, pickup.mesh.position.y)
      pickup.mesh.rotation.z += dt * 6
      if (dist < 1.8) {
        this.coins += pickup.value
        this.hooks.onCoins(pickup.value)
        this.audio.play('coin')
        this.fx.burst(pickup.mesh.position.clone(), '#ffd35c', 8, 3)
        this.scene.remove(pickup.mesh)
        ;(pickup.mesh.material as THREE.Material).dispose()
        pickup.mesh.geometry.dispose()
        this.pickups.splice(i, 1)
      } else if (pickup.life <= 0) {
        this.scene.remove(pickup.mesh)
        ;(pickup.mesh.material as THREE.Material).dispose()
        pickup.mesh.geometry.dispose()
        this.pickups.splice(i, 1)
      }
    }
  }

  // ─── 单人怪物与波次 ──────────────────────────────────────────────────────

  private spawnMonster(kind: MonsterKind, x: number, z: number, id = this.nextId++, maxHp?: number): Monster {
    const def = MONSTERS[kind]
    const model = kind === 'micro-overlord' && this.bossModel ? cloneModel(this.bossModel) : undefined
    const view = new MonsterView(kind, model)
    view.root.position.set(x, 0, z)
    this.scene.add(view.root)
    const hp = maxHp ?? def.hp
    const monster: Monster = { id, kind, view, x, z, hp, maxHp: hp, heading: 0, attackAt: 0, stunUntil: 0, boss: kind === 'micro-overlord' }
    this.monsters.set(id, monster)
    return monster
  }

  private updateSolo(dt: number): void {
    const now = performance.now()
    if (this.state === 'countdown') {
      if (now >= this.stateUntil) this.startWave(0)
      return
    }
    if (this.state === 'cleared') {
      if (now >= this.stateUntil) {
        if (this.waveIndex + 1 >= this.level.waves.length) this.finish(true)
        else this.startWave(this.waveIndex + 1)
      }
      return
    }
    if (this.state !== 'wave') return
    const player = new THREE.Vector3(this.pos.x, 0, this.pos.z)
    for (const monster of [...this.monsters.values()]) {
      const def = MONSTERS[monster.kind]
      const dx = player.x - monster.x
      const dz = player.z - monster.z
      const dist = Math.hypot(dx, dz)
      monster.heading = Math.atan2(dx, dz)
      if (now < monster.stunUntil) continue
      const range = monster.kind === 'worker-purple' || monster.kind === 'blue-spiral' ? 13 : monster.kind === 'micro-overlord' ? 16 : 1.9 + def.radius
      if (dist > range) {
        const speed = def.speed * (monster.boss ? 1 : 1)
        monster.x += (dx / Math.max(0.001, dist)) * speed * dt
        monster.z += (dz / Math.max(0.001, dist)) * speed * dt
      }
      const attackRange = monster.kind === 'helmet-mushroom' || monster.kind === 'yellow-dudu' || monster.kind === 'red-spike' ? 1.9 + def.radius : range + 1.5
      if (dist <= attackRange && now >= monster.attackAt) {
        monster.attackAt = now + (monster.kind === 'micro-overlord' ? 1400 : monster.kind === 'yellow-dudu' ? 1600 : 1300)
        if (monster.kind === 'worker-purple' || monster.kind === 'blue-spiral' || monster.kind === 'micro-overlord') {
          this.enemyShot(monster)
        } else {
          this.hurtPlayer(def.damage)
        }
      }
    }
    if (this.monsters.size === 0 && this.state === 'wave') {
      this.state = 'cleared'
      this.stateUntil = now + 2600
      this.hooks.onWave(this.waveIndex + 1, this.level.waves.length)
      this.audio.play('waveClear')
      if (this.waveIndex + 1 < this.level.waves.length) this.hooks.onToast?.(`第 ${this.waveIndex + 1} 波清除！准备迎接下一波`)
    }
  }

  private startWave(index: number): void {
    this.waveIndex = index
    this.state = 'wave'
    const wave = this.level.waves[index]
    this.hooks.onWave(index + 1, this.level.waves.length)
    this.audio.play('waveStart')
    for (const spawn of wave.spawns) {
      for (let i = 0; i < spawn.count; i += 1) {
        const angle = Math.random() * Math.PI * 2
        const radius = Math.min(this.field.bounds * 0.5, 28 + Math.random() * 22)
        const x = Math.cos(angle) * radius
        const z = Math.sin(angle) * radius
        const monster = this.spawnMonster(spawn.kind, x, z)
        if (spawn.kind === 'micro-overlord') {
          this.onBossSpawn()
          monster.view.setHealth(1)
        }
      }
    }
  }

  private onBossSpawn(): void {
    if (this.bossWarned) return
    this.bossWarned = true
    this.audio.play('boss')
    this.hooks.onBoss()
    this.shake = 1
  }

  private enemyShot(monster: Monster): void {
    const color = monster.kind === 'blue-spiral' ? '#5ad2ff' : monster.kind === 'micro-overlord' ? '#ff3df0' : '#a6ff4d'
    const count = monster.kind === 'micro-overlord' ? 5 : 1
    for (let i = 0; i < count; i += 1) {
      const angle = Math.atan2(this.pos.x - monster.x, this.pos.z - monster.z) + (i - (count - 1) / 2) * 0.18
      const mesh = new THREE.Mesh(BULLET_GEO, bulletMaterial(color))
      mesh.scale.setScalar(monster.kind === 'micro-overlord' ? 0.42 : 0.24)
      mesh.position.set(monster.x, 1.2, monster.z)
      this.scene.add(mesh)
      const speed = monster.kind === 'micro-overlord' ? 26 : 18
      this.bullets.push({
        mesh, pos: mesh.position.clone(), vel: new THREE.Vector3(Math.sin(angle) * speed, 0, Math.cos(angle) * speed),
        life: 3, damage: 0, splash: 0, pierce: 0, homing: false, chain: 0, radius: 0.3, color, hit: new Set(),
      })
      this.enemyBullets.add(mesh)
    }
    this.audio.play('laser')
  }

  private enemyBullets = new Set<THREE.Mesh>()

  /** 敌方子弹命中玩家。 */
  private checkEnemyBullets(): void {
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = this.bullets[i]
      if (!this.enemyBullets.has(bullet.mesh)) continue
      if (Math.hypot(bullet.pos.x - this.pos.x, bullet.pos.z - this.pos.z) < 2) {
        this.hurtPlayer(monsterDamageFor(bullet.color))
        this.fx.burst(bullet.pos.clone(), '#ff3d6e', 10, 5)
        this.scene.remove(bullet.mesh)
        ;(bullet.mesh.material as THREE.Material).dispose()
        this.enemyBullets.delete(bullet.mesh)
        this.bullets.splice(i, 1)
      }
    }
  }

  private hurtPlayer(amount: number): void {
    if (performance.now() < this.shieldUntil) {
      this.fx.burst(this.pos.clone().setY(1), '#7ef9ff', 8, 4)
      return
    }
    this.hp = Math.max(0, this.hp - amount)
    this.hooks.onHp(this.hp, this.stats.maxHp, false)
    this.shake = Math.min(1, this.shake + 0.55)
    this.audio.play('hurt')
    if (this.hp <= 0 && this.state !== 'defeat') this.finish(false)
  }

  private updateOnline(dt: number): void {
    void dt
    for (const view of this.remote.values()) {
      for (const wheel of view.model.wheels) wheel.rotation.x += dt * 3
    }
  }

  private finish(victory: boolean): void {
    if (this.ended) return
    this.ended = true
    this.state = victory ? 'victory' : 'defeat'
    this.audio.play(victory ? 'win' : 'lose')
    const seconds = Math.round((performance.now() - this.startedAt) / 1000)
    const bonus = victory ? this.level.reward : 0
    if (bonus > 0) {
      this.coins += bonus
      this.hooks.onCoins(bonus)
    }
    this.hooks.onEnd({ victory, kills: this.kills, coins: this.coins, bossKills: this.bossKills, combo: this.bestCombo, seconds })
  }
}

function monsterDamageFor(color: string): number {
  if (color === '#ff3df0') return 22
  if (color === '#5ad2ff') return 9
  return 11
}

/** 联机合作波次计算复用。 */
export function onlineWaveOf(levelId: string, index: number, players: number) {
  return onlineWave(levelById(levelId), index, players)
}
