import * as Tone from 'tone'

let initialized = false
let recoveryInstalled = false

export async function initAudio(): Promise<void> {
  if (initialized) {
    await resumeAudio()
    return
  }
  await Tone.start()
  Tone.getDestination().volume.value = -6
  initialized = true
  installAudioRecovery()
}

export function setMasterVolume(db: number): void {
  Tone.getDestination().volume.value = Math.max(-60, Math.min(0, db))
}

export function isAudioReady(): boolean {
  return initialized && Tone.getContext().state === 'running'
}

// iOS (and Safari) can pause the AudioContext behind our back: a phone call,
// Siri, another app taking audio, the app going to the background, or the Mac
// sleeping under the simulator. The context then sits in 'suspended' or
// 'interrupted' (WebKit only) and nothing plays until it is resumed.
async function resumeAudio(): Promise<void> {
  const ctx = Tone.getContext().rawContext as AudioContext
  if (ctx.state === 'running' || ctx.state === 'closed') return
  try {
    await ctx.resume()
  } catch {
    // Not allowed without a user gesture yet; the next touch retries.
  }
}

function installAudioRecovery(): void {
  if (recoveryInstalled || typeof window === 'undefined') return
  recoveryInstalled = true

  const ctx = Tone.getContext().rawContext as AudioContext
  const tryResume = () => {
    if (document.visibilityState === 'visible') void resumeAudio()
  }

  // Back in the foreground.
  document.addEventListener('visibilitychange', tryResume)
  window.addEventListener('pageshow', tryResume)
  window.addEventListener('focus', tryResume)

  // Interrupted while visible (e.g. a call ends): try right away.
  ctx.addEventListener('statechange', tryResume)

  // If iOS still wants a gesture, the next touch anywhere brings sound back.
  // Capture phase so it runs before the touch plays a note.
  const onGesture = () => {
    if (ctx.state !== 'running') void resumeAudio()
  }
  window.addEventListener('pointerdown', onGesture, { capture: true, passive: true })
  window.addEventListener('touchend', onGesture, { capture: true, passive: true })
  window.addEventListener('keydown', onGesture, { capture: true })
}
