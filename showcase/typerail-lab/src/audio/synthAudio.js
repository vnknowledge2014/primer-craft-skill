// Adaptive WebAudio Synth (muted by default; lazy AudioContext created on gesture)
// Uses quadratic volume curve (level * level) and deterministic +-3% pitch variation

let ctx = null;
let clickCount = 0;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, duration, level, type = 'sine', offset = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime + offset;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const amp = Math.max(0.0001, level * level * 0.25);

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(amp, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playFeedback(sound, enabled) {
  if (!enabled) return;
  clickCount += 1;
  // Deterministic +-3% pitch modulation across clicks
  const jitter = 1 + 0.03 * Math.sin(clickCount * 2.1);

  if (sound === 'tick') {
    playTone(520 * jitter, 0.075, 0.45, 'triangle');
    return;
  }
  if (sound === 'fault') {
    playTone(196 * jitter, 0.14, 0.55, 'sawtooth', 0);
    playTone(155 * jitter, 0.18, 0.45, 'triangle', 0.05);
    return;
  }
  if (sound === 'solve') {
    // Calm major triad chime
    playTone(523.25, 0.24, 0.55, 'sine', 0);
    playTone(659.25, 0.26, 0.5, 'sine', 0.08);
    playTone(783.99, 0.34, 0.55, 'sine', 0.16);
  }
}
