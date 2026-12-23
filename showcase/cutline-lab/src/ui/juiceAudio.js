/**
 * Tiered deterministic game-feel ("juice") & adaptive quadratic WebAudio.
 * Zero Math.random() on motion; Audio muted by default until user gesture.
 */

let audioCtx = null;
let audioEnabled = false;
let juiceEnabled = true;
let tickIndex = 0;

export function setAudioEnabled(on) {
  audioEnabled = Boolean(on);
  if (audioEnabled && !audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioEnabled && audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

export function isAudioEnabled() {
  return audioEnabled;
}

export function setJuiceEnabled(on) {
  juiceEnabled = Boolean(on);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-juice', juiceEnabled ? 'on' : 'off');
  }
}

export function isJuiceEnabled() {
  return juiceEnabled;
}

function playTone(freq, duration, level, type = 'triangle') {
  if (!audioEnabled || !audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  // Quadratic gain approximates perceptual decibels
  const amp = Math.max(0.001, level * level * 0.25);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(amp, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function triggerSound(kind) {
  if (!audioEnabled) return;
  tickIndex += 1;
  // Deterministic +-3% pitch micro-variation
  const detune = 1 + ((tickIndex % 3) - 1) * 0.03;
  switch (kind) {
    case 'tick':
      playTone(440 * detune, 0.04, 0.35, 'square');
      break;
    case 'split':
      playTone(620 * detune, 0.07, 0.45, 'triangle');
      playTone(310, 0.06, 0.3, 'sine');
      break;
    case 'trim':
      playTone(500 * detune, 0.06, 0.4, 'triangle');
      break;
    case 'fault':
      playTone(190, 0.16, 0.5, 'sawtooth');
      break;
    case 'solve':
      playTone(523.25, 0.12, 0.45, 'triangle');
      setTimeout(() => playTone(659.25, 0.12, 0.45, 'triangle'), 70);
      setTimeout(() => playTone(783.99, 0.22, 0.5, 'triangle'), 140);
      break;
    default:
      playTone(392 * detune, 0.05, 0.3, 'sine');
      break;
  }
}

export function triggerJuice(tier, el) {
  if (!juiceEnabled || !el || typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  if (tier === 'light') {
    el.classList.remove('juice-pop');
    void el.offsetWidth;
    el.classList.add('juice-pop');
  } else if (tier === 'medium') {
    el.classList.remove('juice-pulse');
    void el.offsetWidth;
    el.classList.add('juice-pulse');
  } else if (tier === 'major') {
    // Deterministic trauma-squared kick: 0.6*sin(11t) + 0.4*sin(23t)
    const start = performance.now();
    const duration = 220;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const trauma = 1 - p;
      const mag = trauma * trauma * 3.5;
      const t = (now - start) / 1000;
      const dx = (0.6 * Math.sin(11 * t * Math.PI) + 0.4 * Math.sin(23 * t * Math.PI)) * mag;
      el.style.transform = p < 1 ? `translateX(${dx.toFixed(2)}px)` : '';
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
