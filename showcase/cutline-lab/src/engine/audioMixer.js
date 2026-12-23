/**
 * Real-time WebAudio Mixer with Voice Isolation EQ + DynamicsCompressor,
 * Sidechain Music Ducking, procedural preview synthesis, and instant
 * offline RMS speech-energy word aligner (no ML download required).
 */

export class StudioAudioMixer {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.dest = null;
    this.osc = null;
    this.voiceGain = null;
    this.musicGain = null;
    this.highpass = null;
    this.presence = null;
    this.lowpass = null;
    this.compressor = null;
    this.running = false;
  }

  ensureCtx() {
    if (this.ctx || typeof window === 'undefined') return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    this.dest = this.ctx.createMediaStreamDestination();

    // Voice isolation processing chain
    this.highpass = this.ctx.createBiquadFilter();
    this.highpass.type = 'highpass';
    this.highpass.frequency.value = 85;
    this.presence = this.ctx.createBiquadFilter();
    this.presence.type = 'peaking';
    this.presence.frequency.value = 3000;
    this.presence.Q.value = 1.2;
    this.presence.gain.value = 0;
    this.lowpass = this.ctx.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 16000;
    this.compressor = this.ctx.createDynamicsCompressor();
    this.voiceGain = this.ctx.createGain();
    this.voiceGain.gain.value = 0.0;
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.0;

    this.highpass.connect(this.presence);
    this.presence.connect(this.lowpass);
    this.lowpass.connect(this.compressor);
    this.compressor.connect(this.voiceGain);
    this.voiceGain.connect(this.ctx.destination);
    this.voiceGain.connect(this.dest);

    this.musicGain.connect(this.ctx.destination);
    this.musicGain.connect(this.dest);
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      const ctx = this.ensureCtx();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    } else {
      this.stopPreview();
    }
  }

  applyMix(state) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const iso = Boolean(state.audioMix?.voiceIsolation);
    this.highpass.frequency.setTargetAtTime(iso ? 120 : 20, now, 0.04);
    this.presence.gain.setTargetAtTime(iso ? 4.0 : 0.0, now, 0.04);
    this.lowpass.frequency.setTargetAtTime(iso ? 7200 : 18000, now, 0.04);
    const duck = Boolean(state.audioMix?.duckMusic);
    const voClip = state.clips.find((c) => c.trackId === 'A1');
    const speaking = voClip && state.playhead >= voClip.start && state.playhead <= voClip.start + voClip.duration;
    const mTarget = !this.running ? 0 : duck && speaking ? 0.04 : 0.14;
    this.musicGain.gain.setTargetAtTime(mTarget, now, 0.08);
    this.voiceGain.gain.setTargetAtTime(this.running && speaking ? 0.06 : 0, now, 0.05);
  }

  startPreview(state) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.running) return;
    this.running = true;

    const musicOsc = ctx.createOscillator();
    musicOsc.type = 'sine';
    musicOsc.frequency.value = 110;
    musicOsc.connect(this.musicGain);
    musicOsc.start();

    const voiceOsc = ctx.createOscillator();
    voiceOsc.type = 'triangle';
    voiceOsc.frequency.value = 220;
    voiceOsc.connect(this.highpass);
    voiceOsc.start();

    this.osc = { musicOsc, voiceOsc };
    this.applyMix(state);
  }

  stopPreview() {
    this.running = false;
    if (this.osc) {
      try {
        this.osc.musicOsc.stop();
        this.osc.voiceOsc.stop();
      } catch {
        // Ignore already-stopped oscillators
      }
      this.osc = null;
    }
    if (this.ctx && this.musicGain && this.voiceGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(0, now, 0.03);
      this.voiceGain.gain.setTargetAtTime(0, now, 0.03);
    }
  }

  getStream() {
    this.ensureCtx();
    return this.dest ? this.dest.stream : null;
  }
}

/**
 * Instant Offline Speech-Energy Word Aligner — segments active timeline windows
 * (or decoded AudioBuffer RMS peaks) into word-timed captions with zero ML download.
 */
export function alignWordsOffline(scriptText, totalDuration, deadAirStart = 0, audioBuffer = null) {
  const words = String(scriptText || 'Cutline edits real video inside your browser with Gemma4 Vision.')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return [];

  const start = Math.max(0, Math.min(totalDuration * 0.5, deadAirStart));
  const end = Math.max(start + 1.0, totalDuration - 0.3);

  if (audioBuffer && typeof audioBuffer.getChannelData === 'function') {
    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / words.length));
    const weights = words.map((_, i) => {
      let sum = 0;
      const offset = i * step;
      const lim = Math.min(data.length, offset + step);
      for (let j = offset; j < lim; j += 64) sum += Math.abs(data[j]);
      return Math.max(0.4, sum);
    });
    const totalW = weights.reduce((a, b) => a + b, 0);
    let cursor = start;
    return words.map((word, i) => {
      const dur = ((end - start) * weights[i]) / totalW;
      const cue = { start: Math.round(cursor * 100) / 100, end: Math.round((cursor + dur) * 100) / 100, word };
      cursor += dur;
      return cue;
    });
  }

  const slot = (end - start) / words.length;
  return words.map((word, i) => ({
    start: Math.round((start + i * slot) * 100) / 100,
    end: Math.round((start + (i + 1) * slot) * 100) / 100,
    word,
  }));
}
