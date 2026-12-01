import { describe, it, expect } from 'vitest'
import { computeEffectMix } from '../logic/effectMix'
import type { EffectMixInput } from '../logic/effectMix'
import { EFFECT_TYPES } from '../types/audio'
import type { EffectType } from '../types/audio'

function input(on: EffectType[] = [], rest: Partial<EffectMixInput> = {}): EffectMixInput {
  const effects = Object.fromEntries(
    EFFECT_TYPES.map((e) => [e, { enabled: on.includes(e) }]),
  ) as EffectMixInput['effects']
  return { effects, delayRate: 'OFF', xyPadX: 1, xyPadY: 0, ...rest }
}

describe('computeEffectMix', () => {
  it('is dry and open with no buttons and the pad at rest', () => {
    const mix = computeEffectMix(input())
    expect(mix.filterCutoffHz).toBeCloseTo(20000)
    expect(mix.reverbWet).toBe(0)
    expect(mix.delayWet).toBe(0)
    expect(mix.chorusWet).toBe(0)
  })

  it('uses the button levels when the pad is at rest', () => {
    const mix = computeEffectMix(input(['REVERB', 'DELAY', 'CHORUS', 'FILTER']))
    expect(mix.filterCutoffHz).toBe(2000)
    expect(mix.reverbWet).toBe(0.4)
    expect(mix.delayWet).toBe(0.3)
    expect(mix.chorusWet).toBe(0.5)
  })

  it('keeps button levels as a floor when the pad is moved a little', () => {
    const mix = computeEffectMix(input(['REVERB', 'DELAY'], { xyPadY: 0.1 }))
    expect(mix.reverbWet).toBe(0.4)
    expect(mix.delayWet).toBe(0.3)
  })

  it('lets the pad go further than the buttons', () => {
    const mix = computeEffectMix(input(['REVERB', 'DELAY'], { xyPadY: 1 }))
    expect(mix.reverbWet).toBeCloseTo(0.6)
    expect(mix.delayWet).toBeCloseTo(0.4)
  })

  it('works without any buttons on', () => {
    const mix = computeEffectMix(input([], { xyPadX: 0.5, xyPadY: 0.5 }))
    expect(mix.filterCutoffHz).toBeCloseTo(80 * Math.sqrt(250))
    expect(mix.reverbWet).toBeCloseTo(0.3)
    expect(mix.delayWet).toBeCloseTo(0.2)
  })

  it('takes the darker of the FILTER button and the pad', () => {
    expect(computeEffectMix(input(['FILTER'], { xyPadX: 0.9 })).filterCutoffHz).toBe(2000)
    expect(computeEffectMix(input(['FILTER'], { xyPadX: 0.2 })).filterCutoffHz)
      .toBeCloseTo(80 * Math.pow(250, 0.2))
  })

  it('turns delay on when a delay rate is set, even with the DELAY button off', () => {
    expect(computeEffectMix(input([], { delayRate: '1/8' })).delayWet).toBe(0.3)
    expect(computeEffectMix(input([], { delayRate: 'OFF' })).delayWet).toBe(0)
  })
})
