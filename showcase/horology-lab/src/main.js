import './styles/tokens.css';
import './styles/app.css';
import lessonsData from './content/lessons.json';
import {
  WATCH_CONSTANTS,
  CHALLENGES,
  createDefaultParams,
  computeWatchState,
  evaluateChallenge,
  computeStarRating,
  pushUndo,
  popUndo,
} from './model/watchModel.js';
import {
  renderEnergyChainSVG,
  renderGearSchematicSVG,
  renderEscapementCloseSVG,
  renderHarmonicTraceSVG,
  renderTimegrapherSVG,
} from './views/diagrams2d.js';
import { tickSynth } from './audio/tickSynth.js';
import { setJuiceEnabled, triggerJuice } from './play/juice.js';

// Versioned save schema (v2 migrates cleanly from v1)
const SAVE_KEY = 'horology-lab-save-v2';
const LEGACY_V1_KEY = 'horology-lab-progress-v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.schemaVersion === 2) {
        return {
          objectives: new Set(parsed.objectives || ['visit-barrel']),
          stars: parsed.stars || {},
          juiceOn: parsed.juiceOn !== false,
        };
      }
    }
    const old = localStorage.getItem(LEGACY_V1_KEY);
    if (old) {
      return {
        objectives: new Set(JSON.parse(old)),
        stars: {},
        juiceOn: true,
      };
    }
  } catch {
    // private browsing / blocked storage safe
  }
  return { objectives: new Set(['visit-barrel']), stars: {}, juiceOn: true };
}

const initialSave = loadSave();
setJuiceEnabled(initialSave.juiceOn);

// App state
const state = {
  lang: 'en',
  lessonIdx: 0,
  stepIdx: 0,
  playing: true,
  inspectorTab: 'parts', // parts | schematic | maths
  activeEscPhase: 'unlock',
  activeChallengeId: 'stopped-unwound',
  undoStack: [],
  hintLevel: 0,
  moves: 0,
  stars: initialSave.stars,
  juiceOn: initialSave.juiceOn,
  params: createDefaultParams(),
  visitedNodes: new Set(['barrel']),
  objectives: initialSave.objectives,
  soundOn: false,
  watch3dHandle: null,
  liveLoopId: 0,
  liveSimTime: 0,
  lastTickBeat: -1,
  lastSolvedKey: null,
};

function persistSave() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        schemaVersion: 2,
        objectives: [...state.objectives],
        stars: state.stars,
        juiceOn: state.juiceOn,
      })
    );
  } catch {
    // ignore quota errors
  }
}

function markObjective(id) {
  if (!state.objectives.has(id)) {
    state.objectives.add(id);
    persistSave();
  }
}

const t = (obj) => (obj && typeof obj === 'object' ? obj[state.lang] || obj.en : obj || '');
const ui = (key) => t(lessonsData.ui[key]);

function masteredLessonCount() {
  return lessonsData.lessons.filter((l) => l.objectives.every((o) => state.objectives.has(o.id))).length;
}

function cleanup3D() {
  if (state.watch3dHandle) {
    state.watch3dHandle.dispose();
    state.watch3dHandle = null;
  }
}

function stopLive2DLoop() {
  if (state.liveLoopId) {
    cancelAnimationFrame(state.liveLoopId);
    state.liveLoopId = 0;
  }
}

