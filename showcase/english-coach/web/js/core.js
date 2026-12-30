// Shared helpers: safe HTML templating, API client, markdown, speech, small UI bits.

export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const part = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('')
  : v === false || v == null ? '' : esc(v));

/** Tagged template: every interpolation is escaped unless wrapped in raw()/html``. */
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += part(v) + strings[i + 1]; });
  return new Raw(out);
}
export function mount(el, tpl) { el.innerHTML = part(tpl); }

// ---------------------------------------------------------------- API
async function req(method, url, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.offline = !!data.offline;
    throw err;
  }
  return data;
}
export const api = {
  get: (u) => req('GET', u),
  post: (u, b = {}) => req('POST', u, b),
  put: (u, b = {}) => req('PUT', u, b),
  del: (u) => req('DELETE', u),
};

export async function streamChat(body, onChunk, signal) {
  let text = '';
  let meta = { chatId: 0, units: [], model: '' };
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      const e = new Error(d.error || `HTTP ${res.status}`);
      e.offline = !!d.offline;
      throw e;
    }
    meta = {
      chatId: Number(res.headers.get('X-Chat-Id')),
      units: (res.headers.get('X-Units') || '').split(',').filter(Boolean),
      model: decodeURIComponent(res.headers.get('X-Model') || ''),
    };
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      onChunk(text, meta);
    }
    text += dec.decode();
    onChunk(text, meta);
    return { text, aborted: false, ...meta };
  } catch (err) {
    if (err?.name === 'AbortError') return { text, aborted: true, ...meta };
    throw err;
  }
}

// ------------------------------------------------------------ markdown
/** Minimal markdown on pre-escaped text. Unit links render only for allowed ids. */
export function md(src, allowedUnits = null) {
  const inline = (s) => s
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/\[\[unit:([\w-]+)\|([^\]]+)\]\]/g, (m, id, title) =>
      (!allowedUnits || allowedUnits.includes(id) ? `<a href="#/unit/${id}">${title}</a>` : title));
  let out = '';
  let inList = false;
  for (const line of esc(src || '').split('\n')) {
    const li = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (li) {
      if (!inList) { out += '<ul>'; inList = true; }
      out += `<li>${inline(li[1])}</li>`;
      continue;
    }
    if (inList) { out += '</ul>'; inList = false; }
    const hd = line.match(/^#{1,4}\s+(.*)$/);
    if (hd) out += `<p><strong>${inline(hd[1])}</strong></p>`;
    else if (line.trim()) out += `<p>${inline(line)}</p>`;
  }
  if (inList) out += '</ul>';
  return raw(out);
}

// --------------------------------------------------------------- speech
let voices = [];
const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
export const englishVoices = () => voices.filter((v) => /^en/i.test(v.lang));

const VI_CHARS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
/** Keep only English sentences so an English voice does not read Vietnamese. */
export function englishOnly(text) {
  return String(text || '').replace(/[*_`#>]/g, '').split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => s.trim() && !VI_CHARS.test(s)).join(' ');
}
export function speak(text, rate) {
  if (!window.speechSynthesis || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/[*_`#]/g, ''));
  const pref = localStorage.getItem('voice');
  u.voice = voices.find((v) => v.name === pref)
    || voices.find((v) => /en[-_]US/i.test(v.lang) && /Samantha|Google US|Aria|Jenny|Ava/i.test(v.name))
    || voices.find((v) => /^en[-_]US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang)) || null;
  u.lang = u.voice?.lang || 'en-US';
  u.rate = Number(rate || localStorage.getItem('rate') || 0.95);
  speechSynthesis.speak(u);
}
export const canListen = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export function listen() {
  return new Promise((resolve, reject) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { reject(new Error('Trình duyệt không hỗ trợ nhận giọng nói')); return; }
    const r = new SR();
    r.lang = 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => resolve(e.results[0][0].transcript);
    r.onerror = (e) => reject(new Error(e.error === 'not-allowed' ? 'Chưa cho phép micro' : e.error));
    r.start();
  });
}

