import './styles/main.css'
import * as THREE from 'three'
import { Audio } from './engine/audio'
import { Input } from './engine/input'
import { GameLoop } from './engine/loop'
import { Renderer, suggestQuality } from './engine/renderer'
import { SaveStore, defaultCustomization, todayKey, type SaveData } from './engine/save'
import { Battle, type OnlineEvent, type OnlinePlayer } from './game/battle'
import { carById, upgradeCost, upgradesFor } from './game/cars'
import { addCoins, AD_REWARD, claimMission, isVip, MONTHLY, trackMission, vipMultiplier, type Pack } from './game/economy'
import { Garage } from './game/garage'
import { levelById } from './game/levels'
import { loadBossModel } from './game/monsters'
import { bootstrapUrl, Connection } from './net/connection'
import { BUILD, decode, generateRoom, parseEnvelope, sanitizeName, validRoom, type Role, type RoomState } from './net/protocol'
import { inviteUrl, loadResume, resolveRoom, socketUrl, storeResume, writeRoom } from './net/session'
import { TouchControls } from './ui/touch'
import { Ui, type HudView, type OnlineView, type Screen } from './ui/ui'

const BOSS_URL = '/manus-storage/public/game/sha256/ebc458d04be388914baa3a1d63bbc067bf41e0cbf4897c57d602ab5f7ac78c98.glb'
const POSE_INTERVAL_MS = 33
const PING_INTERVAL_MS = 1000

