// 1:1 Interactive Lesson Studio: animated Concept Labs + directly solvable DK book exercises.
// Zero OS emojis; uses unified 1.75px stroke SVGs from icons.js.
import { html, raw, mount, on, toast, speak, canListen, listen, esc } from './core.js';
import { playCue, triggerJuice } from './feedback.js';
import { icon } from './icons.js';

const EX_TYPE_LABEL = {
  fill_blank: 'Điền trực tiếp',
  true_false: 'Nghe · Đúng / Sai',
  word_bank: 'Chọn từ vào ô',
  mcq: 'Trắc nghiệm',
  reorder: 'Ghép câu',
  speak_aloud: 'Luyện nói',
};

const CONTRACTIONS = [
  ["isn't", 'is not'], ["aren't", 'are not'], ["wasn't", 'was not'], ["weren't", 'were not'],
  ["don't", 'do not'], ["doesn't", 'does not'], ["didn't", 'did not'],
  ["haven't", 'have not'], ["hasn't", 'has not'], ["hadn't", 'had not'],
  ["won't", 'will not'], ["can't", 'cannot'], ["couldn't", 'could not'],
  ["wouldn't", 'would not'], ["shouldn't", 'should not'],
  ["i'm", 'i am'], ["you're", 'you are'], ["he's", 'he is'], ["she's", 'she is'],
  ["it's", 'it is'], ["we're", 'we are'], ["they're", 'they are'],
  ["name's", 'name is'], ["there's", 'there is'], ["that's", 'that is'],
];

const normText = (s) => String(s || '').toLowerCase()
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/[.!?,;]+$/, '').trim();

function expandContractions(s) {
  let out = normText(s);
  for (const [short, full] of CONTRACTIONS) {
    out = out.replace(new RegExp(`\\b${short.replace("'", "'")}\\b`, 'g'), full);
  }
  return out.replace(/\s+/g, ' ').trim();
}

