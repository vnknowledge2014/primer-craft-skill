// Expressive Duolingo-inspired SVG companion: Orbi
// 6 states: idle | listening | celebrate | thinking | nudge | diffuse-nap
import { escapeHtml } from './dom.js';

let orbiSeq = 0;

const STATE_LABELS = {
  idle: { en: 'Orbi the owl mascot waiting calmly to practice', vi: 'Linh vật cú Orbi sẵn sàng luyện tập' },
  listening: { en: 'Orbi listening closely with sound wave arcs', vi: 'Orbi đang lắng nghe tập trung' },
  celebrate: { en: 'Orbi celebrating a correct answer with raised wings', vi: 'Orbi ăn mừng câu trả lời đúng' },
  thinking: { en: 'Orbi thinking through a grammar clue', vi: 'Orbi đang suy nghĩ gợi ý' },
  nudge: { en: 'Orbi offering a gentle study nudge', vi: 'Orbi nhắc nhẹ ôn bài' },
  'diffuse-nap': { en: 'Orbi resting calmly in diffuse learning mode', vi: 'Orbi nghỉ ngơi ở chế độ khuếch tán' },
};

export function renderMascot(state = 'idle', options = {}) {
  const valid = Object.hasOwn(STATE_LABELS, state) ? state : 'idle';
  const size = Number(options.size) || 76;
  const lang = options.lang === 'vi' ? 'vi' : 'en';
  const streak = Math.max(0, Number(options.streak) || 0);
  const message = options.message ? String(options.message) : '';
  const uid = `orbi-${++orbiSeq}`;
  const titleId = `${uid}-t`;
  const descId = `${uid}-d`;
  const desc = STATE_LABELS[valid][lang];

  const isNap = valid === 'diffuse-nap';
  const isCelebrate = valid === 'celebrate';
  const isListening = valid === 'listening';
  const isThinking = valid === 'thinking';
  const isNudge = valid === 'nudge';

  const leftWing = isCelebrate
    ? 'M26 56 L10 34 L22 30 L34 50 Z'
    : isNudge
      ? 'M28 58 L14 48 L18 68 L30 74 Z'
      : 'M30 56 L18 70 L28 78 L36 66 Z';

  const rightWing = isCelebrate
    ? 'M94 56 L110 34 L98 30 L86 50 Z'
    : isListening
      ? 'M90 56 L104 46 L100 66 L88 74 Z'
      : 'M90 56 L102 70 L92 78 L84 66 Z';

  const eyesMarkup = isNap
    ? `
      <path d="M40 50 H52" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
      <path d="M68 50 H80" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
    `
    : `
      <circle cx="46" cy="49" r="10" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.2"/>
      <circle cx="74" cy="49" r="10" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.2"/>
      <circle cx="${isThinking ? 49 : 46}" cy="${isThinking ? 46 : 49}" r="4.6" fill="var(--ink)"/>
      <circle cx="${isThinking ? 77 : 74}" cy="${isThinking ? 46 : 49}" r="4.6" fill="var(--ink)"/>
      <circle cx="${isThinking ? 50.5 : 47.6}" cy="${isThinking ? 44.5 : 47.4}" r="1.5" fill="var(--surface)"/>
      <circle cx="${isThinking ? 78.5 : 75.6}" cy="${isThinking ? 44.5 : 47.4}" r="1.5" fill="var(--surface)"/>
      ${isCelebrate ? '<path d="M38 36 L52 38" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/><path d="M82 36 L68 38" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>' : ''}
      ${isThinking ? '<path d="M38 37 L53 39" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/><path d="M67 35 L82 37" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>' : ''}
      ${isNudge ? '<path d="M38 39 L52 37" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/><path d="M68 37 L82 39" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>' : ''}
    `;

  const stateAccent = isCelebrate
    ? `
      <circle cx="20" cy="20" r="3" fill="var(--warn)"/>
      <circle cx="100" cy="18" r="3" fill="var(--ok)"/>
      <circle cx="60" cy="10" r="2.8" fill="var(--accent)"/>
      <circle cx="108" cy="54" r="2.2" fill="var(--warn)"/>
    `
    : isListening
      ? `
        <path class="orbi-wave" d="M104 42 V56" stroke="var(--ok)" stroke-width="2.5" stroke-linecap="round"/>
        <path class="orbi-wave" d="M111 36 V62" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/>
      `
      : isThinking
        ? `
          <circle cx="96" cy="24" r="3" fill="var(--accent)"/>
          <circle cx="104" cy="16" r="4" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
        `
        : isNap
          ? `
            <text x="88" y="28" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">Z</text>
            <text x="99" y="19" fill="var(--ok)" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">z</text>
          `
          : isNudge
            ? `
              <path d="M100 22 V30 M100 34 V36" stroke="var(--warn)" stroke-width="3" stroke-linecap="round"/>
            `
            : '';

  const ringColor = isNap ? 'var(--ok)' : isCelebrate ? 'var(--warn)' : 'var(--accent)';
  const bodyFill = isNap ? 'var(--ok-soft)' : 'var(--accent-soft)';

  const svg = `
    <svg class="orbi-svg" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-labelledby="${titleId} ${descId}">
      <title id="${titleId}">Orbi</title>
      <desc id="${descId}">${escapeHtml(desc)}</desc>
      <ellipse class="orbi-ring" cx="60" cy="64" rx="50" ry="15" fill="none" stroke="${ringColor}" stroke-width="2.4" stroke-dasharray="6 4"/>
      <path d="${leftWing}" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="${rightWing}" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="28" y="24" width="64" height="72" rx="30" fill="${bodyFill}" stroke="var(--ink)" stroke-width="2.4"/>
      <path d="M36 28 L42 16 L50 25 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M84 28 L78 16 L70 25 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="40" y="64" width="40" height="24" rx="12" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.5"/>
      ${eyesMarkup}
      <path d="M55 58 H65 L60 66 Z" fill="var(--warn)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="43" y="96" width="12" height="7" rx="3" fill="var(--warn)" stroke="var(--ink)" stroke-width="1.8"/>
      <rect x="65" y="96" width="12" height="7" rx="3" fill="var(--warn)" stroke="var(--ink)" stroke-width="1.8"/>
      ${stateAccent}
    </svg>
  `;

  const streakChip = streak > 0
    ? `<span class="orbi-streak" title="Study streak">
        <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1 C11 5 13 7.5 13 10.5 A5 5 0 0 1 3 10.5 C3 8 4.8 6.2 6.2 4.8 C6.4 6.5 7.4 7 8 7 C8.2 4.8 8 2.8 8 1 Z" fill="var(--warn)"/>
        </svg>
        ${streak}
      </span>`
    : '';

  if (!message && !streakChip) {
    return `<div class="orbi-wrap" data-state="${valid}"><div class="orbi-svg-box">${svg}</div></div>`;
  }

  return `
    <div class="orbi-wrap" data-state="${valid}">
      <div class="orbi-svg-box">${svg}</div>
      <div class="orbi-meta">
        ${streakChip}
        ${message ? `<div class="orbi-bubble">${escapeHtml(message)}</div>` : ''}
      </div>
    </div>
  `;
}
