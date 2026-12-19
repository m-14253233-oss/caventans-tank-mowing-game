import { describe, expect, it, vi } from 'vitest'
import { Audio } from '../src/engine/audio'

describe('Audio.setEngine safety', () => {
  function audioWithMock(rate = 1, currentTime = 2) {
    const setTargetAtTime = vi.fn()
    const audio = Object.create(Audio.prototype) as Audio
    Object.defineProperty(audio, 'ctx', { value: { currentTime } })
    Object.defineProperty(audio, 'engineSource', {
      value: { playbackRate: { setTargetAtTime, value: rate } },
    })
    return { audio, setTargetAtTime }
  }

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'uses a safe idle engine rate for invalid intensity %s', intensity => {
      const { audio, setTargetAtTime } = audioWithMock()
      audio.setEngine(intensity)
      expect(setTargetAtTime).toHaveBeenCalledWith(0.85, 2, 0.12)
      expect(setTargetAtTime.mock.calls.flat().every(value => typeof value !== 'number' || Number.isFinite(value))).toBe(true)
    },
  )

  it('clamps finite intensity to the supported playback-rate range', () => {
    const { audio, setTargetAtTime } = audioWithMock()
    audio.setEngine(3)
    expect(setTargetAtTime).toHaveBeenCalledWith(1.4, 2, 0.12)
  })

  it('does not schedule audio automation when AudioContext time is invalid', () => {
    const { audio, setTargetAtTime } = audioWithMock(1, Number.NaN)
    audio.setEngine(0.5)
    expect(setTargetAtTime).not.toHaveBeenCalled()
  })
})
