// Fluent Orbit — Main Controller
// Local-first, offline-capable English Learning Workbench (Novice -> IELTS Master).
import './styles/tokens.css';
import './styles/app.css';

import bookCatalog from './content/bookCatalog.json';
import lessonsData from './content/lessons.json';
import paraSeedsData from './content/paraSeeds.json';

import {
  ACTION_INTENTS,
  createInitialState,
  applyAction,
  estimateIeltsBand,
  computeFourSkillRadar,
} from './model/ieltsModel.js';
import {
  createPomodoroState,
  tickPomodoro,
  togglePomodoroMode,
  scheduleSm2,
  buildInterleavedQuiz,
  checkChunkOrder,
  computeCompetenceHealth,
} from './model/lhtlEngine.js';
import { openStore, classifyParaFolderOffline } from './db/sqliteStore.js';
import {
  playSfx,
  speakText,
  stopSpeaking,
  startShadowRecognition,
  diffSpokenWords,
} from './audio/speechAndSfx.js';
import { DEFAULT_AI_CONFIG, testConnection, buildCorsHint } from './ai/ollamaClient.js';
import { runTutorTurn } from './ai/harness.js';

import { escapeHtml, t, renderSafeMarkdown } from './views/dom.js';
import { renderSkillsLab } from './views/skillsLab.js';
import { renderRoadmapView } from './views/roadmapView.js';
import { renderParaNotebook } from './views/paraNotebookView.js';
import { renderLhtlCoach } from './views/lhtlCoachView.js';
import { renderAiTutorDrawer } from './views/aiTutorDrawer.js';

const LESSONS = Array.isArray(lessonsData?.lessons) ? lessonsData.lessons : [];
const PARA_SEEDS = Array.isArray(paraSeedsData?.notes) ? paraSeedsData.notes : [];

function buildStarterCards(lessons) {
  const cards = [];
  const nowIso = new Date().toISOString();
  for (const lesson of lessons) {
    const raw = Array.isArray(lesson?.lhtl?.flashcards) ? lesson.lhtl.flashcards : [];
    raw.forEach((fc, idx) => {
      cards.push({
        id: `${lesson.id}-fc-${idx + 1}`,
        front: fc.front || '',
        back: fc.back || { en: '', vi: '' },
        tag: fc.tag || 'vocab',
        lessonId: lesson.id,
        interval: 0,
        easeFactor: 2.5,
        reps: 0,
        dueAt: nowIso,
      });
    });
  }
  return cards;
}