const wordTokens = (s) => expandContractions(s).match(/[a-z0-9']+/g) || [];

function gradeItem(exType, item, given) {
  if (exType === 'true_false') {
    const exp = !!item.answer_bool;
    const act = typeof given === 'boolean' ? given : String(given).toLowerCase() === 'true';
    return { ok: act === exp && given !== undefined && given !== '', score: act === exp ? 100 : 0 };
  }
  if (exType === 'speak_aloud') {
    const target = wordTokens(item.model || item.answer || item.prompt || '');
    const got = new Set(wordTokens(given || ''));
    if (!target.length) return { ok: got.size > 0, score: got.size ? 100 : 0 };
    const hits = target.filter((w) => got.has(w)).length;
    const score = Math.round((hits / target.length) * 100);
    return { ok: score >= 65, score };
  }
  if (exType === 'reorder') {
    const e = wordTokens(item.answer || '');
    const g = wordTokens(given || '');
    const ok = e.length > 0 && e.join(' ') === g.join(' ');
    return { ok, score: ok ? 100 : 0 };
  }
  const cands = [item.answer || '', ...(item.accept || [])].filter(Boolean).map(expandContractions);
  const g = expandContractions(given || '');
  const ok = !!g && cands.includes(g);
  return { ok, score: ok ? 100 : 0 };
}

function playClip(audioUrl, fallbackText, sharedAudio) {
  if (audioUrl && sharedAudio) {
    sharedAudio.pause();
    sharedAudio.src = audioUrl;
    sharedAudio.currentTime = 0;
    sharedAudio.play().catch(() => speak(fallbackText));
    return;
  }
  speak(fallbackText);
}

function splitGapPrompt(prompt) {
  const parts = String(prompt || '').split(/_{2,}/);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join('___')];
  return [prompt, ''];
}

function renderTimelineSvg(events, activeIdx) {
  const ev = events[activeIdx] || events[0];
  const x1 = 44 + Math.round((ev.pos_start / 100) * 372);
  const x2 = 44 + Math.round((Math.max(ev.pos_start + 5, ev.pos_end) / 100) * 372);
  const width = Math.max(12, x2 - x1);
  const nowX = 230;
  const color = ev.kind === 'future' ? 'var(--link)' : ev.kind === 'interrupted' ? 'var(--warn)' : 'var(--accent)';
  const marker = ev.kind === 'point'
    ? `<circle cx="${x1}" cy="50" r="9" fill="${color}" stroke="var(--paper-raised)" stroke-width="2.5"/>`
    : ev.kind === 'interrupted'
      ? `<rect x="${x1}" y="42" width="${width}" height="16" rx="8" fill="${color}" opacity="0.28" stroke="${color}" stroke-width="2"/>
         <line x1="${Math.round((x1 + x2) / 2)}" y1="28" x2="${Math.round((x1 + x2) / 2)}" y2="72" stroke="var(--bad)" stroke-width="2.5"/>
         <circle cx="${Math.round((x1 + x2) / 2)}" cy="50" r="5" fill="var(--bad)"/>`
      : `<rect x="${x1}" y="42" width="${width}" height="16" rx="8" fill="${color}"/>`;
  return raw(`<svg class="svg-card timeline-svg" viewBox="0 0 460 104" role="img" aria-label="Trục thời gian thì: ${esc(ev.label)}">
    <title>Trục thời gian ngữ pháp</title>
    <desc>${esc(ev.sentence)}</desc>
    <line x1="36" y1="50" x2="424" y2="50" stroke="var(--rule-strong)" stroke-width="3" stroke-linecap="round"/>
    <polygon points="424,44 436,50 424,56" fill="var(--rule-strong)"/>
    <line x1="${nowX}" y1="24" x2="${nowX}" y2="76" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="${nowX}" y="18" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">HIỆN TẠI</text>
    <text x="44" y="92" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">QUÁ KHỨ</text>
    <text x="416" y="92" text-anchor="end" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-2)">TƯƠNG LAI</text>
    ${marker}
  </svg>`);
}

export function renderInteractiveStudio(container, opts) {
  const { unit, compiled, exerciseState, model, offline, onRefresh, onSubmitSection, onSaveVocab } = opts;
  const concepts = compiled.concepts || [];
  const exercises = compiled.exercises || [];
  const checklist = compiled.checklist || [];
  const exState = { ...(exerciseState || {}) };

  // Local interactive widget state
  const conceptState = concepts.map((c) => ({
    pairIdx: 0,
    isNeg: false,
    slotPicks: (c.slots || []).map(() => 0),
    shortForm: false,
    contrastMode: 'both',
    evIdx: 0,
    flipped: new Set(),
  }));

  // Local per-exercise draft state seeded from persisted exerciseState
  const drafts = exercises.map((ex) => {
    const saved = exState[ex.section || ex.title];
    const ans = saved?.answers && typeof saved.answers === 'object' ? { ...saved.answers } : {};
    return {
      answers: ans,
      checked: !!saved?.checked,
      activeGap: 0,
      hintsOpen: new Set(),
      modelOpen: new Set(),
      reorderPicked: {},
      speakingScores: {},
    };
  });

  // Mount into an isolated inner wrapper so re-mounting on tab switch never duplicates listeners.
  const rootEl = document.createElement('div');
  rootEl.className = 'studio-wrap';
  container.replaceChildren(rootEl);

  // Hidden shared player for quick per-item/card clips (preload="none" to prevent aborts)
  const sharedAudio = new Audio();
  sharedAudio.preload = 'none';

  const completedCount = () => exercises.filter((ex, idx) => drafts[idx].checked).length;

  function conceptHtml(c, ci) {
    const st = conceptState[ci];
    const secBadge = c.section ? html`<span class="chip track">${c.section}</span>` : '';
    const firstAudio = (c.audio_tracks || [])[0];
    let widget = '';

    if (c.widget === 'polarity_flip' && (c.polarity_pairs || []).length) {
      const pair = c.polarity_pairs[st.pairIdx] || c.polarity_pairs[0];
      const stmt = st.isNeg ? pair.neg_statement : pair.pos_statement;
      const verb = st.isNeg ? pair.neg_verb : pair.pos_verb;
      const tag = st.isNeg ? pair.neg_tag : pair.pos_tag;
      const fullSent = `${stmt} ${tag}`;
      const highlightedStmt = verb && stmt.includes(verb)
        ? raw(esc(stmt).replace(esc(verb), `<mark class="verb-pill ${st.isNeg ? 'neg' : 'pos'}">${esc(verb)}</mark>`))
        : stmt;
      widget = html`<div class="jigsaw-lab" data-ci="${ci}">
        <div class="spread" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:6px;flex-wrap:wrap">${c.polarity_pairs.map((p, pi) =>
            html`<button type="button" class="btn sm ${pi === st.pairIdx ? 'primary' : ''}" data-pol-idx="${ci}:${pi}">${p.subject}</button>`)}</div>
          <button type="button" class="btn sm" data-pol-flip="${ci}" aria-pressed="${String(st.isNeg)}">
            ${icon('repeat', '', 14)}<span>${st.isNeg ? '− Phủ định → + Khẳng định' : '+ Khẳng định → − Phủ định'}</span>
          </button>
        </div>
        <div class="jigsaw-stage ${st.isNeg ? 'is-neg' : 'is-pos'}" data-jigsaw="${ci}">
          <div class="jigsaw-piece left">
            <span class="jigsaw-tag-lbl">${st.isNeg ? 'VẾ PHỦ ĐỊNH (−)' : 'VẾ KHẲNG ĐỊNH (+)'}</span>
            <div class="jigsaw-text">${highlightedStmt}</div>
          </div>
          <div class="jigsaw-notch" aria-hidden="true">⇄</div>
          <div class="jigsaw-piece right">
            <span class="jigsaw-tag-lbl">${st.isNeg ? 'ĐUÔI KHẲNG ĐỊNH (+)' : 'ĐUÔI PHỦ ĐỊNH (−)'}</span>
            <div class="jigsaw-text"><mark class="verb-pill ${st.isNeg ? 'pos' : 'neg'}">${tag}</mark></div>
          </div>
        </div>
        <div class="spread" style="margin-top:8px;gap:8px;flex-wrap:wrap">
          <span class="small muted">${pair.note_vi || 'Hai vế luôn trái dấu nhau.'}</span>
          <button type="button" class="say small" data-play-url="${firstAudio?.url || ''}" data-play-txt="${fullSent}">${icon('volume', '', 14)} Nghe câu này</button>
        </div>
      </div>`;
    } else if (c.widget === 'slot_builder') {
      const slots = c.slots || [];
      const assembledRaw = slots.map((sl, si) => sl.options[st.slotPicks[si] % sl.options.length]).join(' ');
      let displaySent = assembledRaw;
      if (st.shortForm) {
        for (const ct of (c.contractions || [])) {
          displaySent = displaySent.replace(new RegExp(`\\b${ct.full.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), ct.short);
        }
      }
      widget = html`<div class="slot-lab" data-ci="${ci}">
        ${slots.length ? html`<div class="slot-stage">${slots.map((sl, si) => html`
          <button type="button" class="slot-btn" data-slot="${ci}:${si}" title="Chạm để đổi phương án">
            <span class="slot-lbl">${sl.label}</span>
            <b class="slot-val">${sl.options[st.slotPicks[si] % sl.options.length]}</b>
          </button>`)}</div>
          <div class="slot-preview spread">
            <span class="slot-result">${displaySent}</span>
            <div class="row" style="gap:6px">
              ${(c.contractions || []).length ? html`<button type="button" class="btn sm" data-contr="${ci}" aria-pressed="${String(st.shortForm)}">${st.shortForm ? 'Viết tắt' : 'Đầy đủ'}</button>` : ''}
              <button type="button" class="say small" data-play-url="${firstAudio?.url || ''}" data-play-txt="${displaySent}">${icon('volume', '', 14)} Nghe</button>
            </div>
          </div>` : ''}
      </div>`;
    } else if (c.widget === 'contrast_matrix' && (c.contrast_rows || []).length) {
      const mode = st.contrastMode;
      widget = html`<div class="contrast-lab" data-ci="${ci}">
        <div class="seg" role="group" aria-label="Chế độ so sánh" style="margin-bottom:10px">
          <button type="button" data-cmode="${ci}:left" aria-pressed="${String(mode === 'left')}">${c.left_label}</button>
          <button type="button" data-cmode="${ci}:both" aria-pressed="${String(mode === 'both')}">Cả hai</button>
          <button type="button" data-cmode="${ci}:right" aria-pressed="${String(mode === 'right')}">${c.right_label}</button>
        </div>
        <div class="contrast-rows">${c.contrast_rows.map((r) => html`
          <div class="contrast-row">
            ${r.situation ? html`<div class="small muted" style="font-weight:600;margin-bottom:4px">${r.situation}</div>` : ''}
            <div class="contrast-grid ${mode !== 'both' ? 'single' : ''}">
              ${mode !== 'right' ? html`<div class="contrast-cell left">
                <span class="chip">${c.left_label}</span>
                <div class="small" style="margin-top:4px">${r.left} <button type="button" class="say" data-play-txt="${r.left}" aria-label="Nghe">${icon('volume', '', 13)}</button></div>
              </div>` : ''}
              ${mode !== 'left' ? html`<div class="contrast-cell right">
                <span class="chip ok">${c.right_label}</span>
                <div class="small" style="margin-top:4px">${r.right} <button type="button" class="say" data-play-txt="${r.right}" aria-label="Nghe">${icon('volume', '', 13)}</button></div>
              </div>` : ''}
            </div>
            ${r.note_vi ? html`<div class="muted small" style="margin-top:4px">${r.note_vi}</div>` : ''}
          </div>`)}</div>
      </div>`;
    } else if (c.widget === 'timeline_machine' && (c.timeline_events || []).length) {
      const ev = c.timeline_events[st.evIdx] || c.timeline_events[0];
      widget = html`<div class="timeline-lab" data-ci="${ci}">
        <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">${c.timeline_events.map((item, ei) =>
          html`<button type="button" class="btn sm ${ei === st.evIdx ? 'primary' : ''}" data-ev="${ci}:${ei}">${item.label || `Ví dụ ${ei + 1}`}</button>`)}</div>
        ${renderTimelineSvg(c.timeline_events, st.evIdx)}
        <div class="kp spread" style="margin-top:8px;margin-bottom:0">
          <div><div style="font-weight:600">${ev.sentence}</div>${ev.note_vi ? html`<div class="small muted">${ev.note_vi}</div>` : ''}</div>
          <button type="button" class="say small" data-play-txt="${ev.sentence}">${icon('volume', '', 14)} Nghe</button>
        </div>
      </div>`;
    } else if (c.widget === 'vocab_deck' && (c.cards || []).length) {
      widget = html`<div class="vocab-deck-wrap">
        <div class="vocab-grid">${c.cards.map((card, ki) => {
          const isFlip = st.flipped.has(ki);
          return html`<div class="flip-card ${isFlip ? 'is-flipped' : ''}" data-flip="${ci}:${ki}" role="button" tabindex="0" aria-pressed="${String(isFlip)}" aria-label="Thẻ từ ${card.word}">
            <div class="flip-card-inner">
              <div class="flip-face front">
                ${card.num != null ? html`<span class="flip-num mono">#${card.num}</span>` : ''}
                <b class="flip-word">${card.word}</b>
                ${card.ipa ? html`<span class="mono small muted">${card.ipa}</span>` : ''}
                <button type="button" class="btn ghost sm flip-snd" data-play-url="${card.audio_url || ''}" data-play-txt="${card.word}" aria-label="Nghe ${card.word}">${icon('volume', '', 14)}<span>Nghe</span></button>
              </div>
              <div class="flip-face back">
                <b class="small">${card.meaning_vi}</b>
                ${card.example ? html`<span class="muted small">${card.example}</span>` : ''}
              </div>
            </div>
          </div>`;
        })}</div>
        ${onSaveVocab ? html`<button type="button" class="btn sm" data-save-deck="${ci}" style="margin-top:10px">${icon('plus', '', 14)}<span>Lưu ${c.cards.length} từ vào thẻ SM-2</span></button>` : ''}
      </div>`;
    }

    return html`<section class="card concept-lab">
      <div class="spread" style="margin-bottom:6px;gap:8px">
        <div class="row" style="gap:8px">${secBadge}<h2 style="margin:0;font-size:18px">${c.title}</h2></div>
        <span class="chip">${c.widget === 'polarity_flip' ? 'Lắp ghép đảo dấu' : c.widget === 'slot_builder' ? 'Khung ghép câu' : c.widget === 'contrast_matrix' ? 'So sánh đối chiếu' : c.widget === 'timeline_machine' ? 'Trục thời gian' : 'Thẻ lật 3D'}</span>
      </div>
      ${c.explanation_vi ? html`<p class="small muted">${c.explanation_vi}</p>` : ''}
      ${widget}
      ${c.tip_vi ? html`<div class="notice small btn-inline" style="margin-top:10px;width:100%">${icon('lightbulb', '', 14)}<span>${c.tip_vi}</span></div>` : ''}
      ${(c.examples || []).length && c.widget !== 'vocab_deck' ? html`<div class="ex-examples">${c.examples.map((ex) =>
        html`<div class="ex-example small">
          <span><b>${ex.en}</b>${ex.vi ? html` <span class="muted">— ${ex.vi}</span>` : ''}</span>
          <button type="button" class="say" data-play-txt="${ex.en}" aria-label="Nghe ví dụ">${icon('volume', '', 14)}</button>
        </div>`)}</div>` : ''}
    </section>`;
  }

  function exerciseHtml(ex, ei) {
    const dr = drafts[ei];
    const saved = exState[ex.section || ex.title];
    const tracks = ex.audio_tracks || [];
    const statusChip = dr.checked
      ? html`<span class="chip ${saved?.score >= 80 ? 'ok' : saved?.score >= 50 ? 'warn' : 'bad'}">Đúng ${saved?.correct ?? 0}/${ex.items.length}</span>`
      : html`<span class="chip">Chưa làm</span>`;

    const audioBar = tracks.length ? html`<div class="ex-audio-bar">
      <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
        <span class="chip ok">${icon('headphones', '', 13)} Audio mục ${ex.section} (${tracks.length})</span>
        ${tracks.length > 1 ? html`<select class="ex-aud-sel" data-exaud="${ei}" aria-label="Chọn track mục ${ex.section}">${tracks.map((t, ti) => html`<option value="${t.url}">${t.label || t.name}</option>`)}</select>` : ''}
      </div>
      <audio id="ex-audio-${ei}" controls preload="none" src="${tracks[0].url}"></audio>
      <div class="row" style="gap:6px">
        <button type="button" class="btn sm" data-ex-speed="${ei}:0.85">0.85×</button>
        <button type="button" class="btn sm" data-ex-speed="${ei}:1">1.0×</button>
      </div>
    </div>` : '';

    let itemsHtml = '';
    if (ex.type === 'fill_blank') {
      itemsHtml = html`<div class="ex-items">${ex.items.map((it, ii) => {
        const [before, after] = splitGapPrompt(it.prompt);
        const val = dr.answers[ii] ?? '';
        const res = dr.checked ? gradeItem(ex.type, it, val) : null;
        return html`<div class="ex-item ${res ? (res.ok ? 'is-right' : 'is-wrong') : ''}">
          <div class="inline-gap">
            <span class="unit-num">${it.num}.</span>
            <span>${before}</span>
            <input type="text" class="gap-input" data-gap="${ei}:${ii}" value="${val}" placeholder="…" autocomplete="off" spellcheck="false" aria-label="Ô trống ${it.num}">
            <span>${after}</span>
            ${it.audio_url ? html`<button type="button" class="say" data-play-url="${it.audio_url}" data-play-txt="${it.answer}" aria-label="Nghe câu ${it.num}">${icon('volume', '', 14)}</button>` : ''}
            ${it.hint ? html`<button type="button" class="btn ghost sm" data-hint="${ei}:${ii}" aria-label="Gợi ý câu ${it.num}">${icon('lightbulb', '', 14)}</button>` : ''}
          </div>
          ${dr.hintsOpen.has(ii) && !dr.checked ? html`<div class="hint small">${it.hint}</div>` : ''}
          ${res ? html`<div class="ex-fb small ${res.ok ? 'ok' : 'bad'}">
            <span>${res.ok ? '✓ Chính xác.' : `✗ Đáp án: ${it.answer}`}</span>
            ${it.explain_vi ? html`<span class="muted"> · ${it.explain_vi}</span>` : ''}
          </div>` : ''}
        </div>`;
      })}</div>`;
    } else if (ex.type === 'true_false') {
      itemsHtml = html`<div class="ex-items">${ex.items.map((it, ii) => {
        const val = dr.answers[ii];
        const res = dr.checked ? gradeItem(ex.type, it, val) : null;
        return html`<div class="ex-item ${res ? (res.ok ? 'is-right' : 'is-wrong') : ''}">
          <div class="spread" style="gap:8px;flex-wrap:wrap">
            <div class="row" style="gap:6px;flex:1;min-width:200px"><span class="unit-num">${it.num}.</span><span>${it.prompt}</span></div>
            <div class="seg tf-seg" role="group" aria-label="Đúng hay sai câu ${it.num}">
              <button type="button" data-tf="${ei}:${ii}:true" aria-pressed="${String(val === true)}">True</button>
              <button type="button" data-tf="${ei}:${ii}:false" aria-pressed="${String(val === false)}">False</button>
            </div>
          </div>
          ${res ? html`<div class="ex-fb small ${res.ok ? 'ok' : 'bad'}">
            <span>${res.ok ? '✓ Chính xác.' : `✗ Đáp án: ${it.answer_bool ? 'True' : 'False'}`}</span>
            ${it.explain_vi ? html`<span class="muted"> · ${it.explain_vi}</span>` : ''}
          </div>` : ''}
        </div>`;
      })}</div>`;
    } else if (ex.type === 'word_bank') {
      const usedSet = new Set(Object.values(dr.answers).filter(Boolean));
      itemsHtml = html`
        <div class="bank-chips" aria-label="Kho cụm từ">${(ex.bank || []).map((phrase) =>
          html`<button type="button" class="tile bank-chip ${usedSet.has(phrase) ? 'used' : ''}" data-bank="${ei}" data-phrase="${phrase}">${phrase}</button>`)}</div>
        <div class="ex-items">${ex.items.map((it, ii) => {
          const [before, after] = splitGapPrompt(it.prompt);
          const val = dr.answers[ii] || '';
          const res = dr.checked ? gradeItem(ex.type, it, val) : null;
          return html`<div class="ex-item ${res ? (res.ok ? 'is-right' : 'is-wrong') : ''}">
            <div class="inline-gap">
              <span class="unit-num">${it.num}.</span>
              <span>${before}</span>
              <button type="button" class="gap-slot ${dr.activeGap === ii ? 'active' : ''} ${val ? 'filled' : ''}" data-slotpick="${ei}:${ii}">${val || 'Chạm để điền'}</button>
              <span>${after}</span>
            </div>
            ${res ? html`<div class="ex-fb small ${res.ok ? 'ok' : 'bad'}">
              <span>${res.ok ? '✓ Chính xác.' : `✗ Đáp án: ${it.answer}`}</span>
              ${it.explain_vi ? html`<span class="muted"> · ${it.explain_vi}</span>` : ''}
            </div>` : ''}
          </div>`;
        })}</div>`;
    } else if (ex.type === 'mcq') {
      itemsHtml = html`<div class="ex-items">${ex.items.map((it, ii) => {
        const val = dr.answers[ii] || '';
        const res = dr.checked ? gradeItem(ex.type, it, val) : null;
        return html`<div class="ex-item ${res ? (res.ok ? 'is-right' : 'is-wrong') : ''}">
          <div class="row" style="gap:6px;margin-bottom:6px"><span class="unit-num">${it.num}.</span><b>${it.prompt}</b>
            ${it.audio_url ? html`<button type="button" class="say" data-play-url="${it.audio_url}" data-play-txt="${it.answer}" aria-label="Nghe">${icon('volume', '', 14)}</button>` : ''}</div>
          <div class="opts">${(it.options || []).map((opt) =>
            html`<button type="button" class="opt ${res ? (opt === it.answer ? 'right' : opt === val ? 'wrong' : '') : ''}" data-mcq="${ei}:${ii}" data-opt="${opt}" aria-pressed="${String(val === opt)}">${opt}</button>`)}</div>
          ${res ? html`<div class="ex-fb small ${res.ok ? 'ok' : 'bad'}">
            <span>${res.ok ? '✓ Chính xác.' : `✗ Đáp án: ${it.answer}`}</span>
            ${it.explain_vi ? html`<span class="muted"> · ${it.explain_vi}</span>` : ''}
          </div>` : ''}
        </div>`;
      })}</div>`;
    } else if (ex.type === 'reorder') {
      itemsHtml = html`<div class="ex-items">${ex.items.map((it, ii) => {
        const tiles = it.tiles || [];
        const picked = dr.reorderPicked[ii] || (dr.answers[ii] ? [] : []);
        const usedIdx = new Set(picked);
        const built = picked.map((idx) => tiles[idx]).join(' ') || (dr.answers[ii] || '');
        const res = dr.checked ? gradeItem(ex.type, it, built) : null;
        return html`<div class="ex-item ${res ? (res.ok ? 'is-right' : 'is-wrong') : ''}">
          <div class="small muted" style="margin-bottom:4px"><span class="unit-num">${it.num}.</span> Chạm từ để ghép câu:</div>
          <div class="tiles answer">${picked.length ? picked.map((ti, pi) => html`<button type="button" class="tile" data-re-un="${ei}:${ii}:${pi}">${tiles[ti]}</button>`) : html`<span class="muted small">${built || '…'}</span>`}</div>
          <div class="tiles" style="margin-top:6px">${tiles.map((t, ti) => usedIdx.has(ti) ? '' : html`<button type="button" class="tile" data-re-pk="${ei}:${ii}:${ti}">${t}</button>`)}</div>
          <div class="row" style="margin-top:6px;gap:6px">
            <button type="button" class="btn ghost sm" data-re-reset="${ei}:${ii}">${icon('reset', '', 13)} Xếp lại</button>
          </div>
          ${res ? html`<div class="ex-fb small ${res.ok ? 'ok' : 'bad'}">
            <span>${res.ok ? '✓ Chính xác.' : `✗ Đáp án: ${it.answer}`}</span>
            ${it.explain_vi ? html`<span class="muted"> · ${it.explain_vi}</span>` : ''}
          </div>` : ''}
        </div>`;
      })}</div>`;
    } else if (ex.type === 'speak_aloud') {
      itemsHtml = html`<div class="ex-items">${ex.items.map((it, ii) => {
        const said = dr.answers[ii] || '';
        const sc = dr.speakingScores[ii];
        const showModel = dr.modelOpen.has(ii) || dr.checked;
        return html`<div class="ex-item ${sc != null ? (sc >= 65 ? 'is-right' : 'is-wrong') : ''}">
          <div class="speak-row spread" style="gap:8px;flex-wrap:wrap">
            <div class="row" style="gap:6px;flex:1;min-width:190px"><span class="unit-num">${it.num}.</span><span>${it.prompt}</span></div>
            <div class="row" style="gap:6px">
              <button type="button" class="btn sm" data-play-url="${it.audio_url || ''}" data-play-txt="${it.model || it.prompt}">${icon('volume', '', 14)}<span>Nghe</span></button>
              ${canListen() ? html`<button type="button" class="btn sm primary" data-spk-mic="${ei}:${ii}">${icon('mic', '', 14)}<span>Nói</span></button>` : ''}
              <button type="button" class="btn ghost sm" data-spk-model="${ei}:${ii}">${showModel ? 'Ẩn mẫu' : 'Xem mẫu'}</button>
            </div>
          </div>
          ${said ? html`<div class="small" style="margin-top:6px">Bạn nói: <b>${said}</b> ${sc != null ? html`<span class="chip ${sc >= 65 ? 'ok' : 'warn'}">Khớp ${sc}%</span>` : ''}</div>` : ''}
          ${showModel ? html`<div class="hint small">Câu mẫu: <b>${it.model}</b>${it.explain_vi ? html` · ${it.explain_vi}` : ''}</div>` : ''}
        </div>`;
      })}</div>`;
    }

    return html`<section class="card ex-card" data-ei="${ei}">
      <div class="spread" style="margin-bottom:6px;gap:8px;flex-wrap:wrap">
        <div class="row" style="gap:8px">
          ${ex.section ? html`<span class="chip track">${ex.section}</span>` : ''}
          <h3 style="margin:0">${ex.title}</h3>
        </div>
        <div class="row" style="gap:6px"><span class="chip">${EX_TYPE_LABEL[ex.type] || ex.type}</span>${statusChip}</div>
      </div>
      ${ex.instruction_vi ? html`<p class="small muted" style="margin-bottom:6px">${ex.instruction_vi}</p>` : ''}
      ${ex.context_en ? html`<div class="kp small" style="margin-bottom:8px">${ex.context_en}</div>` : ''}
      ${ex.example ? html`<div class="ex-example-chip small"><b>Mẫu:</b> ${ex.example}</div>` : ''}
      ${audioBar}
      ${itemsHtml}
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary sm" data-ex-check="${ei}">${icon('checkCircle', '', 14)}<span>${ex.type === 'speak_aloud' ? 'Đánh dấu đã luyện nói' : 'Chấm mục này'}</span></button>
        <button type="button" class="btn ghost sm" data-ex-reset="${ei}">${icon('reset', '', 14)}<span>Làm lại</span></button>
      </div>
    </section>`;
  }

  function render() {
    const doneN = completedCount();
    const pct = exercises.length ? Math.round((doneN / exercises.length) * 100) : 0;
    mount(rootEl, html`
      <div class="studio-head card sunk">
        <div class="spread" style="gap:10px;flex-wrap:wrap">
          <div>
            <div class="row" style="gap:6px;margin-bottom:4px">
              <span class="chip ${offline ? 'warn' : 'ok'}">${offline ? 'Offline từ OCR sách' : `AI 1:1 · ${model || 'Vision'}`}</span>
              <span class="chip">${concepts.length} Concept Lab · ${exercises.length} mục bài tập</span>
              ${compiled.meta?.pages_total ? html`<span class="chip">Trọn ${compiled.meta.pages_total}/${compiled.meta.pages_total} trang${compiled.meta.chunks > 1 ? ` · ${compiled.meta.chunks} phần` : ''}</span>` : ''}
            </div>
            <h2 style="margin:0">${compiled.headline || unit.title}</h2>
            ${compiled.intro_vi ? html`<p class="small muted" style="margin:4px 0 0">${compiled.intro_vi}</p>` : ''}
          </div>
          <div class="row" style="gap:8px">
            <span class="chip ok">Xong ${doneN}/${exercises.length} mục</span>
            <button type="button" class="btn sm" data-studio="refresh" title="Biên dịch lại bằng Vision AI">${icon('refresh', '', 14)}<span>Biên dịch lại</span></button>
          </div>
        </div>
        <div class="bar" style="margin-top:10px"><i style="width:${pct}%"></i></div>
      </div>
      ${concepts.map((c, ci) => conceptHtml(c, ci))}
      ${exercises.map((ex, ei) => exerciseHtml(ex, ei))}
      ${checklist.length ? html`<section class="card checklist-card">
        <div class="panel-title">Checklist kỹ năng bài ${unit.num || ''}</div>
        <div class="checklist-row">${checklist.map((ck) => html`<label class="chip" style="cursor:pointer"><input type="checkbox"> ${ck}</label>`)}</div>
      </section>` : ''}
    `);
  }

  async function gradeExercise(ei, btn) {
    const ex = exercises[ei];
    const dr = drafts[ei];
    const gradedItems = [];
    let correct = 0;
    ex.items.forEach((it, ii) => {
      const given = dr.answers[ii] ?? (ex.type === 'speak_aloud' ? (it.model || it.prompt) : '');
      const res = ex.type === 'speak_aloud' && !dr.answers[ii]
        ? { ok: true, score: 100 }
        : gradeItem(ex.type, it, given);
      if (res.ok) correct += 1;
      gradedItems.push({
        type: ex.type === 'fill_blank' || ex.type === 'word_bank' ? 'cloze' : 'mcq',
        prompt: it.prompt,
        answer: it.answer || it.model || '',
        given: String(given),
        skill: unit.new_language || unit.title || 'book',
        correct: res.ok,
        hints: dr.hintsOpen.has(ii) ? 1 : 0,
      });
    });
    const total = ex.items.length;
    const score = total ? Math.round((correct / total) * 100) : 0;
    dr.checked = true;
    const secKey = ex.section || ex.title;
    exState[secKey] = { answers: { ...dr.answers }, correct, total, score, checked: true };
    playCue(score >= 80 ? 'correct' : 'wrong');
    render();
    const card = rootEl.querySelector(`[data-ei="${ei}"]`);
    if (card) triggerJuice(score >= 80 ? 'light' : 'major', card);
    if (onSubmitSection) {
      await onSubmitSection({ section: secKey, answers: dr.answers, correct, total, score, items: gradedItems, seconds: total * 12 }, btn);
    }
  }

  on(rootEl, '[data-studio="refresh"]', 'click', () => {
    sharedAudio.pause();
    onRefresh?.();
  });

  // Concept Lab handlers
  on(rootEl, '[data-pol-idx]', 'click', (e, b) => {
    const [ci, pi] = b.dataset.polIdx.split(':').map(Number);
    conceptState[ci].pairIdx = pi;
    playCue('click');
    render();
    const jg = rootEl.querySelector(`[data-jigsaw="${ci}"]`);
    if (jg) triggerJuice('light', jg);
  });
  on(rootEl, '[data-pol-flip]', 'click', (e, b) => {
    const ci = Number(b.dataset.polFlip);
    conceptState[ci].isNeg = !conceptState[ci].isNeg;
    playCue('flip');
    render();
    const jg = rootEl.querySelector(`[data-jigsaw="${ci}"]`);
    if (jg) {
      jg.classList.remove('flip-pulse');
      void jg.offsetWidth;
      jg.classList.add('flip-pulse');
    }
  });
  on(rootEl, '[data-slot]', 'click', (e, b) => {
    const [ci, si] = b.dataset.slot.split(':').map(Number);
    conceptState[ci].slotPicks[si] += 1;
    playCue('click');
    render();
    const sl = rootEl.querySelector(`[data-slot="${ci}:${si}"]`);
    if (sl) triggerJuice('light', sl);
  });
  on(rootEl, '[data-contr]', 'click', (e, b) => {
    const ci = Number(b.dataset.contr);
    conceptState[ci].shortForm = !conceptState[ci].shortForm;
    playCue('flip');
    render();
  });
  on(rootEl, '[data-cmode]', 'click', (e, b) => {
    const [ciStr, mode] = b.dataset.cmode.split(':');
    conceptState[Number(ciStr)].contrastMode = mode;
    playCue('click');
    render();
  });
  on(rootEl, '[data-ev]', 'click', (e, b) => {
    const [ci, ei] = b.dataset.ev.split(':').map(Number);
    conceptState[ci].evIdx = ei;
    playCue('click');
    render();
  });
  on(rootEl, '[data-flip]', 'click', (e, b) => {
    if (e.target.closest('[data-play-url],[data-play-txt]')) return;
    const [ci, ki] = b.dataset.flip.split(':').map(Number);
    const set = conceptState[ci].flipped;
    if (set.has(ki)) set.delete(ki); else set.add(ki);
    b.classList.toggle('is-flipped', set.has(ki));
    b.setAttribute('aria-pressed', String(set.has(ki)));
    playCue('flip');
  });
  on(rootEl, '[data-save-deck]', 'click', (e, b) => {
    const ci = Number(b.dataset.saveDeck);
    const words = (concepts[ci].cards || []).map((card) => ({
      word: card.word, meaning: card.meaning_vi, example: card.example, ipa: card.ipa,
    }));
    onSaveVocab?.(words, b);
  });

  // Audio playback handlers
  on(rootEl, '[data-play-url],[data-play-txt]', 'click', (e, b) => {
    e.stopPropagation();
    playClip(b.dataset.playUrl || '', b.dataset.playTxt || '', sharedAudio);
  });
  rootEl.addEventListener('change', (e) => {
    if (e.target.matches('[data-exaud]')) {
      const ei = e.target.dataset.exaud;
      const aud = rootEl.querySelector(`#ex-audio-${ei}`);
      if (aud) { aud.pause(); aud.src = e.target.value; }
    }
  });
  on(rootEl, '[data-ex-speed]', 'click', (e, b) => {
    const [ei, sp] = b.dataset.exSpeed.split(':');
    const aud = rootEl.querySelector(`#ex-audio-${ei}`);
    if (aud) aud.playbackRate = Number(sp);
  });

  // Exercise interaction handlers
  rootEl.addEventListener('input', (e) => {
    if (e.target.matches('[data-gap]')) {
      const [ei, ii] = e.target.dataset.gap.split(':').map(Number);
      drafts[ei].answers[ii] = e.target.value;
    }
  });
  rootEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-gap]')) {
      e.preventDefault();
      const [ei, ii] = e.target.dataset.gap.split(':').map(Number);
      const next = rootEl.querySelector(`[data-gap="${ei}:${ii + 1}"]`);
      if (next) next.focus();
      else gradeExercise(ei, rootEl.querySelector(`[data-ex-check="${ei}"]`));
    }
  });
  on(rootEl, '[data-hint]', 'click', (e, b) => {
    const [ei, ii] = b.dataset.hint.split(':').map(Number);
    drafts[ei].hintsOpen.add(ii);
    playCue('flip');
    render();
  });
  on(rootEl, '[data-tf]', 'click', (e, b) => {
    const [eiStr, iiStr, valStr] = b.dataset.tf.split(':');
    const ei = Number(eiStr);
    const ii = Number(iiStr);
    drafts[ei].answers[ii] = valStr === 'true';
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-slotpick]', 'click', (e, b) => {
    const [ei, ii] = b.dataset.slotpick.split(':').map(Number);
    if (drafts[ei].answers[ii]) {
      drafts[ei].answers[ii] = '';
    }
    drafts[ei].activeGap = ii;
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-bank]', 'click', (e, b) => {
    const ei = Number(b.dataset.bank);
    const phrase = b.dataset.phrase;
    const ex = exercises[ei];
    const dr = drafts[ei];
    let target = dr.activeGap;
    if (dr.answers[target]) {
      const emptyIdx = ex.items.findIndex((_, idx) => !dr.answers[idx]);
      if (emptyIdx >= 0) target = emptyIdx;
    }
    dr.answers[target] = phrase;
    dr.checked = false;
    const nextEmpty = ex.items.findIndex((_, idx) => !dr.answers[idx]);
    dr.activeGap = nextEmpty >= 0 ? nextEmpty : target;
    playCue('click');
    render();
  });
  on(rootEl, '[data-mcq]', 'click', (e, b) => {
    const [ei, ii] = b.dataset.mcq.split(':').map(Number);
    drafts[ei].answers[ii] = b.dataset.opt;
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-re-pk]', 'click', (e, b) => {
    const [ei, ii, ti] = b.dataset.rePk.split(':').map(Number);
    const arr = drafts[ei].reorderPicked[ii] || [];
    arr.push(ti);
    drafts[ei].reorderPicked[ii] = arr;
    drafts[ei].answers[ii] = arr.map((k) => exercises[ei].items[ii].tiles[k]).join(' ');
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-re-un]', 'click', (e, b) => {
    const [ei, ii, pi] = b.dataset.reUn.split(':').map(Number);
    const arr = drafts[ei].reorderPicked[ii] || [];
    arr.splice(pi, 1);
    drafts[ei].reorderPicked[ii] = arr;
    drafts[ei].answers[ii] = arr.map((k) => exercises[ei].items[ii].tiles[k]).join(' ');
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-re-reset]', 'click', (e, b) => {
    const [ei, ii] = b.dataset.reReset.split(':').map(Number);
    drafts[ei].reorderPicked[ii] = [];
    drafts[ei].answers[ii] = '';
    drafts[ei].checked = false;
    playCue('click');
    render();
  });
  on(rootEl, '[data-spk-model]', 'click', (e, b) => {
    const [ei, ii] = b.dataset.spkModel.split(':').map(Number);
    const s = drafts[ei].modelOpen;
    if (s.has(ii)) s.delete(ii); else s.add(ii);
    render();
  });
  on(rootEl, '[data-spk-mic]', 'click', async (e, b) => {
    const [ei, ii] = b.dataset.spkMic.split(':').map(Number);
    try {
      mount(b, html`${icon('stop', '', 14)}<span>Đang nghe…</span>`);
      const said = await listen();
      drafts[ei].answers[ii] = said;
      const g = gradeItem('speak_aloud', exercises[ei].items[ii], said);
      drafts[ei].speakingScores[ii] = g.score;
      playCue(g.ok ? 'correct' : 'wrong');
      render();
    } catch (err) {
      toast(`Micro: ${err.message}`);
      mount(b, html`${icon('mic', '', 14)}<span>Nói</span>`);
    }
  });
  on(rootEl, '[data-ex-check]', 'click', (e, b) => gradeExercise(Number(b.dataset.exCheck), b));
  on(rootEl, '[data-ex-reset]', 'click', (e, b) => {
    const ei = Number(b.dataset.exReset);
    drafts[ei] = {
      answers: {},
      checked: false,
      activeGap: 0,
      hintsOpen: new Set(),
      modelOpen: new Set(),
      reorderPicked: {},
      speakingScores: {},
    };
    const secKey = exercises[ei].section || exercises[ei].title;
    delete exState[secKey];
    playCue('click');
    render();
  });

  render();
  return { destroy: () => { sharedAudio.pause(); rootEl.remove(); } };
}
