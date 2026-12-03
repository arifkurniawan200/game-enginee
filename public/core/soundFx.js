/**
 * Zero-asset Web Audio API synthesizer for arcade party & racing sound effects,
 * looping chiptune BGM, and dynamic kart engine hum.
 * Safe no-op in headless Node tests or muted state.
 */
const BGM_PATTERNS = {
  lobby: {
    stepMs: 250,
    bass: [130.8, 0, 164.8, 0, 196.0, 0, 164.8, 0],
    lead: [523.3, 659.3, 784.0, 659.3, 587.3, 698.5, 659.3, 523.3],
  },
  party: {
    stepMs: 210,
    bass: [146.8, 146.8, 174.6, 0, 196.0, 196.0, 164.8, 0],
    lead: [587.3, 0, 698.5, 784.0, 880.0, 0, 784.0, 659.3],
  },
  race: {
    stepMs: 165,
    bass: [110.0, 110.0, 130.8, 146.8, 164.8, 164.8, 146.8, 130.8],
    lead: [440.0, 523.3, 659.3, 523.3, 587.3, 659.3, 784.0, 880.0],
  },
};

class SoundFx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMode = null;
    this.bgmTempo = 1.0;
    this.bgmStep = 0;
    this.bgmTimer = null;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.muted) {
      this.stopEngine();
      if (this.bgmTimer) {
        clearTimeout(this.bgmTimer);
        this.bgmTimer = null;
      }
    } else if (this.bgmMode && !this.bgmTimer) {
      this.scheduleNextBgmTick();
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  tone(freq, dur = 0.12, type = 'triangle', gainVal = 0.12, delay = 0, endFreq = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.25, gainVal = 0.16, filterFreq = 900) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  // --- Chiptune Arcade BGM Sequencer ---
  startBgm(mode = 'party', tempo = 1.0) {
    if (typeof window === 'undefined') return;
    const valid = BGM_PATTERNS[mode] ? mode : 'party';
    this.bgmTempo = Math.max(0.7, Math.min(1.4, tempo));
    if (this.bgmMode === valid && this.bgmTimer) return;
    this.bgmMode = valid;
    this.bgmStep = 0;
    if (this.bgmTimer) clearTimeout(this.bgmTimer);
    this.bgmTimer = null;
    if (!this.muted) {
      this.scheduleNextBgmTick();
    }
  }

  setBgmTempo(mult = 1.0) {
    this.bgmTempo = Math.max(0.7, Math.min(1.4, mult));
  }

  stopBgm() {
    this.bgmMode = null;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  scheduleNextBgmTick() {
    if (!this.bgmMode || this.muted || typeof window === 'undefined') return;
    const pat = BGM_PATTERNS[this.bgmMode];
    if (!pat) return;

    const i = this.bgmStep % pat.bass.length;
    this.bgmStep += 1;

    if (this.ctx && this.ctx.state === 'running') {
      const bFreq = pat.bass[i];
      const lFreq = pat.lead[i];
      if (bFreq > 0) this.tone(bFreq, 0.13, 'triangle', 0.032);
      if (lFreq > 0) this.tone(lFreq, 0.11, 'square', 0.018);
    }

    const delay = Math.round(pat.stepMs / this.bgmTempo);
    this.bgmTimer = setTimeout(() => this.scheduleNextBgmTick(), delay);
  }

  // --- Dynamic Kart Engine RPM Hum ---
  updateEngine(speedNorm = 0) {
    if (this.muted || typeof window === 'undefined') {
      this.stopEngine();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const norm = Math.max(0, Math.min(1.4, speedNorm));
    if (!this.engineOsc) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      gain.gain.value = 0.022;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    }

    const targetFreq = 58 + norm * 68;
    const targetGain = 0.016 + Math.min(1, norm) * 0.018;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.06);
  }

  stopEngine() {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
        this.engineGain?.disconnect();
      } catch {
        // ignore
      }
      this.engineOsc = null;
      this.engineGain = null;
    }
  }

  countdown(go = false) {
    if (go) {
      this.tone(587.3, 0.14, 'square', 0.11, 0);
      this.tone(880, 0.28, 'square', 0.13, 0.08);
    } else {
      this.tone(440, 0.14, 'triangle', 0.12);
    }
  }

  boost() {
    this.tone(240, 0.28, 'sawtooth', 0.1, 0, 780);
    this.tone(480, 0.22, 'triangle', 0.08, 0.06, 980);
  }

  driftSpark(tier = 1) {
    const f = tier >= 2 ? 780 : 560;
    this.tone(f, 0.08, 'sine', 0.08, 0, f * 1.25);
  }

  itemPickup() {
    this.tone(523.25, 0.07, 'square', 0.08, 0);
    this.tone(659.25, 0.07, 'square', 0.08, 0.06);
    this.tone(783.99, 0.1, 'square', 0.09, 0.12);
  }

  jump() {
    this.tone(260, 0.22, 'sine', 0.13, 0, 680);
  }

  hit() {
    this.noise(0.28, 0.22, 650);
    this.tone(150, 0.24, 'sawtooth', 0.14, 0, 48);
  }

  bombExplode() {
    this.noise(0.5, 0.28, 480);
    this.tone(110, 0.42, 'sawtooth', 0.18, 0, 32);
  }

  dice() {
    this.tone(420, 0.04, 'triangle', 0.08, 0);
    this.tone(520, 0.04, 'triangle', 0.08, 0.06);
    this.tone(610, 0.05, 'triangle', 0.09, 0.12);
  }

  step() {
    this.tone(520, 0.05, 'sine', 0.07, 0, 620);
  }

  capture() {
    this.tone(520, 0.1, 'sawtooth', 0.11, 0, 180);
    this.tone(760, 0.16, 'triangle', 0.11, 0.09, 980);
  }

  powerup() {
    this.tone(440, 0.08, 'triangle', 0.1, 0);
    this.tone(554, 0.08, 'triangle', 0.1, 0.06);
    this.tone(659, 0.08, 'triangle', 0.1, 0.12);
    this.tone(880, 0.18, 'triangle', 0.12, 0.18);
  }

  tick() {
    this.tone(880, 0.045, 'square', 0.06);
  }

  warning() {
    this.tone(310, 0.15, 'sawtooth', 0.11, 0, 210);
  }

  greenLight() {
    this.tone(660, 0.1, 'square', 0.11, 0);
    this.tone(990, 0.18, 'square', 0.12, 0.07);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.35 : 0.11, 'triangle', 0.12, idx * 0.1);
    });
  }

  horn() {
    this.tone(440, 0.08, 'sawtooth', 0.09, 0);
    this.tone(554.37, 0.14, 'sawtooth', 0.1, 0.09);
  }

  rouletteTick() {
    this.tone(1120, 0.03, 'square', 0.05);
  }

  correct() {
    this.tone(587.33, 0.08, 'triangle', 0.1, 0);
    this.tone(880, 0.18, 'triangle', 0.12, 0.07);
  }

  wrong() {
    this.tone(240, 0.14, 'sawtooth', 0.1, 0, 160);
    this.tone(175, 0.2, 'sawtooth', 0.1, 0.11, 130);
  }
}

export const soundFx = new SoundFx();