function deterministicShuffle(tokens, seed = 1) {
  const arr = [...tokens];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const state = {
  route: 'lab', // 'lab' | 'roadmap' | 'para' | 'lhtl'
  lang: 'en',
  theme: 'auto', // 'auto' | 'light' | 'dark'
  juice: true,
  audioEnabled: false,
  drawerOpen: false,
  tutorSettingsOpen: false,

  core: createInitialState(LESSONS),
  store: null,
  notes: [],
  srsCards: buildStarterCards(LESSONS),
  lessonProgressMap: {},

  // Skills Lab transient state
  lab: {
    activeSkill: LESSONS[0]?.skill || 'listening',
    listenAccent: LESSONS[0]?.exercise?.listening?.accent || 'en-GB',
    listenRate: 1.0,
    listenChoice: null,
    listenChecked: false,
    showTranscript: false,
    ttsPlaying: false,
    speakingListening: false,
    speakingDraft: '',
    speakingDiff: null,
    readChoice: null,
    readChecked: false,
    writingDraft: '',
    hintLevel: 0,
    feedback: null,
    sparkFire: false,
  },

  // Roadmap state
  roadmapTier: 'all',
  roadmapSearch: '',

  // PARA state
  paraFolder: 'all',
  paraSearch: '',
  activeNoteId: null,
  draftNote: null,

  // LHTL state
  pomo: createPomodoroState(),
  pomoTimerId: null,
  activeCardIndex: 0,
  cardFlipped: false,
  chunkState: { target: [], pool: [], picked: [], result: null },
  interleavedSeed: 7,
  interleavedQuiz: buildInterleavedQuiz(LESSONS, 7),
  interleavedIndex: 0,
  interleavedChoice: null,
  interleavedChecked: false,
  passiveViews: 1,
  activeRecalls: 0,
  lhtlSparkFire: false,

  // AI Tutor state
  aiConfig: { ...DEFAULT_AI_CONFIG },
  connStatus: null,
  corsHint: '',
  chatMessages: [],
  tutorStreaming: false,
  tutorAbort: null,
  pendingQuestion: null,
  tutorComposer: '',

  // Search dialog
  searchQuery: '',
};

let recognitionHandle = null;
let toastTimer = null;

function initChunkForLesson(lesson) {
  const target = Array.isArray(lesson?.lhtl?.chunkTokens) ? lesson.lhtl.chunkTokens : [];
  const pool = deterministicShuffle(target, (state.core.lessonIndex + 1) * 31);
  if (pool.length > 1 && pool.every((v, i) => v === target[i])) {
    pool.reverse();
  }
  state.chunkState = { target: [...target], pool, picked: [], result: null };
}
initChunkForLesson(LESSONS[0]);

function currentLesson() {
  const idx = Math.max(0, Math.min(LESSONS.length - 1, Number(state.core.lessonIndex) || 0));
  return LESSONS[idx];
}

function getSafeBandEstimate(text, taskType) {
  try {
    return estimateIeltsBand(text || '', taskType || 'Task 2');
  } catch {
    return { overall: 0, taskResponse: 0, coherence: 0, lexical: 0, grammar: 0, tips: [] };
  }
}

function getSafeRadar() {
  try {
    const entries = Object.values(state.lessonProgressMap || {});
    return computeFourSkillRadar(entries);
  } catch {
    return { listening: 0, reading: 0, writing: 0, speaking: 0, overall: 0 };
  }
}

function getSafeCompetence() {
  try {
    return computeCompetenceHealth(state.passiveViews, state.activeRecalls);
  } catch {
    const total = Math.max(1, state.passiveViews + state.activeRecalls);
    const ratio = state.activeRecalls / total;
    return { ratio, passiveViews: state.passiveViews, activeRecalls: state.activeRecalls };
  }
}

function applyRootAttributes() {
  const root = document.documentElement;
  if (state.theme === 'light' || state.theme === 'dark') {
    root.setAttribute('data-theme', state.theme);
  } else {
    root.removeAttribute('data-theme');
  }
  root.setAttribute('data-juice', state.juice ? 'on' : 'off');
  root.setAttribute('lang', state.lang);
  document.body.classList.toggle('drawer-open', state.drawerOpen);
}

function showToast(msg) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  region.innerHTML = `<div class="toast" role="status" aria-live="polite">${escapeHtml(msg)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    region.innerHTML = '';
  }, 2800);
}

function triggerSpark(target = 'lab') {
  if (target === 'lhtl') {
    state.lhtlSparkFire = true;
    setTimeout(() => { state.lhtlSparkFire = false; }, 650);
  } else {
    state.lab.sparkFire = true;
    setTimeout(() => { state.lab.sparkFire = false; }, 650);
  }
}

function sfx(kind) {
  playSfx(kind, state.audioEnabled, 0.45);
}

function resetLabTransientForLesson(lesson) {
  stopSpeaking();
  if (recognitionHandle?.stop) recognitionHandle.stop();
  state.lab = {
    ...state.lab,
    activeSkill: lesson?.skill || state.lab.activeSkill || 'listening',
    listenAccent: lesson?.exercise?.listening?.accent || 'en-GB',
    listenChoice: null,
    listenChecked: false,
    showTranscript: false,
    ttsPlaying: false,
    speakingListening: false,
    speakingDraft: '',
    speakingDiff: null,
    readChoice: null,
    readChecked: false,
    writingDraft: '',
    hintLevel: state.core.hintsUsed || 0,
    feedback: null,
    sparkFire: false,
  };
  initChunkForLesson(lesson);
}

function dispatchCore(action) {
  const prevLessonIdx = state.core.lessonIndex;
  const result = applyAction(state.core, action);
  const next = result?.state ? result.state : result;
  state.core = next;
  state.lab.hintLevel = next.hintsUsed || 0;
  if (next.lessonIndex !== prevLessonIdx) {
    resetLabTransientForLesson(currentLesson());
    state.passiveViews++;
  }
  persistProfile();
}

async function persistProfile() {
  if (!state.store?.saveProfile) return;
  try {
    await state.store.saveProfile({
      lang: state.lang,
      theme: state.theme,
      juice: state.juice,
      audioEnabled: state.audioEnabled,
      streak: state.core.streak || 0,
      combo: state.core.combo || 0,
      lessonIndex: state.core.lessonIndex || 0,
      stepIndex: state.core.stepIndex || 0,
      passiveViews: state.passiveViews,
      activeRecalls: state.activeRecalls,
    });
  } catch {
    // Non-fatal in offline/read-only browser context
  }
}

async function persistLessonProgress(lessonId, skill, score) {
  const num = Number(score);
  const ratio = Number.isFinite(num) ? Math.max(0, Math.min(1, num > 9 ? num / 100 : (num > 1 ? num / 9 : num))) : 1;
  const bandVal = Number.isFinite(num) && num > 1 && num <= 9 ? num : Math.round((4 + ratio * 4.5) * 2) / 2;
  const entry = {
    lessonId,
    skill,
    completed: true,
    band: bandVal,
    score: bandVal,
    accuracy: Math.round(ratio * 100),
    completedAt: new Date().toISOString(),
  };
  state.lessonProgressMap[lessonId] = entry;
  state.core = {
    ...state.core,
    completedLessons: { ...(state.core.completedLessons || {}), [lessonId]: entry },
  };
  if (state.store?.saveLessonProgress) {
    try {
      await state.store.saveLessonProgress(entry);
    } catch {
      // ignore
    }
  }
}

function downloadBlob(content, filename, mime) {
  const blob = content instanceof Uint8Array
    ? new Blob([content], { type: mime })
    : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildSearchHits(rawQ) {
  const q = String(rawQ || '').trim().toLowerCase();
  const hits = [];
  for (const [idx, l] of LESSONS.entries()) {
    const title = t(l.title, state.lang);
    const hay = `${title} ${l.cefr} ${l.skill} ${t(l.efeRef, state.lang)}`.toLowerCase();
    if (!q || hay.includes(q)) {
      hits.push({ kind: 'lesson', label: `Lesson ${l.num}: ${title}`, meta: `${l.cefr} · ${l.skill}`, idx });
    }
  }
  for (const b of (bookCatalog?.books || [])) {
    const hay = `${b.title} ${b.cefr} ${b.track}`.toLowerCase();
    if (q && hay.includes(q)) {
      hits.push({ kind: 'book', label: b.title, meta: `Tier ${b.tier} · ${b.cefr}`, tier: b.tier, title: b.title });
    }
  }
  for (const n of state.notes) {
    const hay = `${n.title} ${(n.tags || []).join(' ')} ${n.folder}`.toLowerCase();
    if (!q || hay.includes(q)) {
      hits.push({ kind: 'note', label: n.title, meta: `PARA · ${n.folder}`, id: n.id });
    }
  }
  return hits.slice(0, 18);
}

function renderSearchDialogContent() {
  const body = document.getElementById('search-results');
  if (!body) return;
  const hits = buildSearchHits(state.searchQuery);
  body.innerHTML = hits.length
    ? hits.map((h) => `
      <button type="button" class="search-hit" data-action="search-go" data-kind="${escapeHtml(h.kind)}" data-idx="${escapeHtml(h.idx ?? '')}" data-id="${escapeHtml(h.id ?? '')}" data-tier="${escapeHtml(h.tier ?? '')}" data-title="${escapeHtml(h.title ?? '')}">
        <strong>${escapeHtml(h.label)}</strong>
        <span class="mono muted" style="font-size:11.5px;">${escapeHtml(h.meta)}</span>
      </button>
    `).join('')
    : `<p class="muted">${state.lang === 'vi' ? 'Không có kết quả.' : 'No matching lessons, books, or notes.'}</p>`;
}

function render() {
  applyRootAttributes();
  const root = document.getElementById('app');
  if (!root) return;

  const lang = state.lang;
  const navItems = [
    { id: 'lab', en: '4-Skill Lab', vi: 'Phòng 4 kỹ năng' },
    { id: 'roadmap', en: '21-Book Roadmap', vi: 'Lộ trình 21 sách' },
    { id: 'para', en: 'PARA Notebook', vi: 'Sổ tay PARA' },
    { id: 'lhtl', en: 'Learn How to Learn', vi: 'Học cách học' },
  ];

  const mainViewHtml = state.route === 'roadmap'
    ? renderRoadmapView({
        bookCatalog,
        lessons: LESSONS,
        activeTier: state.roadmapTier,
        searchQuery: state.roadmapSearch,
        lang,
      })
    : state.route === 'para'
      ? renderParaNotebook({
          notes: state.notes,
          activeFolder: state.paraFolder,
          searchQuery: state.paraSearch,
          activeNoteId: state.activeNoteId,
          draftNote: state.draftNote,
          lang,
        })
      : state.route === 'lhtl'
        ? renderLhtlCoach({
            pomo: state.pomo,
            srsCards: state.srsCards,
            activeCardIndex: state.activeCardIndex,
            cardFlipped: state.cardFlipped,
            chunkState: state.chunkState,
            interleavedQuiz: state.interleavedQuiz,
            interleavedIndex: state.interleavedIndex,
            interleavedChoice: state.interleavedChoice,
            interleavedChecked: state.interleavedChecked,
            competence: getSafeCompetence(),
            activeLesson: currentLesson(),
            streak: state.core.streak || 0,
            sparkFire: state.lhtlSparkFire,
            lang,
          })
        : renderSkillsLab({
            lessons: LESSONS,
            coreState: state.core,
            radar: getSafeRadar(),
            uiState: state.lab,
            writingEstimate: getSafeBandEstimate(state.lab.writingDraft, currentLesson()?.exercise?.writing?.taskType),
            lang,
          });

  const drawerHtml = renderAiTutorDrawer({
    aiConfig: state.aiConfig,
    settingsOpen: state.tutorSettingsOpen,
    connStatus: state.connStatus,
    corsHint: state.corsHint,
    messages: state.chatMessages,
    streaming: state.tutorStreaming,
    pendingQuestion: state.pendingQuestion,
    composerText: state.tutorComposer,
    lang,
  });

  const themeLabel = state.theme === 'dark' ? 'Dark' : state.theme === 'light' ? 'Light' : 'Auto';

  root.innerHTML = `
    <a class="skip-link" href="#main-content">${lang === 'vi' ? 'Bỏ qua đến nội dung chính' : 'Skip to main content'}</a>
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <button type="button" class="brand-btn" data-action="nav" data-route="lab">
            <span class="brand-mark" aria-hidden="true">O</span>
            <span class="brand-name">Fluent Orbit</span>
            <span class="brand-badge">IELTS</span>
          </button>

          <nav class="primary-nav" aria-label="Primary navigation">
            ${navItems.map((item) => `
              <button type="button" class="nav-pill" data-action="nav" data-route="${item.id}" aria-current="${state.route === item.id ? 'page' : 'false'}">${lang === 'vi' ? item.vi : item.en}</button>
            `).join('')}
          </nav>

          <div class="topbar-actions">
            <button type="button" class="icon-chip" data-action="open-search" aria-label="Search">
              <span>${lang === 'vi' ? 'Tìm' : 'Find'}</span><span class="kbd">⌘K</span>
            </button>
            <button type="button" class="icon-chip tutor-toggle" data-action="tutor-toggle" aria-expanded="${state.drawerOpen ? 'true' : 'false'}" aria-controls="ai-tutor-drawer">${lang === 'vi' ? 'Gia sư AI' : 'AI Tutor'}</button>
            <button type="button" class="icon-chip mono" data-action="toggle-lang" aria-label="Toggle language">${state.lang.toUpperCase()}</button>
            <button type="button" class="icon-chip" data-action="toggle-theme" aria-label="Toggle color theme">${themeLabel}</button>
            <button type="button" class="icon-chip" data-action="toggle-juice" aria-pressed="${state.juice ? 'true' : 'false'}" title="Animations">${lang === 'vi' ? 'Hiệu ứng' : 'Juice'}</button>
            <button type="button" class="icon-chip" data-action="toggle-audio" aria-pressed="${state.audioEnabled ? 'true' : 'false'}" title="Sound effects">${state.audioEnabled ? 'SFX On' : 'Muted'}</button>
            <button type="button" class="icon-chip mono" data-action="open-shortcuts" aria-label="Keyboard shortcuts">?</button>
          </div>
        </div>
      </header>

      <div class="workspace-layout">
        <main id="main-content" class="workspace-main">${mainViewHtml}</main>
        ${drawerHtml}
      </div>

      <footer class="app-footer">
        <div class="footer-inner">
          <span>Fluent Orbit · Local-first SQLite WASM · 21 English for Everyone books · $0/mo static PWA</span>
          <span class="mono">Ollama default: gemma4:31b-cloud (offline fallback active)</span>
        </div>
      </footer>
    </div>

    <dialog id="search-dialog" class="orbit-dialog" closedby="any" aria-label="Quick search">
      <div class="dialog-head">
        <label class="sr-only" for="global-search-input">Search</label>
        <input id="global-search-input" class="input" type="search" value="${escapeHtml(state.searchQuery)}" placeholder="${lang === 'vi' ? 'Tìm bài học, 21 sách hoặc ghi chú PARA...' : 'Search 12 lessons, 21 books, or PARA notes...'}" data-input="global-search">
        <button type="button" class="btn btn-sm btn-ghost" data-action="close-dialogs">Esc</button>
      </div>
      <div class="dialog-body" id="search-results"></div>
    </dialog>

    <dialog id="shortcuts-dialog" class="orbit-dialog" closedby="any" aria-label="Keyboard shortcuts">
      <div class="dialog-head">
        <h3>${lang === 'vi' ? 'Phím tắt nhanh' : 'Keyboard Shortcuts'}</h3>
        <button type="button" class="btn btn-sm btn-ghost" data-action="close-dialogs">Esc</button>
      </div>
      <div class="dialog-body">
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Bước trước / tiếp' : 'Previous / Next step'}</span><span><kbd class="kbd">←</kbd> <kbd class="kbd">→</kbd></span></div>
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Hoàn tác' : 'Undo action'}</span><kbd class="kbd">Ctrl+Z</kbd></div>
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Mở gợi ý tiếp theo' : 'Reveal next hint'}</span><kbd class="kbd">H</kbd></div>
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Phát lại audio nghe' : 'Replay listening TTS'}</span><kbd class="kbd">R</kbd></div>
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Tìm kiếm nhanh' : 'Quick search'}</span><kbd class="kbd">⌘K / Ctrl+K</kbd></div>
        <div class="shortcut-row"><span>${lang === 'vi' ? 'Đóng hộp thoại / Gia sư' : 'Close dialog or drawer'}</span><kbd class="kbd">Esc</kbd></div>
      </div>
    </dialog>

    <div id="toast-region" class="toast-region"></div>
  `;

  if (state.drawerOpen) {
    const scroller = document.getElementById('tutor-messages');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }
}

async function refreshFromStore() {
  if (!state.store) return;
  try {
    state.notes = await state.store.listParaNotes();
    if (!state.activeNoteId && state.notes[0]) {
      state.activeNoteId = state.notes[0].id;
    }
    state.srsCards = await state.store.listSrsCards();
    state.chatMessages = await state.store.listChatMessages();
  } catch {
    // keep in-memory state
  }
}

async function handleSendTutorPrompt(promptText) {
  const clean = String(promptText || '').trim();
  if (!clean || state.tutorStreaming) return;

  state.drawerOpen = true;
  state.tutorComposer = '';
  state.pendingQuestion = null;
  state.chatMessages.push({ role: 'user', content: clean, tools: [] });
  if (state.store?.appendChatMessage) {
    state.store.appendChatMessage({ role: 'user', content: clean }).catch(() => {});
  }

  const assistantMsg = { role: 'assistant', content: '', tools: [] };
  state.chatMessages.push(assistantMsg);
  state.tutorStreaming = true;
  const controller = new AbortController();
  state.tutorAbort = controller;
  render();

  const runtime = {
    locale: state.lang,
    lang: state.lang,
    route: state.route,
    activeLessonId: currentLesson()?.id,
    activeLessonTitle: t(currentLesson()?.title, state.lang),
    writingDraft: state.lab.writingDraft,
    activeNoteId: state.activeNoteId,
  };

  try {
    await runTutorTurn({
      config: state.aiConfig,
      userMessage: clean,
      runtime,
      store: state.store,
      bookCatalog,
      lessons: LESSONS,
      signal: controller.signal,
      onEvent: (ev) => {
        if (!ev) return;
        const tok = ev.delta ?? ev.text;
        if (ev.type === 'token' && tok) {
          assistantMsg.content += tok;
          const scroller = document.getElementById('tutor-messages');
          const bubbles = scroller?.querySelectorAll('.msg-bubble.assistant');
          const last = bubbles?.[bubbles.length - 1];
          if (last) {
            const traceHtml = assistantMsg.tools.length
              ? `<div class="tool-trace-row">${assistantMsg.tools.map((tn) => `<span class="tool-pill">${escapeHtml(tn)}</span>`).join('')}</div>`
              : '';
            last.innerHTML = traceHtml + renderSafeMarkdown(assistantMsg.content);
            scroller.scrollTop = scroller.scrollHeight;
          }
        } else if (ev.type === 'tool_start' && ev.name) {
          if (!assistantMsg.tools.includes(ev.name)) assistantMsg.tools.push(ev.name);
        } else if (ev.type === 'question') {
          state.pendingQuestion = ev.question && typeof ev.question === 'object' ? ev.question : ev;
        } else if (ev.type === 'para_updated') {
          refreshFromStore().then(() => render());
        } else if (ev.type === 'srs_updated') {
          refreshFromStore().then(() => render());
        } else if (ev.type === 'done' && (ev.text || ev.finalText) && !assistantMsg.content) {
          assistantMsg.content = ev.text || ev.finalText;
        }
      },
    });
  } catch (err) {
    if (!assistantMsg.content) {
      assistantMsg.content = `Offline fallback notice: ${err?.message || 'Unable to reach endpoint.'}`;
    }
  } finally {
    state.tutorStreaming = false;
    state.tutorAbort = null;
    if (state.store?.appendChatMessage && assistantMsg.content) {
      state.store.appendChatMessage({ role: 'assistant', content: assistantMsg.content, meta: { tools: assistantMsg.tools } }).catch(() => {});
    }
    await refreshFromStore();
    render();
  }
}

async function handleAction(el) {
  const act = el.dataset.action;
  const lesson = currentLesson();

  switch (act) {
    case 'nav': {
      state.route = el.dataset.route || 'lab';
      stopSpeaking();
      state.lab.ttsPlaying = false;
      render();
      return;
    }
    case 'toggle-lang': {
      state.lang = state.lang === 'en' ? 'vi' : 'en';
      persistProfile();
      render();
      return;
    }
    case 'toggle-theme': {
      const order = ['auto', 'light', 'dark'];
      state.theme = order[(order.indexOf(state.theme) + 1) % order.length];
      persistProfile();
      render();
      return;
    }
    case 'toggle-juice': {
      state.juice = !state.juice;
      persistProfile();
      showToast(state.juice ? 'Juice animations ON' : 'Reduced/calm animations');
      render();
      return;
    }
    case 'toggle-audio': {
      state.audioEnabled = !state.audioEnabled;
      if (state.audioEnabled) sfx('pop');
      persistProfile();
      render();
      return;
    }
    case 'open-search': {
      const dlg = document.getElementById('search-dialog');
      if (dlg?.showModal) {
        dlg.showModal();
        renderSearchDialogContent();
        document.getElementById('global-search-input')?.focus();
      }
      return;
    }
    case 'open-shortcuts': {
      document.getElementById('shortcuts-dialog')?.showModal?.();
      return;
    }
    case 'close-dialogs': {
      document.getElementById('search-dialog')?.close?.();
      document.getElementById('shortcuts-dialog')?.close?.();
      return;
    }
    case 'search-go': {
      const kind = el.dataset.kind;
      document.getElementById('search-dialog')?.close?.();
      if (kind === 'lesson') {
        state.route = 'lab';
        state.core = { ...state.core, lessonIndex: Number(el.dataset.idx) || 0, stepIndex: 0, hintsUsed: 0 };
        resetLabTransientForLesson(currentLesson());
      } else if (kind === 'book') {
        state.route = 'roadmap';
        state.roadmapTier = String(el.dataset.tier || 'all');
        state.roadmapSearch = el.dataset.title || '';
      } else if (kind === 'note') {
        state.route = 'para';
        state.activeNoteId = el.dataset.id;
        state.draftNote = null;
      }
      render();
      return;
    }

    // ---- Skills Lab ----
    case 'select-lesson': {
      const idx = Number(el.dataset.index) || 0;
      state.core = { ...state.core, lessonIndex: idx, stepIndex: 0, hintsUsed: 0 };
      resetLabTransientForLesson(currentLesson());
      state.passiveViews++;
      sfx('pop');
      render();
      return;
    }
    case 'select-step': {
      const s = Number(el.dataset.step) || 0;
      state.core = { ...state.core, stepIndex: s };
      sfx('pop');
      render();
      return;
    }
    case 'prev-step': {
      dispatchCore({ type: ACTION_INTENTS.PREV });
      sfx('pop');
      render();
      return;
    }
    case 'next-step': {
      dispatchCore({ type: ACTION_INTENTS.NEXT });
      sfx('pop');
      render();
      return;
    }
    case 'undo': {
      dispatchCore({ type: ACTION_INTENTS.UNDO });
      showToast(state.lang === 'vi' ? 'Đã hoàn tác' : 'Undone');
      render();
      return;
    }
    case 'trigger-hint': {
      dispatchCore({ type: ACTION_INTENTS.HINT });
      sfx('pop');
      render();
      return;
    }
    case 'select-skill': {
      state.lab.activeSkill = el.dataset.skill || 'listening';
      state.lab.feedback = null;
      stopSpeaking();
      state.lab.ttsPlaying = false;
      render();
      return;
    }
    case 'clear-feedback': {
      state.lab.feedback = null;
      render();
      return;
    }
    case 'tts-play': {
      const script = lesson?.exercise?.listening?.script || '';
      if (!script) return;
      state.lab.ttsPlaying = true;
      render();
      speakText(script, {
        lang: state.lab.listenAccent || 'en-GB',
        rate: Number(state.lab.listenRate) || 1.0,
        onEnd: () => {
          state.lab.ttsPlaying = false;
          render();
        },
      });
      return;
    }
    case 'tts-stop': {
      stopSpeaking();
      state.lab.ttsPlaying = false;
      render();
      return;
    }
    case 'listen-pick': {
      state.lab.listenChoice = Number(el.dataset.index);
      sfx('pop');
      render();
      return;
    }
    case 'listen-verify': {
      const ex = lesson?.exercise?.listening || {};
      const ok = state.lab.listenChoice === ex.answerIndex;
      state.lab.listenChecked = true;
      state.activeRecalls++;
      if (ok) {
        dispatchCore({ type: ACTION_INTENTS.CONFIRM, lessonId: lesson.id, skill: 'listening' });
        await persistLessonProgress(lesson.id, 'listening', 1);
        triggerSpark('lab');
        sfx('correct');
        state.lab.feedback = { ok: true, text: state.lang === 'vi' ? 'Chính xác! Transcript đã mở để đối chiếu.' : 'Correct! Transcript unlocked for verification.' };
      } else {
        sfx('wrong');
        state.lab.feedback = { ok: false, text: state.lang === 'vi' ? 'Chưa khớp — mở gợi ý hoặc nghe lại đoạn audio.' : 'Not quite — try a hint or replay the audio.' };
      }
      render();
      return;
    }
    case 'toggle-transcript': {
      if (!state.lab.listenChecked) return;
      state.lab.showTranscript = !state.lab.showTranscript;
      render();
      return;
    }
    case 'speaking-model': {
      const phrase = lesson?.exercise?.speaking?.targetPhrase || '';
      speakText(phrase, { lang: 'en-GB', rate: 0.95 });
      return;
    }
    case 'speaking-record': {
      if (state.lab.speakingListening && recognitionHandle?.stop) {
        recognitionHandle.stop();
        state.lab.speakingListening = false;
        render();
        return;
      }
      state.lab.speakingListening = true;
      render();
      recognitionHandle = startShadowRecognition({
        lang: state.lab.listenAccent || 'en-GB',
        onResult: (res) => {
          state.lab.speakingDraft = typeof res === 'string' ? res : (res?.transcript || '');
          if (res?.isFinal) state.lab.speakingListening = false;
          render();
        },
        onError: () => {
          state.lab.speakingListening = false;
          showToast(state.lang === 'vi' ? 'Trình duyệt không hỗ trợ mic — hãy gõ tự kiểm tra.' : 'Mic unavailable — type your spoken sentence below.');
          render();
        },
        onEnd: () => {
          state.lab.speakingListening = false;
          render();
        },
      });
      return;
    }
    case 'speaking-check': {
      const target = lesson?.exercise?.speaking?.targetPhrase || '';
      const diff = diffSpokenWords(target, state.lab.speakingDraft || '');
      state.lab.speakingDiff = diff;
      state.activeRecalls++;
      if (diff.accuracy >= 70) {
        await persistLessonProgress(lesson.id, 'speaking', diff.accuracy / 100);
        triggerSpark('lab');
        sfx('correct');
        state.lab.feedback = { ok: true, text: `${diff.accuracy}% match — ${state.lang === 'vi' ? 'nhịp điệu rất tốt!' : 'solid shadowing accuracy!'}` };
      } else {
        sfx('wrong');
        state.lab.feedback = { ok: false, text: `${diff.accuracy}% match — ${state.lang === 'vi' ? 'thử luyện lại các từ gạch ngang.' : 'replay the model and focus on missed words.'}` };
      }
      render();
      return;
    }
    case 'read-pick': {
      state.lab.readChoice = Number(el.dataset.index);
      sfx('pop');
      render();
      return;
    }
    case 'read-verify': {
      const ex = lesson?.exercise?.reading || {};
      const ok = state.lab.readChoice === ex.answerIndex;
      state.lab.readChecked = true;
      state.activeRecalls++;
      if (ok) {
        dispatchCore({ type: ACTION_INTENTS.CONFIRM, lessonId: lesson.id, skill: 'reading' });
        await persistLessonProgress(lesson.id, 'reading', 1);
        triggerSpark('lab');
        sfx('correct');
        state.lab.feedback = { ok: true, text: state.lang === 'vi' ? 'Đúng rồi! Xem câu dẫn chứng được tô sáng.' : 'Spot on! Exact evidence sentence highlighted above.' };
      } else {
        sfx('wrong');
        state.lab.feedback = { ok: false, text: state.lang === 'vi' ? 'Hãy đọc lại câu tô sáng trong đoạn văn.' : 'Check the highlighted sentence in the passage.' };
      }
      render();
      return;
    }
    case 'insert-connector': {
      const tok = el.dataset.token || '';
      const ta = document.getElementById('writing-draft');
      const cur = state.lab.writingDraft || '';
      const ins = cur && !cur.endsWith(' ') && !cur.endsWith('\n') ? ` ${tok} ` : `${tok} `;
      state.lab.writingDraft = cur + ins;
      if (ta) {
        ta.value = state.lab.writingDraft;
        ta.focus();
      } else {
        render();
      }
      render();
      return;
    }
    case 'writing-save-para': {
      const draft = (state.lab.writingDraft || '').trim();
      if (!draft) {
        showToast(state.lang === 'vi' ? 'Hãy viết vài câu trước khi lưu.' : 'Write a short draft first.');
        return;
      }
      const est = getSafeBandEstimate(draft, lesson?.exercise?.writing?.taskType);
      const note = {
        id: `note-writing-${Date.now()}`,
        folder: 'projects',
        title: `Writing Draft · ${t(lesson?.title, state.lang)}`,
        tags: ['ielts', 'writing', lesson?.cefr || 'B1'],
        cefr: lesson?.cefr || 'B1',
        skill: 'writing',
        efeRef: t(lesson?.efeRef, state.lang),
        bodyMd: `# ${t(lesson?.title, state.lang)}\n\n**Estimated Band:** ${Number(est.overall || 0).toFixed(1)}\n\n## Prompt\n${t(lesson?.exercise?.writing?.prompt, state.lang)}\n\n## Draft\n${draft}\n`,
        updatedAt: new Date().toISOString(),
      };
      if (state.store?.upsertParaNote) await state.store.upsertParaNote(note);
      await refreshFromStore();
      await persistLessonProgress(lesson.id, 'writing', Math.min(1, (est.overall || 4) / 9));
      sfx('chime');
      showToast(state.lang === 'vi' ? 'Đã lưu bài viết vào PARA Projects!' : 'Saved draft to PARA Projects!');
      return;
    }
    case 'writing-add-srs': {
      const draft = (state.lab.writingDraft || '').trim();
      const card = {
        id: `srs-writing-${Date.now()}`,
        front: `Fix & upgrade (${t(lesson?.title, 'en')}): "${(draft || t(lesson?.exercise?.writing?.prompt, 'en')).slice(0, 72)}"`,
        back: {
          en: `Use connectors: ${(lesson?.exercise?.writing?.modelConnectors || ['However,']).join(' ')}`,
          vi: `Dùng từ nối: ${(lesson?.exercise?.writing?.modelConnectors || ['However,']).join(' ')}`,
        },
        tag: 'writing',
        interval: 0,
        easeFactor: 2.5,
        reps: 0,
        dueAt: new Date().toISOString(),
      };
      if (state.store?.upsertSrsCard) await state.store.upsertSrsCard(card);
      await refreshFromStore();
      sfx('chime');
      showToast(state.lang === 'vi' ? 'Đã thêm thẻ vào SM-2 Deck!' : 'Added card to SM-2 Deck!');
      return;
    }
    case 'complete-lesson': {
      dispatchCore({ type: ACTION_INTENTS.CONFIRM, lessonId: lesson.id, skill: lesson.skill || 'reading' });
      await persistLessonProgress(lesson.id, lesson.skill || 'reading', 1);
      triggerSpark('lab');
      sfx('streak');
      showToast(state.lang === 'vi' ? `Hoàn thành ${t(lesson.title, 'vi')}!` : `Completed ${t(lesson.title, 'en')}!`);
      render();
      return;
    }
    case 'open-lhtl': {
      state.route = 'lhtl';
      render();
      return;
    }

    // ---- Roadmap ----
    case 'roadmap-tier': {
      state.roadmapTier = el.dataset.tier || 'all';
      render();
      return;
    }
    case 'jump-lesson': {
      const idx = LESSONS.findIndex((l) => l.id === el.dataset.lessonId);
      if (idx >= 0) {
        state.core = { ...state.core, lessonIndex: idx, stepIndex: 0 };
        resetLabTransientForLesson(currentLesson());
      }
      state.route = 'lab';
      render();
      return;
    }
    case 'ask-tutor-book': {
      handleSendTutorPrompt(`Give me a concise 4-step IELTS study plan for the English for Everyone book "${el.dataset.bookTitle || ''}".`);
      return;
    }
    case 'ask-tutor-writing': {
      const draft = (state.lab.writingDraft || '').trim();
      handleSendTutorPrompt(`Grade my IELTS Writing draft for "${t(lesson?.title, 'en')}" and suggest 2 Band 7.5+ upgrades:\n\n${draft || '(No draft written yet — give me a model outline first.)'}`);
      return;
    }
    case 'ask-tutor-speaking': {
      handleSendTutorPrompt(`Give feedback on my IELTS Speaking shadowing phrase "${lesson?.exercise?.speaking?.targetPhrase || ''}". My version: "${state.lab.speakingDraft || '(practice tip please)'}".`);
      return;
    }

    // ---- PARA Notebook ----
    case 'para-folder': {
      state.paraFolder = el.dataset.folder || 'all';
      state.draftNote = null;
      render();
      return;
    }
    case 'para-select': {
      state.activeNoteId = el.dataset.noteId;
      state.draftNote = null;
      render();
      return;
    }
    case 'para-new': {
      state.activeNoteId = 'new';
      state.draftNote = {
        id: 'new',
        folder: state.paraFolder === 'all' ? 'projects' : state.paraFolder,
        title: state.lang === 'vi' ? 'Ghi chú IELTS mới' : 'New IELTS Note',
        tags: ['ielts'],
        cefr: currentLesson()?.cefr || 'B1',
        skill: 'all',
        efeRef: t(currentLesson()?.efeRef, 'en'),
        bodyMd: '# Key Takeaways\n\n- [ ] Write 2 example sentences\n',
        updatedAt: new Date().toISOString(),
      };
      render();
      return;
    }
    case 'para-save': {
      const base = state.draftNote || state.notes.find((n) => n.id === state.activeNoteId);
      if (!base) return;
      const toSave = {
        ...base,
        id: base.id === 'new' ? `note-${Date.now()}` : base.id,
        tags: Array.isArray(base.tags) ? base.tags : String(base.tags || '').split(',').map((s) => s.trim()).filter(Boolean),
        updatedAt: new Date().toISOString(),
      };
      if (state.store?.upsertParaNote) {
        await state.store.upsertParaNote(toSave);
        await refreshFromStore();
      } else {
        const idx = state.notes.findIndex((n) => n.id === toSave.id);
        if (idx >= 0) state.notes[idx] = toSave;
        else state.notes.unshift(toSave);
      }
      state.activeNoteId = toSave.id;
      state.draftNote = null;
      sfx('chime');
      showToast(state.lang === 'vi' ? 'Đã lưu ghi chú!' : 'Note saved locally!');
      render();
      return;
    }
    case 'para-delete': {
      const id = state.activeNoteId;
      if (!id || id === 'new') return;
      if (state.store?.deleteParaNote) await state.store.deleteParaNote(id);
      await refreshFromStore();
      state.activeNoteId = state.notes[0]?.id || null;
      state.draftNote = null;
      showToast(state.lang === 'vi' ? 'Đã xóa ghi chú' : 'Note deleted');
      render();
      return;
    }
    case 'para-autosort': {
      const note = state.draftNote || state.notes.find((n) => n.id === state.activeNoteId);
      if (!note) return;
      const suggested = classifyParaFolderOffline(note.title || '', note.bodyMd || '');
      const updated = { ...note, folder: suggested, updatedAt: new Date().toISOString() };
      if (updated.id !== 'new' && state.store?.upsertParaNote) {
        await state.store.upsertParaNote(updated);
        await refreshFromStore();
      } else {
        state.draftNote = updated;
      }
      sfx('correct');
      showToast(state.lang === 'vi' ? `Đã xếp vào thư mục: ${suggested}` : `Auto-sorted into PARA: ${suggested}`);
      render();
      return;
    }
    case 'para-to-srs': {
      const note = state.draftNote || state.notes.find((n) => n.id === state.activeNoteId);
      if (!note) return;
      const card = {
        id: `srs-note-${Date.now()}`,
        front: note.title || 'PARA Recall',
        back: { en: (note.bodyMd || '').replace(/[#*_`]/g, '').slice(0, 180), vi: (note.bodyMd || '').replace(/[#*_`]/g, '').slice(0, 180) },
        tag: note.skill || 'vocab',
        interval: 0,
        easeFactor: 2.5,
        reps: 0,
        dueAt: new Date().toISOString(),
      };
      if (state.store?.upsertSrsCard) await state.store.upsertSrsCard(card);
      await refreshFromStore();
      sfx('chime');
      showToast(state.lang === 'vi' ? 'Đã tạo thẻ SM-2 từ ghi chú!' : 'Created SM-2 flashcard from note!');
      return;
    }
    case 'para-export-md': {
      const md = state.store?.exportParaMarkdownBundle
        ? await state.store.exportParaMarkdownBundle()
        : state.notes.map((n) => `---\ntitle: ${n.title}\nfolder: ${n.folder}\n---\n\n${n.bodyMd}\n`).join('\n\n---\n\n');
      downloadBlob(md, 'fluent-orbit-para-notes.md', 'text/markdown;charset=utf-8');
      showToast('Exported fluent-orbit-para-notes.md');
      return;
    }
    case 'db-export': {
      if (!state.store?.exportDbBytes) {
        showToast('SQLite export unavailable in fallback mode.');
        return;
      }
      const bytes = await state.store.exportDbBytes();
      if (bytes) {
        downloadBlob(bytes, 'fluent-orbit.db', 'application/octet-stream');
        showToast('Exported fluent-orbit.db');
      }
      return;
    }

    // ---- LHTL Coach ----
    case 'pomo-toggle': {
      state.pomo = { ...state.pomo, running: !state.pomo.running };
      render();
      return;
    }
    case 'pomo-switch': {
      state.pomo = togglePomodoroMode(state.pomo);
      sfx('pop');
      render();
      return;
    }
    case 'pomo-reset': {
      state.pomo = createPomodoroState();
      render();
      return;
    }
    case 'pomo-demo': {
      state.pomo = {
        ...state.pomo,
        mode: 'focused',
        focusedDuration: 10,
        diffuseDuration: 10,
        remainingSec: 10,
        running: true,
        fastDemo: true,
      };
      showToast(state.lang === 'vi' ? 'Demo 10 giây: chờ chuyển sang Diffuse!' : '10s demo running — watch Focused switch to Diffuse!');
      render();
      return;
    }
    case 'srs-flip': {
      state.cardFlipped = true;
      sfx('pop');
      render();
      return;
    }
    case 'srs-grade': {
      const grade = Number(el.dataset.grade) || 3;
      const due = state.srsCards.filter((c) => !c.dueAt || new Date(c.dueAt).getTime() <= Date.now());
      const deck = due.length ? due : state.srsCards;
      const card = deck[state.activeCardIndex % Math.max(1, deck.length)];
      if (card) {
        const updated = scheduleSm2(card, grade);
        const idx = state.srsCards.findIndex((c) => c.id === card.id);
        if (idx >= 0) state.srsCards[idx] = updated;
        if (state.store?.upsertSrsCard) await state.store.upsertSrsCard(updated);
        state.activeRecalls++;
        if (grade >= 3) {
          triggerSpark('lhtl');
          sfx('correct');
        } else {
          sfx('wrong');
        }
      }
      state.cardFlipped = false;
      state.activeCardIndex++;
      render();
      return;
    }
    case 'chunk-pick': {
      const pos = Number(el.dataset.pos);
      const tok = state.chunkState.pool[pos];
      if (tok == null) return;
      state.chunkState.pool.splice(pos, 1);
      state.chunkState.picked.push(tok);
      state.chunkState.result = null;
      sfx('pop');
      render();
      return;
    }
    case 'chunk-remove': {
      const pos = Number(el.dataset.pos);
      const tok = state.chunkState.picked[pos];
      if (tok == null) return;
      state.chunkState.picked.splice(pos, 1);
      state.chunkState.pool.push(tok);
      state.chunkState.result = null;
      render();
      return;
    }
    case 'chunk-reset': {
      initChunkForLesson(currentLesson());
      render();
      return;
    }
    case 'chunk-check': {
      const res = checkChunkOrder(state.chunkState.picked, state.chunkState.target);
      const ok = typeof res === 'boolean' ? res : Boolean(res?.ok ?? res?.correct);
      state.activeRecalls++;
      state.chunkState.result = {
        ok,
        message: ok
          ? (state.lang === 'vi' ? 'Chuẩn xác! Bạn đã đóng gói đúng chunk câu.' : 'Exact match! Chunk locked into memory.')
          : (state.lang === 'vi' ? 'Chưa đúng thứ tự — bấm vào mảnh để sắp lại.' : 'Order mismatch — click tiles to adjust.'),
      };
      if (ok) {
        triggerSpark('lhtl');
        sfx('chime');
      } else {
        sfx('wrong');
      }
      render();
      return;
    }
    case 'interleave-shuffle': {
      state.interleavedSeed += 13;
      state.interleavedQuiz = buildInterleavedQuiz(LESSONS, state.interleavedSeed);
      state.interleavedIndex = 0;
      state.interleavedChoice = null;
      state.interleavedChecked = false;
      render();
      return;
    }
    case 'interleave-pick': {
      state.interleavedChoice = Number(el.dataset.index);
      sfx('pop');
      render();
      return;
    }
    case 'interleave-verify': {
      const q = state.interleavedQuiz[state.interleavedIndex % Math.max(1, state.interleavedQuiz.length)];
      state.interleavedChecked = true;
      state.activeRecalls++;
      sfx(state.interleavedChoice === q?.answerIndex ? 'correct' : 'wrong');
      render();
      return;
    }
    case 'interleave-verify-self': {
      state.interleavedChecked = true;
      state.activeRecalls++;
      triggerSpark('lhtl');
      sfx('correct');
      render();
      return;
    }
    case 'interleave-next': {
      state.interleavedIndex++;
      state.interleavedChoice = null;
      state.interleavedChecked = false;
      render();
      return;
    }

    // ---- AI Tutor Drawer ----
    case 'tutor-toggle': {
      state.drawerOpen = !state.drawerOpen;
      render();
      return;
    }
    case 'tutor-close': {
      state.drawerOpen = false;
      render();
      return;
    }
    case 'tutor-settings-toggle': {
      state.tutorSettingsOpen = !state.tutorSettingsOpen;
      render();
      return;
    }
    case 'tutor-save-cfg': {
      if (state.store?.saveAiConfig) await state.store.saveAiConfig(state.aiConfig);
      showToast(state.lang === 'vi' ? 'Đã lưu cấu hình AI cục bộ!' : 'Saved AI config locally in browser!');
      render();
      return;
    }
    case 'tutor-test-conn': {
      state.connStatus = { ok: false, message: 'Testing...' };
      render();
      try {
        const res = await testConnection(state.aiConfig, state.lang);
        state.connStatus = { ok: Boolean(res?.ok), message: res?.message || (res?.ok ? 'Connected!' : 'Unavailable') };
        state.corsHint = res?.ok ? '' : buildCorsHint(state.lang);
      } catch (err) {
        state.connStatus = { ok: false, message: err?.message || 'Connection failed' };
        state.corsHint = buildCorsHint(state.lang);
      }
      render();
      return;
    }
    case 'tutor-quick': {
      handleSendTutorPrompt(el.dataset.prompt || '');
      return;
    }
    case 'tutor-quick-grade': {
      const draft = (state.lab.writingDraft || '').trim();
      handleSendTutorPrompt(draft
        ? `Grade my IELTS Writing draft:\n\n${draft}`
        : `Grade this sample IELTS sentence and show Band 8 upgrade: "In recent years, technology makes study very easy for students."`);
      return;
    }
    case 'tutor-choice': {
      handleSendTutorPrompt(el.dataset.choice || '');
      return;
    }
    case 'tutor-stop': {
      state.tutorAbort?.abort?.();
      state.tutorStreaming = false;
      render();
      return;
    }
    default:
      break;
  }
}

function bindEvents() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el) {
      handleAction(el);
      return;
    }
    if (e.target.tagName === 'DIALOG') {
      e.target.close?.();
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'tutor-form') {
      e.preventDefault();
      handleSendTutorPrompt(state.tutorComposer);
    }
  });

  // Caret-safe live input handlers (avoid full re-render on keystrokes)
  document.addEventListener('input', (e) => {
    const kind = e.target.dataset.input;
    if (!kind) return;
    if (kind === 'writing-draft') {
      state.lab.writingDraft = e.target.value;
      const wc = state.lab.writingDraft.trim() ? state.lab.writingDraft.trim().split(/\s+/).length : 0;
      const minW = Number(currentLesson()?.exercise?.writing?.minWords) || 60;
      const wcBadge = document.querySelector('[data-word-count]');
      if (wcBadge) {
        wcBadge.textContent = `${wc} / ${minW} ${state.lang === 'vi' ? 'từ' : 'words'}`;
        wcBadge.classList.toggle('badge-ok', wc >= minW);
        wcBadge.classList.toggle('badge-warn', wc < minW);
      }
      const est = getSafeBandEstimate(state.lab.writingDraft, currentLesson()?.exercise?.writing?.taskType);
      const vals = document.querySelectorAll('.band-tile-val');
      if (vals.length >= 4) {
        vals[0].textContent = Number(est.overall || 0).toFixed(1);
        vals[1].textContent = Number(est.taskResponse || 0).toFixed(1);
        vals[2].textContent = Number(est.coherence || 0).toFixed(1);
        vals[3].textContent = Number(est.lexical || 0).toFixed(1);
      }
    } else if (kind === 'speaking-draft') {
      state.lab.speakingDraft = e.target.value;
    } else if (kind === 'roadmap-search') {
      state.roadmapSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById('roadmap-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    } else if (kind === 'para-search') {
      state.paraSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById('para-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    } else if (kind === 'para-field') {
      const field = e.target.dataset.field;
      const base = state.draftNote || { ...(state.notes.find((n) => n.id === state.activeNoteId) || { id: 'new', folder: 'projects', tags: [] }) };
      base[field] = field === 'tags'
        ? e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
        : e.target.value;
      state.draftNote = base;
      const preview = document.querySelector('.md-preview');
      if (preview) {
        const fm = `---\ntitle: ${base.title || 'Untitled'}\nfolder: ${base.folder || 'projects'}\ncefr: ${base.cefr || 'B1'}\nskill: ${base.skill || 'all'}\nefe_ref: ${base.efeRef || '—'}\ntags: [${(base.tags || []).join(', ')}]\n---\n\n`;
        preview.innerHTML = renderSafeMarkdown(fm + (base.bodyMd || ''));
      }
    } else if (kind === 'ai-cfg') {
      state.aiConfig = { ...state.aiConfig, [e.target.dataset.field]: e.target.value };
    } else if (kind === 'tutor-composer') {
      state.tutorComposer = e.target.value;
    } else if (kind === 'global-search') {
      state.searchQuery = e.target.value;
      renderSearchDialogContent();
    }
  });

  document.addEventListener('change', async (e) => {
    const kind = e.target.dataset.change;
    if (kind === 'listen-accent') {
      state.lab.listenAccent = e.target.value;
    } else if (kind === 'listen-rate') {
      state.lab.listenRate = Number(e.target.value) || 1.0;
    } else if (kind === 'para-field') {
      const field = e.target.dataset.field;
      const base = state.draftNote || { ...(state.notes.find((n) => n.id === state.activeNoteId) || { id: 'new', folder: 'projects', tags: [] }) };
      base[field] = e.target.value;
      state.draftNote = base;
      render();
    } else if (kind === 'ai-cfg') {
      state.aiConfig = { ...state.aiConfig, [e.target.dataset.field]: e.target.value };
      if (e.target.dataset.field === 'providerMode' && e.target.value === 'ollama-cloud') {
        state.aiConfig.baseUrl = '/api/ollama-cloud';
      } else if (e.target.dataset.field === 'providerMode' && e.target.value === 'ollama-local') {
        state.aiConfig.baseUrl = 'http://127.0.0.1:11434';
      }
      render();
    } else if (kind === 'db-import') {
      const file = e.target.files?.[0];
      if (!file || !state.store?.importDbBytes) return;
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        await state.store.importDbBytes(bytes);
        await refreshFromStore();
        sfx('chime');
        showToast('Imported SQLite database!');
        render();
      } catch (err) {
        showToast(`Import failed: ${err?.message || 'invalid SQLite file'}`);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const dlg = document.getElementById('search-dialog');
      if (dlg?.showModal) {
        dlg.showModal();
        renderSearchDialogContent();
        document.getElementById('global-search-input')?.focus();
      }
      return;
    }

    if (e.key === 'Escape') {
      state.drawerOpen = false;
      render();
      return;
    }

    if (isTyping) return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      dispatchCore({ type: ACTION_INTENTS.UNDO });
      render();
    } else if (e.key === 'ArrowRight' && state.route === 'lab') {
      dispatchCore({ type: ACTION_INTENTS.NEXT });
      render();
    } else if (e.key === 'ArrowLeft' && state.route === 'lab') {
      dispatchCore({ type: ACTION_INTENTS.PREV });
      render();
    } else if (e.key.toLowerCase() === 'h' && state.route === 'lab') {
      dispatchCore({ type: ACTION_INTENTS.HINT });
      render();
    } else if (e.key.toLowerCase() === 'r' && state.route === 'lab') {
      const script = currentLesson()?.exercise?.listening?.script || '';
      if (script) speakText(script, { lang: state.lab.listenAccent, rate: state.lab.listenRate });
    } else if (e.key === '?') {
      document.getElementById('shortcuts-dialog')?.showModal?.();
    }
  });
}

