import './styles/tokens.css';
import './styles/app.css';
import glossaryData from './content/glossary.json';
import { BOOK_ACTS, LIVE_CHAPTERS } from './content/bookOutline.js';
import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY_V3,
  LEGACY_STORAGE_KEY_V2,
  LIVE_CHAPTER_IDS,
  createInitialState,
  hydrateProgress,
  serializeProgress,
  applyAction,
} from './model/fpDddModel.js';
import { getLoadedChapter, loadChapter } from './chapters/loader.js';
import { triggerJuice } from './play/juice.js';
import { playFeedback } from './audio/synthAudio.js';

let state = createInitialState();
try {
  const raw = localStorage.getItem(STORAGE_KEY)
    || localStorage.getItem(LEGACY_STORAGE_KEY_V3)
    || localStorage.getItem(LEGACY_STORAGE_KEY_V2);
  state = hydrateProgress(raw, state);
} catch {
  // Ignore storage restrictions
}

const appRoot = document.getElementById('app');
const glossaryById = Object.fromEntries(glossaryData.concepts.map((c) => [c.id, c]));
let activeConceptId = null;

function t(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[state.lang] || obj.en || '';
}

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function syncThemeDom() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (state.theme === 'auto') {
    delete document.documentElement.dataset.theme;
    if (meta) meta.content = 'light dark';
    try { localStorage.removeItem('typerail_theme'); } catch {}
  } else {
    document.documentElement.dataset.theme = state.theme;
    if (meta) meta.content = state.theme;
    try { localStorage.setItem('typerail_theme', state.theme); } catch {}
  }
  document.documentElement.lang = state.lang;
  document.body.classList.toggle('no-juice', !state.juiceEnabled);
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, serializeProgress(state)); } catch {}
}

function diffPillClass(label) {
  if (label.startsWith('+')) return 'plus';
  if (label.startsWith('-')) return 'minus';
  if (label.startsWith('~')) return 'tilde';
  return '';
}

function labels() {
  const vi = state.lang === 'vi';
  return {
    skip: vi ? 'Chuyển đến nội dung chính' : 'Skip to interactive stage',
    subtitle: vi ? 'Sách tương tác PureScript, FP & Functional DDD' : 'Interactive book for PureScript, FP & Functional DDD',
    bookMode: vi ? 'Sách' : 'Book',
    labMode: 'Lab',
    outline: vi ? 'Mục lục (19)' : 'Outline (19)',
    outlineTitle: vi ? 'Mục lục 4 Phần — 19/19 Chương LIVE' : '4-Act Complete Book — 19/19 Chapters LIVE',
    outlineNote: vi
      ? 'Toàn bộ 19 chương đã LIVE. Bản sách ngoại tuyến: book-dist/TypeRail-Book-VI.{md,html} (chạy npm run build:book).'
      : 'All 19 chapters are LIVE. Compiled offline books: book-dist/TypeRail-Book-EN.{md,html} (run npm run build:book).',
    search: vi ? 'Tìm' : 'Search',
    searchTitle: vi ? 'Tìm chương & thuật ngữ' : 'Search chapters & concepts',
    searchPlaceholder: vi ? 'Gõ: event storming, memo, tailRec, newtype, Either...' : 'Type: event storming, memo, tailRec, newtype, Either...',
    shortcuts: vi ? 'Phím tắt' : 'Shortcuts',
    close: vi ? 'Đóng' : 'Close',
    juice: vi ? 'Hiệu ứng' : 'Juice',
    audio: vi ? 'Âm thanh' : 'Audio',
    themeLabel: state.theme === 'dark' ? (vi ? 'Tối' : 'Dark') : (state.theme === 'light' ? (vi ? 'Sáng' : 'Light') : 'Auto'),
    pathTitle: vi ? 'Toàn bộ 19 chương (LIVE)' : 'All 19 Chapters (LIVE)',
    stepsTab: vi ? 'Các bước' : 'Steps',
    booksTab: vi ? 'Sách gốc' : 'Book Refs',
    metaphor: vi ? 'Ẩn dụ vật lý' : 'Physical Metaphor',
    concepts: vi ? 'Khái niệm (bấm tra cứu)' : 'Concepts (click to inspect)',
    miniCheck: vi ? 'Kiểm tra nhanh 30 giây' : '30-Second Mini-Check',
    jumpChapter: vi ? 'Mở chương' : 'Jump to chapter',
    psHeader: vi ? 'Mã PureScript đồng bộ trực tiếp' : 'Live Synced PureScript',
    copy: vi ? 'Chép mã' : 'Copy',
    copied: vi ? 'Đã chép' : 'Copied',
    prev: vi ? 'Chương trước' : 'Previous',
    next: vi ? 'Chương sau' : 'Next',
    correct: vi ? 'Chính xác!' : 'Correct!',
    tryAgain: vi ? 'Chưa đúng — xem giải thích và thử lại.' : 'Not yet — check the note and retry.',
  };
}