async function boot(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const save = new SaveStore()
  const input = new Input(canvas)
  const audio = new Audio()
  const renderer = new Renderer(canvas, save.data.quality)
  const garage = new Garage(renderer.shadowMapSize)
  renderer.environment(garage.scene)
  garage.setCar(carById(save.data.selected), save.data.custom[save.data.selected] ?? defaultCustomization(carById(save.data.selected).paint))

  let mode: 'menu' | 'battle' = 'menu'
  let battle: Battle | null = null
  let onlineBattle = false
  let welcomed = false
  let role: Role = 'spectator'
  const invitedRoom = sanitizeName(new URLSearchParams(location.search).get('room') ?? '')
  let pendingInvite = validRoom(invitedRoom)
  let room = resolveRoom()
  let latency = 0
  let lastRoomSeq = -1
  let lastMonsterSeq = -1
  let lastPoseAt = 0
  let lastPingAt = 0
  let poseSeq = 0
  let paused = false
  let currentLevel = 'neon-city'
  let bossModel: THREE.Object3D | null = null
  let onlinePlayers: OnlinePlayer[] = []
  let name = `车手${Math.floor(10 + Math.random() * 89)}`

  const playerName = (() => {
    try {
      const stored = sessionStorage.getItem('neon_hunt.name')
      if (stored) return sanitizeName(stored)
      sessionStorage.setItem('neon_hunt.name', name)
    } catch { /* 隐私模式 */ }
    return name
  })()

  const applySettings = (data: SaveData) => {
    audio.setVolumes(data.musicVolume, data.sfxVolume, data.muted)
    if (battle) battle.reducedMotion = data.reducedMotion
  }

  const ui = new Ui(save, audio, {
    go: (screen: Screen) => go(screen),
    startLevel: id => startLevel(id),
    selectCar: id => {
      ui.viewId = id
      garage.setCar(carById(id), save.data.custom[id] ?? defaultCustomization(carById(id).paint))
      ui.refresh()
    },
    useCar: id => {
      if (!save.data.owned.includes(id)) return
      save.update({ selected: id })
      ui.viewId = id
      ui.refresh()
      connection.send(JSON.stringify({ type: 'car', car: id }))
    },
    unlockCar: id => unlockCar(id),
    upgradeCar: (id, stat) => upgradeCar(id, stat),
    customize: (id, patch) => customize(id, patch),
    claimMission: id => {
      const reward = claimMission(save.data, id)
      save.commit()
      ui.refresh()
      if (reward) {
        audio.play('levelup')
        ui.toast(`任务完成，获得 ${reward} 金币`, 'good')
      }
    },
    buyPack: pack => buyPack(pack),
    buyMonthly: () => buyMonthly(),
    claimVipDaily: () => claimVipDaily(),
    watchAd: () => ui.showAd(AD_REWARD),
    claimAdReward: () => {
      save.commit(d => addCoins(d, Math.round(AD_REWARD * vipMultiplier(d))))
      ui.refresh()
    },
    createRoom: () => connectRoom(generateRoom()),
    joinRoom: code => connectRoom(code),
    startOnline: () => connection.send(JSON.stringify({ type: 'start', level: currentLevel })),
    leaveRoom: () => leaveRoom(),
    copyInvite: () => {
      const url = inviteUrl(room)
      navigator.clipboard?.writeText(url).then(() => ui.toast('邀请链接已复制', 'good'), () => ui.toast(url, 'info'))
    },
    pause: open => togglePause(open),
    quitBattle: () => quitBattle(),
    restartBattle: () => {
      if (onlineBattle) quitBattle()
      else startLevel(currentLevel)
    },
    settings: patch => {
      const qualityChanged = patch.quality !== undefined && patch.quality !== save.data.quality
      save.update(patch)
      applySettings(save.data)
      if (qualityChanged) {
        renderer.applyQuality(save.data.quality)
        battle?.applyQuality(save.data.quality)
      }
    },
    setRoomCar: id => {
      save.update({ selected: id })
      connection.send(JSON.stringify({ type: 'car', car: id }))
    },
    toggleName: value => {
      name = sanitizeName(value)
      try { sessionStorage.setItem('neon_hunt.name', name) } catch { /* ignore */ }
      connection.send(JSON.stringify({ type: 'name', name }))
    },
  })
  applySettings(save.data)

  // ─── 连接 ───────────────────────────────────────────────────────────────

  const setOnline = (view: Partial<OnlineView>) => {
    ui.setOnline({ status: 'idle', room, role, state: null, message: '', ...view })
  }

  const connection = new Connection({
    state: state => {
      if (state === 'unavailable') setOnline({ status: 'unavailable' })
      else if (state === 'discovering' || state === 'connecting') setOnline({ status: 'connecting' })
    },
    text: text => receive(text),
    lost: code => {
      welcomed = false
      if (code === 4001) {
        connection.stop()
        setOnline({ status: 'error', message: '该座位已在另一个标签页中恢复。' })
        return
      }
      if (code === 1013) {
        connection.stop()
        setOnline({ status: 'error', message: '房间已满，请稍后再试。' })
        return
      }
      if (code === 1008) {
        connection.stop()
        setOnline({ status: 'error', message: '连接过于频繁，已被服务器断开。' })
        return
      }
      setOnline({ status: 'reconnecting' })
    },
  })

  const reject = (message: string) => {
    connection.stop()
    welcomed = false
    setOnline({ status: 'error', message })
  }

  function receive(text: string): void {
    const envelope = parseEnvelope(text)
    if (!envelope) return
    if (typeof envelope.marker === 'string' && envelope.marker !== BUILD) {
      reject('联机服务版本不匹配，请稍后重试。')
      return
    }
    const message = decode(text, room, lastRoomSeq, lastMonsterSeq)
    if (!message) return
    if (message.type === 'error') {
      reject('服务器拒绝了这条消息。')
      return
    }
    connection.confirmActivity()
    if (message.type === 'welcome') {
      welcomed = true
      role = message.role
      lastRoomSeq = -1
      lastMonsterSeq = -1
      latency = 0
      storeResume(room, connection.endpoint, message.resume_token)
      connection.send(JSON.stringify({ type: 'car', car: save.data.selected }))
      connection.send(JSON.stringify({ type: 'name', name: playerName }))
      setOnline({ status: 'lobby', role })
      audio.play('join')
    } else if (!welcomed) {
      return
    } else if (message.type === 'room') {
      lastRoomSeq = message.seq
      onRoom(message)
    } else if (message.type === 'pose') {
      if (battle && onlineBattle) battle.remotePose(message.seat, message.x, message.z, message.h)
    } else if (message.type === 'monsters') {
      lastMonsterSeq = message.seq
      if (battle && onlineBattle) battle.setMonsters(message.list.map(m => ({ id: m.id, kind: m.kind, x: m.x, z: m.z, hp: m.hp, maxHp: m.max_hp, heading: m.heading })))
    } else if (message.type === 'event') {
      if (battle && onlineBattle) {
        battle.onlineEvent({
          kind: message.kind, x: message.x, z: message.z, seat: message.seat || undefined,
          coins: message.coins, monster: message.monster, wave: message.wave, total: message.total,
        } as OnlineEvent)
      }
    } else if (message.type === 'pong') {
      const sample = (performance.now() - message.t) / 2000
      if (sample >= 0 && sample <= 1) latency = latency ? latency + (sample - latency) * 0.2 : sample
    }
  }

  function onRoom(state: RoomState): void {
    setOnline({ status: 'lobby', role, state })
    onlinePlayers = Object.entries(state.seats).filter(([, info]) => info.connected || info.playing).map(([seat, info]) => ({
      seat, name: info.name, car: info.car, hp: info.hp, maxHp: info.max_hp, kills: info.kills,
      coins: info.coins, alive: info.alive, connected: info.connected, respawn: info.respawn_ms,
    }))
    if (state.phase === 'live' && !battle) {
      enterOnlineBattle(state)
    }
    if (battle && onlineBattle) {
      battle.setOnlinePlayers(onlinePlayers)
      const me = state.seats[role as keyof typeof state.seats]
      if (me) battle.setOnlineHp(me.hp, me.max_hp)
    }
  }

  function enterOnlineBattle(state: RoomState): void {
    const def = carById(save.data.selected)
    const custom = save.data.custom[def.id] ?? defaultCustomization(def.paint)
    const level = state.level || currentLevel
    currentLevel = level
    disposeBattle()
    battle = new Battle(renderer, audio, level, def, upgradesFor(save.data.upgrades[def.id]), custom, bossModel, true, battleHooks(true), save.data.quality)
    battle.ownSeat = role
    battle.onShoot = data => connection.send(JSON.stringify({ type: 'shoot', ...data }))
    battle.reducedMotion = save.data.reducedMotion
    onlineBattle = true
    mode = 'battle'
    paused = false
    ui.show('hud')
    audio.unlock()
    void audio.startMusic()
    void audio.startEngine()
  }

  // ─── 战斗 ───────────────────────────────────────────────────────────────

  function battleHooks(online: boolean) {
    return {
      onCoins: (amount: number) => {
        save.commit(d => addCoins(d, Math.round(amount * vipMultiplier(d))))
        ui.refreshCoins()
      },
      onKill: (kind: string) => {
        save.commit(d => {
          d.stats.kills += 1
          trackMission(d, 'kills')
          if (kind === 'boss') {
            d.stats.bosses += 1
            trackMission(d, 'bosses')
          }
        })
      },
      onWave: () => undefined,
      onBoss: () => audio.play('boss'),
      onHp: () => undefined,
      onSkill: (skillName: string) => ui.toast(`${skillName} 已启动`, 'good'),
      onCombo: () => undefined,
      onEnd: (result: { victory: boolean; kills: number; coins: number; bossKills: number; combo: number; seconds: number }) => {
        finishBattle(result, online)
      },
      onToast: (text: string) => ui.toast(text, 'info'),
    }
  }

  function finishBattle(result: { victory: boolean; kills: number; coins: number; bossKills: number; combo: number; seconds: number }, online: boolean): void {
    if (!battle) return
    const stars = !online && result.victory ? 1 + (battle.playerHp / battle.maxHp > 0.5 ? 1 : 0) + (result.seconds < 240 ? 1 : 0) : 0
    save.commit(d => {
      d.stats.bestCombo = Math.max(d.stats.bestCombo, result.combo)
      if (online) {
        d.stats.onlineBattles += 1
        trackMission(d, 'online')
      } else {
        d.stats.battles += 1
        if (result.victory) {
          d.levelStars[currentLevel] = Math.max(d.levelStars[currentLevel] ?? 0, stars)
          const best = d.levelBest[currentLevel] ?? 0
          d.levelBest[currentLevel] = best ? Math.min(best, result.seconds) : result.seconds
          trackMission(d, 'clears')
        }
      }
    })
    battle.setPaused(true)
    ui.showResults({
      victory: result.victory, kills: result.kills, coins: result.coins, bossKills: result.bossKills,
      combo: result.combo, seconds: result.seconds, stars, levelName: levelById(currentLevel).name, online,
    })
    if (result.victory) audio.play('win')
  }

  function startLevel(id: string): void {
    const def = carById(save.data.selected)
    const custom = save.data.custom[def.id] ?? defaultCustomization(def.paint)
    currentLevel = id
    disposeBattle()
    battle = new Battle(renderer, audio, id, def, upgradesFor(save.data.upgrades[def.id]), custom, bossModel, false, battleHooks(false), save.data.quality)
    battle.reducedMotion = save.data.reducedMotion
    onlineBattle = false
    mode = 'battle'
    paused = false
    ui.show('hud')
    audio.unlock()
    void audio.startMusic()
    void audio.startEngine()
  }

  function disposeBattle(): void {
    if (!battle) return
    battle.dispose()
    battle = null
  }

  function quitBattle(): void {
    disposeBattle()
    onlineBattle = false
    mode = 'menu'
    paused = false
    audio.stopEngine()
    ui.hideModal()
    const id = ui.viewId || save.data.selected
    garage.setCar(carById(id), save.data.custom[id] ?? defaultCustomization(carById(id).paint))
    if (welcomed) {
      leaveRoom()
    } else {
      ui.show('garage')
    }
  }

  function togglePause(open: boolean): void {
    if (!battle || mode !== 'battle') return
    paused = open
    battle.setPaused(open)
    if (open) ui.showPause()
    else ui.hideModal()
  }

  // ─── 车库与商店 ─────────────────────────────────────────────────────────

  function unlockCar(id: string): void {
    const def = carById(id)
    if (save.data.owned.includes(id)) return
    if (def.vipOnly && !isVip(save.data)) {
      ui.toast('这辆战车仅限 VIP 会员解锁', 'bad')
      go('shop')
      return
    }
    if (save.data.coins < def.price) {
      ui.toast('金币不足，先去狩猎或领取任务奖励', 'bad')
      return
    }
    save.commit(d => {
      d.coins -= def.price
      d.owned.push(id)
      d.upgrades[id] = { speed: 1, attack: 1, armor: 1 }
      d.custom[id] = defaultCustomization(def.paint)
    })
    audio.play('levelup')
    ui.toast(`已解锁 ${def.name}`, 'good')
    ui.refresh()
    garage.setCar(def, save.data.custom[id])
  }

  function upgradeCar(id: string, stat: 'speed' | 'attack' | 'armor'): void {
    const def = carById(id)
    const up = upgradesFor(save.data.upgrades[id])
    const level = up[stat]
    if (level >= 10) return
    const baseCost = upgradeCost(def, level)
    const cost = isVip(save.data) ? Math.max(1, Math.round(baseCost * 0.85)) : baseCost
    if (save.data.coins < cost) {
      ui.toast('金币不足', 'bad')
      return
    }
    save.commit(d => {
      d.coins -= cost
      d.upgrades[id] = { ...up, [stat]: level + 1 }
      d.stats.upgrades += 1
      trackMission(d, 'upgrades')
    })
    audio.play('levelup')
    ui.refresh()
    garage.setCar(def, save.data.custom[id])
  }

  function customize(id: string, patch: Partial<SaveData['custom'][string]>): void {
    save.commit(d => {
      d.custom[id] = { ...(d.custom[id] ?? defaultCustomization(carById(id).paint)), ...patch }
    })
    audio.play('ui')
    ui.refresh()
    garage.setCar(carById(id), save.data.custom[id])
  }

  function buyPack(pack: Pack): void {
    const now = Date.now()
    if (pack.vip && !isVip(save.data)) {
      ui.toast('此礼包仅限有效 VIP 会员领取', 'bad')
      return
    }
    if (pack.oncePerWeek && save.data.vipPackAt > 0 && now - save.data.vipPackAt < 7 * 86_400_000) {
      ui.toast('VIP 每周补给每 7 天限领一次', 'info')
      return
    }
    if (pack.oncePerDay && now - save.data.dailyGiftAt <= 20 * 3600_000) {
      ui.toast('每日补给今日已领取', 'info')
      return
    }
    const total = pack.coins + pack.bonus
    save.commit(d => {
      addCoins(d, total)
      if (pack.oncePerWeek) d.vipPackAt = now
      else if (pack.oncePerDay) d.dailyGiftAt = now
    })
    audio.play('levelup')
    ui.refresh()
    ui.toast(`${pack.name}已到账 ${total.toLocaleString('zh-CN')} 金币`, 'good')
  }

  function buyMonthly(): void {
    if (isVip(save.data)) return
    const now = Date.now()
    save.commit(d => {
      d.vip = true
      d.vipUntil = now + MONTHLY.days * 86_400_000
      d.vipDailyAt = now
      addCoins(d, MONTHLY.daily)
    })
    audio.play('levelup')
    ui.refresh()
    ui.toast(`霓虹月卡已开通，首日签到 +${MONTHLY.daily} 金币，VIP 战车已解锁`, 'good')
  }

  function claimVipDaily(): void {
    if (!isVip(save.data)) {
      ui.toast('每日签到奖励为 VIP 专属，请先开通月卡', 'bad')
      return
    }
    const now = Date.now()
    if (save.data.vipDailyAt > 0 && todayKey(save.data.vipDailyAt) === todayKey(now)) {
      ui.toast('今日 VIP 签到奖励已领取', 'info')
      return
    }
    save.commit(d => {
      d.vipDailyAt = now
      addCoins(d, MONTHLY.daily)
    })
    audio.play('coin')
    ui.refresh()
    ui.toast(`VIP 每日签到 +${MONTHLY.daily} 金币`, 'good')
  }

  // ─── 联机 ───────────────────────────────────────────────────────────────

  function connectRoom(code: string): void {
    room = code
    writeRoom(room)
    welcomed = false
    lastRoomSeq = -1
    lastMonsterSeq = -1
    setOnline({ status: 'connecting', room, role: 'spectator' })
    audio.unlock()
    connection.discover(bootstrapUrl(location.href), BUILD, endpoint => socketUrl(endpoint, room, loadResume(room, endpoint)))
  }

  function leaveRoom(): void {
    pendingInvite = false
    connection.stop()
    welcomed = false
    role = 'spectator'
    onlineBattle = false
    disposeBattle()
    mode = 'menu'
    audio.stopEngine()
    setOnline({ status: 'idle', role: 'spectator', state: null })
    ui.show('online')
  }

  function go(screen: Screen): void {
    if (screen === 'online' && pendingInvite && !welcomed) {
      pendingInvite = false
      ui.show('online')
      connectRoom(room)
      return
    }
    if (screen === 'garage') {
      ui.viewId = save.data.selected
      garage.setCar(carById(ui.viewId), save.data.custom[ui.viewId] ?? defaultCustomization(carById(ui.viewId).paint))
    }
    if (screen === 'hud') return
    ui.show(screen)
    if (screen === 'title') void audio.startMusic()
  }

  // ─── 主循环 ─────────────────────────────────────────────────────────────

  const raycaster = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1)
  const aimPoint = new THREE.Vector3()

  const loop = new GameLoop({
    step: dt => {
      if (mode === 'battle' && battle && !paused) {
        const aim = input.method === 'touch' ? null : screenAim()
        battle.setInput({
          x: input.move.x,
          y: input.move.y,
          fire: input.held('jump'),
          aim,
          dash: input.consume('sprint'),
          skill: input.consume('interact'),
        })
        battle.step(dt)
        audio.setEngine(Math.min(1, Math.abs(input.move.y) + 0.15))
      }
    },
    render: (alpha, frameSeconds) => {
      input.update()
      if (mode === 'menu') {
        garage.update(frameSeconds)
        renderer.render(garage.scene, garage.camera)
      } else if (battle) {
        battle.render(frameSeconds)
        updateHud()
        publishPose()
      }
      if (input.consume('pause') && mode === 'battle') togglePause(!paused)
      connection.poll(frameSeconds)
      input.endFrame()
      void alpha
    },
  })

  function screenAim(): THREE.Vector3 | null {
    if (!battle || !input.pointer.active) return null
    const x = (input.pointer.x / window.innerWidth) * 2 - 1
    const y = -(input.pointer.y / window.innerHeight) * 2 + 1
    raycaster.setFromCamera(new THREE.Vector2(x, y), battle.camera)
    return raycaster.ray.intersectPlane(plane, aimPoint) ? aimPoint.clone() : null
  }

  function publishPose(): void {
    if (!battle || !onlineBattle || !welcomed) return
    const now = performance.now()
    if (now - lastPingAt > PING_INTERVAL_MS) {
      lastPingAt = now
      connection.send(JSON.stringify({ type: 'ping', t: Math.floor(now) }))
    }
    if (now - lastPoseAt < POSE_INTERVAL_MS) return
    const pose = battle.ownPose()
    poseSeq += 1
    const lat = Math.min(1000, Math.round(Math.max(0, latency) * 1000))
    if (connection.send(JSON.stringify({ type: 'pose', seq: poseSeq, ...pose, lat }))) lastPoseAt = now
  }

  function updateHud(): void {
    if (!battle) return
    const def = carById(save.data.selected)
    const view: HudView = {
      hp: battle.playerHp, maxHp: battle.maxHp, shield: battle.shieldActive, coins: battle.runCoins,
      kills: battle.runKills, combo: battle.comboCount, wave: battle.waveNumber,
      waveTotal: levelById(currentLevel).waves.length, levelName: levelById(currentLevel).name,
      online: onlineBattle, skill: def.skill === 'shield' ? '护盾' : def.skill === 'overdrive' ? '过载' : def.skill === 'emp' ? '电磁脉冲' : '维修',
      skillCooldown: battle.skillCooldownLeft, dashCooldown: battle.dashCooldownLeft, boss: battle.bossStatus,
      players: onlineBattle ? onlinePlayers : [], seat: role,
    }
    ui.updateHud(view)
  }

  // ─── 启动 ───────────────────────────────────────────────────────────────

  new TouchControls(document.getElementById('ui')!, input, () => mode === 'battle', action => {
    if (save.data.touchVibration && typeof navigator.vibrate === 'function') {
      const duration = action === 'jump' ? 9 : action === 'sprint' ? 17 : 24
      navigator.vibrate(duration)
    }
    if (save.data.touchSfx) {
      audio.play(action === 'jump' ? 'ui' : action === 'sprint' ? 'dash' : 'skill', { volume: 0.34 })
    }
  })
  ui.show('boot')

  if (save.data.quality === 'high') save.update({ quality: suggestQuality() })
  renderer.applyQuality(save.data.quality)

  loop.start()
  ui.show('title')
  void audio.startMusic()

  // Boss 模型较大：后台加载，绝不阻塞首屏。
  void loadBossModel(BOSS_URL).then(model => { bossModel = model }).catch(error => console.warn('Boss 模型加载失败，使用程序化模型', error))

  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true })

  ;(window as unknown as { __game: unknown }).__game = { get battle() { return battle }, ui, save, connection, startLevel, garage }
}

boot().catch(error => {
  console.error(error)
  const el = document.getElementById('ui')
  if (el) el.innerHTML = `<div class="fatal">游戏启动失败：${String((error as Error)?.message ?? error).replace(/[<>&]/g, '')}</div>`
})