/* ---------- Theme management (Modern Web Guidance compliant) ---------- */
function getMetaScheme() {
  return document.querySelector('meta[name="color-scheme"]');
}
function getRenderedTheme() {
  const meta = getMetaScheme()?.content;
  if (meta === 'dark' || meta === 'light') return meta;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function toggleTheme() {
  const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const sysScheme = sysDark ? 'dark' : 'light';
  const target = getRenderedTheme() === 'dark' ? 'light' : 'dark';
  const meta = getMetaScheme();
  try {
    if (target === sysScheme) {
      localStorage.removeItem('color-scheme');
      if (meta) meta.content = 'light dark';
    } else {
      localStorage.setItem('color-scheme', target);
      if (meta) meta.content = target;
    }
  } catch {
    if (meta) meta.content = target;
  }
  state.watch3dHandle?.updateTheme();
}

/* ---------- Rendering ---------- */
const appRoot = document.getElementById('app');

function renderMetricsStrip(ws) {
  const ampClass = !ws.running ? 'accent' : ws.metrics.amplitudeDeg < 210 ? 'warn' : 'ok';
  const rateStr = `${ws.metrics.rateSecDay >= 0 ? '+' : ''}${ws.metrics.rateSecDay} s/d`;
  const rateClass = Math.abs(ws.metrics.rateSecDay) > 10 ? 'warn' : '';
  return `
    <div class="metrics-strip" id="metrics-strip">
      <div class="metric-tile">
        <span class="metric-label">${state.lang === 'vi' ? 'Lực xoắn' : 'Torque'}</span>
        <span class="metric-val" id="m-torque">${ws.metrics.torqueUNm} µN·m</span>
      </div>
      <div class="metric-tile">
        <span class="metric-label">${state.lang === 'vi' ? 'Biên độ' : 'Amplitude'}</span>
        <span class="metric-val ${ampClass}" id="m-amp">${ws.metrics.amplitudeDeg}°</span>
      </div>
      <div class="metric-tile">
        <span class="metric-label">${state.lang === 'vi' ? 'Tần số' : 'Beat Rate'}</span>
        <span class="metric-val" id="m-freq">${ws.metrics.freqHz.toFixed(2)} Hz</span>
      </div>
      <div class="metric-tile">
        <span class="metric-label">${state.lang === 'vi' ? 'Sai số' : 'Rate Error'}</span>
        <span class="metric-val ${rateClass}" id="m-rate">${rateStr}</span>
      </div>
    </div>
  `;
}

function renderObjectivesCard(lesson) {
  return `
    <div class="panel-card">
      <h3>${ui('youllLearn')}</h3>
      <ul class="check-list">
        ${lesson.objectives
          .map((o) => {
            const done = state.objectives.has(o.id);
            return `<li class="check-item${done ? ' is-done' : ''}">
              <span class="check-box" aria-hidden="true">${done ? '✓' : ''}</span>
              <span>${t(o)}</span>
            </li>`;
          })
          .join('')}
      </ul>
    </div>
  `;
}

function starsString(count) {
  return '★'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
}

function renderShell() {
  cleanup3D();
  stopLive2DLoop();

  const lesson = lessonsData.lessons[state.lessonIdx];
  const ws = computeWatchState(state.params, state.liveSimTime);
  const doneCount = masteredLessonCount();

  appRoot.innerHTML = `
    <a class="skip-link" href="#main-stage">${state.lang === 'vi' ? 'Bỏ qua đến nội dung chính' : 'Skip to main stage'}</a>
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <img class="brand-mark" src="/favicon.svg" alt="" width="24" height="24" />
          <h1>${ui('appTitle')}</h1>
          <span class="brand-sub">${ui('appSub')}</span>
        </div>
        <div class="top-actions">
          <span class="pill-progress" aria-live="polite">
            <span class="pill-dot" aria-hidden="true"></span>
            <span>${doneCount}/${lessonsData.lessons.length} ${ui('progress')}</span>
          </span>
          <button type="button" class="ctrl-btn" id="btn-search">
            <span>${state.lang === 'vi' ? 'Tìm' : 'Search'}</span>
            <kbd class="kbd hide-mobile">⌘K</kbd>
          </button>
          <button type="button" class="ctrl-btn" id="btn-lang" aria-label="${state.lang === 'en' ? 'VI — Switch to Vietnamese' : 'EN — Switch to English'}">
            ${state.lang === 'en' ? 'VI' : 'EN'}
          </button>
          <button type="button" class="ctrl-btn hide-mobile${state.juiceOn ? ' is-active' : ''}" id="btn-juice" aria-pressed="${state.juiceOn}" aria-label="${state.juiceOn ? ui('juiceOn') : ui('juiceOff')}">
            ✦
          </button>
          <button type="button" class="ctrl-btn" id="btn-sound" aria-label="${state.soundOn ? ui('soundOff') : ui('soundOn')}">
            ${state.soundOn ? '🔊' : '🔇'}
          </button>
          <button type="button" class="ctrl-btn" id="btn-theme" aria-label="${ui('themeToggle')}">
            ◐
          </button>
          <button type="button" class="ctrl-btn hide-mobile" id="btn-help" aria-label="${ui('shortcuts')}">?</button>
        </div>
      </header>

      <div class="workbench">
        <nav class="lesson-rail" aria-label="Lessons">
          <div class="rail-heading">${state.lang === 'vi' ? 'Lộ trình 5 bài' : '5 Lessons'}</div>
          ${lessonsData.lessons
            .map((l, idx) => {
              const allDone = l.objectives.every((o) => state.objectives.has(o.id));
              return `<button type="button" class="lesson-nav-btn" data-lesson-idx="${idx}" ${
                idx === state.lessonIdx ? 'aria-current="page"' : ''
              }>
                <span>${t(l.shortTitle)}</span>
                <span class="status-mark${allDone ? ' done' : ''}" aria-hidden="true">${allDone ? '✓' : '·'}</span>
              </button>`;
            })
            .join('')}
        </nav>

        <main class="stage-col" id="main-stage">
          ${renderLessonStage(lesson, ws)}
        </main>

        <aside class="inspector-col" aria-label="Inspector">
          ${renderLessonInspector(lesson, ws)}
          ${renderObjectivesCard(lesson)}
        </aside>
      </div>
    </div>

    <dialog id="search-dlg" closedby="any" aria-labelledby="search-dlg-title">
      <div class="dlg-inner">
        <div class="dlg-head">
          <h1 id="search-dlg-title">${ui('searchLabel')}</h1>
          <form method="dialog"><button type="submit" class="ctrl-btn">${ui('close')}</button></form>
        </div>
        <input id="search-input" class="search-input" type="text" inputmode="search" autocomplete="off" placeholder="${ui('searchPlaceholder')}" autofocus />
        <ul class="search-results" id="search-results"></ul>
      </div>
    </dialog>

    <dialog id="help-dlg" closedby="any" aria-labelledby="help-dlg-title">
      <div class="dlg-inner">
        <div class="dlg-head">
          <h1 id="help-dlg-title">${ui('shortcuts')}</h1>
          <form method="dialog"><button type="submit" class="ctrl-btn">${ui('close')}</button></form>
        </div>
        <table class="ratio-table">
          <tbody>
            <tr><td><kbd class="kbd">←</kbd> <kbd class="kbd">→</kbd></td><td>${state.lang === 'vi' ? 'Bước trước / tiếp' : 'Previous / next step'}</td></tr>
            <tr><td><kbd class="kbd">1</kbd>–<kbd class="kbd">5</kbd></td><td>${state.lang === 'vi' ? 'Chọn nhanh bài học' : 'Jump to lesson 1–5'}</td></tr>
            <tr><td><kbd class="kbd">Space</kbd></td><td>${state.lang === 'vi' ? 'Chạy / tạm dừng' : 'Play / pause'}</td></tr>
            <tr><td><kbd class="kbd">E</kbd></td><td>${state.lang === 'vi' ? 'Tách lớp 3D' : 'Toggle exploded view'}</td></tr>
            <tr><td><kbd class="kbd">R</kbd></td><td>${state.lang === 'vi' ? 'Đặt lại góc nhìn' : 'Reset view'}</td></tr>
            <tr><td><kbd class="kbd">Ctrl+Z</kbd></td><td>${ui('undoBtn')} (${state.lang === 'vi' ? 'Bài 5' : 'Bench'})</td></tr>
            <tr><td><kbd class="kbd">⌘K</kbd></td><td>${ui('searchLabel')}</td></tr>
          </tbody>
        </table>
      </div>
    </dialog>
  `;

  bindGlobalEvents();
  bindLessonEvents(lesson);
  mountLightDismissFallback();
}

function renderLessonStage(lesson, ws) {
  if (lesson.mode === '2d-steps') {
    const step = lesson.steps[state.stepIdx];
    return `
      <section class="stage-card">
        <div class="stage-head">
          <div>
            <h2>${t(lesson.title)}</h2>
            <p>${t(lesson.summary)}</p>
          </div>
          <div class="toolbar-row">
            <button type="button" class="ctrl-btn" id="btn-play">${state.playing ? ui('pause') : ui('play')}</button>
          </div>
        </div>
        ${renderMetricsStrip(ws)}
        <div class="svg-frame" id="energy-svg-host">
          ${renderEnergyChainSVG({
            activeNode: step.activeNode,
            visited: state.visitedNodes,
            lang: state.lang,
            playing: state.playing,
          })}
        </div>
      </section>
      <div class="scrubber-bar">
        <div class="step-dots">
          ${lesson.steps
            .map(
              (s, i) => `<button type="button" class="step-pill${state.visitedNodes.has(s.activeNode) ? ' is-done' : ''}" data-step-idx="${i}" ${
                i === state.stepIdx ? 'aria-current="step"' : ''
              }>${i + 1}. ${t(s.label)}</button>`
            )
            .join('')}
        </div>
        <div class="toolbar-row">
          <button type="button" class="ctrl-btn" id="btn-prev" ${state.stepIdx === 0 ? 'disabled' : ''}>← ${ui('back')}</button>
          <button type="button" class="ctrl-btn primary" id="btn-next" ${state.stepIdx === lesson.steps.length - 1 ? 'disabled' : ''}>${ui('next')} →</button>
        </div>
      </div>
    `;
  }

  if (lesson.mode === '3d-cutaway') {
    return `
      <section class="stage-card">
        <div class="stage-head">
          <div>
            <h2>${t(lesson.title)}</h2>
            <p>${t(lesson.summary)}</p>
          </div>
          <div class="toolbar-row">
            <button type="button" class="ctrl-btn${state.params.exploded ? ' is-active' : ''}" id="btn-explode" aria-pressed="${state.params.exploded}">${ui('exploded')} <kbd class="kbd">E</kbd></button>
            <button type="button" class="ctrl-btn${state.params.cutaway ? ' is-active' : ''}" id="btn-cutaway" aria-pressed="${state.params.cutaway}">${ui('cutaway')}</button>
            <button type="button" class="ctrl-btn${state.params.speedFactor < 1 ? ' is-active' : ''}" id="btn-slowmo" aria-pressed="${state.params.speedFactor < 1}">${ui('slowMo')}</button>
            <button type="button" class="ctrl-btn" id="btn-reset-cam">${ui('resetView')} <kbd class="kbd">R</kbd></button>
          </div>
        </div>
        ${renderMetricsStrip(ws)}
        <div class="viewport-3d" id="watch-3d-host">
          <div class="viewport-fallback">${state.lang === 'vi' ? 'Đang tải bộ máy 3D...' : 'Loading 3D watch movement...'}</div>
        </div>
      </section>
    `;
  }

  if (lesson.mode === 'escapement') {
    return `
      <section class="stage-card">
        <div class="stage-head">
          <div>
            <h2>${t(lesson.title)}</h2>
            <p>${t(lesson.summary)}</p>
          </div>
          <div class="toolbar-row">
            <button type="button" class="ctrl-btn" id="btn-esc-play">${state.params.phaseOverrideMs == null ? ui('pause') : ui('play')}</button>
          </div>
        </div>
        ${renderMetricsStrip(ws)}
        <div class="svg-frame" id="esc-svg-host">${renderEscapementCloseSVG(ws, state.lang)}</div>
        <div class="phase-bar" role="tablist" aria-label="Escapement phases">
          ${lesson.phases
            .map((p) => {
              const selected = state.activeEscPhase === p.id;
              return `<button type="button" role="tab" class="phase-seg" style="flex:${p.ms}" data-phase="${p.id}" aria-selected="${selected}">
                <strong>${t(p.name)}</strong>
                <span>${p.ms} ms</span>
              </button>`;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  if (lesson.mode === 'fault-lab') {
    return `
      <section class="stage-card" id="fault-stage">
        <div class="stage-head">
          <div>
            <h2>${t(lesson.title)}</h2>
            <p>${t(lesson.summary)}</p>
          </div>
          <div class="toolbar-row">
            <button type="button" class="ctrl-btn" id="btn-lab-reset">${ui('resetView')}</button>
          </div>
        </div>
        ${renderMetricsStrip(ws)}
        <div class="svg-frame" id="harmonic-host">${renderHarmonicTraceSVG(ws)}</div>
        <div class="panel-card" style="background:var(--paper);">
          <div class="control-group">
            <div class="control-label">
              <label for="slider-wind">${ui('windControl')}</label>
              <span id="val-wind">${state.params.windPct}% (${ws.metrics.reserveHours} h)</span>
            </div>
            <input id="slider-wind" type="range" min="0" max="100" step="5" value="${state.params.windPct}" />
          </div>
          <div class="control-group" style="margin-bottom:14px;">
            <div class="control-label">
              <label for="slider-reg">${ui('regControl')}</label>
              <span id="val-reg">${state.params.regulatorSecDay >= 0 ? '+' : ''}${state.params.regulatorSecDay} s/d</span>
            </div>
            <input id="slider-reg" type="range" min="-60" max="60" step="2" value="${state.params.regulatorSecDay}" />
          </div>
          <div class="fault-grid" role="group" aria-label="Inject fault">
            ${lesson.faults
              .map(
                (f) => `<button type="button" class="ctrl-btn${state.params.fault === f.id ? ' is-active' : ''}" data-fault-id="${f.id}" aria-pressed="${state.params.fault === f.id}">${t(f.label)}</button>`
              )
              .join('')}
          </div>
        </div>
      </section>
    `;
  }

  // Lesson 5: Playful 4-Step Watchmaker's Bench + Live Timegrapher + Undo + Progressive Hints
  const mission = lesson.missions.find((m) => m.id === state.activeChallengeId) || lesson.missions[0];
  const mIdx = lesson.missions.indexOf(mission);
  const ev = evaluateChallenge(mission.id, state.params);
  let earnedStars = state.stars[mission.id] || 0;

  if (ev.passed) {
    const newStars = computeStarRating(ev, state.hintLevel);
    if (newStars > earnedStars) {
      earnedStars = newStars;
      state.stars[mission.id] = newStars;
    }
    markObjective(`solve-${mIdx + 1}`);
    persistSave();
    if (state.lastSolvedKey !== mission.id) {
      state.lastSolvedKey = mission.id;
      setTimeout(() => {
        tickSynth.playSolveChord();
        triggerJuice('win', document.getElementById('challenge-card'));
      }, 20);
    }
  } else if (state.lastSolvedKey === mission.id) {
    state.lastSolvedKey = null;
  }

  const repairLabel = state.params.fault === 'none'
    ? ui('noFaultBtn')
    : `${ui('repairBtn')} (${t((lessonsData.lessons[3].faults || []).find((f) => f.id === state.params.fault)?.label) || state.params.fault})`;

  const hintText = state.hintLevel > 0 ? t(mission.hints[Math.min(state.hintLevel - 1, mission.hints.length - 1)]) : '';

  return `
    <section class="stage-card">
      <div class="stage-head">
        <div>
          <h2>${t(lesson.title)}</h2>
          <p>${t(lesson.summary)}</p>
        </div>
        <div class="toolbar-row">
          <span class="pill-progress" id="move-counter">${state.moves} ${ui('movesLabel')}</span>
        </div>
      </div>
      <div class="toolbar-row" role="tablist" aria-label="Diagnostic cases">
        ${lesson.missions
          .map((m, i) => {
            const solved = state.objectives.has(`solve-${i + 1}`);
            const st = state.stars[m.id] || 0;
            return `<button type="button" role="tab" class="step-pill${solved ? ' is-done' : ''}" data-mission-id="${m.id}" aria-selected="${m.id === mission.id}">${solved ? '✓ ' : ''}${t(m.title)}${st ? ` ${'★'.repeat(st)}` : ''}</button>`;
          })
          .join('')}
      </div>
      <div class="svg-frame" id="timegrapher-host">${renderTimegrapherSVG(ev.state, state.lang)}</div>
      ${renderMetricsStrip(ev.state)}
      <div class="challenge-card${ev.passed ? ' is-solved' : ''}" id="challenge-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <h3 style="margin:0;font-family:var(--font-display);font-size:1.3rem;">${t(mission.title)}</h3>
          ${earnedStars ? `<span class="star-row" aria-label="${earnedStars} of 3 stars">${starsString(earnedStars)}</span>` : ''}
        </div>
        <p class="desc-text">${t(mission.symptom)}</p>
        <p class="proc-text">${t(mission.task)}</p>
        ${ev.checks
          .map((c) => {
            const labels = {
              demag: state.lang === 'vi' ? 'Khử từ' : 'Demagnetized',
              rate: state.lang === 'vi' ? 'Sai số' : 'Rate error',
              running: state.lang === 'vi' ? 'Biên độ' : 'Amplitude',
              clear: state.lang === 'vi' ? 'Xóa lỗi' : 'Fault cleared',
              wind: state.lang === 'vi' ? 'Lên cót' : 'Wind level',
              amp: state.lang === 'vi' ? 'Biên độ' : 'Amplitude',
              lube: state.lang === 'vi' ? 'Lau dầu' : 'Jewel serviced',
              beat: state.lang === 'vi' ? 'Tần số' : 'Beat rate',
            };
            const targetWord = state.lang === 'vi' ? 'đích' : 'target';
            const actualFmt = c.actual === 'none' ? (state.lang === 'vi' ? 'tốt' : 'none') : c.actual;
            const targetFmt = c.target === 'none' ? (state.lang === 'vi' ? 'tốt' : 'none') : c.target;
            return `<div class="check-row${c.ok ? ' ok' : ''}"><span>${labels[c.id] || c.id}</span><span>${actualFmt} (${targetWord} ${targetFmt}) ${c.ok ? '✓' : '×'}</span></div>`;
          })
          .join('')}
        ${ev.passed ? `<p style="margin:6px 0 0;color:var(--ok);font-weight:700;">${ui('challengePass')}</p>` : ''}
        ${hintText ? `<div class="hint-box" id="hint-box"><strong>${ui('hintBtn').toUpperCase()} ${state.hintLevel}/3</strong>${hintText}</div>` : ''}
      </div>
      <div class="panel-card" style="background:var(--paper);">
        <div class="control-group">
          <div class="control-label">
            <label for="ch-wind">${ui('windControl')}</label>
            <span>${state.params.windPct}%</span>
          </div>
          <input id="ch-wind" type="range" min="0" max="100" step="5" value="${state.params.windPct}" />
        </div>
        <div class="control-group">
          <div class="control-label">
            <label for="ch-reg">${ui('regControl')}</label>
            <span>${state.params.regulatorSecDay >= 0 ? '+' : ''}${state.params.regulatorSecDay} s/d</span>
          </div>
          <input id="ch-reg" type="range" min="-60" max="60" step="2" value="${state.params.regulatorSecDay}" />
        </div>
        <div class="toolbar-row">
          <button type="button" class="ctrl-btn primary" id="btn-fix-fault" ${state.params.fault === 'none' ? 'disabled' : ''}>${repairLabel}</button>
          <button type="button" class="ctrl-btn" id="btn-undo" ${state.undoStack.length === 0 ? 'disabled' : ''}>↶ ${ui('undoBtn')}</button>
          <button type="button" class="ctrl-btn" id="btn-hint" ${state.hintLevel >= 3 ? 'disabled' : ''}>? ${ui('hintBtn')} (${state.hintLevel}/3)</button>
          <button type="button" class="ctrl-btn" id="btn-reset-case">${ui('resetCase')}</button>
        </div>
      </div>
    </section>
  `;
}

function renderLessonInspector(lesson, ws) {
  if (lesson.mode === '2d-steps') {
    const step = lesson.steps[state.stepIdx];
    return `
      <div class="panel-card">
        <div class="panel-meta">STEP ${state.stepIdx + 1} / ${lesson.steps.length}</div>
        <h3>${t(step.heading)}</h3>
        <p class="proc-text">${t(step.procedure)}</p>
        <p class="desc-text">${t(step.description)}</p>
        <div class="panel-meta" style="margin-top:12px;">${ui('whatChanged').toUpperCase()}</div>
        <div class="diff-pills">
          ${step.changed.map((c) => `<span class="diff-pill">${c}</span>`).join('')}
        </div>
      </div>
    `;
  }

  if (lesson.mode === '3d-cutaway') {
    const selPart = lesson.parts.find((p) => p.id === state.params.activePart) || lesson.parts[0];
    return `
      <div class="panel-card">
        <div class="tablist" role="tablist" aria-label="Movement inspector">
          <button type="button" role="tab" data-itabs="parts" aria-selected="${state.inspectorTab === 'parts'}">${ui('tabParts')}</button>
          <button type="button" role="tab" data-itabs="schematic" aria-selected="${state.inspectorTab === 'schematic'}">${ui('tabSchematic')}</button>
          <button type="button" role="tab" data-itabs="maths" aria-selected="${state.inspectorTab === 'maths'}">${ui('tabMaths')}</button>
        </div>
        <div ${state.inspectorTab !== 'parts' ? 'hidden' : ''}>
          <div class="panel-meta">${t(selPart.spec)}</div>
          <h3>${t(selPart.name)}</h3>
          <p class="desc-text">${t(selPart.description)}</p>
          <div class="diff-pills" style="margin-top:10px;">
            ${lesson.parts
              .map(
                (p) => `<button type="button" class="ctrl-btn${selPart.id === p.id ? ' is-active' : ''}" data-part-select="${p.id}" style="min-height:30px;font-size:0.76rem;">${t(p.name)}</button>`
              )
              .join('')}
          </div>
        </div>
        <div ${state.inspectorTab !== 'schematic' ? 'hidden' : ''} id="mini-schematic-host">
          ${renderGearSchematicSVG(ws)}
        </div>
        <div ${state.inspectorTab !== 'maths' ? 'hidden' : ''}>
          <table class="ratio-table">
            <thead><tr><th>Stage</th><th>Ratio</th></tr></thead>
            <tbody>
              <tr><td>Barrel (72T) → Center (12L)</td><td>6.0×</td></tr>
              <tr><td>Center (64T) → Third (8L)</td><td>8.0×</td></tr>
              <tr><td>Third (60T) → Fourth (8L)</td><td>7.5×</td></tr>
              <tr><td>Fourth → Escape (15T)</td><td>16.0×</td></tr>
              <tr><td><strong>Total multiplication</strong></td><td><strong>5,760×</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (lesson.mode === 'escapement') {
    const ph = lesson.phases.find((p) => p.id === state.activeEscPhase) || lesson.phases[0];
    const pct = Math.round((ph.ms / WATCH_CONSTANTS.beatDurationMs) * 100);
    return `
      <div class="panel-card">
        <div class="panel-meta">${ph.ms} ms / 125 ms (${pct}%)</div>
        <h3>${t(ph.name)}</h3>
        <p class="proc-text">${t(ph.description)}</p>
        <p class="desc-text">${t(ph.detail)}</p>
        <div class="diff-pills">
          <span class="diff-pill">12° tooth step</span>
          <span class="diff-pill">28,800 vph</span>
        </div>
      </div>
    `;
  }

  if (lesson.mode === 'fault-lab') {
    const f = lesson.faults.find((x) => x.id === state.params.fault) || lesson.faults[0];
    const prefix = f.id === 'unwound' ? ui('cautionPrefix') : ui('warningPrefix');
    return `
      <div class="panel-card">
        <h3>${t(f.label)}</h3>
        ${
          f.id !== 'none'
            ? `<div class="warning-box"><strong>${prefix}</strong>${t(f.warning)}</div>`
            : `<div class="panel-meta" style="color:var(--ok);">STATUS · HEALTHY</div>`
        }
        <p class="desc-text" style="margin-bottom:8px;"><strong>${state.lang === 'vi' ? 'Nguyên nhân:' : 'Cause:'}</strong> ${t(f.cause)}</p>
        <p class="proc-text"><strong>${state.lang === 'vi' ? 'Cách xử lý:' : 'Fix:'}</strong> ${t(f.fix)}</p>
      </div>
    `;
  }

  return `
    <div class="panel-card">
      <div class="panel-meta">${state.lang === 'vi' ? 'BÀN CHẨN ĐOÁN' : 'DIAGNOSTIC BENCH'}</div>
      <h3>${state.lang === 'vi' ? 'Cách chấm sao' : 'Precision rating'}</h3>
      <p class="desc-text">${
        state.lang === 'vi'
          ? 'Đưa đường chấm trên Timegrapher vào dải xanh. 3 sao khi sai số ≤ 2 giây/ngày và không dùng gợi ý.'
          : 'Flatten the Timegrapher trace into the green band. Earn 3 stars with ±2 s/d accuracy and zero hints.'
      }</p>
    </div>
  `;
}

/* ---------- Event bindings ---------- */
function bindGlobalEvents() {
  document.querySelectorAll('[data-lesson-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToLesson(Number(btn.dataset.lessonIdx));
    });
  });

  document.getElementById('btn-lang')?.addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'vi' : 'en';
    document.documentElement.lang = state.lang;
    renderShell();
  });

  document.getElementById('btn-juice')?.addEventListener('click', () => {
    state.juiceOn = !state.juiceOn;
    setJuiceEnabled(state.juiceOn);
    persistSave();
    renderShell();
  });

  document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-sound')?.addEventListener('click', () => {
    state.soundOn = tickSynth.toggle();
    if (state.soundOn) tickSynth.playDetent();
    renderShell();
  });

  document.getElementById('btn-search')?.addEventListener('click', openSearchDialog);
  document.getElementById('btn-help')?.addEventListener('click', () => {
    document.getElementById('help-dlg')?.showModal();
  });
}

