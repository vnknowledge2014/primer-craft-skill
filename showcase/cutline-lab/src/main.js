import './styles/tokens.css';
import './styles/main.css';

import lessonsData from './content/lessons.json';
import {
  LUT_PRESETS,
  TRANSITION_PRESETS,
  applyAction,
  computeTelemetry,
  createInitialState,
  exportCuesToSrt,
  exportProjectJson,
  exportToolLogJsonl,
  formatTimecode,
  getTimelineDuration,
  parseSrtToWordCues,
} from './model/cutlineModel.js';
import { renderArchitectureSvg, renderEasingSvg, renderTimelineSvg } from './components/svgDiagrams.js';
import { DEFAULT_MODEL, DEFAULT_OLLAMA_URL, askAiDirector, probeProvider } from './ai/directorAgent.js';
import { StudioCompositor, capturePreviewPngBase64 } from './engine/compositor.js';
import { StudioAudioMixer, alignWordsOffline } from './engine/audioMixer.js';
import { exportTimelineVideo } from './engine/exporter.js';
import { importMediaFile, isOpfsAvailable, listOpfsFiles } from './engine/opfsVault.js';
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

const compositor = new StudioCompositor();
const audioMixer = new StudioAudioMixer();

const ui = {
  provider: 'ollama',
  baseUrl: DEFAULT_OLLAMA_URL,
  model: DEFAULT_MODEL,
  apiKey: '',
  attachVision: true,
  providerStatus: '',
  aiPrompt: '',
  aiBusy: false,
  aiPlan: null,
  grillStep: 0,
  brief: {},
  recipeCount: 0,
  opfsCount: 0,
  opfsStatus: 'checking…',
  mediaStatus: '',
  localAiStatus: '',
  exportRes: '720p',
  exportBusy: false,
  exportPct: 0,
  exportStatus: '',
  lastExportMeta: null,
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
  if (newStars > prevStars) saveCaseProgress(state.activeCaseId, newStars);

  if (state.pendingSideEffect === 'export') {
    state = applyAction(state, { type: 'CLEAR_SIDE_EFFECT' }).state;
    runExportFlow();
  } else if (state.pendingSideEffect === 'preview') {
    state = applyAction(state, { type: 'CLEAR_SIDE_EFFECT' }).state;
  }

  for (const ev of events) {
    triggerSound(ev === 'light' || ev === 'medium' || ev === 'major' ? 'pop' : ev);
    if (juiceTarget && (ev === 'light' || ev === 'medium' || ev === 'major' || ev === 'solve' || ev === 'fault')) {
      triggerJuice(ev === 'solve' || ev === 'fault' ? 'major' : ev, juiceTarget);
    }
  }

  if (action.type === 'SET_EFFECT' || action.type === 'APPLY_EDIT_BATCH' || action.type === 'SET_TRANSFORM') {
    compositor.ensureWebGL2();
  }
  audioMixer.applyMix(state);
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.lang = state.lang;
  render();
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function togglePlay() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
    audioMixer.stopPreview();
    renderTransport();
    return;
  }
  audioMixer.startPreview(state);
  playTimer = setInterval(() => {
    const dur = getTimelineDuration(state);
    const nextT = state.playhead + 0.06 >= dur ? 0 : state.playhead + 0.06;
    state = applyAction(state, { type: 'SEEK', time: nextT }).state;
    audioMixer.applyMix(state);
    updateMonitorAndTimeline();
  }, 60);
  renderTransport();
}

