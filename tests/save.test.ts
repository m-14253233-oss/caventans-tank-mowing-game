import { describe, expect, it } from 'vitest'
import { defaultSave, parseSave, SaveStore, SAVE_KEY } from '../src/engine/save'
import { addCoins, claimMission, missionProgress, MISSIONS, MONTHLY, PACKS, trackMission, vipMultiplier } from '../src/game/economy'

const mission = MISSIONS[0]

describe('save', () => {
  it('falls back to defaults for missing, corrupt or foreign data', () => {
    expect(parseSave(null)).toEqual(defaultSave())
    expect(parseSave('{nope')).toEqual(defaultSave())
    expect(parseSave('[]')).toEqual(defaultSave())
    expect(parseSave(JSON.stringify({ version: 1, coins: 99 }))).toEqual(defaultSave())
  })

  it('clamps volumes, sanitizes cars and keeps at least the default car', () => {
    const save = parseSave(JSON.stringify({ version: 2, musicVolume: 5, sfxVolume: -1, quality: 'ultra', owned: ['ghost', 'gale'], selected: 'ghost' }))
    expect(save.musicVolume).toBe(1)
    expect(save.sfxVolume).toBe(0)
    expect(save.quality).toBe('high')
    expect(save.owned).toEqual(['anvil', 'gale'])
    expect(save.selected).toBe('anvil')
    expect(save.upgrades.gale).toEqual({ speed: 1, attack: 1, armor: 1 })
  })

  it('enables touch feedback by default for new and legacy saves and preserves opt-outs', () => {
    expect(defaultSave()).toMatchObject({ touchVibration: true, touchSfx: true })
    expect(parseSave(JSON.stringify({ version: 2 }))).toMatchObject({ touchVibration: true, touchSfx: true })
    expect(parseSave(JSON.stringify({ version: 2, touchVibration: false, touchSfx: false }))).toMatchObject({ touchVibration: false, touchSfx: false })
  })

  it('adds an independent VIP daily check-in timestamp to new and legacy saves', () => {
    expect(defaultSave().vipDailyAt).toBe(0)
    expect(parseSave(JSON.stringify({ version: 2, dailyGiftAt: 1234 }))).toMatchObject({ dailyGiftAt: 1234, vipDailyAt: 0 })
    expect(parseSave(JSON.stringify({ version: 2, vipDailyAt: 5678 })).vipDailyAt).toBe(5678)
  })

  it('persists leaderboard runs and selected language across SaveStore reloads', () => {
    const values = new Map<string, string>()
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
    const first = new SaveStore(storage as unknown as Storage)
    first.commit(d => { d.language = 'ja-JP'; d.records.unshift({ level: 'Neon City', kills: 42, coins: 560, bosses: 1, combo: 18, seconds: 91, victory: true, at: 1234 }) })
    const restored = new SaveStore(storage as unknown as Storage)
    expect(restored.data.language).toBe('ja-JP')
    expect(restored.data.records[0]).toMatchObject({ kills: 42, coins: 560, victory: true })
  })

  it('round-trips VIP custom paint and general save state through local storage', () => {
    const values = new Map<string, string>()
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
    const first = new SaveStore(storage as unknown as Storage)
    const vipUntil = Date.now() + 86_400_000
    const paint = { paint: '#ff22aa', rim: 'blade', roof: 'sensor', spoiler: 'wing', neon: '#66d9ff', decal: 'circuit' } as const
    first.commit(data => {
      data.owned.push('abyss')
      data.selected = 'abyss'
      data.coins = 9876
      data.vip = true
      data.vipUntil = vipUntil
      data.language = 'ko-KR'
      data.levelStars['neon-city'] = 3
      data.custom.abyss = { ...paint }
    })

    const persisted = JSON.parse(values.get(SAVE_KEY)!)
    expect(persisted.custom.abyss).toEqual(paint)
    const restored = new SaveStore(storage as unknown as Storage)
    expect(restored.data).toMatchObject({
      owned: ['anvil', 'abyss'], selected: 'abyss', coins: 9876,
      vip: true, vipUntil, language: 'ko-KR', levelStars: { 'neon-city': 3 },
    })
    expect(restored.data.custom.abyss).toEqual(paint)

    persisted.custom.abyss.paint = 'url(javascript:alert(1))'
    const sanitized = parseSave(JSON.stringify(persisted))
    expect(sanitized.custom.abyss.paint).toBe('#361c78')
  })

  it('adds a VIP weekly pack timestamp without breaking older saves', () => {
    expect(defaultSave().vipPackAt).toBe(0)
    expect(parseSave(JSON.stringify({ version: 2 })).vipPackAt).toBe(0)
    expect(parseSave(JSON.stringify({ version: 2, vipPackAt: 123456 })).vipPackAt).toBe(123456)
  })

  it('moves the untouched factory paint to the new purple-and-gold look but preserves player custom paint', () => {
    const oldFactory = { paint: '#ff5c78', neon: '#4dffd2', rim: 'sport', roof: 'none', spoiler: 'none', decal: 'none' }
    const customPaint = { ...oldFactory, paint: '#aabbcc' }
    const save = parseSave(JSON.stringify({ version: 2, owned: ['anvil', 'gale'], custom: { anvil: oldFactory, gale: customPaint } }))
    expect(save.custom.anvil.paint).toBe('#7046d8')
    expect(save.custom.anvil.neon).toBe('#e8c15c')
    expect(save.custom.gale.paint).toBe('#aabbcc')
  })

  it('rolls daily missions over and validates progress values', () => {
    const save = parseSave(JSON.stringify({ version: 2, missions: { date: '2000-01-01', progress: { kills: 99999 }, claimed: ['ghost'] } }), Date.parse('2026-12-04T00:00:00Z'))
    expect(save.missions.date).not.toBe('2000-01-01')
    expect(save.missions.progress).toEqual({})
    expect(save.missions.claimed).toEqual([])
  })
})