function loadChallenge(id) {
  state.activeChallengeId = id;
  const ch = CHALLENGES.find((c) => c.id === id) || CHALLENGES[0];
  state.params = { ...state.params, ...ch.preset };
  state.undoStack = [];
  state.hintLevel = 0;
  state.moves = 0;
  state.lastSolvedKey = null;
}

function goToLesson(idx) {
  state.lessonIdx = Math.max(0, Math.min(lessonsData.lessons.length - 1, idx));
  state.stepIdx = 0;
  if (lessonsData.lessons[state.lessonIdx].mode === 'challenges') {
    loadChallenge(state.activeChallengeId);
  }
  renderShell();
}

function recordUndoAndMove(mutator) {
  state.undoStack = pushUndo(state.undoStack, state.params);
  state.moves += 1;
  mutator();
}

function bindLessonEvents(lesson) {
  if (lesson.mode === '2d-steps') {
    const setStep = (idx) => {
      state.stepIdx = Math.max(0, Math.min(lesson.steps.length - 1, idx));
      const node = lesson.steps[state.stepIdx].activeNode;
      state.visitedNodes.add(node);
      if (node === 'barrel') markObjective('visit-barrel');
      if (node === 'escapement') markObjective('visit-escapement');
      if (node === 'hands') markObjective('visit-hands');
      tickSynth.playDetent();
      renderShell();
      triggerJuice('light', document.querySelector(`[data-node="${node}"]`));
    };
    document.querySelectorAll('[data-step-idx]').forEach((b) =>
      b.addEventListener('click', () => setStep(Number(b.dataset.stepIdx)))
    );
    document.querySelectorAll('[data-node]').forEach((g) => {
      const idx = lesson.steps.findIndex((s) => s.activeNode === g.dataset.node);
      if (idx >= 0) {
        g.addEventListener('click', () => setStep(idx));
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setStep(idx);
          }
        });
      }
    });
    document.getElementById('btn-prev')?.addEventListener('click', () => setStep(state.stepIdx - 1));
    document.getElementById('btn-next')?.addEventListener('click', () => setStep(state.stepIdx + 1));
    document.getElementById('btn-play')?.addEventListener('click', () => {
      state.playing = !state.playing;
      renderShell();
    });
  }

  if (lesson.mode === '3d-cutaway') {
    const host = document.getElementById('watch-3d-host');
    if (host) {
      import('./views/watch3d.js').then(({ mountWatch3D }) => {
        if (lessonsData.lessons[state.lessonIdx].mode !== '3d-cutaway') return;
        mountWatch3D(host, {
          getParams: () => state.params,
          lang: state.lang,
          onSelectPart: (partId) => {
            state.params.activePart = partId;
            state.inspectorTab = 'parts';
            markObjective('inspect-part');
            tickSynth.playDetent();
            renderInspectorOnly(lesson);
          },
          onTick: (isTock) => {
            state.lastTickBeat += 1;
            tickSynth.playTick(isTock, state.params.fault, state.lastTickBeat);
          },
        }).then((handle) => {
          state.watch3dHandle = handle;
        });
      });
    }

    document.getElementById('btn-explode')?.addEventListener('click', () => {
      state.params.exploded = !state.params.exploded;
      markObjective('toggle-explode');
      tickSynth.playDetent();
      const btn = document.getElementById('btn-explode');
      btn?.classList.toggle('is-active', state.params.exploded);
      btn?.setAttribute('aria-pressed', String(state.params.exploded));
      triggerJuice('light', btn);
      if (state.params.activePart === 'all') {
        state.watch3dHandle?.setCameraPreset('reset');
      }
      renderObjectivesOnly(lesson);
    });
    document.getElementById('btn-cutaway')?.addEventListener('click', () => {
      state.params.cutaway = !state.params.cutaway;
      const btn = document.getElementById('btn-cutaway');
      btn?.classList.toggle('is-active', state.params.cutaway);
      btn?.setAttribute('aria-pressed', String(state.params.cutaway));
      triggerJuice('light', btn);
    });
    document.getElementById('btn-slowmo')?.addEventListener('click', () => {
      state.params.speedFactor = state.params.speedFactor < 1 ? 1 : 0.25;
      const btn = document.getElementById('btn-slowmo');
      btn?.classList.toggle('is-active', state.params.speedFactor < 1);
      btn?.setAttribute('aria-pressed', String(state.params.speedFactor < 1));
    });
    document.getElementById('btn-reset-cam')?.addEventListener('click', () => {
      state.params.activePart = 'all';
      state.watch3dHandle?.setCameraPreset('reset');
    });

    bind3DInspectorTabs(lesson);
  }

  if (lesson.mode === 'escapement') {
    document.querySelectorAll('[data-phase]').forEach((b) => {
      b.addEventListener('click', () => {
        const pid = b.dataset.phase;
        state.activeEscPhase = pid;
        const p = WATCH_CONSTANTS.escapementPhases.find((x) => x.id === pid);
        if (p) state.params.phaseOverrideMs = p.startMs + Math.round(p.durationMs / 2);
        if (pid === 'impulse') markObjective('inspect-impulse');
        if (pid === 'lock') markObjective('inspect-lock');
        tickSynth.playDetent();
        renderShell();
      });
    });
    document.getElementById('btn-esc-play')?.addEventListener('click', () => {
      state.params.phaseOverrideMs = state.params.phaseOverrideMs == null ? 35 : null;
      renderShell();
    });
    startEscapementLoop();
  }

  if (lesson.mode === 'fault-lab') {
    document.getElementById('slider-wind')?.addEventListener('input', (e) => {
      state.params.windPct = Number(e.target.value);
      updateFaultLabLive(lesson);
    });
    document.getElementById('slider-reg')?.addEventListener('input', (e) => {
      state.params.regulatorSecDay = Number(e.target.value);
      markObjective('adjust-regulator');
      updateFaultLabLive(lesson);
    });
    document.querySelectorAll('[data-fault-id]').forEach((b) => {
      b.addEventListener('click', () => {
        state.params.fault = b.dataset.faultId;
        if (state.params.fault !== 'none') markObjective('inject-fault');
        renderShell();
        if (state.params.fault !== 'none') {
          tickSynth.playTick(false, state.params.fault, 1);
          triggerJuice('fault', document.getElementById('fault-stage'));
        }
      });
    });
    document.getElementById('btn-lab-reset')?.addEventListener('click', () => {
      state.params = createDefaultParams();
      renderShell();
    });
  }

  if (lesson.mode === 'challenges') {
    document.querySelectorAll('[data-mission-id]').forEach((b) => {
      b.addEventListener('click', () => {
        loadChallenge(b.dataset.missionId);
        tickSynth.playDetent();
        renderShell();
      });
    });
    document.getElementById('ch-wind')?.addEventListener('change', (e) => {
      const val = Number(e.target.value);
      recordUndoAndMove(() => { state.params.windPct = val; });
      tickSynth.playDetent();
      renderShell();
    });
    document.getElementById('ch-reg')?.addEventListener('change', (e) => {
      const val = Number(e.target.value);
      recordUndoAndMove(() => { state.params.regulatorSecDay = val; });
      tickSynth.playDetent();
      renderShell();
    });
    document.getElementById('btn-fix-fault')?.addEventListener('click', () => {
      recordUndoAndMove(() => { state.params.fault = 'none'; });
      tickSynth.playDetent();
      renderShell();
      triggerJuice('medium', document.getElementById('challenge-card'));
    });
    document.getElementById('btn-undo')?.addEventListener('click', doUndo);
    document.getElementById('btn-hint')?.addEventListener('click', () => {
      state.hintLevel = Math.min(3, state.hintLevel + 1);
      tickSynth.playDetent();
      renderShell();
      triggerJuice('medium', document.getElementById('hint-box'));
    });
    document.getElementById('btn-reset-case')?.addEventListener('click', () => {
      loadChallenge(state.activeChallengeId);
      renderShell();
    });
  }
}

