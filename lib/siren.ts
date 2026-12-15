/**
 * Web Audio siren for the SOS alarm. Loud, continuous, and CPU-cheap so the
 * browser can keep scheduling it reliably in a background tab.
 */

type SirenState = 'stopped' | 'running' | 'error'

export type SirenController = {
  start: () => Promise<void>
  stop: () => void
}

export function sirenSupported(): boolean {
  return typeof window !== 'undefined' && 'AudioContext' in window
}

export function startSiren(): SirenController {
  let ctx: AudioContext | null = null
  let osc: OscillatorNode | null = null
  let lfo: OscillatorNode | null = null
  let gainNode: GainNode | null = null
  let state: SirenState = 'stopped'

  const teardown = () => {
    try {
      lfo?.stop()
      osc?.stop()
      ctx?.close()
    } catch {
      // Already closed or never opened; nothing to clean up.
    }
    lfo = null
    osc = null
    gainNode = null
    ctx = null
  }

  const stop = () => {
    if (state === 'stopped') return
    state = 'stopped'
    teardown()
  }

  const start = async () => {
    if (state === 'running') return
    if (!sirenSupported()) throw new Error('Audio output is not available on this device.')
    teardown()
    try {
      ctx = new AudioContext()
      await ctx.resume()
      if (ctx.state !== 'running') throw new Error('Audio output was blocked by the device.')

      gainNode = ctx.createGain()
      // 0.5 keeps the waveform loud but undistorted; the device volume control does the rest.
      gainNode.gain.value = 0.5
      gainNode.connect(ctx.destination)

      osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = 800
      osc.connect(gainNode)

      lfo = ctx.createOscillator()
      lfo.type = 'square'
      lfo.frequency.value = 2
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 250
      lfo.connect(lfoGain)
      lfoGain.connect(osc.frequency)

      osc.start()
      lfo.start()
      state = 'running'
    } catch (err) {
      state = 'error'
      teardown()
      throw err
    }
  }

  return { start, stop }
}
