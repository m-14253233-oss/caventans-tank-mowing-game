import type { Audio } from '../engine/audio'
import { defaultCustomization, todayKey, type Customization, type SaveData, type SaveStore } from '../engine/save'
import { carById, carStats, CARS, RARITY_INFO, SKILLS, upgradeCost, upgradesFor, WEAPONS, type CarDef } from '../game/cars'
import { formatCoins, formatTime, isVip, missionClaimed, missionProgress, MISSIONS, MONTHLY, PACKS, type Pack } from '../game/economy'
import { LEVELS, levelById, MONSTERS } from '../game/levels'
import { sanitizeName, sanitizeRoom, type Role, type RoomState, SEATS, type Seat } from '../net/protocol'

export type Screen = 'boot' | 'title' | 'garage' | 'levels' | 'missions' | 'shop' | 'online' | 'bestiary' | 'hud' | 'settings'

export type OnlineView = {
  status: 'idle' | 'connecting' | 'lobby' | 'error' | 'unavailable' | 'reconnecting'
  room: string
  role: Role
  state: RoomState | null
  message: string
}

export type HudView = {
  hp: number
  maxHp: number
  shield: boolean
  coins: number
  kills: number
  combo: number
  wave: number
  waveTotal: number
  levelName: string
  online: boolean
  skill: string
  skillCooldown: number
  dashCooldown: number
  boss: { hp: number; maxHp: number } | null
  players: Array<{ seat: string; name: string; hp: number; maxHp: number; kills: number; alive: boolean; connected: boolean; car: string }>
  seat: string
}

export type ResultView = { victory: boolean; kills: number; coins: number; bossKills: number; combo: number; seconds: number; stars: number; levelName: string; online: boolean }

export type UiActions = {
  go(screen: Screen): void
  startLevel(id: string): void
  selectCar(id: string): void
  useCar(id: string): void
  unlockCar(id: string): void
  upgradeCar(id: string, stat: 'speed' | 'attack' | 'armor'): void
  customize(id: string, patch: Partial<Customization>): void
  claimMission(id: string): void
  buyPack(pack: Pack): void
  buyMonthly(): void
  claimVipDaily(): void
  watchAd(): void
  createRoom(): void
  joinRoom(code: string): void
  startOnline(): void
  leaveRoom(): void
  copyInvite(): void
  pause(open: boolean): void
  quitBattle(): void
  restartBattle(): void
  settings(patch: Partial<SaveData>): void
  claimAdReward(): void
  setRoomCar(id: string): void
  toggleName(name: string): void
}

const PAINTS = ['#ff5c78', '#ffb020', '#4dffd2', '#7ef9ff', '#ff3df0', '#8a2bff', '#f5f7ff', '#2a2f42']
const NEONS = ['#4dffd2', '#ff3df0', '#ffd35c', '#ff3d3d', '#7ef9ff', '#b06bff']
const VIP_PAINTS = ['#f6d37b', '#e5f2ff', '#ff795f', '#8ef0d3', '#bd8bff', '#222b42']
const VIP_NEONS = ['#ffcf5c', '#ff765e', '#66e8ff', '#b77aff', '#8cffbf']
const VIP_PRESETS: Array<{ id: string; name: string; paint: string; neon: string; rim: Customization['rim']; roof: Customization['roof']; spoiler: Customization['spoiler']; decal: Customization['decal'] }> = [
  { id: 'royal-apex', name: '王者金焰', paint: '#f6d37b', neon: '#b77aff', rim: 'blade', roof: 'antenna', spoiler: 'gt', decal: 'stripes' },
  { id: 'neon-phantom', name: '霓虹幻影', paint: '#222b42', neon: '#66e8ff', rim: 'neon', roof: 'sensor', spoiler: 'wing', decal: 'circuit' },
  { id: 'sunset-drift', name: '落日漂移', paint: '#ff795f', neon: '#ffcf5c', rim: 'offroad', roof: 'none', spoiler: 'duck', decal: 'flame' },
]
const RIMS: Array<{ id: Customization['rim']; name: string }> = [{ id: 'sport', name: '运动轮毂' }, { id: 'offroad', name: '越野轮毂' }, { id: 'blade', name: '刀锋轮毂' }, { id: 'neon', name: '霓虹轮毂' }]
const ROOFS: Array<{ id: Customization['roof']; name: string }> = [{ id: 'none', name: '无' }, { id: 'rack', name: '行李架' }, { id: 'antenna', name: '通讯天线' }, { id: 'sensor', name: '雷达罩' }]
const SPOILERS: Array<{ id: Customization['spoiler']; name: string }> = [{ id: 'none', name: '无' }, { id: 'duck', name: '鸭尾' }, { id: 'gt', name: 'GT 尾翼' }, { id: 'wing', name: '大型扰流翼' }]
const DECALS: Array<{ id: Customization['decal']; name: string }> = [{ id: 'none', name: '无' }, { id: 'stripes', name: '竞速条纹' }, { id: 'flame', name: '烈焰' }, { id: 'circuit', name: '电路' }, { id: 'skull', name: '骷髅' }]

const RARITY_ORDER: Array<CarDef['rarity']> = ['common', 'rare', 'legendary', 'vip']

const ICON = {
  coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ffd35c" stroke="#a86b00" stroke-width="2"/><path d="M12 6.5v11M9.4 9h4.2a2 2 0 0 1 0 4H9.4h4.6a2 2 0 0 1 0 4H9.4" fill="none" stroke="#7a4a00" stroke-width="1.8" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 13.5a7.8 7.8 0 0 0 0-3l1.8-1.3-1.8-3.1-2.1.8a7.7 7.7 0 0 0-2.6-1.5L14.3 3h-3.6l-.4 2.4A7.7 7.7 0 0 0 7.7 6.9l-2.1-.8-1.8 3.1 1.8 1.3a7.8 7.8 0 0 0 0 3l-1.8 1.3 1.8 3.1 2.1-.8a7.7 7.7 0 0 0 2.6 1.5l.4 2.4h3.6l.4-2.4a7.7 7.7 0 0 0 2.6-1.5l2.1.8 1.8-3.1-1.8-1.3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
}

export class Ui {
  screen: Screen = 'boot'
  /** 车库里正在查看的战车（可以是未解锁的）。 */
  viewId = ''
  private readonly root: HTMLElement
  private hudCache = new Map<string, string>()
  private online: OnlineView = { status: 'idle', room: '', role: 'spectator', state: null, message: '' }
  private adTimer = 0
  private adRemaining = 0
  private adReward = 0
  private pendingPack: Pack | null = null
  private toastTimer = 0

