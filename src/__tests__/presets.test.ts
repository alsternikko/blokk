import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useBlokkStore } from '../store/useBlokkStore'
import { savePreset, loadPreset } from '../store/presets'

const initialState = useBlokkStore.getState()

describe('user presets P1/P2', () => {
  beforeEach(() => {
    // Node 25 ships its own global localStorage that shadows jsdom's and is unusable
    // without a backing file, so give each test a fresh in-memory Storage.
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => { data.set(k, String(v)) },
      removeItem: (k: string) => { data.delete(k) },
      clear: () => data.clear(),
    })
    useBlokkStore.setState(initialState, true)
  })

  it('restores effects, XY pad and rhythm settings', () => {
    const s = useBlokkStore.getState()
    s.toggleEffect('REVERB')
    s.toggleEffect('CHORUS')
    s.setXYPad(0.3, 0.7)
    s.setArpPattern('DOWN')
    s.setStrumSpeed('FAST')
    s.setRhythmRate('1/16')
    s.setWaveform('fm_bell')
    savePreset(0)

    useBlokkStore.setState(initialState, true)
    expect(useBlokkStore.getState().effects.REVERB.enabled).toBe(false)

    expect(loadPreset(0)).toBe(true)
    const after = useBlokkStore.getState()
    expect(after.effects.REVERB.enabled).toBe(true)
    expect(after.effects.CHORUS.enabled).toBe(true)
    expect(after.effects.DELAY.enabled).toBe(false)
    expect(after.xyPadX).toBe(0.3)
    expect(after.xyPadY).toBe(0.7)
    expect(after.arpPattern).toBe('DOWN')
    expect(after.strumSpeed).toBe('FAST')
    expect(after.rhythmRate).toBe('1/16')
    expect(after.waveform).toBe('fm_bell')
  })

  it('turns off effects that were off when the preset was saved', () => {
    savePreset(1)
    useBlokkStore.getState().toggleEffect('DELAY')
    expect(useBlokkStore.getState().effects.DELAY.enabled).toBe(true)

    loadPreset(1)
    expect(useBlokkStore.getState().effects.DELAY.enabled).toBe(false)
  })

  it('clears the soundscape name shown on the OLED', () => {
    savePreset(0)
    useBlokkStore.getState().setCurrentPresetId('nightcall')
    loadPreset(0)
    expect(useBlokkStore.getState().currentPresetId).toBeNull()
  })

  it('still loads presets saved before the new fields existed', () => {
    localStorage.setItem('blokk_preset_0', JSON.stringify({
      key: 'D', scale: 'NATURAL_MINOR', globalOctave: 1, mode: 'STRUM', bpm: 96,
      waveform: 'square', adsrPreset: 'PLUCK', joystickMode: 'DEFAULT',
      effects: { REVERB: { enabled: true } }, delayRate: '1/8', drumKit: 'TIGHTKIT',
    }))
    useBlokkStore.getState().setXYPad(0.4, 0.2)

    expect(loadPreset(0)).toBe(true)
    const after = useBlokkStore.getState()
    expect(after.key).toBe('D')
    expect(after.bpm).toBe(96)
    expect(after.effects.REVERB.enabled).toBe(true)
    // Missing fields keep their current values
    expect(after.xyPadX).toBe(0.4)
    expect(after.xyPadY).toBe(0.2)
  })

  it('returns false for an empty slot', () => {
    expect(loadPreset(1)).toBe(false)
  })
})
