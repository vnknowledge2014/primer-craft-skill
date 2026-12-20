/**
 * Adaptive WebAudio synthesizer adapted from awesome-gamedev-agent-skills/audio-design.
 *  - Creates AudioContext ONLY inside a user gesture; muted by default.
 *  - Perceptual quadratic gain curve (gain = level^2).
 *  - Deterministic +/-3% micro-pitch variation on repeated ticks (no robotic buzz).
 *  - State-reactive timbre: healthy vs magnetized vs dry_jewel vs broken_pallet.
 */
class TickSynth {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.volume = 0.6; // 0..1 slider domain
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.ensureCtx();
    return this.enabled;
  }

  gainScale(base) {
    return base * (this.volume * this.volume);
  }

  playTick(isTock = false, fault = 'none', beatIndex = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Deterministic +/-3% micro-pitch drift so ticks sound physical
    const drift = 1 + 0.03 * Math.sin(beatIndex * 1.7 + 0.4);
    let baseFreq = isTock ? 1680 : 1860;
    let endFreq = 620;
    let wave = 'triangle';
    let peak = this.gainScale(0.16);
    let dur = 0.022;

    if (fault === 'magnetized') {
      baseFreq = isTock ? 2120 : 2340;
      endFreq = 920;
      wave = 'sawtooth';
      peak = this.gainScale(0.08);
      dur = 0.016;
    } else if (fault === 'dry_jewel') {
      baseFreq = isTock ? 920 : 1040;
      endFreq = 380;
      wave = 'sine';
      peak = this.gainScale(0.14);
      dur = 0.03;
    } else if (fault === 'broken_pallet') {
      baseFreq = 540;
      endFreq = 180;
      wave = 'square';
      peak = this.gainScale(0.05);
      dur = 0.018;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(baseFreq * drift, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur * 0.8);

    gain.gain.setValueAtTime(Math.max(0.0001, peak), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.005);
  }

  playDetent() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(Math.max(0.0001, this.gainScale(0.08)), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playSolveChord() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm triad
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.12), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }
}

export const tickSynth = new TickSynth();