function doUndo() {
  if (lessonsData.lessons[state.lessonIdx].mode !== 'challenges') return;
  const { prev, stack } = popUndo(state.undoStack);
  if (!prev) return;
  state.undoStack = stack;
  state.params = prev;
  state.moves = Math.max(0, state.moves - 1);
  tickSynth.playDetent();
  renderShell();
  triggerJuice('light', document.getElementById('challenge-card'));
}

function bind3DInspectorTabs(lesson) {
  document.querySelectorAll('[data-itabs]').forEach((b) => {
    b.addEventListener('click', () => {
      state.inspectorTab = b.dataset.itabs;
      renderInspectorOnly(lesson);
    });
  });
  document.querySelectorAll('[data-part-select]').forEach((b) => {
    b.addEventListener('click', () => {
      state.params.activePart = b.dataset.partSelect;
      markObjective('inspect-part');
      state.watch3dHandle?.setCameraPreset(state.params.activePart);
      renderInspectorOnly(lesson);
    });
  });
}

function renderInspectorOnly(lesson) {
  const aside = document.querySelector('.inspector-col');
  if (!aside) return;
  const ws = computeWatchState(state.params, state.liveSimTime);
  aside.innerHTML = renderLessonInspector(lesson, ws) + renderObjectivesCard(lesson);
  if (lesson.mode === '3d-cutaway') bind3DInspectorTabs(lesson);
  renderObjectivesOnly(lesson);
}

