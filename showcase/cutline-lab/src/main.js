import './styles/tokens.css';
import './styles/main.css';

import lessonsData from './content/lessons.json';
import {
  applyAction,
  computeTelemetry,
  createInitialState,
  exportConcatJsonRpcBatch,
  exportConcatProjectJson,
  formatTimecode,
  getTimelineDuration,
} from './model/cutlineModel.js';
import {
  renderArchitectureSvg,
  renderEasingSvg,
  renderFrameMonitorSvg,
  renderTimelineSvg,
} from './components/svgDiagrams.js';
import {
  DEFAULT_MODEL,
  DEFAULT_OLLAMA_URL,
  askAiDirector,
  pingConcatBridge,
  probeProvider,
  sendRpcViaBridge,
} from './ai/directorAgent.js';
import {
  exportDbBytes,
  getRecipeCount,
  importDbBytes,
  initSqliteStore,
  saveBriefEntry,
  saveCaseProgress,
  saveRecipe,
} from './storage/db.js';
import {
  isAudioEnabled,
  isJuiceEnabled,
  setAudioEnabled,
  setJuiceEnabled,
  triggerJuice,
  triggerSound,
} from './ui/juiceAudio.js';

let state = createInitialState('case-1');
let playTimer = null;

// Ephemeral UI / session-only state (never persists secrets)
const ui = {
  provider: 'ollama',
  baseUrl: DEFAULT_OLLAMA_URL,
  model: DEFAULT_MODEL,
  apiKey: '',
  providerStatus: '',
  aiPrompt: '',
  aiBusy: false,
  aiPlan: null,
  bridgeToken: '',
  bridgeStatus: '',
  grillStep: 0,
  brief: {},
  recipeCount: 0,
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function t(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[state.lang] || obj.en || '';
}

function dispatch(action, juiceTarget = null) {
  const prevStars = state.completedCases[state.activeCaseId] || 0;
  const { state: next, events } = applyAction(state, action);
  state = next;

  const newStars = state.completedCases[state.activeCaseId] || 0;
  if (newStars > prevStars) {
    saveCaseProgress(state.activeCaseId, newStars);
  }

  for (const ev of events) {
    triggerSound(ev === 'light' || ev === 'medium' || ev === 'major' ? 'pop' : ev);
    if (juiceTarget && (ev === 'light' || ev === 'medium' || ev === 'major' || ev === 'solve' || ev === 'fault')) {
      triggerJuice(ev === 'solve' || ev === 'fault' ? 'major' : ev, juiceTarget);
    }
  }

  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.lang = state.lang;
  render();
}

function downloadText(filename, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function downloadBytes(filename, bytes) {
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function togglePlay() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
    renderTransport();
    return;
  }
  playTimer = setInterval(() => {
    const dur = getTimelineDuration(state);
    const nextT = state.playhead + 0.08 >= dur ? 0 : state.playhead + 0.08;
    state = applyAction(state, { type: 'SEEK', time: nextT }).state;
    updateMonitorAndTimeline();
  }, 80);
  renderTransport();
}

function updateMonitorAndTimeline() {
  const tel = computeTelemetry(state);
  const monWrap = document.getElementById('monitor-wrap');
  const tlWrap = document.getElementById('timeline-wrap');
  const tc = document.getElementById('tc-readout');
  const telStrip = document.getElementById('telemetry-strip');

  if (monWrap) monWrap.innerHTML = renderFrameMonitorSvg(state);
  if (tlWrap) {
    tlWrap.innerHTML = renderTimelineSvg(state);
    bindTimelineClick();
  }
  if (tc) tc.textContent = formatTimecode(state.playhead);
  if (telStrip) {
    telStrip.innerHTML = [
      `<span class="tel-pill">${esc(state.aspect)}</span>`,
      `<span class="tel-pill ${state.deadAirStart < 0.5 ? 'ok' : 'fail'}">DeadAir ${state.deadAirStart.toFixed(1)}s</span>`,
      `<span class="tel-pill ${state.jCutLead >= 0.6 ? 'ok' : 'fail'}">J-Cut ${state.jCutLead.toFixed(2)}s</span>`,
      `<span class="tel-pill ${tel.captionInSafeZone ? 'ok' : 'fail'}">Safe ${tel.captionInSafeZone ? 'OK' : 'CLIP'}</span>`,
      `<span class="tel-pill">Pace ${tel.pacingScore}</span>`,
    ].join('');
  }
}

function bindTimelineClick() {
  const svg = document.getElementById('timeline-svg');
  if (!svg) return;
  svg.addEventListener('click', (e) => {
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 760;
    const ratio = Math.max(0, Math.min(1, (relX - 60) / (760 - 80)));
    const targetTime = ratio * getTimelineDuration(state);
    dispatch({ type: 'SEEK', time: targetTime });
  });
}

function renderHeaderControls() {
  const themeBtn = document.getElementById('btn-theme');
  const langBtn = document.getElementById('btn-lang');
  const audioBtn = document.getElementById('btn-audio');
  const juiceBtn = document.getElementById('btn-juice');
  if (themeBtn) themeBtn.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
  if (langBtn) langBtn.textContent = state.lang === 'en' ? 'VI' : 'EN';
  if (audioBtn) {
    const on = isAudioEnabled();
    audioBtn.textContent = on ? 'Audio: On' : 'Audio: Off';
    audioBtn.setAttribute('aria-pressed', String(on));
  }
  if (juiceBtn) {
    const on = isJuiceEnabled();
    juiceBtn.textContent = on ? 'Juice: On' : 'Juice: Off';
    juiceBtn.setAttribute('aria-pressed', String(on));
  }
}

function renderLessonStrip() {
  const el = document.getElementById('lesson-strip');
  if (!el) return;
  el.innerHTML = lessonsData.lessons
    .map(
      (lsn, idx) =>
        `<button class="lesson-tab ${idx === state.lessonIndex ? 'active' : ''}" type="button" data-lesson="${idx}" ${
          idx === state.lessonIndex ? 'aria-current="page"' : ''
        }><span class="tab-num">${esc(lsn.num)}</span><span>${esc(t(lsn.title))}</span></button>`
    )
    .join('');
  el.querySelectorAll('[data-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => dispatch({ type: 'SET_LESSON', index: Number(btn.dataset.lesson) }, btn));
  });
}