// ------------------------------------------------------------------ ui
export function toast(msg, ms = 2600) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
export const STATE_LABEL = {
  not_started: 'Chưa học', attempted: 'Đã mở', familiar: 'Quen', proficient: 'Thành thạo', mastered: 'Làm chủ',
};
export const dot = (s) => {
  const st = s || 'not_started';
  return html`<span class="dot ${st}" role="img" aria-label="${STATE_LABEL[st]}" title="${STATE_LABEL[st]}"></span>`;
};
export const trackStyle = (t) => `--track: var(--t-${t || 'core'})`;
export const PHASE_LABEL = { core: 'Bài chính', grammar: 'Ngữ pháp', supplement: 'Bổ trợ', gap: 'Vá lỗ hổng', topic: 'Theo mục tiêu' };
export const errText = (e) => (e.offline ? `AI chưa sẵn sàng — ${e.message}` : e.message);

export async function withBusy(btn, label, fn) {
  const old = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> ${esc(label)}`;
  try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = old; }
}
export function on(root, sel, type, fn) {
  root.addEventListener(type, (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });
}
export const unitLabel = (u) => (u ? `${u.num ? `${String(u.num).padStart(2, '0')} · ` : ''}${u.title}` : '');

// ------------------------------------------------------------ accessible SVGs
/** 5-beat Khan Mastery Arc SVG (4px grid, orthogonal connectors only). */
export function masteryArcSvg(state, hasBrief) {
  const rank = ['not_started', 'attempted', 'familiar', 'proficient', 'mastered'].indexOf(state);
  const done = [true, !!hasBrief, rank >= 2, rank >= 3, rank >= 4];
  const labels = ['1. Sách', '2. Tóm tắt', '3. Điền mẫu', '4. Luyện', '5. Làm chủ'];
  const xs = [40, 116, 192, 268, 344];
  const activeIdx = done.findIndex((d) => !d);
  const lines = xs.slice(0, -1).map((x, i) => {
    const color = done[i] && done[i + 1] ? 'var(--ok)' : 'var(--rule-strong)';
    return `<line x1="${x + 12}" y1="32" x2="${xs[i + 1] - 12}" y2="32" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
  }).join('');
  const nodes = xs.map((x, i) => {
    const isDone = done[i];
    const isCur = i === activeIdx;
    const fill = isDone ? 'var(--ok)' : 'var(--paper-raised)';
    const stroke = isDone ? 'var(--ok)' : isCur ? 'var(--link)' : 'var(--ink-2)';
    const mark = isDone
      ? `<path d="M${x - 4} 32l3 3 5 -6" fill="none" stroke="var(--on-accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<text x="${x}" y="36" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="${stroke}">${i + 1}</text>`;
    const weight = isCur || isDone ? '600' : '400';
    return `<g><circle cx="${x}" cy="32" r="12" fill="${fill}" stroke="${stroke}" stroke-width="2"/>${mark}<text x="${x}" y="64" text-anchor="middle" font-size="10.5" font-weight="${weight}" fill="var(--ink-2)">${esc(labels[i])}</text></g>`;
  }).join('');
  const doneCount = done.filter(Boolean).length;
  return raw(`<svg class="svg-card" viewBox="0 0 384 80" role="img" aria-label="Chu trình 5 nhịp Khan: hoàn thành ${doneCount} trên 5 bước">
    <title>Chu trình học 5 nhịp Khan Mastery</title>
    <desc>Đã đạt ${doneCount} trên 5 bước cho bài học này.</desc>
    ${lines}${nodes}
  </svg>`);
}