function updateMonitorAndTimeline() {
  const tel = computeTelemetry(state);
  const canvas = document.getElementById('stage-canvas');
  if (canvas) {
    compositor.renderToCanvas(canvas, state, { cleanFeed: false });
  }
  const rBadge = document.getElementById('renderer-badge');
  const resBadge = document.getElementById('res-badge');
  if (rBadge) rBadge.textContent = `${compositor.mode.toUpperCase()} · ${state.effects.lut} · ${state.effects.transition}`;
  if (resBadge) {
    const dims = state.aspect === '9:16' ? '1080×1920' : state.aspect === '1:1' ? '1080×1080' : '1920×1080';
    resBadge.textContent = `${dims} · ${state.fps}fps`;
  }

  const tlWrap = document.getElementById('timeline-wrap');
  if (tlWrap) {
    tlWrap.innerHTML = renderTimelineSvg(state);
    bindTimelineClick();
  }
  const tc = document.getElementById('tc-readout');
  if (tc) tc.textContent = formatTimecode(state.playhead);

  const telStrip = document.getElementById('telemetry-strip');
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
    dispatch({ type: 'SEEK', time: ratio * getTimelineDuration(state) });
  });
}

async function runExportFlow() {
  if (ui.exportBusy) return;
  compositor.ensureWebGL2();
  ui.exportBusy = true;
  ui.exportPct = 2;
  ui.exportStatus = 'Probing WebCodecs H.264 / WebM…';
  renderStudioPanel();
  try {
    const result = await exportTimelineVideo({
      compositor,
      state,
      resolution: ui.exportRes,
      maxSeconds: 5,
      onProgress: (pct, status) => {
        ui.exportPct = pct;
        ui.exportStatus = status;
        const bar = document.getElementById('export-fill');
        const txt = document.getElementById('export-status');
        if (bar) bar.style.width = `${pct}%`;
        if (txt) txt.textContent = status;
      },
    });
    ui.lastExportMeta = {
      filename: result.filename,
      format: result.format,
      codec: result.codec,
      sizeKb: Math.round(result.sizeBytes / 1024),
    };
    downloadBlob(result.filename, result.blob);
    ui.exportStatus = `Exported ${result.filename} (${ui.lastExportMeta.sizeKb} KB · ${result.codec})`;
  } catch (err) {
    ui.exportStatus = `Export failed: ${err.message}`;
  } finally {
    ui.exportBusy = false;
    renderStudioPanel();
  }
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

function renderStudioPanel() {
  const el = document.getElementById('studio-panel');
  if (!el) return;
  const vi = state.lang === 'vi';

  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${vi ? 'Phòng dựng Web NLE (0 app desktop)' : 'Standalone Web NLE Studio'}</h2>
      <span class="mono-pill" id="opfs-pill">OPFS: ${ui.opfsCount} files</span>
    </div>
    <div class="studio-grid">
      <div class="studio-card">
        <h3>${vi ? '1. Kho Media (OPFS)' : '1. Media Bin (OPFS)'}</h3>
        <div class="btn-row" style="margin-top:0;">
          <label class="btn-chip" style="display:inline-flex;align-items:center;cursor:pointer;">
            ${vi ? '+ Nhập Video/Audio' : '+ Import Media'}
            <input id="inp-media" type="file" accept="video/*,audio/*,image/*" multiple style="display:none;" />
          </label>
        </div>
        <div class="asset-list">
          ${state.mediaAssets
            .map(
              (a) => `<div class="asset-item">
                <span>${esc(a.name)} <span class="mono-muted">(${esc(a.source)})</span></span>
                <button class="btn-chip" style="min-height:28px;padding:2px 8px;font-size:0.74rem;" type="button" data-add-asset="${esc(a.id)}">+ Add</button>
              </div>`
            )
            .join('')}
        </div>
        ${ui.mediaStatus ? `<p class="status-line">${esc(ui.mediaStatus)}</p>` : ''}
      </div>

      <div class="studio-card">
        <h3>${vi ? '2. Màu WebGL2, Chuyển cảnh & Tách nền' : '2. Color, Transitions & Cutout'}</h3>
        <div class="field-row" style="margin-top:0;">
          <label for="sel-lut">LUT</label>
          <select id="sel-lut">${LUT_PRESETS.map((l) => `<option value="${l}" ${state.effects.lut === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div>
        <div class="field-row">
          <label for="sel-trans">${vi ? 'Chuyển cảnh' : 'Transition'}</label>
          <select id="sel-trans">${TRANSITION_PRESETS.map((tr) => `<option value="${tr}" ${state.effects.transition === tr ? 'selected' : ''}>${tr}</option>`).join('')}</select>
        </div>
        <div class="btn-row">
          <button class="btn-chip" type="button" id="btn-chroma">${vi ? 'Chroma Key' : 'Chroma Key'}: ${state.effects.cutoutMode === 'chroma' ? 'ON' : 'OFF'}</button>
          <button class="btn-chip" type="button" id="btn-ai-cutout">${vi ? 'AI Tách nền (ONNX)' : 'AI Cutout (ONNX)'}</button>
        </div>
      </div>

      <div class="studio-card">
        <h3>${vi ? '3. Âm thanh & Phụ đề (Whisper / SRT)' : '3. Audio & Captions (Whisper / SRT)'}</h3>
        <div class="btn-row" style="margin-top:0;">
          <button class="btn-chip" type="button" id="btn-voice-iso">${vi ? 'Lọc giọng' : 'Voice Iso'}: ${state.audioMix.voiceIsolation ? 'ON' : 'OFF'}</button>
          <button class="btn-chip" type="button" id="btn-offline-cap">${vi ? 'Auto-Cap Offline' : 'Fast Offline Cap'}</button>
          <button class="btn-chip" type="button" id="btn-whisper-cap">Whisper STT</button>
          <label class="btn-chip" style="display:inline-flex;align-items:center;cursor:pointer;">
            Import SRT
            <input id="inp-srt" type="file" accept=".srt,.txt" style="display:none;" />
          </label>
          <button class="btn-chip" type="button" id="btn-exp-srt">Export SRT</button>
        </div>
        <p class="status-line" id="local-ai-status" aria-live="polite">${esc(ui.localAiStatus || `${state.captions.length} word cues · lazy ML not loaded`)}</p>
      </div>

      <div class="studio-card">
        <h3>${vi ? '4. Xuất Video thật (WebCodecs / WebM)' : '4. Export Real Video (Local)'}</h3>
        <div class="btn-row" style="margin-top:0;">
          <select id="sel-exp-res" style="width:auto;" aria-label="Export resolution">
            <option value="720p" ${ui.exportRes === '720p' ? 'selected' : ''}>720p</option>
            <option value="1080p" ${ui.exportRes === '1080p' ? 'selected' : ''}>1080p</option>
          </select>
          <button class="btn-primary" type="button" id="btn-export-video" ${ui.exportBusy ? 'disabled' : ''}>
            ${ui.exportBusy ? (vi ? 'Đang xuất…' : 'Exporting…') : (vi ? 'Xuất Video (.mp4)' : 'Export Video')}
          </button>
        </div>
        <div class="progress-bar" aria-hidden="true"><div class="progress-fill" id="export-fill" style="width:${ui.exportPct}%;"></div></div>
        <p class="status-line" id="export-status" aria-live="polite">${esc(ui.exportStatus || 'Hardware WebCodecs H.264 MP4 with automatic WebM fallback')}</p>
      </div>
    </div>
  `;

  el.querySelector('#inp-media')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try {
        const asset = await importMediaFile(f);
        dispatch({ type: 'REGISTER_MEDIA', asset });
        ui.mediaStatus = `Imported ${asset.name} (${asset.source})`;
      } catch (err) {
        ui.mediaStatus = err.message;
      }
    }
    const opfsList = await listOpfsFiles();
    ui.opfsCount = opfsList.length;
    renderStudioPanel();
  });

  el.querySelectorAll('[data-add-asset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const asset = state.mediaAssets.find((m) => m.id === btn.dataset.addAsset);
      if (asset) dispatch({ type: 'ADD_CLIP', asset });
    });
  });

  el.querySelector('#sel-lut')?.addEventListener('change', (e) => dispatch({ type: 'SET_EFFECT', lut: e.target.value }));
  el.querySelector('#sel-trans')?.addEventListener('change', (e) => dispatch({ type: 'SET_EFFECT', transition: e.target.value }));
  el.querySelector('#btn-chroma')?.addEventListener('click', () =>
    dispatch({ type: 'SET_EFFECT', cutoutMode: state.effects.cutoutMode === 'chroma' ? 'off' : 'chroma' })
  );
  el.querySelector('#btn-ai-cutout')?.addEventListener('click', async () => {
    ui.localAiStatus = 'Loading ONNX cutout module…';
    renderStudioPanel();
    try {
      const { runLocalBackgroundCutout } = await import('./ai/localMediaAi.js');
      const canvas = document.getElementById('stage-canvas');
      const mask = await runLocalBackgroundCutout({
        sourceCanvas: canvas,
        onProgress: (msg) => {
          ui.localAiStatus = msg;
          const st = document.getElementById('local-ai-status');
          if (st) st.textContent = msg;
        },
      });
      compositor.setAiMask(mask);
      dispatch({ type: 'SET_EFFECT', cutoutMode: 'ai-matte' });
    } catch (err) {
      ui.localAiStatus = `AI Cutout unavailable (${err.message}). Chroma Key stays instant offline.`;
      renderStudioPanel();
    }
  });

  el.querySelector('#btn-voice-iso')?.addEventListener('click', () =>
    dispatch({ type: 'SET_AUDIO_MIX', voiceIsolation: !state.audioMix.voiceIsolation })
  );
  el.querySelector('#btn-offline-cap')?.addEventListener('click', () => {
    const script = state.captions.map((c) => c.word).join(' ');
    const cues = alignWordsOffline(script, getTimelineDuration(state), state.deadAirStart);
    ui.localAiStatus = `Offline aligned ${cues.length} words in < 5 ms`;
    dispatch({ type: 'SET_CAPTIONS', cues, safe: state.captionSafe });
  });
  el.querySelector('#btn-whisper-cap')?.addEventListener('click', async () => {
    ui.localAiStatus = 'Loading Whisper WebGPU/WASM…';
    renderStudioPanel();
    try {
      const { runLocalWhisperCaptions } = await import('./ai/localMediaAi.js');
      const cues = await runLocalWhisperCaptions({
        audioBuffer: null,
        onProgress: (msg) => {
          ui.localAiStatus = msg;
          const st = document.getElementById('local-ai-status');
          if (st) st.textContent = msg;
        },
      });
      if (cues.length) dispatch({ type: 'SET_CAPTIONS', cues, safe: true });
      ui.localAiStatus = `Whisper generated ${cues.length} cues`;
    } catch (err) {
      ui.localAiStatus = `Whisper unavailable (${err.message}). Use Fast Offline Cap or Import SRT.`;
      renderStudioPanel();
    }
  });
  el.querySelector('#inp-srt')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cues = parseSrtToWordCues(await file.text());
    if (cues.length) {
      ui.localAiStatus = `Imported ${cues.length} SRT words`;
      dispatch({ type: 'SET_CAPTIONS', cues, safe: state.captionSafe });
    }
  });
  el.querySelector('#btn-exp-srt')?.addEventListener('click', () => {
    downloadBlob('cutline-captions.srt', new Blob([exportCuesToSrt(state.captions)], { type: 'text/plain' }));
  });
  el.querySelector('#sel-exp-res')?.addEventListener('change', (e) => {
    ui.exportRes = e.target.value;
  });
  el.querySelector('#btn-export-video')?.addEventListener('click', runExportFlow);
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
  const lines = state.rpcLog.slice(-6).map((l) => JSON.stringify(l)).join('\n');
  host.innerHTML = `<div class="panel-head">
      <h2 class="panel-title">${vi ? 'Nhật ký 16-Tool nội bộ (1 Undo)' : 'Live 16-Tool Command Log'}</h2>
      <span class="mono-pill">${tel.clipCount} clips · ${tel.totalDuration.toFixed(1)}s</span>
    </div>
    <pre class="code-box" aria-live="polite">${esc(lines)}</pre>`;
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
    <p class="mono-muted" style="margin:0;">Tools: ${esc(lsn.concatApi)}</p>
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
      <button class="btn-chip" type="button" id="btn-duck">${vi ? 'Hạ nhạc A2' : 'Duck A2'}: ${state.audioMix.duckMusic ? 'ON' : 'OFF'}</button>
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
      <button class="btn-chip" type="button" id="btn-ease">Easing: ${esc(state.easing)}</button>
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
                  ? 'Chưa đạt hết tiêu chí đỏ phía trên.'
                  : 'Some red telemetry checks still fail.'
            }
          </div>`
        : ''
    }
  `;

  el.querySelector('#btn-check')?.addEventListener('click', (e) => dispatch({ type: 'CHECK_CASE' }, e.currentTarget));
  el.querySelector('#btn-clear-dead')?.addEventListener('click', (e) => dispatch({ type: 'CLEAR_DEAD_AIR' }, e.currentTarget));
  el.querySelector('#btn-aspect')?.addEventListener('click', () => {
    const next = state.aspect === '16:9' ? '9:16' : state.aspect === '9:16' ? '1:1' : '16:9';
    dispatch({ type: 'SET_ASPECT', value: next });
  });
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
    const s = el.querySelector('label[for="rng-jcut"] .mono-pill');
    if (s) s.textContent = `${state.jCutLead.toFixed(2)}s`;
  });
  el.querySelector('#rng-scale')?.addEventListener('input', (e) => {
    state = applyAction(state, { type: 'SET_KEYFRAME', value: Number(e.target.value) }).state;
    updateMonitorAndTimeline();
    const s = el.querySelector('label[for="rng-scale"] .mono-pill');
    if (s) s.textContent = `${state.endScale.toFixed(2)}x`;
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
            ? '3 câu hỏi nhanh lưu cấu hình dựng vào SQLite.'
            : '3 quick single-turn questions saved to SQLite WASM.'
      }</p>
      <button class="btn-chip" type="button" id="btn-grill-start">${vi ? 'Bắt đầu' : 'Start Brief'}</button>
    </div>`;
  }
  const steps = [
    { key: 'format', q: vi ? '1/3 · Video đăng ở đâu?' : '1/3 · Publish format?', opts: [{ val: '9:16', label: 'Shorts / Reels (9:16)' }, { val: '16:9', label: 'YouTube (16:9)' }, { val: '1:1', label: 'Square (1:1)' }] },
    { key: 'pacing', q: vi ? '2/3 · Nhịp dựng?' : '2/3 · Edit pacing?', opts: [{ val: 'snappy', label: 'Snappy (J-cut + 1.25x)' }, { val: 'calm', label: 'Calm (1.0x, ease-out)' }] },
    { key: 'captions', q: vi ? '3/3 · Kiểu phụ đề?' : '3/3 · Caption style?', opts: [{ val: 'word-timed', label: 'Word-timed safe zone' }, { val: 'minimal', label: 'Minimal' }] },
  ];
  const cur = steps[ui.grillStep - 1];
  return `<div class="grill-card">
    <strong>${esc(cur.q)}</strong>
    <div class="btn-row">${cur.opts.map((o) => `<button class="btn-chip" type="button" data-grill-val="${esc(o.val)}" data-grill-key="${esc(cur.key)}">${esc(o.label)}</button>`).join('')}</div>
  </div>`;
}

function renderAiPanel() {
  const el = document.getElementById('ai-panel');
  if (!el) return;
  const vi = state.lang === 'vi';
  el.innerHTML = `
    <div class="panel-head">
      <h2 class="panel-title">${vi ? 'AI Editor trực tiếp (Gemma4 Vision)' : 'Direct AI Video Editor (Vision)'}</h2>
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
    <div class="field-row"><label for="ai-url">Endpoint URL</label><input id="ai-url" type="text" value="${esc(ui.baseUrl)}" /></div>
    <div class="field-row"><label for="ai-model">Model</label><input id="ai-model" type="text" value="${esc(ui.model)}" /></div>
    ${
      ui.provider === 'proxy' || ui.provider === 'openai'
        ? `<div class="field-row"><label for="ai-key">Session BYOK Key (RAM only)</label><input id="ai-key" type="password" value="${esc(ui.apiKey)}" placeholder="Not saved" /></div>`
        : ''
    }
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-ai-probe">${vi ? 'Kiểm tra kết nối' : 'Test Connect'}</button>
      <label class="check-row"><input id="chk-vision" type="checkbox" ${ui.attachVision ? 'checked' : ''} /> ${vi ? 'Gửi preview_frame (Vision)' : 'Attach preview_frame (Vision)'}</label>
    </div>
    <p class="status-line" id="ai-status" aria-live="polite">${esc(ui.providerStatus)}</p>
    <div class="field-row">
      <label for="ai-prompt">${vi ? 'Lệnh chỉnh sửa trực tiếp (EN / VI)' : 'Direct editing prompt (EN / VI)'}</label>
      <textarea id="ai-prompt" placeholder="Inspect frame, apply teal-orange look, dissolve transition, 9:16, trim dead air, and isolate voice.">${esc(ui.aiPrompt)}</textarea>
    </div>
    <div class="btn-row">
      <button class="btn-primary" type="button" id="btn-ai-ask" ${ui.aiBusy ? 'disabled' : ''}>${
        ui.aiBusy ? (vi ? 'Đang soi frame…' : 'Inspecting…') : (vi ? 'Gửi AI Editor' : 'Ask AI Director')
      }</button>
      <button class="btn-chip" type="button" id="btn-ai-sample">${vi ? 'Mẫu Vision' : 'Sample'}</button>
    </div>
    ${
      ui.aiPlan
        ? `<div class="ai-reply" id="ai-reply" aria-live="polite">
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <strong>${esc(ui.aiPlan.model || ui.aiPlan.provider)}${ui.aiPlan.visionUsed ? ' · Vision' : ''}</strong>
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
  el.querySelector('#ai-url')?.addEventListener('input', (e) => { ui.baseUrl = e.target.value; });
  el.querySelector('#ai-model')?.addEventListener('input', (e) => { ui.model = e.target.value; });
  el.querySelector('#ai-key')?.addEventListener('input', (e) => { ui.apiKey = e.target.value; });
  el.querySelector('#chk-vision')?.addEventListener('change', (e) => { ui.attachVision = e.target.checked; });
  el.querySelector('#ai-prompt')?.addEventListener('input', (e) => { ui.aiPrompt = e.target.value; });
  el.querySelector('#btn-ai-sample')?.addEventListener('click', () => {
    ui.aiPrompt = vi
      ? 'Soi khung hình này: chuyển sang 9:16, xóa khoảng lặng, màu teal-orange, lọc giọng và giữ phụ đề trong vùng an toàn.'
      : 'Inspect this frame: trim dead air, switch to 9:16, apply teal-orange look, enable voice isolation, and keep captions in safe zone.';
    const ta = el.querySelector('#ai-prompt');
    if (ta) ta.value = ui.aiPrompt;
  });
  el.querySelector('#btn-ai-probe')?.addEventListener('click', async () => {
    const res = await probeProvider({ provider: ui.provider, baseUrl: ui.baseUrl, apiKey: ui.apiKey });
    ui.providerStatus = res.note + (res.models?.includes(DEFAULT_MODEL) ? ` · ${DEFAULT_MODEL} ✓` : '');
    renderAiPanel();
  });
  el.querySelector('#btn-ai-ask')?.addEventListener('click', async () => {
    const promptText = ui.aiPrompt.trim() || 'Inspect this frame: trim dead air, teal-orange LUT, 9:16, safe captions';
    ui.aiPrompt = promptText;
    ui.aiBusy = true;
    renderAiPanel();
    const canvas = document.getElementById('stage-canvas');
    const previewPngBase64 = ui.attachVision && canvas ? capturePreviewPngBase64(canvas, 512) : null;
    ui.aiPlan = await askAiDirector({
      prompt: promptText,
      state,
      provider: ui.provider,
      baseUrl: ui.baseUrl,
      model: ui.model,
      apiKey: ui.apiKey,
      previewPngBase64,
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
    saveRecipe({ title: ui.aiPlan.summary, prompt: ui.aiPrompt, rpcJson: JSON.stringify(ui.aiPlan.commands) });
    ui.recipeCount = getRecipeCount();
    const pill = document.getElementById('db-pill');
    if (pill) pill.textContent = `SQLite: ${ui.recipeCount} recipes`;
    const cnt = document.getElementById('recipe-count');
    if (cnt) cnt.textContent = String(ui.recipeCount);
  });
  el.querySelector('#btn-grill-start')?.addEventListener('click', () => { ui.grillStep = 1; renderAiPanel(); });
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
      <h2 class="panel-title">${vi ? 'Sao lưu Project & SQLite' : 'Project & SQLite Backup'}</h2>
      <span class="mono-pill"><span id="recipe-count">${ui.recipeCount}</span> recipes</span>
    </div>
    <div class="btn-row">
      <button class="btn-chip" type="button" id="btn-exp-proj">project.json (v2 MIT)</button>
      <button class="btn-chip" type="button" id="btn-exp-rpc">tools.jsonl</button>
      <button class="btn-chip" type="button" id="btn-exp-db">Export .db</button>
      <label class="btn-chip" style="display:inline-flex;align-items:center;cursor:pointer;">
        Import .db
        <input id="inp-imp-db" type="file" accept=".db,.sqlite" style="display:none;" />
      </label>
    </div>
    <p class="status-line">${esc(ui.opfsStatus)} · Clean-room MIT Web NLE</p>
  `;

  el.querySelector('#btn-exp-proj')?.addEventListener('click', () => {
    downloadBlob('cutline-project-v2.json', new Blob([JSON.stringify(exportProjectJson(state), null, 2)], { type: 'application/json' }));
  });
  el.querySelector('#btn-exp-rpc')?.addEventListener('click', () => {
    downloadBlob('cutline-tools.jsonl', new Blob([`${exportToolLogJsonl(state)}\n`], { type: 'application/jsonl' }));
  });
  el.querySelector('#btn-exp-db')?.addEventListener('click', () => {
    const bytes = exportDbBytes();
    if (bytes) downloadBlob('cutline-lab-v2.db', new Blob([bytes], { type: 'application/octet-stream' }));
  });
  el.querySelector('#inp-imp-db')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const loaded = await importDbBytes(new Uint8Array(await file.arrayBuffer()));
      state = { ...state, completedCases: loaded.completedCases };
      ui.brief = loaded.brief;
      ui.recipeCount = loaded.recipeCount;
      render();
    } catch (err) {
      ui.opfsStatus = `Import failed: ${err.message}`;
      renderExportPanel();
    }
  });
}