function renderTransport() {
  const bar = document.getElementById('transport-bar');
  if (!bar) return;
  const vi = state.lang === 'vi';
  bar.innerHTML = [
    `<button class="btn-chip" type="button" data-act="prev-f" title="Step frame back">◀ -0.25s</button>`,
    `<button class="btn-primary" type="button" data-act="play">${playTimer ? (vi ? 'Tạm dừng' : 'Pause') : (vi ? 'Phát' : 'Play')}</button>`,
    `<button class="btn-chip" type="button" data-act="next-f" title="Step frame forward">+0.25s ▶</button>`,
    `<button class="btn-chip" type="button" data-act="split">${vi ? 'Tách (B)' : 'Split (B)'}</button>`,
    `<button class="btn-chip" type="button" data-act="trim-q">${vi ? 'Cắt trái (Q)' : 'Trim L (Q)'}</button>`,
    `<button class="btn-chip" type="button" data-act="trim-w">${vi ? 'Cắt phải (W)' : 'Trim R (W)'}</button>`,
    `<button class="btn-chip" type="button" data-act="ripple">${vi ? 'Xóa dồn' : 'Ripple Del'}</button>`,
    `<button class="btn-chip" type="button" data-act="snap">${vi ? 'Nam châm' : 'Snap'}: ${state.snap ? 'ON' : 'OFF'}</button>`,
    `<button class="btn-chip" type="button" data-act="undo" ${state.history.length ? '' : 'disabled'}>${vi ? 'Hoàn tác' : 'Undo'} (${state.history.length})</button>`,
    `<button class="btn-chip" type="button" data-act="reset">${vi ? 'Đặt lại' : 'Reset'}</button>`,
  ].join('');

  bar.querySelector('[data-act="prev-f"]')?.addEventListener('click', () => dispatch({ type: 'ADJUST_DOWN', step: 0.25 }));
  bar.querySelector('[data-act="play"]')?.addEventListener('click', togglePlay);
  bar.querySelector('[data-act="next-f"]')?.addEventListener('click', () => dispatch({ type: 'ADJUST_UP', step: 0.25 }));
  bar.querySelector('[data-act="split"]')?.addEventListener('click', (e) => dispatch({ type: 'SPLIT_AT_PLAYHEAD' }, e.currentTarget));
  bar.querySelector('[data-act="trim-q"]')?.addEventListener('click', (e) => dispatch({ type: 'TRIM_LEFT_Q' }, e.currentTarget));
  bar.querySelector('[data-act="trim-w"]')?.addEventListener('click', (e) => dispatch({ type: 'TRIM_RIGHT_W' }, e.currentTarget));
  bar.querySelector('[data-act="ripple"]')?.addEventListener('click', (e) => dispatch({ type: 'RIPPLE_DELETE' }, e.currentTarget));
  bar.querySelector('[data-act="snap"]')?.addEventListener('click', () => dispatch({ type: 'TOGGLE_SNAP' }));
  bar.querySelector('[data-act="undo"]')?.addEventListener('click', (e) => dispatch({ type: 'UNDO' }, e.currentTarget));
  bar.querySelector('[data-act="reset"]')?.addEventListener('click', () => dispatch({ type: 'RESET' }));

  const sr = document.getElementById('shortcut-row');
  if (sr) {
    sr.innerHTML = [
      '<span class="keycap">Space</span> Play',
      '<span class="keycap">←/→</span> Frame',
      '<span class="keycap">B</span> Split',
      '<span class="keycap">Q</span> Trim L',
      '<span class="keycap">W</span> Trim R',
      '<span class="keycap">N</span> Snap',
      '<span class="keycap">⌘Z</span> Undo',
      '<span class="keycap">⌘K</span> Jump',
    ]
      .map((s) => `<span class="status-line" style="margin:0;">${s}</span>`)
      .join(' · ');
  }
}