function renderObjectivesOnly(lesson) {
  const aside = document.querySelector('.inspector-col');
  if (aside) {
    const cards = aside.querySelectorAll('.panel-card');
    if (cards.length >= 2) {
      cards[cards.length - 1].outerHTML = renderObjectivesCard(lesson);
    }
  }
  const pillText = document.querySelector('.pill-progress > span:last-child');
  if (pillText) {
    pillText.textContent = `${masteredLessonCount()}/${lessonsData.lessons.length} ${ui('progress')}`;
  }
  document.querySelectorAll('[data-lesson-idx]').forEach((btn) => {
    const l = lessonsData.lessons[Number(btn.dataset.lessonIdx)];
    const mark = btn.querySelector('.status-mark');
    if (l && mark) {
      const done = l.objectives.every((o) => state.objectives.has(o.id));
      mark.classList.toggle('done', done);
      mark.textContent = done ? '✓' : '·';
    }
  });
}

function updateFaultLabLive(lesson) {
  const ws = computeWatchState(state.params, state.liveSimTime);
  const strip = document.getElementById('metrics-strip');
  if (strip) strip.outerHTML = renderMetricsStrip(ws);
  const harm = document.getElementById('harmonic-host');
  if (harm) harm.innerHTML = renderHarmonicTraceSVG(ws);
  const wVal = document.getElementById('val-wind');
  if (wVal) wVal.textContent = `${state.params.windPct}% (${ws.metrics.reserveHours} h)`;
  const rVal = document.getElementById('val-reg');
  if (rVal) rVal.textContent = `${state.params.regulatorSecDay >= 0 ? '+' : ''}${state.params.regulatorSecDay} s/d`;
  renderObjectivesOnly(lesson);
}

