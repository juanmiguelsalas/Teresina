const MASTER_GAIN = 0.28;
const NOISE_SEC = 2.0;
const CREAK_MIN_GAP = 4.5;
const GULL_MIN_GAP = 7.0;
const FOGHORN_GAP = 14.0;

// Genera un buffer de ruido marrón suave para oleaje y viento sin archivos externos.
function createNoiseBuffer(ctx) {
  const len = Math.floor(ctx.sampleRate * NOISE_SEC);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;

  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 2.8;
  }
  return buf;
}

/**
 * Paisaje sonoro procedural con Web Audio API:
 * oleaje, viento en jarcia, motor diésel, crujidos de casco, gaviotas, truenos, campana y sirena de niebla.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ready = false;

    this.creakTimer = 3;
    this.gullTimer = 5;
    this.fogTimer = 6;
    this.lastFlash = 0;
  }

  // Inicializa o reanuda AudioContext tras el primer gesto del usuario.
  unlock() {
    if (typeof window === 'undefined') {
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this._buildGraph();
      this.ready = true;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildGraph() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER_GAIN;
    this.master.connect(ctx.destination);

    const noiseBuf = createNoiseBuffer(ctx);

    // 1. Oleaje continuo (ruido pasa-bajo).
    const seaSrc = ctx.createBufferSource();
    seaSrc.buffer = noiseBuf;
    seaSrc.loop = true;
    this.seaFilter = ctx.createBiquadFilter();
    this.seaFilter.type = 'lowpass';
    this.seaFilter.frequency.value = 320;
    this.seaGain = ctx.createGain();
    this.seaGain.gain.value = 0.22;
    seaSrc.connect(this.seaFilter).connect(this.seaGain).connect(this.master);
    seaSrc.start();

    // 2. Viento en jarcia (ruido pasa-banda resonante).
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 620;
    this.windFilter.Q.value = 3.2;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.04;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();

    // 3. Motor diésel Ansaldo (Era II+) + rumor de draga (Era IV).
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 140;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  _isRunning() {
    return this.ready && !this.muted && Boolean(this.ctx) && this.ctx.state === 'running';
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.06);
    }
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlock();
    }
    return this.setMuted(this.muted);
  }

  // Sonido corto de madera/papel para interacciones de UI.
  playClick() {
    if (!this._isRunning()) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(this.master);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Campanada de iglesia / muelle en puerto.
  playBell() {
    if (this.muted) {
      return;
    }
    this.unlock();
    if (!this.ctx) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this._isRunning()) { this._triggerBell(); }
      }).catch(() => {});
      return;
    }
    if (this._isRunning()) {
      this._triggerBell();
    }
  }

  _triggerBell() {
    const now = this.ctx.currentTime;
    [520, 1046].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(idx === 0 ? 0.14 : 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
      osc.connect(g).connect(this.master);
      osc.onended = () => { osc.disconnect(); g.disconnect(); };
      osc.start(now);
      osc.stop(now + 2.3);
    });
  }

  _playCreak() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g).connect(this.master);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.34);
  }

  _playGull() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 1350 + Math.random() * 350;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.32);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(g).connect(this.master);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.36);
  }

  _playFoghorn() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 210;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    osc.connect(filt).connect(g).connect(this.master);
    osc.onended = () => { osc.disconnect(); filt.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 2.5);
  }

  _playThunder() {
    const now = this.ctx.currentTime + 0.45;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.8);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    osc.connect(g).connect(this.master);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 2.0);
  }

  update(dt, { waveAmp = 0.5, windForce = 1, speed = 0, motorOn = false, fog = 0, flash = 0, nearShore = true }) {
    if (!this._isRunning()) {
      return;
    }
    const now = this.ctx.currentTime;

    // Oleaje modulado por amplitud de ola y velocidad del barco.
    const seaLevel = Math.min(0.6, 0.14 + waveAmp * 0.2 + Math.abs(speed) * 0.015);
    this.seaGain.gain.setTargetAtTime(seaLevel, now, 0.18);
    this.seaFilter.frequency.setTargetAtTime(240 + waveAmp * 260 + Math.abs(speed) * 20, now, 0.2);

    // Silbido de viento en jarcia.
    const windLevel = windForce <= 0 ? 0.01 : Math.min(0.32, 0.03 + windForce * 0.075);
    this.windGain.gain.setTargetAtTime(windLevel, now, 0.25);
    this.windFilter.frequency.setTargetAtTime(420 + windForce * 220, now, 0.25);

    // Motor Ansaldo.
    const engLevel = motorOn ? Math.min(0.18, 0.05 + Math.abs(speed) * 0.009) : 0;
    this.engineGain.gain.setTargetAtTime(engLevel, now, 0.15);
    this.engineOsc.frequency.setTargetAtTime(38 + Math.abs(speed) * 3.4, now, 0.12);

    // Crujidos de casco en oleaje.
    this.creakTimer -= dt;
    if (this.creakTimer <= 0 && (waveAmp > 0.55 || Math.abs(speed) > 4)) {
      this._playCreak();
      this.creakTimer = CREAK_MIN_GAP + Math.random() * 5;
    }

    // Gaviotas cerca de costa/puerto.
    this.gullTimer -= dt;
    if (this.gullTimer <= 0 && nearShore && windForce < 3) {
      this._playGull();
      this.gullTimer = GULL_MIN_GAP + Math.random() * 8;
    }

    // Sirena de niebla.
    this.fogTimer -= dt;
    if (this.fogTimer <= 0 && fog > 0.004) {
      this._playFoghorn();
      this.fogTimer = FOGHORN_GAP + Math.random() * 6;
    }

    // Trueno tras relámpago.
    if (flash > 0.78 && this.lastFlash <= 0.78) {
      this._playThunder();
    }
    this.lastFlash = flash;
  }

  dispose() {
    if (this.ctx) {
      Promise.resolve(this.ctx.close()).catch(() => {});
      this.ctx = null;
    }
    this.master = null;
    this.seaFilter = null;
    this.seaGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.ready = false;
  }
}