function renderContextualVisual() {
  const host = document.getElementById('contextual-visual');
  if (!host) return;
  if (state.lessonIndex === 2) {
    host.className = '';
    host.innerHTML = renderEasingSvg(state);
    return;
  }
  if (state.lessonIndex === 4) {
    host.className = '';
    host.innerHTML = renderArchitectureSvg();
    return;
  }
  host.className = 'panel';
  const tel = computeTelemetry(state);
  const vi = state.lang === 'vi';
  const rpcLines = state.rpcLog.slice(-6).map((l) => JSON.stringify(l)).join('\n');
  host.innerHTML = `<div class="panel-head">
      <h2 class="panel-title">${vi ? 'Nhật ký JSON-RPC 2.0 (Concat API)' : 'Live JSON-RPC 2.0 Log (Concat API)'}</h2>
      <span class="mono-pill">${tel.clipCount} clips · ${tel.totalDuration.toFixed(1)}s</span>
    </div>
    <pre class="code-box" aria-live="polite">${esc(rpcLines)}</pre>`;
}

function renderLessonPanel() {
  const el = document.getElementById('lesson-panel');
  if (!el) return;
  const lsn = lessonsData.lessons[state.lessonIndex] || lessonsData.lessons[0];
  const activeCase = lessonsData.cases.find((c) => c.id === state.activeCaseId) || lessonsData.cases[0];
  const hintPool = state.lessonIndex === 5 ? activeCase.hints : lsn.hints;
  const hintsShown = hintPool.slice(0, state.hintLevel);
  const vi = state.lang === 'vi';

  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${esc(lsn.num)} · ${esc(t(lsn.title))}</h2>
      <span class="mono-pill">${esc(t(lsn.level))}</span>
    </div>
    <p style="margin:0 0 6px;">${esc(t(lsn.summary))}</p>
    <p class="mono-muted" style="margin:0;">API: ${esc(lsn.concatApi)}</p>
    <div class="analogy-box">${esc(t(lsn.analogy))}</div>
    ${lsn.steps
      .map(
        (st, i) => `<div class="step-card">
          <h3 class="step-title">${i + 1}. ${esc(t(st.title))}</h3>
          <p class="step-proc">${esc(t(st.procedure))}</p>
          <p class="step-desc">${esc(t(st.description))}</p>
          <div class="pill-list">${(st.changed || []).map((c) => `<span class="diff-pill">${esc(c)}</span>`).join('')}</div>
        </div>`
      )
      .join('')}
    <div class="btn-row">
      <button class="btn-secondary" type="button" id="btn-hint" ${state.hintLevel >= 3 ? 'disabled' : ''}>
        ${vi ? 'Gợi ý' : 'Hint'} (${state.hintLevel}/3)
      </button>
      <button class="btn-chip" type="button" id="btn-prev-lsn" ${state.lessonIndex === 0 ? 'disabled' : ''}>${vi ? '← Trước' : '← Prev'}</button>
      <button class="btn-chip" type="button" id="btn-next-lsn" ${state.lessonIndex === 5 ? 'disabled' : ''}>${vi ? 'Tiếp →' : 'Next →'}</button>
    </div>
    ${hintsShown.map((h, i) => `<div class="hint-box"><strong>Hint ${i + 1}:</strong> ${esc(t(h))}</div>`).join('')}
  `;

  el.querySelector('#btn-hint')?.addEventListener('click', (e) => dispatch({ type: 'HINT' }, e.currentTarget));
  el.querySelector('#btn-prev-lsn')?.addEventListener('click', () => dispatch({ type: 'PREV' }));
  el.querySelector('#btn-next-lsn')?.addEventListener('click', () => dispatch({ type: 'NEXT' }));
}

function renderControlsPanel() {
  const el = document.getElementById('controls-panel');
  if (!el) return;
  const tel = computeTelemetry(state);
  const vi = state.lang === 'vi';

  const caseHtml = lessonsData.cases
    .map((c) => {
      const stars = state.completedCases[c.id] || 0;
      const starText = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
      return `<button class="case-btn ${state.activeCaseId === c.id ? 'active' : ''}" type="button" data-case="${esc(c.id)}">
        <div style="display:flex;justify-content:space-between;gap:4px;"><strong>${c.num}. ${esc(t(c.title))}</strong><span class="mono-muted">${starText}</span></div>
        <div class="status-line" style="margin:2px 0 0;">${esc(t(c.tier))}</div>
      </button>`;
    })
    .join('');

  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${vi ? 'Điều khiển & Bàn Dựng' : 'Controls & Cut Bench'}</h2>
      <button class="btn-primary" type="button" id="btn-check">${vi ? 'Chấm bài' : 'Check Cut'}</button>
    </div>
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-clear-dead">${vi ? 'Xóa khoảng lặng' : 'Trim Dead Air'}</button>
      <button class="btn-chip" type="button" id="btn-aspect">${vi ? 'Tỷ lệ' : 'Aspect'}: ${esc(state.aspect)}</button>
      <button class="btn-chip" type="button" id="btn-safe">${state.captionSafe ? (vi ? 'Phụ đề: An toàn' : 'Caption: Safe') : (vi ? 'Đưa vào vùng an toàn' : 'Move to Safe Zone')}</button>
      <button class="btn-chip" type="button" id="btn-duck">${vi ? 'Hạ nhạc A2' : 'Duck A2'}: ${state.duckMusic ? 'ON' : 'OFF'}</button>
    </div>
    <div class="field-row">
      <label for="rng-jcut"><span>${vi ? 'Độ dẫn J-Cut (A1 sớm hơn V2)' : 'J-Cut Lead (A1 ahead of V2)'}</span><span class="mono-pill">${state.jCutLead.toFixed(2)}s</span></label>
      <input id="rng-jcut" type="range" min="0" max="1.4" step="0.05" value="${state.jCutLead}" />
    </div>
    <div class="field-row">
      <label for="rng-scale"><span>${vi ? 'Keyframe End Scale (mốc 1.0)' : 'Keyframe End Scale (at 1.0)'}</span><span class="mono-pill">${state.endScale.toFixed(2)}x</span></label>
      <input id="rng-scale" type="range" min="1" max="1.3" step="0.02" value="${state.endScale}" />
    </div>
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-ease">${vi ? 'Easing' : 'Easing'}: ${esc(state.easing)}</button>
      <button class="btn-chip" type="button" id="btn-speed">${vi ? 'Tốc độ' : 'Speed'}: ${state.speed.toFixed(2)}x</button>
      <button class="btn-chip" type="button" id="btn-pitch">Pitch: ${state.preservePitch ? 'LOCK' : 'RAW'}</button>
    </div>
    <div class="case-grid">${caseHtml}</div>
    <div class="pill-list" style="margin-top:8px;">
      ${tel.caseChecks.map((ck) => `<span class="tel-pill ${ck.pass ? 'ok' : 'fail'}">${esc(ck.label)}: ${esc(ck.value)}</span>`).join('')}
    </div>
    ${
      state.lastCaseResult
        ? `<div class="result-banner ${state.lastCaseResult.passed ? 'pass' : 'fail'}" role="status">
            ${
              state.lastCaseResult.passed
                ? `${vi ? 'Đạt yêu cầu!' : 'Cut Passed!'} ${'★'.repeat(state.lastCaseResult.stars)}${'☆'.repeat(3 - state.lastCaseResult.stars)}`
                : vi
                  ? 'Chưa đạt hết tiêu chí đỏ phía trên. Thử sửa tiếp hoặc bấm Gợi ý.'
                  : 'Some red telemetry checks still fail. Fix them or open a Hint.'
            }
          </div>`
        : ''
    }
  `;

  el.querySelector('#btn-check')?.addEventListener('click', (e) => dispatch({ type: 'CHECK_CASE' }, e.currentTarget));
  el.querySelector('#btn-clear-dead')?.addEventListener('click', (e) => dispatch({ type: 'CLEAR_DEAD_AIR' }, e.currentTarget));
  el.querySelector('#btn-aspect')?.addEventListener('click', () =>
    dispatch({ type: 'SET_ASPECT', value: state.aspect === '9:16' ? '16:9' : '9:16' })
  );
  el.querySelector('#btn-safe')?.addEventListener('click', () => dispatch({ type: 'SET_CAPTION_SAFE', value: true }));
  el.querySelector('#btn-duck')?.addEventListener('click', () => dispatch({ type: 'TOGGLE_DUCK' }));
  el.querySelector('#btn-ease')?.addEventListener('click', () =>
    dispatch({ type: 'SET_EASING', value: state.easing === 'ease-out' ? 'linear' : 'ease-out' })
  );
  el.querySelector('#btn-speed')?.addEventListener('click', () =>
    dispatch({ type: 'SET_SPEED', value: state.speed >= 1.25 ? 1.0 : 1.25 })
  );
  el.querySelector('#btn-pitch')?.addEventListener('click', () => dispatch({ type: 'TOGGLE_PITCH' }));

  el.querySelector('#rng-jcut')?.addEventListener('input', (e) => {
    state = applyAction(state, { type: 'SET_JCUT', value: Number(e.target.value) }).state;
    updateMonitorAndTimeline();
    const labelSpan = el.querySelector('label[for="rng-jcut"] .mono-pill');
    if (labelSpan) labelSpan.textContent = `${state.jCutLead.toFixed(2)}s`;
  });
  el.querySelector('#rng-scale')?.addEventListener('input', (e) => {
    state = applyAction(state, { type: 'SET_KEYFRAME', value: Number(e.target.value) }).state;
    updateMonitorAndTimeline();
    const labelSpan = el.querySelector('label[for="rng-scale"] .mono-pill');
    if (labelSpan) labelSpan.textContent = `${state.endScale.toFixed(2)}x`;
  });
  el.querySelectorAll('[data-case]').forEach((btn) => {
    btn.addEventListener('click', () => dispatch({ type: 'LOAD_CASE', caseId: btn.dataset.case }, btn));
  });
}

