/**
 * Low-level procedural Web Audio synthesizer driver for Teresina.
 * Generates maritime soundscapes procedurally without binary audio assets.
 */

export enum SoundFx {
  Wave = 'wave',
  Wind = 'wind',
  Creak = 'creak',
  Bell = 'bell',
  Engine = 'engine',
  Catch = 'catch',
}

export enum SoundState {
  Active = 'active',
  Muted = 'muted',
}

const MASTER_GAIN_LEVEL = 0.2
const BELL_FREQUENCY_HZ = 880
const ENGINE_BASE_PITCH_HZ = 55
const WAVE_DURATION_SEC = 2.0
const CREAK_DURATION_SEC = 0.8
const BELL_DURATION_SEC = 1.5

const LCG_MULTIPLIER = 1664525
const LCG_INCREMENT = 1013904223
const LCG_MODULUS = 4294967296
const LCG_HALF_MODULUS = 2147483648

export class SoundDriver {
  private static instance: SoundDriver | null = null
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private state: SoundState = SoundState.Active
  private rngSeed = 42

  private constructor() {
    this.initContext()
  }

  public static get(): SoundDriver {
    if (!SoundDriver.instance) {
      SoundDriver.instance = new SoundDriver()
    }

    return SoundDriver.instance
  }

  private nextNoiseSample(): number {
    this.rngSeed = (this.rngSeed * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS
    return this.rngSeed / LCG_HALF_MODULUS - 1
  }

  private initContext(): void {
    if (typeof window === 'undefined') {
      return
    }

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

    if (!AudioCtor) {
      return
    }

    try {
      this.ctx = new AudioCtor()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(MASTER_GAIN_LEVEL, this.ctx.currentTime)
      this.masterGain.connect(this.ctx.destination)
    } catch {
      this.ctx = null
      this.masterGain = null
    }
  }

  public setState(nextState: SoundState): void {
    this.state = nextState

    if (!this.masterGain || !this.ctx) {
      return
    }

    const targetGain = nextState === SoundState.Active ? MASTER_GAIN_LEVEL : 0
    this.masterGain.gain.setValueAtTime(targetGain, this.ctx.currentTime)
  }

  public getState(): SoundState {
    return this.state
  }

  public play(fx: SoundFx): void {
    if (this.state === SoundState.Muted) {
      return
    }

    if (!this.ctx || !this.masterGain) {
      return
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    switch (fx) {
      case SoundFx.Wave: {
        this.playWave()
        break
      }
      case SoundFx.Wind: {
        this.playWind()
        break
      }
      case SoundFx.Creak: {
        this.playCreak()
        break
      }
      case SoundFx.Bell: {
        this.playBell()
        break
      }
      case SoundFx.Engine: {
        this.playEngine()
        break
      }
      case SoundFx.Catch: {
        this.playCatch()
        break
      }
    }
  }

  /**
   * Generates ocean surge using bandpass filtered white noise buffer.
   */
  private playWave(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const length = Math.floor(this.ctx.sampleRate * WAVE_DURATION_SEC)
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < length; i++) {
      data[i] = this.nextNoiseSample()
    }

    const noise = this.ctx.createBufferSource()
    noise.buffer = buffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(220, this.ctx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(650, this.ctx.currentTime + 0.8)
    filter.frequency.exponentialRampToValueAtTime(180, this.ctx.currentTime + WAVE_DURATION_SEC)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.01, this.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.4, this.ctx.currentTime + 0.8)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + WAVE_DURATION_SEC)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    noise.start()
    noise.stop(this.ctx.currentTime + WAVE_DURATION_SEC)
  }

  /**
   * Generates whistle of Adriatic wind with frequency sweeping filter.
   */
  private playWind(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const length = Math.floor(this.ctx.sampleRate * 2.5)
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < length; i++) {
      data[i] = this.nextNoiseSample()
    }

    const noise = this.ctx.createBufferSource()
    noise.buffer = buffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 8
    filter.frequency.setValueAtTime(400, this.ctx.currentTime)
    filter.frequency.linearRampToValueAtTime(900, this.ctx.currentTime + 1.2)
    filter.frequency.linearRampToValueAtTime(350, this.ctx.currentTime + 2.5)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.02, this.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.25, this.ctx.currentTime + 1.0)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2.5)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    noise.start()
    noise.stop(this.ctx.currentTime + 2.5)
  }

  /**
   * Produces timber groan of wooden hull with pitch modulation.
   */
  private playCreak(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(120, this.ctx.currentTime)
    osc.frequency.linearRampToValueAtTime(85, this.ctx.currentTime + CREAK_DURATION_SEC)

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + CREAK_DURATION_SEC)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.ctx.currentTime + CREAK_DURATION_SEC)
  }

  /**
   * Harbor buoy or church bell sound with long metallic ring.
   */
  private playBell(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(BELL_FREQUENCY_HZ, this.ctx.currentTime)

    gain.gain.setValueAtTime(0.35, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + BELL_DURATION_SEC)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.ctx.currentTime + BELL_DURATION_SEC)
  }

  /**
   * Low rhythmic diesel thumping for motorized eras.
   */
  private playEngine(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(ENGINE_BASE_PITCH_HZ, this.ctx.currentTime)

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.ctx.currentTime + 0.5)
  }

  /**
   * Upward bell chime for valuable fish catch or haul.
   */
  private playCatch(): void {
    if (!this.ctx || !this.masterGain) {
      return
    }

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(523.25, this.ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(659.25, this.ctx.currentTime + 0.15)
    osc.frequency.exponentialRampToValueAtTime(783.99, this.ctx.currentTime + 0.3)

    gain.gain.setValueAtTime(0.25, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.6)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.ctx.currentTime + 0.6)
  }
}