async function dispatch(action, juiceTargetSelector = '.svg-wrap') {
  const { state: next, events } = applyAction(state, action);
  state = next;
  syncThemeDom();
  persist();

  if (action.type === 'SELECT_CHAPTER' && !getLoadedChapter(state.activeChapterId)) {
    render();
    await loadChapter(state.activeChapterId);
  }
  render();
  if (action.type === 'SET_VIEW_MODE' || action.type === 'SELECT_CHAPTER') {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  for (const ev of events) {
    if (ev.type === 'juice') {
      const target = document.querySelector(juiceTargetSelector) || document.querySelector('.stage-col');
      triggerJuice(ev.tier, target, { juiceEnabled: state.juiceEnabled, burst: Boolean(ev.burst) });
    } else if (ev.type === 'audio') {
      playFeedback(ev.sound, state.audioEnabled);
    }
  }
}

function renderSidebarNav(lbl) {
  const groups = BOOK_ACTS.map((act) => {
    const liveInAct = act.chapters.filter((c) => c.status === 'live');
    if (liveInAct.length === 0) return '';
    return `
      <div class="act-group">
        <div class="act-heading">${esc(t(act.title))}</div>
        <ul class="lesson-list">
          ${liveInAct.map((ch) => `
            <li>
              <button type="button" class="lesson-btn" data-action="select-chapter" data-id="${ch.id}" ${ch.id === state.activeChapterId ? 'aria-current="page"' : ''}>
                <span class="lesson-num">${ch.num}</span>
                <span class="lesson-meta">
                  <span class="lesson-name">${esc(t(ch.title))}</span>
                  <span class="lesson-tier">${esc(t(ch.level))}</span>
                </span>
                <span class="lesson-dot ${state.visitedChapters[ch.id] ? 'done' : ''}" aria-hidden="true"></span>
              </button>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  }).join('');

  return `<nav class="lesson-nav" aria-label="${lbl.pathTitle}">
    <div class="nav-heading">${lbl.pathTitle}</div>
    ${groups}
  </nav>`;
}

function renderConceptChips(conceptIds, lbl) {
  if (!conceptIds || conceptIds.length === 0) return '';
  return `<div class="concept-chips">
    <span class="ctrl-label">${lbl.concepts}:</span>
    ${conceptIds.map((cid) => {
      const g = glossaryById[cid];
      if (!g) return '';
      return `<button type="button" class="concept-chip" data-action="open-concept" data-cid="${cid}">${esc(t(g.term))}</button>`;
    }).join('')}
  </div>`;
}

function renderMiniCheck(chId, mc, lbl) {
  if (!mc) return '';
  const ans = state.miniChecks[chId];
  return `<section class="minicheck-card">
    <div class="stage-kicker">${lbl.miniCheck}</div>
    <h2 style="font-size:1.05rem">${esc(t(mc.question))}</h2>
    <div class="minicheck-opts">
      ${mc.options.map((opt, idx) => {
        let cls = 'mc-opt';
        if (ans && ans.selectedIdx === idx) cls += ans.correct ? ' correct' : ' wrong';
        return `<button type="button" class="${cls}" data-action="mini-check" data-ch="${chId}" data-idx="${idx}" data-ans="${mc.answerIdx}">${esc(t(opt))}</button>`;
      }).join('')}
    </div>
    ${ans ? `<div class="mc-feedback ${ans.correct ? 'ok' : 'err'}"><strong>${ans.correct ? lbl.correct : lbl.tryAgain}</strong> ${esc(t(mc.explain))}</div>` : ''}
  </section>`;
}

function renderBookMain(mod, stage, lbl) {
  const m = mod.meta;
  const idx = LIVE_CHAPTER_IDS.indexOf(mod.id);
  const prevId = idx > 0 ? LIVE_CHAPTER_IDS[idx - 1] : null;
  const nextId = idx < LIVE_CHAPTER_IDS.length - 1 ? LIVE_CHAPTER_IDS[idx + 1] : null;

  return `<main id="main-stage" class="stage-col">
    <article class="card" style="display:flex;flex-direction:column;gap:14px">
      <header class="stage-header" style="margin-bottom:0">
        <div>
          <div class="stage-kicker">${m.num} · ${esc(t(m.level))} · Act ${mod.act}</div>
          <h1 class="stage-title">${esc(t(m.title))}</h1>
          <p class="stage-summary">${esc(t(m.summary))}</p>
        </div>
        <span class="pill">${esc(t(m.bookRef))}</span>
      </header>

      <div class="svg-wrap">${stage.svg}</div>

      <section class="controls-deck" aria-label="Interactive controls">
        ${stage.controls}
      </section>

      <div class="telemetry-grid" style="margin-top:0">
        ${stage.telemetry.map((mt) => `
          <div class="metric">
            <div class="metric-label">${esc(mt.label)}</div>
            <div class="metric-val ${mt.cls}">${esc(mt.val)}</div>
          </div>
        `).join('')}
      </div>
    </article>

    <section class="card book-prose">
      ${m.metaphor ? `<div class="metaphor-box"><strong>${lbl.metaphor}:</strong> ${esc(t(m.metaphor))}</div>` : ''}
      ${renderConceptChips(m.concepts, lbl)}
      ${(m.prose || []).map((sec) => `
        <div>
          <h2>${esc(t(sec.heading))}</h2>
          <p style="margin-top:6px">${esc(t(sec.body))}</p>
        </div>
      `).join('')}
      <section class="code-card">
        <div class="code-head">
          <span>${lbl.psHeader}</span>
          <button type="button" class="icon-btn" style="min-height:30px;padding:0 8px" data-action="copy-code">${lbl.copy}</button>
        </div>
        <pre class="code-pre" id="ps-code"><code>${esc(stage.code)}</code></pre>
      </section>
    </section>

    ${renderMiniCheck(mod.id, m.miniCheck, lbl)}

    <nav class="card book-footer-nav" aria-label="Chapter navigation">
      <button type="button" class="seg-btn" data-action="select-chapter" data-id="${prevId || ''}" ${!prevId ? 'disabled' : ''}>← ${lbl.prev}</button>
      <span class="pill">${m.num} / 19</span>
      <button type="button" class="seg-btn ok" data-action="select-chapter" data-id="${nextId || ''}" ${!nextId ? 'disabled' : ''}>${lbl.next} →</button>
    </nav>
  </main>`;
}

function renderLabMain(mod, stage, lbl) {
  const m = mod.meta;
  return `<main id="main-stage" class="stage-col">
    <section class="card">
      <div class="stage-header">
        <div>
          <div class="stage-kicker">${m.num} · ${esc(t(m.level))}</div>
          <h1 class="stage-title">${esc(t(m.title))}</h1>
          <p class="stage-summary">${esc(t(m.summary))}</p>
        </div>
        <span class="pill">${esc(t(m.bookRef))}</span>
      </div>
      <div class="svg-wrap">${stage.svg}</div>
      <div class="telemetry-grid">
        ${stage.telemetry.map((mt) => `
          <div class="metric">
            <div class="metric-label">${esc(mt.label)}</div>
            <div class="metric-val ${mt.cls}">${esc(mt.val)}</div>
          </div>
        `).join('')}
      </div>
    </section>
    <section class="card controls-deck" aria-label="Interactive controls">
      ${stage.controls}
      ${renderConceptChips(m.concepts, lbl)}
    </section>
    <section class="code-card">
      <div class="code-head">
        <span>${lbl.psHeader}</span>
        <button type="button" class="icon-btn" style="min-height:30px;padding:0 8px" data-action="copy-code">${lbl.copy}</button>
      </div>
      <pre class="code-pre" id="ps-code"><code>${esc(stage.code)}</code></pre>
    </section>
  </main>`;
}

function renderLabInspector(mod, lbl) {
  const m = mod.meta;
  const idx = LIVE_CHAPTER_IDS.indexOf(mod.id);
  const prevId = idx > 0 ? LIVE_CHAPTER_IDS[idx - 1] : null;
  const nextId = idx < LIVE_CHAPTER_IDS.length - 1 ? LIVE_CHAPTER_IDS[idx + 1] : null;
  return `<aside class="inspector">
    <div class="tablist" role="tablist" aria-label="Inspector">
      <button type="button" role="tab" id="tab-steps" class="tab-btn" aria-selected="${state.inspectorTab === 'steps'}" data-action="set-tab" data-tab="steps">${lbl.stepsTab} (${(m.steps || []).length})</button>
      <button type="button" role="tab" id="tab-books" class="tab-btn" aria-selected="${state.inspectorTab === 'books'}" data-action="set-tab" data-tab="books">${lbl.booksTab}</button>
    </div>
    <div role="tabpanel" aria-labelledby="tab-steps" ${state.inspectorTab === 'steps' ? 'tabindex="0"' : 'hidden'}>
      <div class="panel-inner">
        ${(m.steps || []).map((st, i) => `
          <article class="step-card ${i === state.stepIndex ? 'active' : ''}">
            <div class="step-top">
              <span class="step-title">${i + 1}. ${esc(t(st.title))}</span>
              <button type="button" class="icon-btn" style="min-height:30px;padding:0 8px" data-action="select-step" data-idx="${i}">${i === state.stepIndex ? 'Active' : 'Apply'}</button>
            </div>
            ${st.warning ? `<div class="warning-bar">${esc(t(st.warning))}</div>` : ''}
            <div class="step-proc">${esc(t(st.procedure))}</div>
            <p class="step-desc">${esc(t(st.description))}</p>
            <div class="diff-pills">
              ${(st.changed || []).map((ch) => `<span class="diff-pill ${diffPillClass(ch)}">${esc(ch)}</span>`).join('')}
            </div>
          </article>
        `).join('')}
        <div class="step-nav">
          <button type="button" class="seg-btn" data-action="select-chapter" data-id="${prevId || ''}" ${!prevId ? 'disabled' : ''}>← ${lbl.prev}</button>
          <button type="button" class="seg-btn" data-action="select-chapter" data-id="${nextId || ''}" ${!nextId ? 'disabled' : ''}>${lbl.next} →</button>
        </div>
      </div>
    </div>
    <div role="tabpanel" aria-labelledby="tab-books" ${state.inspectorTab === 'books' ? 'tabindex="0"' : 'hidden'}>
      <div class="panel-inner">
        <p style="font-size:12px;color:var(--muted)">${esc(t(m.bookRef))}</p>
        ${(m.books || []).map((bk) => `
          <div class="book-ref-item">
            <span class="book-tag">${esc(bk.book)}</span>
            <strong style="font-size:13px">${esc(t(bk.chapter))}</strong>
            <span style="font-size:12px;color:var(--ink-2)">${esc(t(bk.idea))}</span>
          </div>
        `).join('')}
      </div>
    </div>
  </aside>`;
}

function renderDialogs(lbl) {
  const concept = activeConceptId ? glossaryById[activeConceptId] : null;
  return `
    <dialog id="concept-dialog" class="app-dialog" closedby="any" aria-labelledby="concept-title">
      <div class="dialog-head">
        <h2 id="concept-title" style="font-size:1.05rem">${concept ? esc(t(concept.term)) : 'Concept'}</h2>
        <button type="button" class="icon-btn" data-close-dialog="concept-dialog">${lbl.close}</button>
      </div>
      <div class="dialog-body" id="concept-body">
        ${concept ? `
          <p style="font-size:14px;color:var(--ink)">${esc(t(concept.definition))}</p>
          <div class="metaphor-box"><strong>${lbl.metaphor}:</strong> ${esc(t(concept.metaphor))}</div>
          <pre class="code-pre" style="background:var(--sunk);border-radius:8px;border:1px solid var(--line)"><code>${esc(concept.purescript)}</code></pre>
          <div>
            <button type="button" class="seg-btn ok" data-action="jump-concept-ch" data-id="${concept.chapterId}">${lbl.jumpChapter} ${concept.chapterId.replace('ch', '')} →</button>
          </div>
        ` : ''}
      </div>
    </dialog>

    <dialog id="outline-dialog" class="app-dialog" style="max-width:640px" closedby="any" aria-labelledby="outline-title">
      <div class="dialog-head">
        <h2 id="outline-title" style="font-size:1.05rem">${lbl.outlineTitle}</h2>
        <button type="button" class="icon-btn" data-close-dialog="outline-dialog">${lbl.close}</button>
      </div>
      <div class="dialog-body">
        <p style="font-size:12.5px;color:var(--muted)">${lbl.outlineNote}</p>
        <div class="outline-list">
          ${BOOK_ACTS.map((act) => `
            <div>
              <div class="act-heading">${esc(t(act.title))} — ${esc(t(act.sub))}</div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${act.chapters.map((ch) => ch.status === 'live'
                  ? `<button type="button" class="outline-row live" data-action="outline-jump" data-id="${ch.id}">
                      <div><strong>${ch.num} · ${esc(t(ch.title))}</strong><div style="font-size:12px;color:var(--ink-2)">${esc(ch.ref)} — ${esc(t(ch.summary))}</div></div>
                      <span class="status-badge live">LIVE</span>
                    </button>`
                  : `<div class="outline-row planned">
                      <div><strong>${ch.num} · ${esc(t(ch.title))}</strong><div style="font-size:12px;color:var(--ink-2)">${esc(ch.ref)} — ${esc(t(ch.summary))}</div></div>
                      <span class="status-badge ${ch.status}">${ch.status.toUpperCase()}</span>
                    </div>`
                ).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </dialog>

    <dialog id="search-dialog" class="app-dialog" closedby="any" aria-labelledby="search-title">
      <div class="dialog-head">
        <h2 id="search-title" style="font-size:1.05rem">${lbl.searchTitle}</h2>
        <button type="button" class="icon-btn" data-close-dialog="search-dialog">${lbl.close}</button>
      </div>
      <div class="dialog-body">
        <input type="text" id="search-input" class="search-input" placeholder="${lbl.searchPlaceholder}" autocomplete="off" />
        <div id="search-results" class="search-results"></div>
      </div>
    </dialog>

    <dialog id="help-dialog" class="app-dialog" closedby="any" aria-labelledby="help-title">
      <div class="dialog-head">
        <h2 id="help-title" style="font-size:1.05rem">${lbl.shortcuts}</h2>
        <button type="button" class="icon-btn" data-close-dialog="help-dialog">${lbl.close}</button>
      </div>
      <div class="dialog-body">
        <div class="shortcut-grid">
          <span class="kbd">⌘K / /</span><span>${lbl.searchTitle}</span>
          <span class="kbd">Ctrl+Z</span><span>Undo (Ch 04, Ch 13 &amp; Ch 19 Boss Arenas)</span>
          <span class="kbd">[ / ]</span><span>${lbl.prev} / ${lbl.next}</span>
          <span class="kbd">?</span><span>${lbl.shortcuts}</span>
          <span class="kbd">Esc</span><span>${lbl.close}</span>
        </div>
      </div>
    </dialog>
  `;
}

function render() {
  const lbl = labels();
  const mod = getLoadedChapter(state.activeChapterId);
  const visitedCount = Object.keys(state.visitedChapters).length;
  const totalStars = Object.keys(state.boss1.solvedCases).length + Object.keys(state.boss3.solvedCases).length + Object.keys(state.bench.solvedCases).length;
  const stage = mod ? mod.getStage(state) : null;

  const mainHtml = !mod
    ? `<main id="main-stage" class="stage-col"><div class="card loading-box">Loading chapter ${esc(state.activeChapterId)}…</div></main>`
    : (state.viewMode === 'book' ? renderBookMain(mod, stage, lbl) : renderLabMain(mod, stage, lbl));

  const inspectorHtml = mod && state.viewMode === 'lab' ? renderLabInspector(mod, lbl) : '';

  appRoot.innerHTML = `
    <a class="skip-link" href="#main-stage">${lbl.skip}</a>
    <header class="topbar">
      <div class="brand">
        <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="var(--accent)"/>
          <path d="M5 11 H27" stroke="#5cd69d" stroke-width="3" stroke-linecap="round"/>
          <path d="M13 11 V19 Q13 21 15 21 H27" fill="none" stroke="#ff8a80" stroke-width="3" stroke-linecap="round"/>
          <circle cx="13" cy="11" r="3" fill="#ffffff"/>
        </svg>
        <div style="min-width:0">
          <div class="brand-title">TypeRail Lab</div>
          <div class="brand-sub">${lbl.subtitle}</div>
        </div>
      </div>
      <div class="topbar-actions">
        <div class="mode-switch" role="group" aria-label="View mode">
          <button type="button" class="mode-btn" data-action="set-mode" data-mode="book" aria-pressed="${state.viewMode === 'book'}">${lbl.bookMode}</button>
          <button type="button" class="mode-btn" data-action="set-mode" data-mode="lab" aria-pressed="${state.viewMode === 'lab'}">${lbl.labMode}</button>
        </div>
        <button type="button" class="icon-btn" data-action="open-outline">${lbl.outline}</button>
        <span class="pill ${totalStars === 12 ? 'pill-ok' : ''}">${visitedCount}/19 · ${totalStars}/12★</span>
        <button type="button" class="icon-btn" data-action="toggle-lang">${state.lang === 'en' ? 'EN / VI' : 'VI / EN'}</button>
        <button type="button" class="icon-btn" data-action="toggle-theme">${lbl.themeLabel}</button>
        <button type="button" class="icon-btn" data-action="toggle-juice" aria-pressed="${state.juiceEnabled}">${lbl.juice}</button>
        <button type="button" class="icon-btn" data-action="toggle-audio" aria-pressed="${state.audioEnabled}">${lbl.audio}</button>
        <button type="button" class="icon-btn" data-action="open-search">${lbl.search} <span class="kbd">⌘K</span></button>
        <button type="button" class="icon-btn" data-action="open-help" aria-label="${lbl.shortcuts}">?</button>
      </div>
    </header>

    <div class="workbench ${state.viewMode === 'book' ? 'book-mode' : ''}">
      ${renderSidebarNav(lbl)}
      ${mainHtml}
      ${inspectorHtml}
    </div>

    ${renderDialogs(lbl)}
  `;

  wireDialogs();
}

function renderSearchResults(query) {
  const box = document.getElementById('search-results');
  if (!box) return;
  const q = query.trim().toLowerCase();
  const hits = [];

  LIVE_CHAPTERS.forEach((ch) => {
    const hay = `${ch.num} ${t(ch.title)} ${t(ch.summary)} ${ch.ref}`.toLowerCase();
    if (!q || hay.includes(q)) {
      hits.push({ kind: 'chapter', id: ch.id, label: `Ch ${ch.num} · ${t(ch.title)}`, sub: t(ch.summary) });
    }
  });
  glossaryData.concepts.forEach((g) => {
    const hay = `${t(g.term)} ${t(g.definition)} ${g.purescript}`.toLowerCase();
    if (q && hay.includes(q)) {
      hits.push({ kind: 'concept', id: g.id, label: `${t(g.term)} (Glossary)`, sub: t(g.definition) });
    }
  });

  box.innerHTML = hits.length === 0
    ? `<p style="font-size:13px;color:var(--muted)">No matches.</p>`
    : hits.slice(0, 10).map((h) => `
        <button type="button" class="search-hit" data-search-kind="${h.kind}" data-search-id="${h.id}">
          <div style="font-weight:700;font-size:13px">${esc(h.label)}</div>
          <div style="font-size:12px;color:var(--ink-2)">${esc(h.sub)}</div>
        </button>
      `).join('');
}

function wireDialogs() {
  for (const id of ['concept-dialog', 'outline-dialog', 'search-dialog', 'help-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('click', (event) => {
        if (event.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height
          && rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
        if (!inside) dlg.close();
      });
    }
  }
  const input = document.getElementById('search-input');
  if (input) input.addEventListener('input', () => renderSearchResults(input.value));
}

function openDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && !dlg.open) dlg.showModal();
}

function openConcept(cid) {
  activeConceptId = cid;
  render();
  openDialog('concept-dialog');
}

function openSearch() {
  renderSearchResults('');
  openDialog('search-dialog');
  const input = document.getElementById('search-input');
  if (input) { input.value = ''; input.focus(); }
}

appRoot.addEventListener('click', (e) => {
  const closeBtn = e.target.closest('[data-close-dialog]');
  if (closeBtn) { document.getElementById(closeBtn.dataset.closeDialog)?.close(); return; }

  const hit = e.target.closest('[data-search-kind]');
  if (hit) {
    document.getElementById('search-dialog')?.close();
    if (hit.dataset.searchKind === 'chapter') {
      dispatch({ type: 'SELECT_CHAPTER', id: hit.dataset.searchId });
    } else {
      openConcept(hit.dataset.searchId);
    }
    return;
  }

  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const act = btn.dataset.action;

  if (act === 'select-chapter') return dispatch({ type: 'SELECT_CHAPTER', id: btn.dataset.id });
  if (act === 'outline-jump') { document.getElementById('outline-dialog')?.close(); return dispatch({ type: 'SELECT_CHAPTER', id: btn.dataset.id }); }
  if (act === 'jump-concept-ch') { document.getElementById('concept-dialog')?.close(); return dispatch({ type: 'SELECT_CHAPTER', id: btn.dataset.id }); }
  if (act === 'open-concept') return openConcept(btn.dataset.cid);
  if (act === 'open-outline') return openDialog('outline-dialog');
  if (act === 'open-search') return openSearch();
  if (act === 'open-help') return openDialog('help-dialog');
  if (act === 'set-mode') return dispatch({ type: 'SET_VIEW_MODE', mode: btn.dataset.mode });
  if (act === 'set-tab') return dispatch({ type: 'SET_INSPECTOR_TAB', tab: btn.dataset.tab });
  if (act === 'select-step') {
    const idx = Number(btn.dataset.idx);
    const mod = getLoadedChapter(state.activeChapterId);
    return dispatch({ type: 'SELECT_STEP', index: idx, preset: mod?.meta?.steps?.[idx]?.preset });
  }
  if (act === 'mini-check') {
    const selectedIdx = Number(btn.dataset.idx);
    const correct = selectedIdx === Number(btn.dataset.ans);
    return dispatch({ type: 'ANSWER_MINI_CHECK', chapterId: btn.dataset.ch, selectedIdx, correct }, '.minicheck-card');
  }
  if (act === 'toggle-lang') return dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'vi' : 'en' });
  if (act === 'toggle-theme') {
    const order = ['auto', 'light', 'dark'];
    return dispatch({ type: 'SET_THEME', theme: order[(order.indexOf(state.theme) + 1) % order.length] });
  }
  if (act === 'toggle-juice') return dispatch({ type: 'TOGGLE_JUICE' });
  if (act === 'toggle-audio') {
    const enabling = !state.audioEnabled;
    dispatch({ type: 'TOGGLE_AUDIO' });
    if (enabling) playFeedback('tick', true);
    return;
  }
  if (act === 'copy-code') {
    navigator.clipboard?.writeText(document.getElementById('ps-code')?.textContent || '').catch(() => {});
    const lbl = labels();
    btn.textContent = lbl.copied;
    setTimeout(() => { btn.textContent = lbl.copy; }, 1200);
    return;
  }

  // Act I controls
  if (act === 'storm-approach') return dispatch({ type: 'UPDATE_STORM', patch: { approach: btn.dataset.val } });
  if (act === 'storm-ctx') return dispatch({ type: 'UPDATE_STORM', patch: { contextLens: btn.dataset.val } });
  if (act === 'pipe-input') return dispatch({ type: 'UPDATE_PIPE', patch: { input: btn.dataset.val } });
  if (act === 'pipe-style') return dispatch({ type: 'UPDATE_PIPE', patch: { style: btn.dataset.val } });
  if (act === 'pipe-calls') return dispatch({ type: 'UPDATE_PIPE', patch: { callCount: state.pipe.callCount >= 2 ? 1 : 2 } });
  if (act === 'pipe-curry') return dispatch({ type: 'UPDATE_PIPE', patch: { curried: !state.pipe.curried } });
  if (act === 'rec-style') return dispatch({ type: 'UPDATE_REC', patch: { style: btn.dataset.val } });
  if (act === 'rec-pipe') return dispatch({ type: 'UPDATE_REC', patch: { pipeOrder: !state.rec.pipeOrder } });
  if (act === 'rec-step') return dispatch({ type: 'UPDATE_REC', patch: { step: Number(btn.dataset.val) } });
  if (act === 'b1-case') return dispatch({ type: 'BOSS1_SELECT_CASE', caseIndex: Number(btn.dataset.val) });
  if (act === 'b1-lever') {
    let val = btn.dataset.val;
    if (val === 'true') val = true; else if (val === 'false') val = false;
    return dispatch({ type: 'BOSS1_SET_LEVER', key: btn.dataset.key, value: val });
  }
  if (act === 'b1-undo') return dispatch({ type: 'BOSS1_UNDO' });
  if (act === 'b1-reset') return dispatch({ type: 'BOSS1_RESET' });
  if (act === 'b1-hint') return dispatch({ type: 'BOSS1_HINT' });

  // Acts II-IV New chapter controls
  if (act === 'smart-sample') return dispatch({ type: 'UPDATE_SMART', patch: { sample: btn.dataset.val } });
  if (act === 'smart-eq') return dispatch({ type: 'UPDATE_SMART', patch: { eqMode: btn.dataset.val } });
  if (act === 'smart-addr') return dispatch({ type: 'UPDATE_SMART', patch: { addressChanged: !state.smart.addressChanged } });
  if (act === 'smart-agg') return dispatch({ type: 'UPDATE_SMART', patch: { aggregateRoot: !state.smart.aggregateRoot } });
  if (act === 'fsm-cmd') return dispatch({ type: 'FSM_ACTION', cmd: btn.dataset.cmd });
  if (act === 'fsm-toggle') return dispatch({ type: 'FSM_TOGGLE_MODE' });
  if (act === 'alg-view') return dispatch({ type: 'UPDATE_ALG', patch: { view: btn.dataset.val } });
  if (act === 'alg-domain') return dispatch({ type: 'UPDATE_ALG', patch: { domain: btn.dataset.val } });
  if (act === 'alg-fold') return dispatch({ type: 'UPDATE_ALG', patch: { foldDir: btn.dataset.val } });
  if (act === 'di-style') return dispatch({ type: 'UPDATE_DI', patch: { style: btn.dataset.val } });
  if (act === 'di-bake') return dispatch({ type: 'UPDATE_DI', patch: { [btn.dataset.key]: !state.di[btn.dataset.key] } });
  if (act === 'func-box') return dispatch({ type: 'UPDATE_FUNC', patch: { box: btn.dataset.val } });
  if (act === 'func-ok') return dispatch({ type: 'UPDATE_FUNC', patch: { valueOk: !state.func.valueOk } });
  if (act === 'func-op') return dispatch({ type: 'UPDATE_FUNC', patch: { op: btn.dataset.val } });
  if (act === 'stk-style') return dispatch({ type: 'UPDATE_STACK', patch: { style: btn.dataset.val } });
  if (act === 'stk-layer') return dispatch({ type: 'UPDATE_STACK', patch: { [btn.dataset.key]: !state.stack[btn.dataset.key] } });
  if (act === 'b3-case') return dispatch({ type: 'BOSS3_SELECT_CASE', caseIndex: Number(btn.dataset.val) });
  if (act === 'b3-lever') {
    let val = btn.dataset.val;
    if (val === 'true') val = true; else if (val === 'false') val = false;
    return dispatch({ type: 'BOSS3_SET_LEVER', key: btn.dataset.key, value: val });
  }
  if (act === 'b3-undo') return dispatch({ type: 'BOSS3_UNDO' });
  if (act === 'b3-reset') return dispatch({ type: 'BOSS3_RESET' });
  if (act === 'b3-hint') return dispatch({ type: 'BOSS3_HINT' });
  if (act === 'cmap-rel') return dispatch({ type: 'UPDATE_CMAP', patch: { relation: btn.dataset.val } });
  if (act === 'cmap-rename') return dispatch({ type: 'UPDATE_CMAP', patch: { legacyRenamed: !state.cmap.legacyRenamed } });
  if (act === 'cqrs-rt') return dispatch({ type: 'UPDATE_CQRS', patch: { runtime: btn.dataset.val } });
  if (act === 'cqrs-model') return dispatch({ type: 'UPDATE_CQRS', patch: { model: btn.dataset.val } });
  if (act === 'cqrs-count') return dispatch({ type: 'UPDATE_CQRS', patch: { orderCount: state.cqrs.orderCount === 4 ? 1 : 4 } });
  if (act === 'fs-ffi') return dispatch({ type: 'UPDATE_FULLSTACK', patch: { guardedFfi: !state.stackFull.guardedFfi } });
  if (act === 'fs-rename') return dispatch({ type: 'UPDATE_FULLSTACK', patch: { renamedField: !state.stackFull.renamedField } });

  // Acts II-IV controls
  if (act === 'adt-toggle') return dispatch({ type: 'UPDATE_ADT', patch: { [btn.dataset.key]: !state.adt[btn.dataset.key] } });
  if (act === 'rail-mode') return dispatch({ type: 'UPDATE_RAILROAD', patch: { mode: btn.dataset.val } });
  if (act === 'rail-fault') return dispatch({ type: 'UPDATE_RAILROAD', patch: { [btn.dataset.key]: !state.railroad[btn.dataset.key] } });
  if (act === 'onion-view') return dispatch({ type: 'UPDATE_ONION', patch: { viewMode: btn.dataset.val } });
  if (act === 'onion-sandwich') return dispatch({ type: 'UPDATE_ONION', patch: { pureSandwich: !state.onion.pureSandwich } });
  if (act === 'onion-payload') return dispatch({ type: 'UPDATE_ONION', patch: { payload: btn.dataset.val } });
  if (act === 'evo-toggle') return dispatch({ type: 'UPDATE_EVOLVE', patch: { [btn.dataset.key]: !state.evolve[btn.dataset.key] } });
  if (act === 'bench-case') return dispatch({ type: 'BENCH_SELECT_CASE', caseIndex: Number(btn.dataset.val) });
  if (act === 'bench-lever') {
    let val = btn.dataset.val;
    if (val === 'true') val = true; else if (val === 'false') val = false;
    return dispatch({ type: 'BENCH_SET_LEVER', key: btn.dataset.key, value: val });
  }
  if (act === 'bench-undo') return dispatch({ type: 'BENCH_UNDO' });
  if (act === 'bench-reset') return dispatch({ type: 'BENCH_RESET' });
  if (act === 'bench-hint') return dispatch({ type: 'BENCH_HINT' });
});

document.addEventListener('keydown', (e) => {
  const inInput = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !inInput) {
    if (state.activeChapterId === 'ch04') { e.preventDefault(); dispatch({ type: 'BOSS1_UNDO' }); return; }
    if (state.activeChapterId === 'ch13') { e.preventDefault(); dispatch({ type: 'BOSS3_UNDO' }); return; }
    if (state.activeChapterId === 'ch19') { e.preventDefault(); dispatch({ type: 'BENCH_UNDO' }); return; }
  }
  if (inInput) return;
  if (e.key === '/') { e.preventDefault(); openSearch(); }
  else if (e.key === '?') { openDialog('help-dialog'); }
  else if (e.key === '[' || e.key === ']') {
    const idx = LIVE_CHAPTER_IDS.indexOf(state.activeChapterId);
    const nextIdx = e.key === ']' ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < LIVE_CHAPTER_IDS.length) dispatch({ type: 'SELECT_CHAPTER', id: LIVE_CHAPTER_IDS[nextIdx] });
  } else if (e.target.getAttribute?.('role') === 'tab' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const nextTab = state.inspectorTab === 'steps' ? 'books' : 'steps';
    dispatch({ type: 'SET_INSPECTOR_TAB', tab: nextTab });
    document.getElementById(nextTab === 'steps' ? 'tab-steps' : 'tab-books')?.focus();
  }
});

// Boot cleanly (eager ch01 guarantees zero CLS / instant LCP; lazy-load saved non-ch01 if hydrated)
syncThemeDom();
if (!getLoadedChapter(state.activeChapterId)) {
  render();
  loadChapter(state.activeChapterId).then(render);
} else {
  render();
}