function renderGrillCard(vi) {
  if (ui.grillStep === 0) {
    return `<div class="grill-card">
      <strong>${vi ? 'Tạo Video Brief (/grill-me)' : 'Quick Video Brief (/grill-me)'}</strong>
      <p class="status-line" style="margin:4px 0 8px;">${
        ui.brief.format
          ? `${vi ? 'Đã lưu:' : 'Saved:'} ${esc(ui.brief.format)} · ${esc(ui.brief.pacing || 'snappy')} · ${esc(ui.brief.captions || 'word-timed')}`
          : vi
            ? '3 câu hỏi ngắn giúp cấu hình khung hình & nhịp dựng lưu vào SQLite.'
            : '3 quick single-turn questions to save your Concat edit profile in SQLite.'
      }</p>
      <button class="btn-chip" type="button" id="btn-grill-start">${vi ? 'Bắt đầu' : 'Start Brief'}</button>
    </div>`;
  }
  const steps = [
    {
      key: 'format',
      q: vi ? '1/3 · Video đăng ở đâu?' : '1/3 · Where will you publish?',
      opts: [
        { val: '9:16', label: 'Shorts / Reels / TikTok (9:16)' },
        { val: '16:9', label: 'YouTube / Tutorial (16:9)' },
      ],
    },
    {
      key: 'pacing',
      q: vi ? '2/3 · Nhịp dựng mong muốn?' : '2/3 · Target edit pacing?',
      opts: [
        { val: 'snappy', label: vi ? 'Nhanh & gọn (J-cut + 1.25x)' : 'Snappy (J-cut + 1.25x)' },
        { val: 'calm', label: vi ? 'Từ tốn (1.0x, ease-out)' : 'Calm (1.0x, ease-out)' },
      ],
    },
    {
      key: 'captions',
      q: vi ? '3/3 · Kiểu phụ đề?' : '3/3 · Caption style?',
      opts: [
        { val: 'word-timed', label: vi ? 'Chạy từng từ trong vùng an toàn' : 'Word-timed in safe zone' },
        { val: 'minimal', label: vi ? 'Tối giản' : 'Minimal' },
      ],
    },
  ];
  const cur = steps[ui.grillStep - 1];
  return `<div class="grill-card">
    <strong>${esc(cur.q)}</strong>
    <div class="btn-row">${cur.opts
      .map((o) => `<button class="btn-chip" type="button" data-grill-val="${esc(o.val)}" data-grill-key="${esc(cur.key)}">${esc(o.label)}</button>`)
      .join('')}</div>
  </div>`;
}

