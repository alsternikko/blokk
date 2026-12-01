import { useBlokkStore } from './useBlokkStore'
import type { EffectType } from '../types/audio'

const PRESET_KEY_PREFIX = 'blokk_preset_'

interface PresetData {
  key: string
  scale: string
  globalOctave: number
  mode: string
  bpm: number
  waveform: string
  adsrPreset: string
  joystickMode: string
  effects: Record<string, { enabled: boolean }>
  delayRate: string
  drumKit: string
  // Added after the first version. Presets saved before then lack these fields
  // and keep the current values for them when loaded.
  arpPattern?: string
  arpChordMode?: string
  strumSpeed?: string
  rhythmRate?: string
  xyPadX?: number
  xyPadY?: number
}

function capturePreset(): PresetData {
  const s = useBlokkStore.getState()
  return {
    key: s.key,
    scale: s.scale,
    globalOctave: s.globalOctave,
    mode: s.mode,
    bpm: s.bpm,
    waveform: s.waveform,
    adsrPreset: s.adsrPreset,
    joystickMode: s.joystickMode,
    effects: { ...s.effects },
    delayRate: s.delayRate,
    drumKit: s.drumKit,
    arpPattern: s.arpPattern,
    arpChordMode: s.arpChordMode,
    strumSpeed: s.strumSpeed,
    rhythmRate: s.rhythmRate,
    xyPadX: s.xyPadX,
    xyPadY: s.xyPadY,
  }
}

export function savePreset(slot: 0 | 1): void {
  const data = capturePreset()
  localStorage.setItem(PRESET_KEY_PREFIX + slot, JSON.stringify(data))
}

export function loadPreset(slot: 0 | 1): boolean {
  const raw = localStorage.getItem(PRESET_KEY_PREFIX + slot)
  if (!raw) return false

  try {
    const data: PresetData = JSON.parse(raw)
    const s = useBlokkStore.getState()

    s.setKey(data.key as Parameters<typeof s.setKey>[0])
    s.setScale(data.scale as Parameters<typeof s.setScale>[0])
    s.setGlobalOctave(data.globalOctave)
    s.setMode(data.mode as Parameters<typeof s.setMode>[0])
    s.setBpm(data.bpm)
    s.setWaveform(data.waveform as Parameters<typeof s.setWaveform>[0])
    s.setAdsrPreset(data.adsrPreset as Parameters<typeof s.setAdsrPreset>[0])
    s.setJoystickMode(data.joystickMode as Parameters<typeof s.setJoystickMode>[0])
    s.setDelayRate(data.delayRate as Parameters<typeof s.setDelayRate>[0])
    s.setDrumKit(data.drumKit as Parameters<typeof s.setDrumKit>[0])

    if (data.arpPattern) s.setArpPattern(data.arpPattern as Parameters<typeof s.setArpPattern>[0])
    if (data.arpChordMode) s.setArpChordMode(data.arpChordMode as Parameters<typeof s.setArpChordMode>[0])
    if (data.strumSpeed) s.setStrumSpeed(data.strumSpeed as Parameters<typeof s.setStrumSpeed>[0])
    if (data.rhythmRate) s.setRhythmRate(data.rhythmRate as Parameters<typeof s.setRhythmRate>[0])
    if (typeof data.xyPadX === 'number' && typeof data.xyPadY === 'number') {
      s.setXYPad(data.xyPadX, data.xyPadY)
    }

    // Effects were saved from the start but never restored.
    if (data.effects) {
      const current = useBlokkStore.getState().effects
      ;(Object.keys(current) as EffectType[]).forEach((effect) => {
        const saved = data.effects[effect]
        if (saved && saved.enabled !== current[effect].enabled) {
          useBlokkStore.getState().toggleEffect(effect)
        }
      })
    }

    // A user preset is not a soundscape, so the OLED should stop showing the last soundscape name.
    s.setCurrentPresetId(null)

    return true
  } catch {
    return false
  }
}

export function hasPreset(slot: 0 | 1): boolean {
  return localStorage.getItem(PRESET_KEY_PREFIX + slot) !== null
}