function startPomodoroLoop() {
  if (state.pomoTimerId) clearInterval(state.pomoTimerId);
  state.pomoTimerId = setInterval(() => {
    if (!state.pomo?.running) return;
    const prevMode = state.pomo.mode;
    state.pomo = tickPomodoro(state.pomo, 1);
    if (state.pomo.mode !== prevMode) {
      sfx('chime');
      showToast(state.pomo.mode === 'diffuse' ? 'Diffuse break started!' : 'Back to Focused mode!');
    }
    if (state.route === 'lhtl') {
      const ro = document.querySelector('.timer-readout');
      if (ro && state.pomo.mode === prevMode) {
        const s = Math.max(0, Math.round(state.pomo.remainingSec || 0));
        ro.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      } else {
        render();
      }
    }
  }, 1000);
}

async function boot() {
  state.notes = [...PARA_SEEDS];
  state.activeNoteId = state.notes[0]?.id || null;
  render();
  bindEvents();
  startPomodoroLoop();

  const hydrateStore = async () => {
    try {
      const starterCards = buildStarterCards(LESSONS);
      const store = await openStore(PARA_SEEDS, starterCards);
      state.store = store;

      let changed = false;
      const savedProfile = await store.getProfile?.();
      if (savedProfile && typeof savedProfile === 'object') {
        if (savedProfile.lang && savedProfile.lang !== state.lang) { state.lang = savedProfile.lang; changed = true; }
        if (savedProfile.theme && savedProfile.theme !== state.theme) { state.theme = savedProfile.theme; changed = true; }
        if (typeof savedProfile.juice === 'boolean' && savedProfile.juice !== state.juice) { state.juice = savedProfile.juice; changed = true; }
        if (typeof savedProfile.audioEnabled === 'boolean' && savedProfile.audioEnabled !== state.audioEnabled) { state.audioEnabled = savedProfile.audioEnabled; changed = true; }
        if (savedProfile.streak && savedProfile.streak !== state.core.streak) { state.core.streak = savedProfile.streak; changed = true; }
        if (savedProfile.passiveViews) state.passiveViews = savedProfile.passiveViews;
        if (savedProfile.activeRecalls) state.activeRecalls = savedProfile.activeRecalls;
      }

      const savedAi = await store.getAiConfig?.();
      if (savedAi && typeof savedAi === 'object') {
        state.aiConfig = { ...DEFAULT_AI_CONFIG, ...savedAi };
      }

      const savedProgress = await store.listLessonProgress?.();
      if (Array.isArray(savedProgress) && savedProgress.length > 0) {
        for (const row of savedProgress) {
          if (row?.lessonId) state.lessonProgressMap[row.lessonId] = row;
        }
        state.core.completedLessons = { ...(state.core.completedLessons || {}), ...state.lessonProgressMap };
        changed = true;
      }

      await refreshFromStore();
      if (changed || state.route === 'para' || state.route === 'lhtl' || state.drawerOpen) {
        render();
      }
    } catch {
      // Keep fast in-memory seed state active
    }
  };

  setTimeout(() => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => { void hydrateStore(); }, { timeout: 2500 });
    } else {
      void hydrateStore();
    }
  }, 1200);
}

boot();