function renderAiPanel() {
  const el = document.getElementById('ai-panel');
  if (!el) return;
  const vi = state.lang === 'vi';
  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${vi ? 'Đạo diễn AI (Gemma4 31B)' : 'AI Director (Gemma4 31B)'}</h2>
      <span class="mono-pill">${esc(ui.provider)}</span>
    </div>
    <div class="field-row" style="margin-top:0;">
      <label for="ai-provider">${vi ? 'Nguồn AI' : 'Provider'}</label>
      <select id="ai-provider">
        <option value="ollama" ${ui.provider === 'ollama' ? 'selected' : ''}>Ollama Local (127.0.0.1:11434 · :cloud)</option>
        <option value="proxy" ${ui.provider === 'proxy' ? 'selected' : ''}>BYOK Edge Proxy (/api/ollama-cloud)</option>
        <option value="openai" ${ui.provider === 'openai' ? 'selected' : ''}>OpenAI-Compat (LM Studio / llama.cpp)</option>
        <option value="offline" ${ui.provider === 'offline' ? 'selected' : ''}>Offline Deterministic Director (0 net)</option>
      </select>
    </div>
    <div class="field-row">
      <label for="ai-url">Endpoint URL</label>
      <input id="ai-url" type="text" value="${esc(ui.baseUrl)}" />
    </div>
    <div class="field-row">
      <label for="ai-model">Model</label>
      <input id="ai-model" type="text" value="${esc(ui.model)}" />
    </div>
    ${
      ui.provider === 'proxy' || ui.provider === 'openai'
        ? `<div class="field-row">
            <label for="ai-key">Session BYOK Key (memory only)</label>
            <input id="ai-key" type="password" value="${esc(ui.apiKey)}" placeholder="Not saved to disk" />
          </div>`
        : ''
    }
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-ai-probe">${vi ? 'Kiểm tra kết nối' : 'Test Connect'}</button>
    </div>
    ${ui.providerStatus ? `<p class="status-line" id="ai-status" aria-live="polite">${esc(ui.providerStatus)}</p>` : '<p class="status-line" id="ai-status" aria-live="polite"></p>'}
    <div class="field-row">
      <label for="ai-prompt">${vi ? 'Yêu cầu dựng video (EN / VI)' : 'Editing request (EN / VI)'}</label>
      <textarea id="ai-prompt" placeholder="Trim dead air, switch to 9:16, add J-cut and safe captions with push-in zoom.">${esc(ui.aiPrompt)}</textarea>
    </div>
    <div class="btn-row">
      <button class="btn-primary" type="button" id="btn-ai-ask" ${ui.aiBusy ? 'disabled' : ''}>${
        ui.aiBusy ? (vi ? 'Đang suy nghĩ…' : 'Planning…') : (vi ? 'Gửi AI Director' : 'Ask AI Director')
      }</button>
      <button class="btn-chip" type="button" id="btn-ai-sample">${vi ? 'Mẫu nhanh' : 'Sample'}</button>
    </div>
    ${
      ui.aiPlan
        ? `<div class="ai-reply" id="ai-reply" aria-live="polite">
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <strong>${esc(ui.aiPlan.model || ui.aiPlan.provider)}</strong>
              <span class="mono-muted">${ui.aiPlan.latencyMs ? `${ui.aiPlan.latencyMs}ms` : esc(ui.aiPlan.provider)}</span>
            </div>
            <p style="margin:6px 0;">${esc(ui.aiPlan.summary)}</p>
            ${ui.aiPlan.note ? `<p class="status-line" style="margin:0 0 6px;">${esc(ui.aiPlan.note)}</p>` : ''}
            <pre class="code-box" style="margin-top:6px;">${esc(JSON.stringify(ui.aiPlan.commands, null, 2))}</pre>
            <div class="btn-row">
              <button class="btn-primary" type="button" id="btn-apply-plan">${vi ? 'Áp dụng lô lệnh (1 Undo)' : 'Apply Batch (1 Undo)'}</button>
              <button class="btn-chip" type="button" id="btn-save-recipe">${vi ? 'Lưu công thức SQLite' : 'Save Recipe'}</button>
            </div>
          </div>`
        : ''
    }
    ${renderGrillCard(vi)}
  `;

  el.querySelector('#ai-provider')?.addEventListener('change', (e) => {
    ui.provider = e.target.value;
    if (ui.provider === 'proxy') ui.baseUrl = './api/ollama-cloud';
    if (ui.provider === 'ollama') ui.baseUrl = DEFAULT_OLLAMA_URL;
    ui.providerStatus = '';
    renderAiPanel();
  });
  el.querySelector('#ai-url')?.addEventListener('input', (e) => {
    ui.baseUrl = e.target.value;
  });
  el.querySelector('#ai-model')?.addEventListener('input', (e) => {
    ui.model = e.target.value;
  });
  el.querySelector('#ai-key')?.addEventListener('input', (e) => {
    ui.apiKey = e.target.value;
  });
  el.querySelector('#ai-prompt')?.addEventListener('input', (e) => {
    ui.aiPrompt = e.target.value;
  });
  el.querySelector('#btn-ai-sample')?.addEventListener('click', () => {
    ui.aiPrompt = vi
      ? 'Cắt khoảng lặng đầu, tạo J-cut, chuyển sang 9:16, đưa phụ đề vào vùng an toàn và zoom nhẹ.'
      : 'Clean rough cut for 9:16 shorts: trim dead air, add 0.75s J-cut, safe captions, and 1.12x push-in.';
    const ta = el.querySelector('#ai-prompt');
    if (ta) ta.value = ui.aiPrompt;
  });
  el.querySelector('#btn-ai-probe')?.addEventListener('click', async () => {
    const res = await probeProvider({ provider: ui.provider, baseUrl: ui.baseUrl, apiKey: ui.apiKey });
    ui.providerStatus = res.note + (res.models?.includes(DEFAULT_MODEL) ? ` · ${DEFAULT_MODEL} ✓` : '');
    renderAiPanel();
  });
  el.querySelector('#btn-ai-ask')?.addEventListener('click', async () => {
    const promptText = ui.aiPrompt.trim() || 'Clean rough cut for 9:16 with J-cut and safe captions';
    ui.aiPrompt = promptText;
    ui.aiBusy = true;
    renderAiPanel();
    ui.aiPlan = await askAiDirector({
      prompt: promptText,
      state,
      provider: ui.provider,
      baseUrl: ui.baseUrl,
      model: ui.model,
      apiKey: ui.apiKey,
    });
    ui.aiBusy = false;
    renderAiPanel();
  });
  el.querySelector('#btn-apply-plan')?.addEventListener('click', (e) => {
    if (!ui.aiPlan?.commands?.length) return;
    dispatch({ type: 'APPLY_EDIT_BATCH', commands: ui.aiPlan.commands }, e.currentTarget);
  });
  el.querySelector('#btn-save-recipe')?.addEventListener('click', () => {
    if (!ui.aiPlan) return;
    saveRecipe({
      title: ui.aiPlan.summary,
      prompt: ui.aiPrompt,
      rpcJson: JSON.stringify(ui.aiPlan.commands),
    });
    ui.recipeCount = getRecipeCount();
    const pill = document.getElementById('db-pill');
    if (pill) pill.textContent = `SQLite: ${ui.recipeCount} recipes`;
    const cnt = document.getElementById('recipe-count');
    if (cnt) cnt.textContent = String(ui.recipeCount);
  });
  el.querySelector('#btn-grill-start')?.addEventListener('click', () => {
    ui.grillStep = 1;
    renderAiPanel();
  });
  el.querySelectorAll('[data-grill-val]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.grillKey;
      const v = btn.dataset.grillVal;
      ui.brief[k] = v;
      saveBriefEntry(k, v);
      if (k === 'format') state = applyAction(state, { type: 'SET_ASPECT', value: v }).state;
      if (k === 'pacing' && v === 'snappy') {
        state = applyAction(state, { type: 'APPLY_EDIT_BATCH', commands: [{ type: 'SET_JCUT', value: 0.75 }, { type: 'SET_SPEED', value: 1.25 }] }).state;
      }
      if (k === 'captions' && v === 'word-timed') {
        state = applyAction(state, { type: 'SET_CAPTION_SAFE', value: true }).state;
      }
      ui.grillStep = ui.grillStep >= 3 ? 0 : ui.grillStep + 1;
      render();
    });
  });
}

function renderExportPanel() {
  const el = document.getElementById('export-panel');
  if (!el) return;
  const vi = state.lang === 'vi';
  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${vi ? 'Xuất Concat & Cầu nối Rust' : 'Concat Export & Rust Bridge'}</h2>
      <span class="mono-pill"><span id="recipe-count">${ui.recipeCount}</span> recipes</span>
    </div>
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-exp-proj">project.json (v1)</button>
      <button class="btn-chip" type="button" id="btn-exp-rpc">commands.jsonl</button>
      <button class="btn-chip" type="button" id="btn-exp-db">Export .db</button>
      <label class="btn-chip" style="display:inline-flex;align-items:center;cursor:pointer;">
        Import .db
        <input id="inp-imp-db" type="file" accept=".db,.sqlite" style="display:none;" />
      </label>
    </div>
    <div class="field-row">
      <label for="bridge-tok">${vi ? 'Concat Bridge Token (tùy chọn, chỉ lưu RAM)' : 'Optional Concat Bridge Token (session only)'}</label>
      <input id="bridge-tok" type="password" value="${esc(ui.bridgeToken)}" placeholder="Leave blank if running simulator only" />
    </div>
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-bridge-ping">${vi ? 'Ping Bridge :7421' : 'Ping Bridge :7421'}</button>
      <button class="btn-chip" type="button" id="btn-bridge-ver">concat.version</button>
    </div>
    <p class="status-line" id="bridge-status" aria-live="polite">${esc(ui.bridgeStatus || 'MCP: concat --mcp · TCP: 127.0.0.1:7420')}</p>
  `;

  el.querySelector('#btn-exp-proj')?.addEventListener('click', () => {
    downloadText('project.json', JSON.stringify(exportConcatProjectJson(state), null, 2));
  });
  el.querySelector('#btn-exp-rpc')?.addEventListener('click', () => {
    downloadText('concat-commands.jsonl', `${exportConcatJsonRpcBatch(state)}\n`, 'application/jsonl');
  });
  el.querySelector('#btn-exp-db')?.addEventListener('click', () => {
    const bytes = exportDbBytes();
    if (bytes) downloadBytes('cutline-lab.db', bytes);
  });
  el.querySelector('#inp-imp-db')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const loaded = await importDbBytes(buf);
      state = { ...state, completedCases: loaded.completedCases };
      ui.brief = loaded.brief;
      ui.recipeCount = loaded.recipeCount;
      render();
    } catch (err) {
      ui.bridgeStatus = `Import failed: ${err.message}`;
      const st = el.querySelector('#bridge-status');
      if (st) st.textContent = ui.bridgeStatus;
    }
  });
  el.querySelector('#bridge-tok')?.addEventListener('input', (e) => {
    ui.bridgeToken = e.target.value;
  });
  el.querySelector('#btn-bridge-ping')?.addEventListener('click', async () => {
    const res = await pingConcatBridge();
    ui.bridgeStatus = res.ok
      ? `Bridge OK · Concat reachable: ${res.concat_reachable}`
      : res.note;
    renderExportPanel();
  });
  el.querySelector('#btn-bridge-ver')?.addEventListener('click', async () => {
    try {
      const res = await sendRpcViaBridge({
        token: ui.bridgeToken,
        rpcLine: { jsonrpc: '2.0', id: 9, method: 'app.version', params: {} },
      });
      ui.bridgeStatus = JSON.stringify(res).slice(0, 140);
    } catch (err) {
      ui.bridgeStatus = `Bridge error: ${err.message}`;
    }
    renderExportPanel();
  });
}