function startEscapementLoop() {
  let prev = performance.now();
  const loop = (now) => {
    if (lessonsData.lessons[state.lessonIdx].mode !== 'escapement') return;
    state.liveLoopId = requestAnimationFrame(loop);
    if (document.hidden) {
      prev = now;
      return;
    }
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (state.params.phaseOverrideMs == null) {
      state.liveSimTime += dt * 0.2;
    }
    const ws = computeWatchState(state.params, state.liveSimTime);
    if (state.params.phaseOverrideMs == null && ws.running && ws.beatIndex !== state.lastTickBeat) {
      state.lastTickBeat = ws.beatIndex;
      tickSynth.playTick(ws.beatIndex % 2 === 1, state.params.fault, ws.beatIndex);
    }
    const host = document.getElementById('esc-svg-host');
    if (host) host.innerHTML = renderEscapementCloseSVG(ws, state.lang);
  };
  state.liveLoopId = requestAnimationFrame(loop);
}

/* ---------- Search modal ---------- */
function openSearchDialog() {
  const dlg = document.getElementById('search-dlg');
  const input = document.getElementById('search-input');
  const list = document.getElementById('search-results');
  if (!dlg || !input || !list) return;

  const index = lessonsData.lessons.flatMap((l, idx) => {
    const items = [{ label: t(l.title), sub: t(l.summary), lessonIdx: idx }];
    (l.parts || []).forEach((p) => items.push({ label: `${t(p.name)} (${t(l.shortTitle)})`, sub: t(p.spec), lessonIdx: idx, partId: p.id }));
    (l.faults || []).forEach((f) => items.push({ label: `${t(f.label)} (${t(l.shortTitle)})`, sub: t(f.fix), lessonIdx: idx, faultId: f.id }));
    return items;
  });

  const draw = (q) => {
    const needle = q.trim().toLowerCase();
    const hits = index.filter((x) => !needle || `${x.label} ${x.sub}`.toLowerCase().includes(needle));
    list.innerHTML = hits
      .map(
        (h, i) => `<li><button type="button" data-hit="${i}"><strong>${h.label}</strong><div style="font-size:0.78rem;color:var(--ink-muted);">${h.sub}</div></button></li>`
      )
      .join('');
    list.querySelectorAll('[data-hit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = hits[Number(btn.dataset.hit)];
        dlg.close();
        if (hit.partId) state.params.activePart = hit.partId;
        if (hit.faultId) state.params.fault = hit.faultId;
        goToLesson(hit.lessonIdx);
      });
    });
  };
  input.value = '';
  draw('');
  input.oninput = () => draw(input.value);
  dlg.showModal();
}

