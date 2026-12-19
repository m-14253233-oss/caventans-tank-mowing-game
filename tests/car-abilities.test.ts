import { describe, expect, it } from 'vitest'
import { carAbility, carById } from '../src/game/cars'

describe('vehicle ultimate abilities', () => {
  it('gives every garage vehicle a distinct named ability and valid cooldown', () => {
    const ids = ['gale', 'anvil', 'scorpio', 'thunder', 'magma', 'aether', 'abyss', 'phantom', 'aurora-1', 'crusher-king', 'laser-hunter', 'flame-reaper', 'tesla-storm', 'quantum-reaper']
    const abilities = ids.map(id => carAbility(carById(id)))
    expect(abilities.map(ability => ability.kind)).toEqual([
      'whirlwind', 'breach', 'venom', 'storm', 'eruption', 'guardian', 'abyss', 'phase', 'prism', 'crush', 'hunt', 'reaper', 'magnet', 'quantum',
    ])
    expect(new Set(abilities.map(ability => ability.name)).size).toBe(ids.length)
    for (const ability of abilities) {
      expect(ability.name.length).toBeGreaterThan(0)
      expect(ability.desc.length).toBeGreaterThan(0)
      expect(ability.cooldown).toBeGreaterThanOrEqual(20)
      expect(ability.color).toMatch(/^#[0-9a-fA-F]{6}$/)
    }
  })

  it('keeps the existing base ability for other vehicles', () => {
    const unlisted = { ...carById('phantom'), id: 'unlisted-test-car', skill: 'overdrive' as const }
    expect(carAbility(unlisted)).toMatchObject({ kind: 'overdrive', cooldown: 22 })
  })
})