function openCmdPalette() {
  const dlg = document.getElementById('cmd-dialog');
  const list = document.getElementById('cmd-list');
  if (!dlg || !list) return;
  const items = [
    ...lessonsData.lessons.map((l, i) => ({
      label: `Lesson ${l.num}: ${t(l.title)}`,
      run: () => dispatch({ type: 'SET_LESSON', index: i }),
    })),
    { label: 'Toggle EN / VI', run: () => dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'vi' : 'en' }) },
    { label: 'Toggle Light / Dark', run: () => dispatch({ type: 'SET_THEME', theme: state.theme === 'dark' ? 'light' : 'dark' }) },
    { label: 'Trim Dead Air', run: () => dispatch({ type: 'CLEAR_DEAD_AIR' }) },
    { label: 'Toggle 16:9 / 9:16', run: () => dispatch({ type: 'SET_ASPECT', value: state.aspect === '9:16' ? '16:9' : '9:16' }) },
  ];
  list.innerHTML = items.map((it, idx) => `<button class="cmd-item" type="button" data-ci="${idx}">${esc(it.label)}</button>`).join('');
  list.querySelectorAll('[data-ci]').forEach((btn) => {
    btn.addEventListener('click', () => {
      items[Number(btn.dataset.ci)].run();
      dlg.close();
    });
  });
  dlg.showModal();
}

