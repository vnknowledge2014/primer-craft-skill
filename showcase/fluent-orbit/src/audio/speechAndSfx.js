// Zero-cost browser audio (Web Audio API SFX, Web Speech TTS & Recognition)
// plus pure DOM-free spoken-word diffing for shadowing drills.

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(ctx, { freq, endFreq, startOffset = 0, duration = 0.1, type = 'sine', gain = 0.1 }) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(Math.max(0.0001, gain), now + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Play procedural Web Audio SFX with quadratic gain scaling.
 * Defaults to muted (`enabled = false`).
 */
export function playSfx(kind = 'pop', enabled = false, volume = 0.5) {
  if (!enabled) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const v = Math.max(0, Math.min(1, Number(volume) || 0));
  const qGain = v * v * 0.28;
  if (qGain <= 0.0001) return false;

  try {
    switch (kind) {
      case 'pop':
        scheduleTone(ctx, { freq: 520, endFreq: 680, duration: 0.06, type: 'triangle', gain: qGain * 0.65 });
        break;
      case 'correct':
        scheduleTone(ctx, { freq: 523.25, duration: 0.11, type: 'sine', gain: qGain * 0.85 });
        scheduleTone(ctx, { freq: 659.25, startOffset: 0.075, duration: 0.16, type: 'sine', gain: qGain * 0.9 });
        break;
      case 'wrong':
        scheduleTone(ctx, { freq: 240, endFreq: 175, duration: 0.18, type: 'sawtooth', gain: qGain * 0.55 });
        break;
      case 'streak':
        scheduleTone(ctx, { freq: 523.25, duration: 0.09, type: 'triangle', gain: qGain * 0.85 });
        scheduleTone(ctx, { freq: 659.25, startOffset: 0.07, duration: 0.09, type: 'triangle', gain: qGain * 0.9 });
        scheduleTone(ctx, { freq: 783.99, startOffset: 0.14, duration: 0.1, type: 'triangle', gain: qGain * 0.95 });
        scheduleTone(ctx, { freq: 1046.5, startOffset: 0.21, duration: 0.24, type: 'sine', gain: qGain });
        break;
      case 'chime':
        scheduleTone(ctx, { freq: 587.33, duration: 0.26, type: 'sine', gain: qGain * 0.7 });
        scheduleTone(ctx, { freq: 880, startOffset: 0.08, duration: 0.34, type: 'sine', gain: qGain * 0.55 });
        break;
      default:
        scheduleTone(ctx, { freq: 480, duration: 0.07, type: 'sine', gain: qGain * 0.6 });
    }
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false;
  try {
    window.speechSynthesis.cancel();
    return true;
  } catch {
    return false;
  }
}

export function speakText(text, { lang = 'en-GB', rate = 1.0, onEnd, onWord } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    if (typeof onEnd === 'function') onEnd({ supported: false });
    return false;
  }
  const clean = String(text || '').trim();
  if (!clean) {
    if (typeof onEnd === 'function') onEnd({ supported: true, empty: true });
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new window.SpeechSynthesisUtterance(clean);
    utter.lang = lang;
    utter.rate = Math.max(0.5, Math.min(1.8, Number(rate) || 1.0));

    const voices = window.speechSynthesis.getVoices?.() || [];
    const exactVoice = voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase());
    const prefixVoice = voices.find((v) => v.lang?.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (exactVoice || prefixVoice) {
      utter.voice = exactVoice || prefixVoice;
    }

    if (typeof onWord === 'function') {
      utter.onboundary = (ev) => {
        if (ev.name === 'word') {
          onWord({ charIndex: ev.charIndex, charLength: ev.charLength ?? 0 });
        }
      };
    }
    if (typeof onEnd === 'function') {
      utter.onend = () => onEnd({ supported: true });
      utter.onerror = (err) => onEnd({ supported: true, error: err?.error || 'speech-error' });
    }

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (typeof onEnd === 'function') onEnd({ supported: false });
    return false;
  }
}

export function startShadowRecognition({ lang = 'en-GB', onResult, onError, onEnd } = {}) {
  if (typeof window === 'undefined') {
    if (typeof onError === 'function') onError({ code: 'unsupported', message: 'Speech recognition requires a browser.' });
    return { supported: false, stop: () => {} };
  }

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) {
    if (typeof onError === 'function') {
      onError({ code: 'unsupported', message: 'SpeechRecognition is unavailable in this browser. Type your spoken phrase instead.' });
    }
    return { supported: false, stop: () => {} };
  }

  try {
    const recognition = new Rec();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let transcript = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) isFinal = true;
      }
      if (typeof onResult === 'function') {
        onResult({ transcript: transcript.trim(), isFinal });
      }
    };

    recognition.onerror = (event) => {
      if (typeof onError === 'function') {
        onError({ code: event?.error || 'error', message: `Microphone error: ${event?.error || 'unknown'}` });
      }
    };

    recognition.onend = () => {
      if (typeof onEnd === 'function') onEnd();
    };

    recognition.start();
    return {
      supported: true,
      stop: () => {
        try {
          recognition.stop();
        } catch {
          // ignore if already stopped
        }
      },
    };
  } catch (err) {
    if (typeof onError === 'function') {
      onError({ code: 'start-failed', message: err?.message || 'Unable to start microphone.' });
    }
    return { supported: false, stop: () => {} };
  }
}

function tokenizeNormalized(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .filter(Boolean);
}

/**
 * Pure DOM-free LCS word-level diff for IELTS shadowing drills.
 */
export function diffSpokenWords(target, spoken) {
  const targetWords = tokenizeNormalized(target);
  const spokenWords = tokenizeNormalized(spoken);

  if (targetWords.length === 0) {
    return {
      accuracy: spokenWords.length === 0 ? 100 : 0,
      matchedCount: 0,
      totalCount: 0,
      targetWords,
      spokenWords,
      diff: spokenWords.map((word) => ({ word, status: 'extra' })),
    };
  }

  const m = targetWords.length;
  const n = spokenWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (targetWords[i] === spokenWords[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const diff = [];
  let i = 0;
  let j = 0;
  let matchedCount = 0;
  while (i < m && j < n) {
    if (targetWords[i] === spokenWords[j]) {
      diff.push({ word: targetWords[i], status: 'match' });
      matchedCount += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ word: targetWords[i], status: 'missing' });
      i += 1;
    } else {
      diff.push({ word: spokenWords[j], status: 'extra' });
      j += 1;
    }
  }
  while (i < m) {
    diff.push({ word: targetWords[i], status: 'missing' });
    i += 1;
  }
  while (j < n) {
    diff.push({ word: spokenWords[j], status: 'extra' });
    j += 1;
  }

  const accuracy = Math.round((matchedCount / m) * 100);
  return {
    accuracy,
    matchedCount,
    totalCount: m,
    targetWords,
    spokenWords,
    diff,
  };
}