function openCmdPalette() {
  const dlg = document.getElementById('cmd-dialog');
  const list = document.getElementById('cmd-list');
  if (!dlg || !list) return;
  const items = [
    ...lessonsData.lessons.map((l, i) => ({ label: `Lesson ${l.num}: ${t(l.title)}`, run: () => dispatch({ type: 'SET_LESSON', index: i }) })),
    { label: 'Export Video (.mp4 / .webm)', run: runExportFlow },
    { label: 'Toggle EN / VI', run: () => dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'vi' : 'en' }) },
    { label: 'Toggle Light / Dark', run: () => dispatch({ type: 'SET_THEME', theme: state.theme === 'dark' ? 'light' : 'dark' }) },
    { label: 'Apply Noir LUT', run: () => dispatch({ type: 'SET_EFFECT', lut: 'noir' }) },
    { label: 'Trim Dead Air', run: () => dispatch({ type: 'CLEAR_DEAD_AIR' }) },
  ];
  list.innerHTML = items.map((it, idx) => `<button class="cmd-item" type="button" data-ci="${idx}">${esc(it.label)}</button>`).join('');
  list.querySelectorAll('[data-ci]').forEach((btn) => {
    btn.addEventListener('click', () => { items[Number(btn.dataset.ci)].run(); dlg.close(); });
  });
  dlg.showModal();
}

