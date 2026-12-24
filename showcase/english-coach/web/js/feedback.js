// Muted-by-default WebAudio synthesizer + deterministic Juice helper (primer-play).
// AudioContext is created strictly inside a user gesture handler.

let audioCtx = null;

export const isSoundOn = () => localStorage.getItem('sound') === '1';
export const setSoundOn = (on) => {
  localStorage.setItem('sound', on ? '1' : '0');
  if (on) playCue('click');
};

export const isJuiceOn = () => localStorage.getItem('juice') !== '0';
export const setJuiceOn = (on) => localStorage.setItem('juice', on ? '1' : '0');

function getCtx() {
  if (!isSoundOn()) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(ctx, freq, start, dur, level = 0.25, type = 'sine') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const variance = 1 + (((Math.round(freq + start * 100) % 7) - 3) * 0.01); // deterministic +/-3%
  osc.type = type;
  osc.frequency.setValueAtTime(freq * variance, start);
  const peak = Math.max(0.001, level * level * 0.28); // quadratic gain curve
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export function playCue(kind) {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  if (kind === 'click' || kind === 'flip') {
    tone(ctx, kind === 'flip' ? 420 : 520, t, 0.07, 0.45, 'triangle');
  } else if (kind === 'correct') {
    tone(ctx, 523.25, t, 0.14, 0.55, 'sine');
    tone(ctx, 659.25, t + 0.07, 0.18, 0.55, 'sine');
  } else if (kind === 'wrong') {
    tone(ctx, 220, t, 0.14, 0.45, 'triangle');
    tone(ctx, 185, t + 0.09, 0.16, 0.4, 'triangle');
  } else if (kind === 'mastery') {
    tone(ctx, 523.25, t, 0.18, 0.55, 'sine');
    tone(ctx, 659.25, t + 0.08, 0.18, 0.55, 'sine');
    tone(ctx, 783.99, t + 0.16, 0.28, 0.6, 'sine');
  }
}

export function triggerJuice(tier, el) {
  if (!el || !isJuiceOn()) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const cls = tier === 'major' ? 'shake' : tier === 'medium' ? 'detent' : 'pop';
  el.classList.remove('pop', 'detent', 'shake');
  void el.offsetWidth;
  el.classList.add(cls);
}