describe('economy', () => {
  it('advertises the VIP daily check-in as a 300-coin reward', () => {
    expect(MONTHLY.daily).toBe(300)
    expect(MONTHLY.desc).toContain('每日签到 +300 金币')
  })

  it('offers a free VIP-only weekly pack and advertises active-member perks', () => {
    const pack = PACKS.find(item => item.id === 'vip-weekly')
    expect(pack).toMatchObject({ coins: 1000, bonus: 500, free: true, oncePerWeek: true, vip: true })
    expect(MONTHLY.desc).toContain('升级 85 折')
    expect(MONTHLY.desc).toContain('每周免费 1,500 金币礼包')
  })

  it('tracks mission progress and pays the reward exactly once', () => {
    const save = defaultSave()
    const before = save.coins
    trackMission(save, mission.metric, mission.target)
    expect(missionProgress(save, mission)).toBe(mission.target)
    expect(claimMission(save, mission.id)).toBe(mission.reward)
    expect(save.coins).toBe(before + mission.reward)
    expect(claimMission(save, mission.id)).toBe(0)
  })

  it('refuses rewards before the target is met', () => {
    const save = defaultSave()
    expect(claimMission(save, mission.id)).toBe(0)
  })

  it('adds coins and counts them for missions', () => {
    const save = defaultSave()
    addCoins(save, 500)
    expect(save.coins).toBe(2000)
    expect(save.stats.coinsEarned).toBe(500)
  })

  it('applies the VIP multiplier only to active members', () => {
    const save = defaultSave()
    expect(vipMultiplier(save)).toBe(1)
    save.vip = true
    save.vipUntil = Date.now() + 86_400_000
    expect(vipMultiplier(save)).toBeGreaterThan(1)
    save.vipUntil = Date.now() - 1
    expect(vipMultiplier(save)).toBe(1)
  })
})