  constructor(
    private readonly save: SaveStore,
    private readonly audio: Audio,
    private readonly actions: UiActions,
  ) {
    this.root = document.getElementById('ui')!
    this.root.innerHTML = this.template()
    this.root.addEventListener('click', e => this.onClick(e))
    this.root.addEventListener('pointerdown', e => this.onPointerDown(e))
    this.root.addEventListener('input', e => this.onInput(e))
    window.addEventListener('keydown', e => this.onKey(e))
    this.bindRanges()
    this.refresh()
  }

  // ─── 屏幕与通用 ──────────────────────────────────────────────────────────

  show(screen: Screen): void {
    this.screen = screen
    document.body.classList.toggle('in-title', screen === 'title')
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-screen]')) {
      el.classList.toggle('is-active', el.dataset.screen === screen)
      el.setAttribute('aria-hidden', String(el.dataset.screen !== screen))
    }
    this.root.dataset.active = screen
    document.body.classList.toggle('in-battle', screen === 'hud')
    if (screen === 'garage') this.renderGarage()
    if (screen === 'missions') this.renderMissions()
    if (screen === 'shop') this.renderShop()
    if (screen === 'levels') this.renderLevels()
    if (screen === 'online') this.renderOnline()
    if (screen === 'bestiary') this.renderBestiary()
    if (screen === 'settings') this.refreshSettings()
    this.refreshCoins()
  }

  toast(text: string, tone: 'info' | 'good' | 'bad' = 'info'): void {
    const el = this.root.querySelector<HTMLElement>('.toast')!
    el.textContent = text
    el.dataset.tone = tone
    el.classList.add('is-active')
    window.clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => el.classList.remove('is-active'), 2400)
  }

  refreshCoins(): void {
    const value = formatCoins(this.save.data.coins)
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-coins]')) el.textContent = value
    const vip = this.root.querySelector<HTMLElement>('[data-vip]')
    if (vip) {
      const active = isVip(this.save.data)
      vip.classList.toggle('is-on', active)
      vip.textContent = active ? 'VIP 已开通' : 'VIP 未开通'
    }
  }

  refresh(): void {
    this.refreshCoins()
    if (this.screen === 'garage') this.renderGarage()
    if (this.screen === 'missions') this.renderMissions()
    if (this.screen === 'shop') this.renderShop()
    if (this.screen === 'levels') this.renderLevels()
    if (this.screen === 'online') this.renderOnline()
    if (this.screen === 'bestiary') this.renderBestiary()
  }

  // ─── 怪物图鉴 ────────────────────────────────────────────────────────────

  private renderBestiary(): void {
    const grid = this.root.querySelector<HTMLElement>('.bestiary-grid')
    if (!grid) return
    grid.innerHTML = Object.entries(MONSTERS).map(([id, monster]) => `
      <article class="monster-card" style="--monster-color:${monster.color}">
        <div class="monster-art"><span>${monster.icon}</span><small>${id.toUpperCase()}</small></div>
        <div class="monster-info">
          <div class="monster-title"><div><span class="monster-kicker">怪物档案</span><h3>${monster.name}</h3></div><span class="monster-role">${monster.role}</span></div>
          <p class="monster-desc">${monster.description}</p>
          <div class="monster-behavior"><b>攻击方式</b><span>${monster.behavior}</span></div>
          <div class="monster-stats">
            <div><small>生命</small><b>${monster.hp}</b></div>
            <div><small>速度</small><b>${monster.speed}</b></div>
            <div><small>伤害</small><b>${monster.damage}</b></div>
            <div><small>奖励</small><b>${monster.reward}<i> 金币</i></b></div>
          </div>
        </div>
      </article>`).join('')
  }

  // ─── 车库 ────────────────────────────────────────────────────────────────

  private selectedCar(): CarDef {
    return carById(this.viewId || this.save.data.selected)
  }

  private renderGarage(): void {
    const data = this.save.data
    const def = this.selectedCar()
    const owned = data.owned.includes(def.id)
    const up = upgradesFor(data.upgrades[def.id])
    const custom = data.custom[def.id] ?? defaultCustomization(def.paint)
    const stats = carStats(def, up)
    const info = RARITY_INFO[def.rarity]
    const weapon = WEAPONS[def.weapon]
    const skill = SKILLS[def.skill]
    const canAfford = data.coins >= def.price
    const vipLocked = !!def.vipOnly && !isVip(data)
    const list = this.root.querySelector<HTMLElement>('.car-list')!
    list.innerHTML = RARITY_ORDER.map(rarity => {
      const cars = CARS.filter(car => car.rarity === rarity)
      return `<div class="car-group"><h4 style="--rarity:${RARITY_INFO[rarity].color}">${RARITY_INFO[rarity].name}</h4>${cars.map(car => {
        const has = data.owned.includes(car.id)
        const active = car.id === def.id
        return `<button class="car-item${active ? ' is-active' : ''}${has ? '' : ' is-locked'}" data-action="select-car" data-id="${car.id}" style="--rarity:${RARITY_INFO[car.rarity].color}">
          <span class="car-thumb" style="--paint:${data.custom[car.id]?.paint ?? car.paint}"></span>
          <span class="car-meta"><b>${car.name}</b><small>${car.code}</small></span>
          ${has ? (data.selected === car.id ? '<i class="car-tag">使用中</i>' : '') : `<i class="car-lock">${ICON.lock}</i>`}
        </button>`
      }).join('')}</div>`
    }).join('')

    const panel = this.root.querySelector<HTMLElement>('.car-panel')!
    panel.style.setProperty('--rarity', info.color)
    panel.innerHTML = `
      <div class="car-head">
        <div><span class="rarity-chip" style="--rarity:${info.color}">${info.name}</span><h3>${def.name}<small>${def.code}</small></h3></div>
        <div class="car-price">${owned ? '<span class="owned">已拥有</span>' : `<span>${formatCoins(def.price)}</span>${ICON.coin}`}</div>
      </div>
      <p class="car-desc">${def.tagline}</p>
      <div class="weapon-line"><span class="weapon-badge">${weapon.name}</span><span>${weapon.desc}</span></div>
      <div class="stat-rows">
        ${this.statRow(def, up.speed, 'speed', '速度', stats.maxSpeed.toFixed(1), '#4dffd2')}
        ${this.statRow(def, up.attack, 'attack', '攻击力', `×${stats.damageMul.toFixed(2)}`, '#ff5c78')}
        ${this.statRow(def, up.armor, 'armor', '护甲', `${stats.maxHp} HP`, '#ffb020')}
      </div>
      <div class="skill-line"><b>技能 · ${skill.name}</b><span>${skill.desc}</span></div>
      <div class="car-actions">
        ${owned
          ? `<button class="btn btn-small btn-primary" data-action="select-use" data-id="${def.id}" ${data.selected === def.id ? 'disabled' : ''}>${data.selected === def.id ? '当前出战' : '选择出战'}</button>
             <button class="btn btn-small" data-action="go" data-id="levels">前往关卡</button>`
          : vipLocked
            ? `<button class="btn btn-small btn-primary" data-action="go" data-id="shop">开通 VIP 解锁</button>`
            : `<button class="btn btn-small btn-primary" data-action="unlock-car" data-id="${def.id}" ${canAfford ? '' : 'disabled'}>${canAfford ? `解锁 · ${formatCoins(def.price)}` : '金币不足'}</button>`}
      </div>
      ${owned ? this.customBar(def, custom) : ''}
    `
    this.refreshCoins()
  }

  private statRow(def: CarDef, level: number, stat: 'speed' | 'attack' | 'armor', label: string, value: string, color: string): string {
    const baseCost = upgradeCost(def, level)
    const cost = isVip(this.save.data) ? Math.max(1, Math.round(baseCost * 0.85)) : baseCost
    const maxed = level >= 10
    const affordable = this.save.data.coins >= cost
    const bars = Array.from({ length: 10 }, (_, i) => `<i class="${i < level ? 'on' : ''}" style="--c:${color}"></i>`).join('')
    return `<div class="stat-row">
      <div class="stat-label"><b>${label}</b><small>Lv.${level} · ${value}</small></div>
      <div class="stat-bars">${bars}</div>
      <button class="up-btn" data-action="upgrade" data-id="${def.id}" data-stat="${stat}" ${maxed || !affordable ? 'disabled' : ''}>
        ${maxed ? 'MAX' : `<span>+</span>${formatCoins(cost)}`}
      </button>
    </div>`
  }

  private customBar(def: CarDef, custom: Customization): string {
    const vip = isVip(this.save.data)
    const swatches = (items: string[], current: string, field: 'paint' | 'neon', premium = false) =>
      items.map(color => `<button class="swatch${color === current ? ' is-on' : ''}${premium ? ' vip-swatch' : ''}" style="--c:${color}" data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${color}" aria-label="${premium ? 'VIP ' : ''}${color}"></button>`).join('')
    const seg = (items: Array<{ id: string; name: string }>, current: string, field: 'rim' | 'roof' | 'spoiler' | 'decal', label: string) =>
      `<div class="custom-row"><span>${label}</span><div class="seg seg-small">${items.map(item => `<button data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${item.id}" aria-pressed="${item.id === current}">${item.name}</button>`).join('')}</div></div>`
    return `<div class="custom-bar">
      <div class="custom-row"><span>车漆</span><div class="swatches">${swatches(PAINTS, custom.paint, 'paint')}</div></div>
      <div class="custom-row"><span>底盘灯</span><div class="swatches">${swatches(NEONS, custom.neon, 'neon')}</div></div>
      ${vip
        ? `<div class="vip-custom-panel"><b>VIP 专属整车改装</b><div class="custom-row"><span>珍藏漆</span><div class="swatches">${swatches(VIP_PAINTS, custom.paint, 'paint', true)}</div></div><div class="custom-row"><span>能量灯</span><div class="swatches">${swatches(VIP_NEONS, custom.neon, 'neon', true)}</div></div><div class="vip-preset-grid">${VIP_PRESETS.map(preset => `<button class="vip-preset" data-action="vip-preset" data-id="${def.id}" data-preset="${preset.id}" style="--preset:${preset.paint}"><i></i><span>${preset.name}</span><small>一键套用</small></button>`).join('')}</div></div>`
        : `<div class="vip-custom-callout"><div><b>解锁 VIP 专属调校</b><small>珍藏车漆与赛道能量灯效，随心搭配你的战车</small></div><button class="btn btn-small btn-primary" data-action="go" data-id="shop">开通 VIP</button></div>`}
      ${seg(RIMS, custom.rim, 'rim', '轮毂')}
      ${seg(ROOFS, custom.roof, 'roof', '车顶')}
      ${seg(SPOILERS, custom.spoiler, 'spoiler', '尾翼')}
      ${seg(DECALS, custom.decal, 'decal', '贴花')}
    </div>`
  }

  // ─── 关卡 ────────────────────────────────────────────────────────────────

  private renderLevels(): void {
    const data = this.save.data
    const grid = this.root.querySelector<HTMLElement>('.level-grid')!
    grid.innerHTML = LEVELS.map(level => {
      const unlocked = !level.unlockAfter || (data.levelStars[level.unlockAfter] ?? 0) > 0
      const stars = data.levelStars[level.id] ?? 0
      const best = data.levelBest[level.id] ?? 0
      return `<button class="level-card${unlocked ? '' : ' is-locked'}" data-action="${unlocked ? 'start-level' : 'toast'}" data-id="${level.id}" style="--accent:${level.theme.accent};--accent2:${level.theme.accent2};--ground:${level.theme.ground}">
        <span class="level-sky"></span>
        <span class="level-body">
          <span class="level-diff">${'◆'.repeat(level.difficulty)}</span>
          <b>${level.name}</b><small>${level.code}</small>
          <em>${level.desc}</em>
          <span class="level-foot"><span>${level.waves.length} 波 · Boss</span><span class="level-reward">${ICON.coin}${formatCoins(level.reward)}</span></span>
          <span class="level-stars">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}">${ICON.star}</i>`).join('')}${best ? `<small>最佳 ${formatTime(best)}</small>` : ''}</span>
        </span>
        ${unlocked ? '' : `<span class="level-lock">${ICON.lock}<small>通关「${levelById(level.unlockAfter).name}」解锁</small></span>`}
      </button>`
    }).join('')
  }

  // ─── 任务 ────────────────────────────────────────────────────────────────

  private renderMissions(): void {
    const data = this.save.data
    const list = this.root.querySelector<HTMLElement>('.mission-list')!
    list.innerHTML = MISSIONS.map(mission => {
      const progress = missionProgress(data, mission)
      const claimed = missionClaimed(data, mission)
      const done = progress >= mission.target
      const pct = Math.round((progress / mission.target) * 100)
      return `<div class="mission${claimed ? ' is-claimed' : ''}">
        <div class="mission-icon">${mission.metric === 'bosses' ? '☠' : mission.metric === 'coins' ? '◈' : mission.metric === 'online' ? '⚑' : mission.metric === 'upgrades' ? '⚙' : '✦'}</div>
        <div class="mission-main">
          <div class="mission-top"><b>${mission.name}</b><span>${mission.desc}</span></div>
          <div class="progress"><i style="width:${pct}%"></i><small>${progress}/${mission.target}</small></div>
        </div>
        <button class="claim-btn" data-action="claim" data-id="${mission.id}" ${claimed || !done ? 'disabled' : ''}>${claimed ? '已领取' : done ? `领取 ${mission.reward}` : `${mission.reward}`}${ICON.coin}</button>
      </div>`
    }).join('')
  }

  // ─── 商店 ────────────────────────────────────────────────────────────────

  private renderShop(): void {
    const data = this.save.data
    const grid = this.root.querySelector<HTMLElement>('.shop-grid')!
    const dailyReady = Date.now() - data.dailyGiftAt > 20 * 3600_000
    const vip = isVip(data)
    grid.innerHTML = PACKS.map(pack => {
      const free = pack.free
      const vipPackReady = data.vipPackAt === 0 || Date.now() - data.vipPackAt >= 7 * 86_400_000
      const unavailable = pack.vip && !vip
      const disabled = unavailable || (pack.oncePerWeek ? !vipPackReady : free && !dailyReady)
      const total = pack.coins + pack.bonus
      const buttonLabel = unavailable ? '仅限 VIP' : pack.oncePerWeek && !vipPackReady ? '冷却中 · 每 7 天一次' : disabled ? '今日已领取' : free ? '免费领取' : pack.price
      return `<div class="pack${pack.tag ? ' is-featured' : ''}${free ? ' is-free' : ''}${pack.vip ? ' is-vip-pack' : ''}" style="--tag:${pack.vip ? '#ffcf5c' : free ? '#4dffd2' : pack.id === 'legend' ? '#ff3df0' : '#ffb020'}">
        ${pack.tag ? `<span class="pack-tag">${pack.tag}</span>` : ''}
        <div class="pack-art">${free ? '🎁' : pack.id === 'legend' ? '👑' : pack.id === 'mega' ? '📦' : '💎'}</div>
        <b>${pack.name}</b>
        <p>${pack.desc}</p>
        <div class="pack-coins">${ICON.coin}<span>${formatCoins(total)}</span>${pack.bonus ? `<em>+${formatCoins(pack.bonus)} 赠送</em>` : ''}</div>
        <button class="btn btn-small ${free ? '' : 'btn-primary'}" data-action="buy-pack" data-id="${pack.id}" ${disabled ? 'disabled' : ''}>${buttonLabel}</button>
      </div>`
    }).join('')
    const side = this.root.querySelector<HTMLElement>('.shop-side')!
    const vipCheckedToday = data.vipDailyAt > 0 && todayKey(data.vipDailyAt) === todayKey()
    const adReady = Date.now() - data.adAt > 120_000
    side.innerHTML = `
      <div class="side-card vip-card${vip ? ' is-on' : ''}">
        <span class="vip-badge">VIP</span>
        <b>${MONTHLY.name}</b>
        <p>${MONTHLY.desc}</p>
        <small>${vip ? `会员有效至 ${new Date(data.vipUntil).toLocaleDateString('zh-CN')}` : '未开通'}</small>
        <button class="btn btn-small btn-primary" data-action="buy-monthly" ${vip ? 'disabled' : ''}>${vip ? '已开通' : `${MONTHLY.price} 订阅`}</button>
        ${vip ? `<button class="btn btn-small vip-daily-btn" data-action="claim-vip-daily" ${vipCheckedToday ? 'disabled' : ''}>${vipCheckedToday ? '今日已签到' : `每日签到 +${MONTHLY.daily} 金币`}</button>` : ''}
      </div>
      <div class="side-card ad-card">
        <span class="ad-badge">NEON RUSH</span>
        <b>专属广告 · 看片领金币</b>
        <p>观看一段 15 秒的品牌广告，立即获得 ${180} 金币。</p>
        <button class="btn btn-small" data-action="watch-ad" ${adReady ? '' : 'disabled'}>${adReady ? '观看广告' : '稍后再来'}</button>
      </div>
      <div class="side-card small-note">
        <b>商业模式说明</b>
        <p>免费下载 · 游戏内购买 · 月卡订阅 · 激励广告。演示版本中的支付与广告均为模拟流程，不会产生真实扣费。</p>
      </div>`
  }

  // ─── 联机 ────────────────────────────────────────────────────────────────

  setOnline(view: OnlineView): void {
    this.online = view
    if (this.screen === 'online') this.renderOnline()
  }

  private renderOnline(): void {
    const box = this.root.querySelector<HTMLElement>('.online-body')!
    const view = this.online
    const data = this.save.data
    if (view.status === 'lobby') {
      const seats = view.state?.seats
      const players = SEATS.map(seat => {
        const info = seats?.[seat]
        const me = view.role === seat
        return `<div class="lobby-seat${info?.connected ? ' is-on' : ''}${me ? ' is-me' : ''}">
          <span class="seat-dot" style="--seat:${SEAT_COLORS[seat]}"></span>
          <b>${info?.connected ? sanitizeName(info.name) || `车手 ${seat.slice(1)}` : '等待加入'}</b>
          <small>${info?.connected ? carById(info.car).name : '—'}</small>
          ${me ? '<i>你</i>' : ''}
        </div>`
      }).join('')
      const isHost = view.role === 'p1'
      box.innerHTML = `
        <div class="lobby">
          <div class="lobby-head">
            <span class="live-dot"></span>
            <div><small>房间号码</small><b class="room-code">${view.room}</b></div>
            <button class="btn btn-small" data-action="copy-invite">复制邀请链接</button>
          </div>
          <div class="lobby-seats">${players}</div>
          <div class="lobby-car">当前战车：<b>${carById(data.selected).name}</b><span class="rarity-chip" style="--rarity:${RARITY_INFO[carById(data.selected).rarity].color}">${RARITY_INFO[carById(data.selected).rarity].name}</span></div>
          <div class="lobby-actions">
            <button class="btn btn-primary" data-action="start-online" ${isHost ? '' : 'disabled'}>${isHost ? '开始狩猎' : '等待房主开始'}</button>
            <button class="btn" data-action="leave-room">离开房间</button>
          </div>
          <p class="lobby-note">2–4 人共同抵御怪物波次。所有生命值与击杀数由服务器裁决，怪物血量与金币奖励实时同步。</p>
        </div>`
      return
    }
    if (view.status === 'connecting' || view.status === 'reconnecting') {
      box.innerHTML = `<div class="online-wait"><span class="spinner"></span><b>正在连接联机服务…</b><p>${view.message || '正在读取房间配置'}</p><button class="btn btn-small" data-action="leave-room">取消</button></div>`
      return
    }
    box.innerHTML = `
      <div class="online-grid">
        <div class="online-card">
          <span class="online-icon">🏠</span>
          <b>创建房间</b>
          <p>生成 6 位房间号码，邀请好友输入号码加入你的狩猎小队。</p>
          <button class="btn btn-primary" data-action="create-room">创建房间</button>
        </div>
        <div class="online-card">
          <span class="online-icon">🔑</span>
          <b>加入好友房间</b>
          <p>输入好友分享的房间号码，驾驶你的战车并肩作战。</p>
          <div class="join-row"><input class="room-input" type="text" maxlength="8" placeholder="房间号码" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn btn-small" data-action="join-room">加入</button></div>
        </div>
      </div>
      ${view.status === 'error' ? `<p class="online-error">${view.message}</p>` : ''}
      ${view.status === 'unavailable' ? `<p class="online-error">联机服务尚未配置或不可达。请确认服务器已启动，或稍后再试。</p>` : ''}
      <p class="online-foot">联机需要 WebSocket 服务。房间内所有怪物、伤害与金币结算都由服务器权威处理。</p>`
  }

  // ─── 战斗 HUD ────────────────────────────────────────────────────────────

  updateHud(view: HudView): void {
    const hpPct = Math.max(0, Math.min(100, (view.hp / Math.max(1, view.maxHp)) * 100))
    const bar = this.root.querySelector<HTMLElement>('.hp-fill')!
    bar.style.width = `${hpPct}%`
    bar.dataset.low = String(hpPct < 30)
    this.set('hp-text', `${Math.ceil(view.hp)} / ${view.maxHp}`)
    this.set('coin-hud', formatCoins(view.coins))
    this.set('wave', view.online ? `第 ${view.wave} / ${view.waveTotal} 波` : `${view.levelName} · 第 ${Math.min(view.wave, view.waveTotal)} / ${view.waveTotal} 波`)
    this.set('kills', String(view.kills))
    this.set('skill-name', view.skill)
    const skillBtn = this.root.querySelector<HTMLElement>('.touch-btn.skill')!
    skillBtn.style.setProperty('--cd', `${Math.round(view.skillCooldown * 100)}%`)
    const dashBtn = this.root.querySelector<HTMLElement>('.touch-btn.dash')!
    dashBtn.style.setProperty('--cd', `${Math.round(view.dashCooldown * 100)}%`)
    const combo = this.root.querySelector<HTMLElement>('.combo')!
    combo.classList.toggle('is-on', view.combo > 1)
    if (view.combo > 1) combo.innerHTML = `<b>×${view.combo}</b><span>连杀</span>`
    const shield = this.root.querySelector<HTMLElement>('.hud-shield')!
    shield.classList.toggle('is-on', view.shield)
    const boss = this.root.querySelector<HTMLElement>('.boss-bar')!
    if (view.boss && view.boss.hp > 0) {
      boss.classList.add('is-on')
      this.set('boss-name', '灭世机兵 · 泰坦')
      const fill = boss.querySelector<HTMLElement>('.boss-fill')!
      fill.style.width = `${Math.max(0, (view.boss.hp / view.boss.maxHp) * 100)}%`
    } else boss.classList.remove('is-on')
    const online = this.root.querySelector<HTMLElement>('.hud-online')!
    online.classList.toggle('is-on', view.online)
    if (view.online) {
      const players = this.root.querySelector<HTMLElement>('.player-list')!
      const html = view.players.map(player => `<div class="player-row${player.seat === view.seat ? ' is-me' : ''}${player.alive ? '' : ' is-down'}">
        <span class="seat-dot" style="--seat:${SEAT_COLORS[player.seat as Seat] ?? '#fff'}"></span>
        <b>${sanitizeName(player.name) || player.seat}</b>
        <span class="mini-hp"><i style="width:${Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100))}%"></i></span>
        <small>${player.alive ? Math.ceil(player.hp) : '复活中'}</small>
      </div>`).join('')
      if (players.innerHTML !== html) players.innerHTML = html
      const rank = this.root.querySelector<HTMLElement>('.leader-list')!
      const sorted = [...view.players].sort((a, b) => b.kills - a.kills)
      const rankHtml = sorted.map((player, i) => `<div class="leader-row${player.seat === view.seat ? ' is-me' : ''}"><i>${i + 1}</i><b>${sanitizeName(player.name) || player.seat}</b><span>${player.kills}</span></div>`).join('')
      if (rank.innerHTML !== rankHtml) rank.innerHTML = rankHtml
    }
  }

  // ─── 弹窗 ────────────────────────────────────────────────────────────────

  showPause(): void {
    this.modal(`<h2 class="modal-title">已暂停</h2><p class="modal-note">${this.online.status === 'lobby' ? '联机对局仍在服务器上继续。' : '喘口气，猎场不会跑。'}</p>
      <nav class="menu">
        <button class="btn btn-primary" data-action="resume">继续战斗</button>
        <button class="btn" data-action="restart">重新开始</button>
        <button class="btn" data-action="quit">退出战斗</button>
      </nav>`)
  }

  showResults(result: ResultView): void {
    const stars = Array.from({ length: 3 }, (_, i) => `<i class="${i < result.stars ? 'on' : ''}">${ICON.star}</i>`).join('')
    const vip = isVip(this.save.data)
    const vipCheckedToday = this.save.data.vipDailyAt > 0 && todayKey(this.save.data.vipDailyAt) === todayKey()
    this.modal(`<div class="result ${result.victory ? 'is-win' : 'is-lose'}">
      <span class="result-kicker">${result.online ? '联机合作结束' : result.levelName}</span>
      <h2 class="modal-title">${result.victory ? '狩猎完成' : '战车被击毁'}</h2>
      ${result.online ? '' : `<div class="result-stars">${stars}</div>`}
      <div class="result-stats">
        <div><b>${result.kills}</b><span>击杀</span></div>
        <div><b>${result.bossKills}</b><span>Boss</span></div>
        <div><b>×${result.combo}</b><span>最高连杀</span></div>
        <div><b>${formatTime(result.seconds)}</b><span>用时</span></div>
      </div>
      <div class="result-coins">${ICON.coin}<b>+${formatCoins(result.coins)}</b><span>本局金币</span></div>
      <div class="vip-result-ad${vip ? ' is-member' : ''}">
        <video class="vip-ad-video" src="/video/vip-ad.mp4" controls autoplay muted loop playsinline preload="auto" aria-label="15 秒 VIP 战车推广广告"></video>
        <div class="vip-result-copy"><span>${vip ? 'VIP 车手专属补给' : '赛后专属推荐 · VIP'}</span><b>${vip ? '每日签到，补满金币再出发' : '解锁 VIP 专属战车改装'}</b><p>${vip ? `会员每日签到可领取 ${MONTHLY.daily} 金币，记得来车库领取。` : `珍藏涂装、能量灯和整车套装，还有 VIP 专属战车；每日签到可领 ${MONTHLY.daily} 金币。`}</p></div>
        <div class="vip-result-actions">${vip
          ? `<button class="btn btn-small btn-primary" data-action="claim-vip-daily" ${vipCheckedToday ? 'disabled' : ''}>${vipCheckedToday ? '今日已签到' : `领取 +${MONTHLY.daily} 金币`}</button>`
          : `<button class="btn btn-small btn-primary" data-action="buy-monthly">${MONTHLY.price} 开通 VIP · 模拟</button>`}
          <button class="btn btn-small btn-ghost" data-action="toggle-ad-sound">开启声音</button>
          <button class="btn btn-small btn-ghost" data-action="dismiss-vip-ad">稍后再说</button></div>
        <small>${vip ? 'VIP 每日签到限领一次。' : '演示版本：购买不会产生真实扣费。广告自动播放为静音，点“开启声音”可播放音轨。'}</small>
      </div>
      <nav class="menu menu-row">
        <button class="btn btn-primary" data-action="again">再来一局</button>
        <button class="btn" data-action="quit">返回车库</button>
      </nav>
    </div>`)
  }

  hideModal(): void {
    const el = this.root.querySelector<HTMLElement>('.modal-layer')!
    el.classList.remove('is-active')
    el.innerHTML = ''
    this.pendingPack = null
  }

  /** 模拟内购确认：显示礼包内容与演示支付说明。 */
  confirmPurchase(pack: Pack): void {
    this.pendingPack = pack
    const total = pack.coins + pack.bonus
    this.modal(`<h2 class="modal-title">确认购买</h2>
      <div class="purchase">
        <div class="purchase-art">${pack.id === 'legend' ? '👑' : pack.id === 'mega' ? '📦' : '💎'}</div>
        <b>${pack.name}</b>
        <p>${pack.desc}</p>
        <div class="purchase-coins">${ICON.coin}<span>${formatCoins(total)}</span></div>
        <div class="purchase-price">${pack.price}</div>
      </div>
      <p class="modal-note">演示版本：不会发起真实支付，也不会扣款。确认后立即到账。</p>
      <nav class="menu menu-row"><button class="btn btn-primary" data-action="confirm-buy">${pack.free ? '确认领取' : '模拟支付'}</button><button class="btn" data-action="close-modal">取消</button></nav>`)
  }

  /** 专属激励广告：倒计时结束后领取金币。 */
  showAd(reward: number): void {
    this.adReward = reward
    this.adRemaining = 5
    this.modal(`<div class="ad-modal">
      <span class="ad-brand">NEON RUSH</span>
      <h2 class="modal-title">霓虹狂飙</h2>
      <p class="ad-slogan">"踩下电门，让整座城市为你让路。"</p>
      <div class="ad-visual"><span class="ad-car"></span><span class="ad-streak"></span><span class="ad-streak s2"></span><span class="ad-streak s3"></span></div>
      <p class="ad-note">游戏专属广告 · 演示素材</p>
      <div class="ad-foot"><span class="ad-timer">广告剩余 <b>5</b> 秒</span><button class="btn btn-small" data-action="claim-ad" disabled>领取 ${reward} 金币</button></div>
    </div>`)
    window.clearInterval(this.adTimer)
    this.adTimer = window.setInterval(() => {
      this.adRemaining -= 1
      const timer = this.root.querySelector<HTMLElement>('.ad-timer b')
      const button = this.root.querySelector<HTMLButtonElement>('[data-action="claim-ad"]')
      if (timer) timer.textContent = String(Math.max(0, this.adRemaining))
      if (button && this.adRemaining <= 0) button.disabled = false
      if (this.adRemaining <= 0) window.clearInterval(this.adTimer)
    }, 1000)
  }

  private modal(html: string): void {
    const el = this.root.querySelector<HTMLElement>('.modal-layer')!
    el.innerHTML = `<div class="modal-backdrop"></div><div class="modal">${html}</div>`
    el.classList.add('is-active')
  }

  // ─── 设置 ────────────────────────────────────────────────────────────────

  refreshSettings(): void {
    const data = this.save.data
    for (const input of this.root.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
      const key = input.name as 'musicVolume' | 'sfxVolume'
      input.value = String(data[key])
      this.fillRange(input)
    }
    for (const button of this.root.querySelectorAll<HTMLElement>('.toggle')) {
      const key = button.dataset.setting as 'muted' | 'reducedMotion' | 'touchVibration' | 'touchSfx'
      button.setAttribute('aria-pressed', String(data[key]))
    }
    for (const button of this.root.querySelectorAll<HTMLElement>('.seg[data-setting="quality"] button')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === data.quality))
    }
  }

  // ─── 事件 ────────────────────────────────────────────────────────────────

  private onClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (!target) return
    this.audio.unlock()
    this.audio.play('ui')
    const id = target.dataset.id ?? ''
    switch (target.dataset.action) {
      case 'go': this.actions.go(id as Screen); break
      case 'select-car': this.actions.selectCar(id); break
      case 'select-use': this.actions.useCar(id); this.audio.play('levelup'); this.toast('已设为出战战车', 'good'); break
      case 'unlock-car': this.actions.unlockCar(id); break
      case 'upgrade': this.actions.upgradeCar(id, target.dataset.stat as 'speed' | 'attack' | 'armor'); break
      case 'custom': {
        const field = target.dataset.field as 'paint' | 'neon' | undefined
        const value = target.dataset.value ?? ''
        if (!isVip(this.save.data) && ((field === 'paint' && VIP_PAINTS.includes(value)) || (field === 'neon' && VIP_NEONS.includes(value)))) {
          this.toast('VIP 专属改装，请先开通会员', 'bad')
          break
        }
        this.actions.customize(id, { [target.dataset.field!]: value } as Partial<Customization>)
        break
      }
      case 'vip-preset': {
        if (!isVip(this.save.data)) {
          this.toast('VIP 专属改装，请先开通会员', 'bad')
          break
        }
        const preset = VIP_PRESETS.find(item => item.id === target.dataset.preset)
        if (preset) {
          const { id: _presetId, name, ...customization } = preset
          this.actions.customize(id, customization)
          this.audio.play('levelup')
          this.toast(`已应用 VIP 套装：${name}`, 'good')
        }
        break
      }
      case 'claim-vip-daily': {
        this.actions.claimVipDaily()
        if (isVip(this.save.data) && this.save.data.vipDailyAt > 0 && todayKey(this.save.data.vipDailyAt) === todayKey()) {
          ;(target as HTMLButtonElement).disabled = true
          target.textContent = `已签到 +${MONTHLY.daily} 金币`
        }
        break
      }
      case 'toggle-ad-sound': {
        const video = target.closest('.vip-result-ad')?.querySelector<HTMLVideoElement>('.vip-ad-video')
        if (video) {
          video.muted = !video.muted
          target.textContent = video.muted ? '开启声音' : '静音'
          if (video.paused) void video.play().catch(() => undefined)
        }
        break
      }
      case 'dismiss-vip-ad': target.closest('.vip-result-ad')?.remove(); break
      case 'start-level': this.actions.startLevel(id); break
      case 'claim': this.actions.claimMission(id); break
      case 'buy-pack': {
        const pack = PACKS.find(p => p.id === id)
        if (pack) this.confirmPurchase(pack)
        break
      }
      case 'confirm-buy': if (this.pendingPack) this.actions.buyPack(this.pendingPack); this.hideModal(); break
      case 'buy-monthly': {
        this.actions.buyMonthly()
        const promo = target.closest<HTMLElement>('.vip-result-ad')
        if (promo && isVip(this.save.data)) {
          promo.classList.add('is-member')
          const title = promo.querySelector<HTMLElement>('.vip-result-copy b')
          const copy = promo.querySelector<HTMLElement>('.vip-result-copy p')
          if (title) title.textContent = 'VIP 已开通，今日签到奖励已到账'
          if (copy) copy.textContent = `会员每日签到可领取 ${MONTHLY.daily} 金币，并享受全部专属改装权益。`
          ;(target as HTMLButtonElement).textContent = '已开通 VIP'
          ;(target as HTMLButtonElement).disabled = true
        }
        break
      }
      case 'watch-ad': this.actions.watchAd(); break
      case 'claim-ad': this.actions.settings({ adAt: Date.now() }); this.audio.play('coin'); this.toast(`获得 ${this.adReward} 金币`, 'good'); this.hideModal(); this.actions.claimAdReward(); break
      case 'pause': this.actions.pause(true); break
      case 'create-room': this.actions.createRoom(); break
      case 'join-room': this.joinRoom(); break
      case 'start-online': this.actions.startOnline(); break
      case 'leave-room': this.actions.leaveRoom(); break
      case 'copy-invite': this.actions.copyInvite(); break
      case 'resume': this.hideModal(); this.actions.pause(false); break
      case 'restart': this.hideModal(); this.actions.restartBattle(); break
      case 'quit': this.hideModal(); this.actions.quitBattle(); break
      case 'again': this.hideModal(); this.actions.restartBattle(); break
      case 'close-modal': this.hideModal(); break
      case 'back': this.actions.go('title'); break
      case 'toast': this.toast('先通关上一关才能解锁', 'bad'); break
      case 'toggle': break
    }
  }

  private onPointerDown(e: PointerEvent): void {
    const target = (e.target as HTMLElement).closest<HTMLElement>('.toggle, .seg button')
    if (!target) return
    this.audio.unlock()
    if (target.matches('.toggle')) {
      const key = target.dataset.setting as 'muted' | 'reducedMotion' | 'touchVibration' | 'touchSfx'
      this.actions.settings({ [key]: !this.save.data[key] })
      this.refreshSettings()
      return
    }
    if (target.parentElement?.dataset.setting === 'quality') {
      this.actions.settings({ quality: target.dataset.value as SaveData['quality'] })
      this.refreshSettings()
    }
  }

  private onInput(e: Event): void {
    const el = e.target as HTMLInputElement
    if (el.matches('.room-input')) {
      el.value = sanitizeRoom(el.value)
      return
    }
    if (el.type !== 'range') return
    this.fillRange(el)
    this.actions.settings({ [el.name]: Number(el.value) } as Partial<SaveData>)
  }

  private fillRange(input: HTMLInputElement): void {
    const min = Number(input.min)
    const max = Number(input.max)
    input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`)
  }

  private bindRanges(): void {
    for (const input of this.root.querySelectorAll<HTMLInputElement>('input[type="range"]')) this.fillRange(input)
  }

  private joinRoom(): void {
    const field = this.root.querySelector<HTMLInputElement>('.online-body .room-input')
    if (!field) return
    const code = sanitizeRoom(field.value)
    if (code.length < 4) {
      this.toast('请输入 4–8 位房间号码', 'bad')
      return
    }
    this.actions.joinRoom(code)
  }

  private onKey(e: KeyboardEvent): void {
    if (this.screen === 'hud') return
    if ((e.target as HTMLElement).matches?.('input')) return
    if (e.code === 'Escape' && this.screen !== 'title') {
      e.preventDefault()
      this.actions.go('title')
    }
  }

  private set(slot: string, text: string): void {
    if (this.hudCache.get(slot) === text) return
    this.hudCache.set(slot, text)
    const el = this.root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
    if (el) el.textContent = text
  }

  // ─── 模板 ────────────────────────────────────────────────────────────────

  private template(): string {
    return /* html */ `
<section class="screen screen-boot is-active" data-screen="boot">
  <div class="boot-logo">战车割草大作战</div>
  <div class="boot-bar"><i></i></div>
  <div class="boot-label">正在启动车库系统…</div>
</section>

<div class="topbar" data-topbar>
  <div class="brand"><span class="brand-mark">◆</span><b>战车割草</b><small>NEON GARAGE</small></div>
  <div class="top-actions">
    <button class="coin-chip" data-action="go" data-id="shop" aria-label="金币商店">${ICON.coin}<b data-coins>0</b><i>+</i></button>
    <button class="icon-btn" data-action="go" data-id="settings" aria-label="设置">${ICON.gear}</button>
  </div>
</div>

<section class="screen screen-title" data-screen="title">
  <div class="title-hero">
    <span class="kicker"><i></i>未来战车 · 怪潮生存</span>
    <h1 class="hero-title"><span>战车割草</span><span>大作战</span></h1>
    <p class="hero-sub">驾驶 · 收割 · 生存</p>
    <p class="hero-copy">驾驭你的未来战车，在夕阳下的赛道迎战怪潮。解锁十四款战车、改装专属武器，单人开战或与好友并肩清场。</p>
  </div>
  <div class="title-side">
    <nav class="home-menu" aria-label="主菜单">
      <button class="home-action home-action-primary" data-action="go" data-id="levels"><i class="home-action-icon">▶</i><span><b>开始游戏</b><small>单人闯关 · 割草猎潮</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="garage"><i class="home-action-icon">◆</i><span><b>战车选择</b><small>${CARS.length} 款战车 · 改装升级</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="online"><i class="home-action-icon">⌁</i><span><b>联机合作</b><small>2–4 人组队狩猎</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="missions"><i class="home-action-icon">✦</i><span><b>任务与奖励</b><small>完成挑战领取金币</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="bestiary"><i class="home-action-icon">☠</i><span><b>怪物图鉴</b><small>认识猎场中的敌人</small></span><em>›</em></button>
    </nav>
    <div class="home-shortcuts"><button data-action="go" data-id="shop">金币商店 <span>↗</span></button><button data-action="go" data-id="settings">游戏设置 <span>⚙</span></button></div>
    <div class="side-stat"><small>累计击杀</small><b>${this.save.data.stats.kills}</b></div>
    <div class="side-stat"><small>车库收藏</small><b>${this.save.data.owned.length}<em>/${CARS.length}</em></b></div>
    <div class="side-stat"><small>最高连杀</small><b>×${this.save.data.stats.bestCombo}</b></div>
  </div>
  <footer class="title-foot"><span>WASD 驾驶 · 鼠标/空格开火 · Shift 冲刺 · E 技能</span><span class="vip-pill" data-vip>VIP 未开通</span></footer>
</section>

<section class="screen screen-bestiary" data-screen="bestiary">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title" aria-label="返回主页">${ICON.back}</button><div><span class="kicker">猎场资料库</span><h2>怪物图鉴</h2></div><div class="head-car">敌方档案 · ${Object.keys(MONSTERS).length} 种</div></div>
  <div class="bestiary-grid"></div>
  <nav class="bestiary-actions"><button class="btn" data-action="go" data-id="title">返回主页</button><button class="btn btn-primary" data-action="go" data-id="levels">前往关卡</button></nav>
</section>

<section class="screen screen-garage" data-screen="garage">
  <div class="garage-layout">
    <aside class="garage-side"><div class="side-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><h2>战车车库</h2></div><div class="car-list"></div></aside>
    <div class="garage-stage"></div>
    <aside class="car-panel"></aside>
  </div>
</section>

<section class="screen screen-levels" data-screen="levels">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">闯关模式</span><h2>猎场地图</h2></div><div class="head-car">出战：<b>${carById(this.save.data.selected).name}</b></div></div>
  <div class="level-grid"></div>
  <p class="page-foot">每关都有递进的怪物波次与 Boss。通关解锁下一张地图，首次通关奖励大量金币。</p>
</section>

<section class="screen screen-missions" data-screen="missions">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">每日任务</span><h2>狩猎委托</h2></div><div class="head-car">今日进度</div></div>
  <div class="mission-list"></div>
</section>

<section class="screen screen-shop" data-screen="shop">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">金币商店</span><h2>补给与礼包</h2></div><div class="head-car">余额 <b data-coins>0</b></div></div>
  <div class="shop-layout"><div class="shop-grid"></div><div class="shop-side"></div></div>
</section>

<section class="screen screen-online" data-screen="online">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">联机合作</span><h2>组队狩猎</h2></div><div class="head-car">2–4 人</div></div>
  <div class="online-body"></div>
</section>

<section class="screen screen-hud" data-screen="hud">
  <div class="hud">
    <div class="hud-topleft">
      <div class="hud-car"><b data-slot="car">铁砧</b><small>战车状态</small></div>
      <div class="hp-wrap"><div class="hp-bar"><i class="hp-fill"></i></div><span data-slot="hp-text">120 / 120</span><em class="hud-shield">护盾</em></div>
    </div>
    <div class="hud-topcenter">
      <div class="wave-chip"><span class="live-dot"></span><b data-slot="wave">第 1 / 4 波</b></div>
      <div class="boss-bar"><div class="boss-name" data-slot="boss-name">灭世机兵 · 泰坦</div><div class="boss-track"><i class="boss-fill"></i></div></div>
      <div class="combo"></div>
    </div>
    <div class="hud-topright">
      <div class="hud-coins">${ICON.coin}<b data-slot="coin-hud">0</b></div>
      <div class="hud-kills"><small>击杀</small><b data-slot="kills">0</b></div>
      <button class="icon-btn" data-action="pause" aria-label="暂停">${ICON.gear}</button>
    </div>
    <div class="hud-online">
      <div class="online-panel"><h4>队伍生命值</h4><div class="player-list"></div></div>
      <div class="online-panel"><h4>击杀排行榜</h4><div class="leader-list"></div></div>
    </div>
    <div class="crosshair"></div>
    <div class="hud-hint">WASD 驾驶 · 鼠标瞄准 · 左键/空格 开火 · Shift 冲刺 · E 技能</div>
    <div class="touch-ui">
      <div class="stick-zone"><span class="stick-ring"></span><span class="stick-knob"></span></div>
      <div class="touch-actions">
        <button class="touch-btn fire" data-touch="jump" aria-label="开火"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.3"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg><span class="touch-label">开火</span><small class="touch-sub">持续连射</small></button>
        <button class="touch-btn dash" data-touch="sprint" aria-label="冲刺"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m13.5 2-9 11h7l-1 9 9-12h-7z"/></svg><span class="touch-label">冲刺</span><small class="touch-sub">短时加速</small></button>
        <button class="touch-btn skill" data-touch="interact" aria-label="技能"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg><span class="touch-label" data-slot="skill-name">技能</span><small class="touch-sub">主动技能</small></button>
      </div>
    </div>
  </div>
</section>

<section class="screen screen-settings" data-screen="settings">
  <div class="modal">
    <h2 class="modal-title">设置</h2>
    <div class="settings-grid">
      <fieldset><legend>音频</legend>
        <label class="row"><span>音乐音量</span><input type="range" name="musicVolume" min="0" max="1" step="0.05"></label>
        <label class="row"><span>音效音量</span><input type="range" name="sfxVolume" min="0" max="1" step="0.05"></label>
        <div class="row"><span>静音</span><button class="toggle" data-setting="muted" aria-pressed="false"><i></i></button></div>
        <div class="row"><span>触控键音效</span><button class="toggle" data-setting="touchSfx" aria-pressed="true"><i></i></button></div>
      </fieldset>
      <fieldset><legend>触控反馈</legend>
        <div class="row"><span>按键震动</span><button class="toggle" data-setting="touchVibration" aria-pressed="true"><i></i></button></div>
        <p class="setting-note">震动需设备和浏览器支持；iPad 若不支持会自动静默忽略。</p>
      </fieldset>
      <fieldset><legend>画面</legend>
        <div class="row"><span>画质</span><div class="seg" data-setting="quality"><button data-value="low">低</button><button data-value="medium">中</button><button data-value="high">高</button></div></div>
        <div class="row"><span>减少镜头抖动</span><button class="toggle" data-setting="reducedMotion" aria-pressed="false"><i></i></button></div>
      </fieldset>
    </div>
    <p class="modal-note">存档会自动保存在本机浏览器中，包含金币、战车、升级、改装与会员状态。</p>
    <nav class="menu menu-row"><button class="btn" data-action="go" data-id="title">返回主页</button></nav>
  </div>
</section>

<div class="modal-layer"></div>
<div class="toast"></div>`
  }
}

const SEAT_COLORS: Record<Seat, string> = { p1: '#4dffd2', p2: '#ffd35c', p3: '#ff5cf0', p4: '#7ef9ff' }