function render() {
  renderHeaderControls();
  renderLessonStrip();
  updateMonitorAndTimeline();
  renderTransport();
  renderContextualVisual();
  renderLessonPanel();
  renderControlsPanel();
  renderAiPanel();
  renderExportPanel();
}

function bindGlobalEvents() {
  document.getElementById('btn-lang')?.addEventListener('click', () => {
    dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'vi' : 'en' });
  });
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    dispatch({ type: 'SET_THEME', theme: state.theme === 'dark' ? 'light' : 'dark' });
  });
  document.getElementById('btn-audio')?.addEventListener('click', () => {
    setAudioEnabled(!isAudioEnabled());
    renderHeaderControls();
  });
  document.getElementById('btn-juice')?.addEventListener('click', () => {
    setJuiceEnabled(!isJuiceEnabled());
    renderHeaderControls();
  });
  document.getElementById('btn-cmd')?.addEventListener('click', openCmdPalette);
  document.getElementById('cmd-close')?.addEventListener('click', () => {
    document.getElementById('cmd-dialog')?.close();
  });

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCmdPalette();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      dispatch({ type: 'UNDO' });
      return;
    }
    if (typing) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft') {
      dispatch({ type: 'ADJUST_DOWN', step: 0.25 });
    } else if (e.key === 'ArrowRight') {
      dispatch({ type: 'ADJUST_UP', step: 0.25 });
    } else if (e.key.toLowerCase() === 'b') {
      dispatch({ type: 'SPLIT_AT_PLAYHEAD' });
    } else if (e.key.toLowerCase() === 'q') {
      dispatch({ type: 'TRIM_LEFT_Q' });
    } else if (e.key.toLowerCase() === 'w') {
      dispatch({ type: 'TRIM_RIGHT_W' });
    } else if (e.key.toLowerCase() === 'n') {
      dispatch({ type: 'TOGGLE_SNAP' });
    }
  });
}

// Synchronous initial paint (fast LCP — never re-render <h1> after sql.js hydration!)
bindGlobalEvents();
render();

// Lazy non-blocking SQLite hydration: runs on first interaction or after 5.5s idle
let sqliteStarted = false;
const startSqlite = () => {
  if (sqliteStarted) return;
  sqliteStarted = true;
  initSqliteStore((status) => {
    const pill = document.getElementById('db-pill');
    if (pill) pill.textContent = status;
  }).then((hydrated) => {
    if (!hydrated) return;
    state = { ...state, completedCases: { ...state.completedCases, ...hydrated.completedCases } };
    ui.brief = hydrated.brief || {};
    ui.recipeCount = hydrated.recipeCount || 0;
    const cnt = document.getElementById('recipe-count');
    if (cnt) cnt.textContent = String(ui.recipeCount);
  });
};
['pointerdown', 'keydown'].forEach((ev) => {
  window.addEventListener(ev, startSqlite, { once: true, passive: true });
});
setTimeout(startSqlite, 5500);