/* ---------- Fallback light-dismiss for Safari ---------- */
function mountLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e, d) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
    let downOut = false;
    d.addEventListener('pointerdown', (e) => { downOut = outside(e, d); });
    d.addEventListener('pointerup', (e) => { if (downOut && outside(e, d)) d.close(); });
  }
}

/* ---------- Keyboard shortcuts ---------- */
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openSearchDialog();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && lessonsData.lessons[state.lessonIdx].mode === 'challenges') {
      e.preventDefault();
      doUndo();
      return;
    }
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.key === '?') {
    document.getElementById('help-dlg')?.showModal();
  } else if (e.key >= '1' && e.key <= '5') {
    goToLesson(Number(e.key) - 1);
  } else if (e.key === 'ArrowRight' && lessonsData.lessons[state.lessonIdx].mode === '2d-steps') {
    document.getElementById('btn-next')?.click();
  } else if (e.key === 'ArrowLeft' && lessonsData.lessons[state.lessonIdx].mode === '2d-steps') {
    document.getElementById('btn-prev')?.click();
  } else if (e.key.toLowerCase() === 'e' && lessonsData.lessons[state.lessonIdx].mode === '3d-cutaway') {
    document.getElementById('btn-explode')?.click();
  } else if (e.key.toLowerCase() === 'r' && lessonsData.lessons[state.lessonIdx].mode === '3d-cutaway') {
    document.getElementById('btn-reset-cam')?.click();
  } else if (e.key === ' ') {
    if (lessonsData.lessons[state.lessonIdx].mode === '2d-steps') {
      e.preventDefault();
      document.getElementById('btn-play')?.click();
    } else if (lessonsData.lessons[state.lessonIdx].mode === 'escapement') {
      e.preventDefault();
      document.getElementById('btn-esc-play')?.click();
    }
  }
});

// Boot
renderShell();