function render() {
  renderHeaderControls();
  renderLessonStrip();
  updateMonitorAndTimeline();
  renderTransport();
  renderStudioPanel();
  renderContextualVisual();
  renderLessonPanel();
  renderControlsPanel();
  renderAiPanel();
  renderExportPanel();
}

function bindGlobalEvents() {
  document.getElementById('btn-lang')?.addEventListener('click', () => dispatch({ type: 'SET_LANG', lang: state.lang === 'en' ? 'vi' : 'en' }));
  document.getElementById('btn-theme')?.addEventListener('click', () => dispatch({ type: 'SET_THEME', theme: state.theme === 'dark' ? 'light' : 'dark' }));
  document.getElementById('btn-audio')?.addEventListener('click', () => {
    const next = !isAudioEnabled();
    setAudioEnabled(next);
    audioMixer.setEnabled(next);
    renderHeaderControls();
  });
  document.getElementById('btn-juice')?.addEventListener('click', () => {
    setJuiceEnabled(!isJuiceEnabled());
    renderHeaderControls();
  });
  document.getElementById('btn-cmd')?.addEventListener('click', openCmdPalette);
  document.getElementById('cmd-close')?.addEventListener('click', () => document.getElementById('cmd-dialog')?.close());

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdPalette(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); dispatch({ type: 'UNDO' }); return; }
    if (typing) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') dispatch({ type: 'ADJUST_DOWN', step: 0.25 });
    else if (e.key === 'ArrowRight') dispatch({ type: 'ADJUST_UP', step: 0.25 });
    else if (e.key.toLowerCase() === 'b') dispatch({ type: 'SPLIT_AT_PLAYHEAD' });
    else if (e.key.toLowerCase() === 'q') dispatch({ type: 'TRIM_LEFT_Q' });
    else if (e.key.toLowerCase() === 'w') dispatch({ type: 'TRIM_RIGHT_W' });
    else if (e.key.toLowerCase() === 'n') dispatch({ type: 'TOGGLE_SNAP' });
  });
}

// Synchronous initial paint (instant WebGL2 Canvas frame + crisp LCP!)
bindGlobalEvents();
render();

// Lazy non-blocking OPFS + SQLite hydration (deferred to first gesture or 5.5s idle)
let bootDeferredDone = false;
const runDeferredBoot = () => {
  if (bootDeferredDone) return;
  bootDeferredDone = true;
  compositor.ensureWebGL2();
  updateMonitorAndTimeline();
  isOpfsAvailable().then(async (ok) => {
    ui.opfsStatus = ok ? 'OPFS storage active' : 'OPFS unavailable (Blob fallback)';
    if (ok) {
      const files = await listOpfsFiles();
      ui.opfsCount = files.length;
      const op = document.getElementById('opfs-pill');
      if (op) op.textContent = `OPFS: ${ui.opfsCount} files`;
    }
  });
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
['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, runDeferredBoot, { once: true, passive: true }));
setTimeout(runDeferredBoot, 5500);
