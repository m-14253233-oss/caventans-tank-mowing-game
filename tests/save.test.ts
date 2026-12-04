import { describe, expect, it } from 'vitest'
import { defaultSave, parseSave } from '../src/engine/save'
import { addCoins, claimMission, missionProgress, MISSIONS, trackMission, vipMultiplier } from '../src/game/economy'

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

  it('rolls daily missions over and validates progress values', () => {
    const save = parseSave(JSON.stringify({ version: 2, missions: { date: '2000-01-01', progress: { kills: 99999 }, claimed: ['ghost'] } }), Date.parse('2026-12-04T00:00:00Z'))
    expect(save.missions.date).not.toBe('2000-01-01')
    expect(save.missions.progress).toEqual({})
    expect(save.missions.claimed).toEqual([])
  })
})

describe('economy', () => {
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
