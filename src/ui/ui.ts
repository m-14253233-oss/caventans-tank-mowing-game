import type { Audio } from '../engine/audio'
import { defaultCustomization, type Customization, type SaveData, type SaveStore } from '../engine/save'
import { carById, carStats, CARS, RARITY_INFO, SKILLS, upgradeCost, upgradesFor, WEAPONS, type CarDef } from '../game/cars'
import { formatCoins, formatTime, isVip, missionClaimed, missionProgress, MISSIONS, MONTHLY, PACKS, type Pack } from '../game/economy'
import { LEVELS, levelById } from '../game/levels'
import { sanitizeName, sanitizeRoom, type Role, type RoomState, SEATS, type Seat } from '../net/protocol'

export type Screen = 'boot' | 'title' | 'garage' | 'levels' | 'missions' | 'shop' | 'online' | 'hud' | 'settings'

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
    if (vip) vip.classList.toggle('is-on', isVip(this.save.data))
  }

  refresh(): void {
    this.refreshCoins()
    if (this.screen === 'garage') this.renderGarage()
    if (this.screen === 'missions') this.renderMissions()
    if (this.screen === 'shop') this.renderShop()
    if (this.screen === 'levels') this.renderLevels()
    if (this.screen === 'online') this.renderOnline()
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
    const cost = upgradeCost(def, level)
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
    const swatches = (items: string[], current: string, field: 'paint' | 'neon') =>
      items.map(color => `<button class="swatch${color === current ? ' is-on' : ''}" style="--c:${color}" data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${color}" aria-label="${color}"></button>`).join('')
    const seg = (items: Array<{ id: string; name: string }>, current: string, field: 'rim' | 'roof' | 'spoiler' | 'decal', label: string) =>
      `<div class="custom-row"><span>${label}</span><div class="seg seg-small">${items.map(item => `<button data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${item.id}" aria-pressed="${item.id === current}">${item.name}</button>`).join('')}</div></div>`
    return `<div class="custom-bar">
      <div class="custom-row"><span>车漆</span><div class="swatches">${swatches(PAINTS, custom.paint, 'paint')}</div></div>
      <div class="custom-row"><span>底盘灯</span><div class="swatches">${swatches(NEONS, custom.neon, 'neon')}</div></div>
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
    grid.innerHTML = PACKS.map(pack => {
      const free = pack.free
      const disabled = free && !dailyReady
      const total = pack.coins + pack.bonus
      return `<div class="pack${pack.tag ? ' is-featured' : ''}${free ? ' is-free' : ''}" style="--tag:${free ? '#4dffd2' : pack.id === 'legend' ? '#ff3df0' : '#ffb020'}">
        ${pack.tag ? `<span class="pack-tag">${pack.tag}</span>` : ''}
        <div class="pack-art">${free ? '🎁' : pack.id === 'legend' ? '👑' : pack.id === 'mega' ? '📦' : '💎'}</div>
        <b>${pack.name}</b>
        <p>${pack.desc}</p>
        <div class="pack-coins">${ICON.coin}<span>${formatCoins(total)}</span>${pack.bonus ? `<em>+${formatCoins(pack.bonus)} 赠送</em>` : ''}</div>
        <button class="btn btn-small ${free ? '' : 'btn-primary'}" data-action="buy-pack" data-id="${pack.id}" ${disabled ? 'disabled' : ''}>${disabled ? '今日已领取' : free ? '免费领取' : pack.price}</button>
      </div>`
    }).join('')
    const side = this.root.querySelector<HTMLElement>('.shop-side')!
    const vip = isVip(data)
    const adReady = Date.now() - data.adAt > 120_000
    side.innerHTML = `
      <div class="side-card vip-card${vip ? ' is-on' : ''}">
        <span class="vip-badge">VIP</span>
        <b>${MONTHLY.name}</b>
        <p>${MONTHLY.desc}</p>
        <small>${vip ? `会员有效至 ${new Date(data.vipUntil).toLocaleDateString('zh-CN')}` : '未开通'}</small>
        <button class="btn btn-small btn-primary" data-action="buy-monthly" ${vip ? 'disabled' : ''}>${vip ? '已开通' : `${MONTHLY.price} 订阅`}</button>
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
      <nav class="menu menu-row"><button class="btn btn-primary" data-action="confirm-buy">模拟支付</button><button class="btn" data-action="close-modal">取消</button></nav>`)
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
      const key = button.dataset.setting as 'muted' | 'reducedMotion'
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
      case 'custom': this.actions.customize(id, { [target.dataset.field!]: target.dataset.value } as Partial<Customization>); break
      case 'start-level': this.actions.startLevel(id); break
      case 'claim': this.actions.claimMission(id); break
      case 'buy-pack': {
        const pack = PACKS.find(p => p.id === id)
        if (pack) this.confirmPurchase(pack)
        break
      }
      case 'confirm-buy': if (this.pendingPack) this.actions.buyPack(this.pendingPack); this.hideModal(); break
      case 'buy-monthly': this.actions.buyMonthly(); break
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
      const key = target.dataset.setting as 'muted' | 'reducedMotion'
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
  <div class="boot-logo">霓虹战车</div>
  <div class="boot-bar"><i></i></div>
  <div class="boot-label">正在启动车库系统…</div>
</section>

<div class="topbar" data-topbar>
  <div class="brand"><span class="brand-mark">◆</span><b>霓虹战车</b><small>NEON GARAGE</small></div>
  <div class="top-actions">
    <button class="coin-chip" data-action="go" data-id="shop" aria-label="金币商店">${ICON.coin}<b data-coins>0</b><i>+</i></button>
    <button class="icon-btn" data-action="go" data-id="settings" aria-label="设置">${ICON.gear}</button>
  </div>
</div>

<section class="screen screen-title" data-screen="title">
  <div class="title-hero">
    <span class="kicker">3D 战车 · 合作狩猎</span>
    <h1 class="hero-title"><span>霓虹</span><span>战车</span></h1>
    <p class="hero-sub">猎杀时刻</p>
    <p class="hero-copy">驾驶你的未来战车，驶入被怪物占领的霓虹都市。改装、升级、解锁传奇战车，与好友并肩把整片街区清空。</p>
    <nav class="hero-menu">
      <button class="btn btn-primary btn-xl" data-action="go" data-id="levels"><span>开始狩猎</span><em>闯关模式</em></button>
      <button class="btn" data-action="go" data-id="garage"><span>战车车库</span><em>${CARS.length} 辆战车</em></button>
      <button class="btn" data-action="go" data-id="online"><span>联机合作</span><em>2–4 人房间</em></button>
      <button class="btn btn-ghost" data-action="go" data-id="missions"><span>任务</span><em>领金币</em></button>
      <button class="btn btn-ghost" data-action="go" data-id="shop"><span>商店</span><em>礼包 · 月卡</em></button>
    </nav>
  </div>
  <div class="title-side">
    <div class="side-stat"><small>累计击杀</small><b>${this.save.data.stats.kills}</b></div>
    <div class="side-stat"><small>已解锁战车</small><b>${this.save.data.owned.length}<em>/${CARS.length}</em></b></div>
    <div class="side-stat"><small>最高连杀</small><b>×${this.save.data.stats.bestCombo}</b></div>
  </div>
  <footer class="title-foot"><span>WASD 驾驶 · 鼠标瞄准 · 左键/空格 开火 · Shift 冲刺 · E 技能</span><span class="vip-pill" data-vip>VIP 未开通</span></footer>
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
        <button class="touch-btn fire" data-touch="jump" aria-label="开火"><span>开火</span></button>
        <button class="touch-btn dash" data-touch="sprint" aria-label="冲刺"><span>冲刺</span></button>
        <button class="touch-btn skill" data-touch="interact" aria-label="技能"><span data-slot="skill-name">技能</span></button>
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