/** 14-day accessible SVG study minutes chart with dashed daily goal line. */
export function studyChartSvg(days, goal) {
  const safeGoal = Math.max(5, Number(goal) || 20);
  const maxMin = Math.max(safeGoal, ...days.map((d) => d.minutes));
  const yTop = 20;
  const yBase = 124;
  const height = yBase - yTop;
  const goalY = Math.round(yBase - (safeGoal / maxMin) * height);
  const bars = days.map((d, i) => {
    const x = 44 + i * 28;
    const h = Math.max(4, Math.round((d.minutes / maxMin) * height));
    const y = yBase - h;
    const fill = d.minutes >= safeGoal ? 'var(--accent)' : d.minutes > 0 ? 'var(--link)' : 'var(--paper-sunk)';
    return `<rect x="${x}" y="${y}" width="20" height="${h}" rx="4" fill="${fill}"><title>${esc(d.day)}: ${d.minutes} phút</title></rect>`;
  }).join('');
  const startLbl = days[0]?.day?.slice(5) || '';
  const midLbl = days[6]?.day?.slice(5) || '';
  const total = days.reduce((a, d) => a + d.minutes, 0);
  return raw(`<svg class="svg-card" viewBox="0 0 448 156" role="img" aria-label="Biểu đồ phút học 14 ngày: tổng ${total} phút, mục tiêu ${safeGoal} phút mỗi ngày">
    <title>Phút học 14 ngày qua</title>
    <desc>Tổng ${total} phút học, đường nét đứt biểu thị mục tiêu ${safeGoal} phút mỗi ngày.</desc>
    <line x1="40" y1="${yBase}" x2="436" y2="${yBase}" stroke="var(--rule-strong)" stroke-width="1"/>
    <line x1="40" y1="${goalY}" x2="436" y2="${goalY}" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="34" y="${goalY + 4}" text-anchor="end" font-size="10.5" font-family="var(--font-mono)" fill="var(--warn)">${safeGoal}′</text>
    <text x="34" y="${yBase + 4}" text-anchor="end" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">0</text>
    ${bars}
    <text x="44" y="144" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">${esc(startLbl)}</text>
    <text x="232" y="144" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">${esc(midLbl)}</text>
    <text x="432" y="144" text-anchor="end" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">Hôm nay</text>
  </svg>`);
}

/** Multi-skill CEFR horizontal bar profile SVG (4px grid, accessible, zero emojis). */
export function skillProfileSvg(skills) {
  const list = Array.isArray(skills) ? skills : [];
  if (!list.length) return raw('');
  const rowH = 36;
  const height = 24 + list.length * rowH;
  const barX = 128;
  const barW = 216;
  const rows = list.map((s, idx) => {
    const y = 20 + idx * rowH;
    const pct = Math.max(0, Math.min(100, Number(s.score_pct) || 0));
    const fillW = Math.max(6, Math.round((pct / 100) * barW));
    const color = s.status === 'strong' ? 'var(--ok)' : s.status === 'developing' ? 'var(--link)' : 'var(--warn)';
    const cefr = String(s.cefr || 'a2').toUpperCase();
    return `<g>
      <text x="4" y="${y + 16}" font-size="12" font-weight="600" fill="var(--ink)">${esc(s.label || s.key)}</text>
      <rect x="${barX}" y="${y + 4}" width="${barW}" height="16" rx="8" fill="var(--paper-sunk)"/>
      <rect x="${barX}" y="${y + 4}" width="${fillW}" height="16" rx="8" fill="${color}"/>
      <text x="${barX + barW + 10}" y="${y + 16}" font-size="11.5" font-family="var(--font-mono)" font-weight="700" fill="var(--ink)">${esc(cefr)}</text>
      <text x="416" y="${y + 16}" text-anchor="end" font-size="11" font-family="var(--font-mono)" fill="var(--ink-2)">${pct}%</text>
    </g>`;
  }).join('');
  const summary = list.map((s) => `${s.label}: ${String(s.cefr || '').toUpperCase()} (${s.score_pct}%)`).join(', ');
  return raw(`<svg class="svg-card" viewBox="0 0 420 ${height}" role="img" aria-label="Hồ sơ năng lực theo kỹ năng: ${esc(summary)}">
    <title>Biểu đồ năng lực đa kỹ năng</title>
    <desc>${esc(summary)}</desc>
    ${rows}
  </svg>`);
}
