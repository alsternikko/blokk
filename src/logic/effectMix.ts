import type { DelayRate, EffectType } from '../types/audio'

export interface EffectMixInput {
  effects: Record<EffectType, { enabled: boolean }>
  delayRate: DelayRate
  xyPadX: number
  xyPadY: number
}

export interface EffectMix {
  filterCutoffHz: number
  reverbWet: number
  delayWet: number
  chorusWet: number
}

// Levels an effect button sets when it is on.
const BUTTON_REVERB_WET = 0.4
const BUTTON_DELAY_WET = 0.3
const BUTTON_CHORUS_WET = 0.5
const BUTTON_FILTER_HZ = 2000
const OPEN_FILTER_HZ = 20000

// XY pad ranges: X sweeps the filter 80 Hz..20 kHz, Y raises reverb and delay.
const PAD_FILTER_MIN_HZ = 80
const PAD_FILTER_RANGE = 250
const PAD_REVERB_MAX = 0.6
const PAD_DELAY_MAX = 0.4

/**
 * Combines the effect buttons and the XY pad into one set of levels.
 * A button sets a floor (or for the filter a ceiling) and the pad can push further,
 * so both always have an effect and the result never depends on what was set first.
 * At the pad's rest position (x=1, y=0) the buttons alone decide.
 * A delay rate other than OFF turns delay on like the DELAY button does.
 */
export function computeEffectMix({ effects, delayRate, xyPadX, xyPadY }: EffectMixInput): EffectMix {
  const padCutoff = PAD_FILTER_MIN_HZ * Math.pow(PAD_FILTER_RANGE, xyPadX)
  const buttonCutoff = effects.FILTER.enabled ? BUTTON_FILTER_HZ : OPEN_FILTER_HZ
  const delayOn = effects.DELAY.enabled || delayRate !== 'OFF'

  return {
    filterCutoffHz: Math.min(buttonCutoff, padCutoff),
    reverbWet: Math.max(effects.REVERB.enabled ? BUTTON_REVERB_WET : 0, xyPadY * PAD_REVERB_MAX),
    delayWet: Math.max(delayOn ? BUTTON_DELAY_WET : 0, xyPadY * PAD_DELAY_MAX),
    chorusWet: effects.CHORUS.enabled ? BUTTON_CHORUS_WET : 0,
  }
}
