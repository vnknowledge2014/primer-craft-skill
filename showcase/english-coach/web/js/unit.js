// Unit view: original book pages (stage) + compact Khan arc + 3-tab Coach Workbench (Brief | Practice | Audio & Extend).
import {
  api, html, mount, on, toast, dot, trackStyle, STATE_LABEL, errText, withBusy, speak, unitLabel, masteryArcSvg,
} from './core.js';
import { playCue, triggerJuice } from './feedback.js';
import { icon } from './icons.js';
import { renderInteractiveStudio } from './interactive_lab.js';
import { setDue } from './app.js';

const DIFF = [['easy', 'Dễ'], ['normal', 'Vừa'], ['hard', 'Khó']];
const SPEEDS = [0.75, 0.9, 1.0, 1.25];
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const norm = (s) => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
const words = (s) => norm(s).match(/[\w']+/g) || [];
const fillGap = (q) => (q.type === 'order' ? q.answer : q.prompt.replace(/_{2,}/, q.answer));
const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function grade(q, given) {
  if (q.type === 'cloze') return (q.accept || [q.answer]).some((a) => norm(a) === norm(given));
  if (q.type === 'order') return words(given).join(' ') === words(q.answer).join(' ');
  return norm(given) === norm(q.answer);
}

export async function unitView(root, unitId) {
  const d = await api.get(`/api/units/${unitId}`);
  api.post(`/api/units/${unitId}/open`).catch(() => {});
  const u = d.unit;
  const b = d.book;
  let state = d.state === 'not_started' ? 'attempted' : d.state;
  let brief = d.brief;
  let briefModel = d.brief_model;
  let briefOffline = !!(brief && brief.offline_fallback);
  let audioData = d.audio || { matched: [], fallback_book_tracks: [], book_tracks_total: 0, audio_dir: '', accents: [] };
  let difficulty = 'normal';
  let activePanel = 'brief';
  let quiz = null;
  let loopA = null;
  let loopB = null;
  let audioIdx = 0;
  let audioAccent = localStorage.getItem('audio_accent') || 'all';
  if (!['all', 'uk', 'us'].includes(audioAccent)) audioAccent = 'all';
  let audioAutoNext = localStorage.getItem('audio_autonext') === '1';

  const pdfTabs = [{ id: 'main', label: b.kind === 'practice' ? 'Bài tập PDF' : 'Giáo trình PDF', book: u.book_id, s: u.start_page, e: u.end_page }];
  if (d.pair) {
    const isPractice = /practice/i.test(d.pair.book_title);
    pdfTabs.push({ id: 'pair', label: isPractice ? 'Bài tập tương ứng' : 'Giáo trình tương ứng', book: d.pair.book_id, s: d.pair.start_page, e: d.pair.end_page });
  }
  if (d.answers) {
    const end = Math.min(d.answers.end, d.answers.start + 3);
    pdfTabs.push({ id: 'ans', label: 'Đáp án PDF', book: d.answers.book_id, s: d.answers.start, e: end, section: d.answers.section });
  }
  let pdfTab = pdfTabs[0];
  let stageMode = 'interactive'; // interactive | pair | pdf
  let zoom = false;
  let activeStudio = null;
  const compiledCache = {};
  const exStateCache = { [u.id]: d.exercise_state || {} };
  if (d.interactive) {
    compiledCache[u.id] = {
      interactive: d.interactive,
      model: d.interactive_model || '',
      offline: !!d.interactive.offline_fallback,
    };
  }

  mount(root, html`
    <p class="small"><a href="#/book/${b.id}" class="btn-inline">${icon('arrowLeft', '', 14)}<span>${b.title}</span></a></p>
    <div class="page-head spread" style="${trackStyle(b.track)}">
      <div><div class="row"><span class="chip track">${b.cefr}</span><span class="chip">${b.title_vi}</span></div>
        <h1 style="margin-top:8px">${unitLabel(u)}</h1>
        <div class="row small">${[['New language', u.new_language], ['Vocabulary', u.vocabulary], ['New skill', u.new_skill]]
          .filter((x) => x[1]).map(([k, v]) => html`<span class="chip"><b>${k}:</b>&nbsp;${v}</span>`)}</div></div>
      <div class="row"><span id="state-pill" class="chip">${dot(state)} ${STATE_LABEL[state]}</span>
        ${d.prev ? html`<a class="btn sm" href="#/unit/${d.prev}" aria-label="Bài trước" title="Phím [">${icon('arrowLeft', '', 15)}</a>` : ''}
        ${d.next ? html`<a class="btn sm" href="#/unit/${d.next}" title="Phím ]">Bài sau ${icon('arrowRight', '', 15)}</a>` : ''}</div>
    </div>
    <div class="unit-layout">
      <section class="book-stage is-studio" id="book-stage">
        <div class="spread" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <div class="seg stage-tabs" role="tablist" aria-label="Chế độ học">
            <button role="tab" data-stage="interactive" aria-selected="true">${icon('sparkles', '', 14)}<span>Bài học tương tác 1:1</span></button>
            ${d.pair ? html`<button role="tab" data-stage="pair" aria-selected="false">${icon('checkSquare', '', 14)}<span>${/practice/i.test(d.pair.book_title) ? 'Bài tập Practice 1:1' : 'Giáo trình tương tác'}</span></button>` : ''}
            <button role="tab" data-stage="pdf" aria-selected="false">${icon('book', '', 14)}<span>Trang sách gốc (PDF)</span></button>
          </div>
          <div class="row">
            ${d.audio_url ? html`<button class="btn sm" data-act="goto-audio">${icon('headphones', '', 15)} <span>Audio</span></button>` : ''}
          </div>
        </div>
        <div id="studio-pane" class="studio-wrap"></div>
        <div id="pdf-pane" class="hidden">
          <div class="spread" style="margin-bottom:8px;gap:8px;flex-wrap:wrap">
            <div class="seg" role="tablist" aria-label="Trang PDF">${pdfTabs.map((t) => html`<button role="tab" data-tab="${t.id}" aria-selected="${String(t === pdfTab)}">${t.label}</button>`)}</div>
            <button class="btn sm" data-act="zoom">${icon('zoomIn', '', 15)} <span>Phóng to</span></button>
          </div>
          <div class="pages" id="pages"></div>
        </div>
      </section>
      <aside class="coach-panel">
        <section class="card path-card" id="path"></section>
        <section class="card coach-workbench">
          <div class="coach-tabs" role="tablist" aria-label="Bàn học bài này">
            <button type="button" role="tab" data-panel="brief" aria-selected="true">${icon('sparkles', '', 15)}<span>Tóm tắt</span></button>
            <button type="button" role="tab" data-panel="quiz" aria-selected="false">${icon('target', '', 15)}<span>Luyện tập</span></button>
            <button type="button" role="tab" data-panel="audio" aria-selected="false">${icon('headphones', '', 15)}<span>Audio &amp; Mở rộng</span></button>
          </div>
          <div class="coach-panel-body" id="panel-brief"></div>
          <div class="coach-panel-body hidden" id="panel-quiz"></div>
          <div class="coach-panel-body hidden" id="panel-audio"></div>
        </section>
      </aside>
    </div>`);

  const setPanel = (name) => {
    activePanel = name;
    root.querySelectorAll('[data-panel]').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.panel === name));
    });
    ['brief', 'quiz', 'audio'].forEach((p) => {
      root.querySelector(`#panel-${p}`).classList.toggle('hidden', p !== name);
    });
  };
  on(root, '[data-panel]', 'click', (e, btn) => {
    playCue('click');
    setPanel(btn.dataset.panel);
  });
  on(root, '[data-act="goto-audio"]', 'click', () => {
    playCue('click');
    setPanel('audio');
  });

  const stageEl = root.querySelector('#book-stage');
  const studioPane = root.querySelector('#studio-pane');
  const pdfPane = root.querySelector('#pdf-pane');
  const pagesEl = root.querySelector('#pages');
  const renderPages = () => {
    const nums = range(pdfTab.s, pdfTab.e);
    mount(pagesEl, html`${pdfTab.section ? html`<p class="notice small">Chưa xác định được trang đáp án riêng của bài này — đây là phần đầu mục Answers. Tìm số bài <b>${u.num ?? ''}</b>.</p>` : ''}
      ${nums.map((n, i) => html`<img loading="${i ? 'lazy' : 'eager'}" fetchpriority="${i ? 'auto' : 'high'}" decoding="async" src="/api/page/${pdfTab.book}/${n}.jpg?w=${zoom ? 1600 : 1000}" alt="Trang ${n}" width="1000" height="1190">`)}`);
    pagesEl.classList.toggle('zoom', zoom);
    pagesEl.scrollTop = 0;
  };

  async function loadStudio(targetUnit, forceRefresh = false) {
    const tid = targetUnit.id;
    activeStudio?.destroy();
    activeStudio = null;
    if (forceRefresh || !compiledCache[tid]) {
      mount(studioPane, html`<div class="card sunk">
        <p class="row" style="gap:8px;margin:0"><span class="spinner"></span><b>Coach đang biên dịch bài “${targetUnit.title}” sang bài học tương tác 1:1…</b></p>
        <p class="small muted" style="margin:6px 0 0">Đọc trang sách gốc, đối chiếu đáp án và gắn audio DK tự động (~2–5 giây, chỉ chạy 1 lần rồi lưu cache vĩnh viễn).</p>
      </div>`);
      try {
        const res = await api.post(`/api/units/${tid}/compile`, { refresh: forceRefresh });
        compiledCache[tid] = { interactive: res.interactive, model: res.model, offline: !!res.offline };
        if (tid !== u.id && !exStateCache[tid]) {
          const td = await api.get(`/api/units/${tid}`);
          exStateCache[tid] = td.exercise_state || {};
        }
      } catch (err) {
        mount(studioPane, html`<div class="notice bad"><b>Không biên dịch được bài tương tác:</b> ${errText(err)}</div>`);
        return;
      }
    }
    if (!root.isConnected || stageMode === 'pdf') return;
    const entry = compiledCache[tid];
    activeStudio = renderInteractiveStudio(studioPane, {
      unit: targetUnit,
      compiled: entry.interactive,
      exerciseState: exStateCache[tid] || {},
      model: entry.model,
      offline: entry.offline,
      onRefresh: () => loadStudio(targetUnit, true),
      onSubmitSection: async (payload) => {
        try {
          const r = await api.post(`/api/units/${tid}/exercise-progress`, payload);
          exStateCache[tid] = r.exercise_state || exStateCache[tid];
          if (typeof r.due === 'number') setDue(r.due);
          if (tid === u.id && r.attempt?.state) {
            state = r.attempt.state;
            renderPath();
          }
          toast(payload.score >= 80
            ? `Đúng ${payload.correct}/${payload.total}! Đã cập nhật tiến độ.`
            : `Đúng ${payload.correct}/${payload.total}. Câu sai đã thêm vào thẻ ôn SM-2.`);
        } catch (err) {
          toast(errText(err), 4000);
        }
      },
      onSaveVocab: async (words, btn) => {
        try {
          const r = await withBusy(btn, 'Đang lưu…', () => api.post(`/api/units/${tid}/cards`, { words }));
          toast(`Đã thêm ${r.added} thẻ từ mới vào Ôn tập.`);
          api.get('/api/cards?due=1').then((c) => setDue(c.due)).catch(() => {});
        } catch (err) {
          toast(errText(err), 4000);
        }
      },
    });
  }

  const switchStage = (mode) => {
    stageMode = mode;
    root.querySelectorAll('[data-stage]').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.stage === mode));
    });
    const isPdf = mode === 'pdf';
    studioPane.classList.toggle('hidden', isPdf);
    pdfPane.classList.toggle('hidden', !isPdf);
    stageEl.classList.toggle('is-studio', !isPdf);
    if (isPdf) {
      activeStudio?.destroy();
      renderPages();
    } else if (mode === 'pair' && d.pair) {
      loadStudio({ ...d.pair, id: d.pair.id, num: u.num, title: d.pair.title, book_title: d.pair.book_title });
    } else {
      loadStudio(u);
    }
  };
  on(root, '[data-stage]', 'click', (e, btn) => {
    playCue('click');
    switchStage(btn.dataset.stage);
  });
  on(root, '[data-tab]', 'click', (e, btn) => {
    pdfTab = pdfTabs.find((t) => t.id === btn.dataset.tab);
    root.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === btn)));
    playCue('click');
    renderPages();
  });
  on(root, '[data-act="zoom"]', 'click', (e, btn) => {
    zoom = !zoom;
    mount(btn, html`${icon(zoom ? 'zoomOut' : 'zoomIn', '', 15)} <span>${zoom ? 'Thu nhỏ' : 'Phóng to'}</span>`);
    renderPages();
  });
  switchStage('interactive');

  // ---------------- learning path (compact Khan 5-beat SVG + collapsible legend)
  const pathEl = root.querySelector('#path');
  const renderPath = () => {
    const rank = ['not_started', 'attempted', 'familiar', 'proficient', 'mastered'].indexOf(state);
    const step = (done, label, hint) => html`<div class="item"><span style="color:${done ? 'var(--ok)' : 'var(--ink-2)'}">${icon(done ? 'checkCircle' : 'target', '', 16)}</span>
      <div class="grow"><div class="${done ? '' : 'title'} small">${label}</div><div class="muted small">${hint}</div></div></div>`;
    mount(pathEl, html`<div class="spread" style="margin-bottom:4px">
        <div class="panel-title" style="margin:0">Chu trình 5 nhịp Khan</div>
        <span class="chip">${STATE_LABEL[state]}</span>
      </div>
      ${masteryArcSvg(state, !!brief)}
      <details class="path-details"><summary>Xem chi tiết 5 bước học</summary>
        <div class="list" style="margin-top:4px">
          ${step(true, '1. Trực giác & Trang sách', 'Xem trang gốc, đọc to các câu ví dụ.')}
          ${step(!!brief, '2. Tóm tắt & Ví dụ mẫu', 'Rút ý chính, mẫu câu và từ mới (hoạt động cả khi offline).')}
          ${step(rank >= 2, '3. Điền bước then chốt', 'Tự hoàn thành câu hỏi dùng gợi ý Socratic 3 tầng → Quen.')}
          ${step(rank >= 3, '4. Luyện tập có hướng dẫn', 'Đạt ≥80% không cần gợi ý → Thành thạo.')}
          ${step(rank >= 4, '5. Thử thách tổng hợp → Làm chủ', 'Trộn bài này với bài cũ, đạt ≥80% → Làm chủ.')}
        </div>
      </details>`);
    mount(root.querySelector('#state-pill'), html`${dot(state)} ${STATE_LABEL[state]}`);
  };

  // ---------------- tab 1: brief
  const briefEl = root.querySelector('#panel-brief');
  const renderBrief = () => {
    if (!brief) {
      mount(briefEl, html`<div class="panel-title">Tóm tắt bài học</div>
        <p class="muted small">Coach đọc ${u.end_page - u.start_page + 1} trang sách gốc và tóm tắt bằng tiếng Việt (tự dùng bản offline trích từ sách nếu Ollama chưa bật).</p>
        <button class="btn primary" data-act="brief">${icon('sparkles', '', 15)} Tạo tóm tắt</button>`);
      return;
    }
    mount(briefEl, html`<div class="spread" style="margin-bottom:10px">
        <div class="panel-title" style="margin:0">Tóm tắt bài học</div>
        ${briefOffline ? html`<span class="chip warn">Offline từ sách gốc</span>` : ''}
      </div>
      <p>${brief.summary}</p>
      ${brief.key_points.map((k) => html`<div class="kp"><div style="font-weight:600;font-size:14.5px">${k.point}</div>
        ${k.pattern ? html`<div class="pattern">${k.pattern}</div>` : ''}
        ${k.examples.map((ex) => html`<div class="small">• ${ex} <button class="say" data-say="${ex}" aria-label="Nghe câu ví dụ">${icon('volume', '', 14)}</button></div>`)}</div>`)}
      ${brief.vocabulary.length ? html`<h2 class="sub" style="margin-top:14px">Từ vựng</h2>
        <table class="vocab-table">${brief.vocabulary.map((v) => html`<tr>
          <td><b>${v.word}</b> <button class="say" data-say="${v.word}" aria-label="Nghe ${v.word}">${icon('volume', '', 14)}</button><div class="ipa">${v.ipa} ${v.pos ? `· ${v.pos}` : ''}</div></td>
          <td>${v.meaning}<div class="muted small">${v.example}</div></td></tr>`)}</table>
        <button class="btn sm" data-act="cards" style="margin-top:10px">${icon('plus', '', 14)} Thêm ${brief.vocabulary.length} từ vào thẻ ôn</button>` : ''}
      ${brief.common_mistakes.length ? html`<h2 class="sub" style="margin-top:16px">Lỗi hay gặp</h2>${brief.common_mistakes.map((m) => html`
        <div class="mistake small"><span>✗ <s>${m.wrong}</s></span>${m.right ? html`<span>✓ <b>${m.right}</b></span>` : ''}<span class="muted">${m.why}</span></div>`)}` : ''}
      ${brief.personal_tip ? html`<div class="notice ok small btn-inline" style="margin-top:12px;width:100%">${icon('lightbulb', '', 15)}<span>${brief.personal_tip}</span></div>` : ''}
      <div class="spread small muted" style="margin-top:12px"><span>${briefModel || ''}</span>
        <button class="btn ghost sm" data-act="brief-refresh">${icon('refresh', '', 14)} ${briefOffline ? 'Nâng cấp bằng AI' : 'Tạo lại'}</button></div>`);
  };
  const loadBrief = async (btn, refresh) => {
    try {
      const r = await withBusy(btn, 'Coach đang đọc sách…', () => api.post(`/api/ai/lesson/${u.id}`, { refresh }));
      brief = r.brief;
      briefModel = r.model;
      briefOffline = !!(r.offline_fallback || r.brief?.offline_fallback);
      if (r.offline_fallback) toast('Ollama chưa bật — đang hiển thị bản tóm tắt offline trích từ sách gốc.', 4500);
      else if (r.offline) toast('AI chưa sẵn sàng — hiển thị bản tóm tắt đã lưu.');
      renderBrief();
      renderPath();
    } catch (err) { toast(errText(err), 5000); }
  };
  on(briefEl, '[data-act="brief"]', 'click', (e, btn) => loadBrief(btn, false));
  on(briefEl, '[data-act="brief-refresh"]', 'click', (e, btn) => loadBrief(btn, true));
  on(briefEl, '[data-act="cards"]', 'click', async (e, btn) => {
    const r = await api.post(`/api/units/${u.id}/cards`, { words: brief.vocabulary });
    playCue('correct');
    toast(r.added ? `Đã thêm ${r.added} thẻ mới. Ôn trong mục Ôn tập.` : 'Các từ này đã có trong thẻ ôn.');
    btn.disabled = true;
  });
  on(root, '[data-say]', 'click', (e, btn) => speak(btn.dataset.say));

  // ---------------- tab 2: quiz (3-tier Socratic hints + Undo/Reset + WebAudio/Juice)
  const quizEl = root.querySelector('#panel-quiz');
  const renderQuizIdle = (result) => {
    const canMaster = ['proficient', 'mastered'].includes(state);
    mount(quizEl, html`<div class="panel-title">Luyện tập</div>
      ${result || html`<p class="muted small">Câu hỏi trích từ trang sách gốc, có <b>3 tầng gợi ý Socratic</b> và hoàn tác. Hoạt động 100% cả khi Ollama offline.</p>`}
      <div class="row" style="margin:12px 0"><span class="small muted">Độ khó</span>
        <div class="seg">${DIFF.map(([k, v]) => html`<button data-diff="${k}" aria-pressed="${String(difficulty === k)}">${v}</button>`)}</div></div>
      <div class="row"><button class="btn primary" data-quiz="practice">${icon('target', '', 15)} Tạo bài luyện (6 câu)</button>
        ${d.quiz_cached ? html`<button class="btn" data-quiz="reuse">${icon('refresh', '', 14)} Làm lại bộ đã lưu</button>` : ''}</div>
      ${canMaster ? html`<div style="margin-top:10px"><button class="btn" data-quiz="mastery">${icon('award', '', 15)} Thử thách tổng hợp (8 câu, trộn bài cũ)</button></div>` : ''}`);
  };
  on(quizEl, '[data-diff]', 'click', (e, btn) => {
    difficulty = btn.dataset.diff;
    quizEl.querySelectorAll('[data-diff]').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
  });
  on(quizEl, '[data-quiz]', 'click', async (e, btn) => {
    const kind = btn.dataset.quiz;
    const mode = kind === 'mastery' ? 'mastery' : 'practice';
    try {
      const r = await withBusy(btn, 'Coach đang soạn câu hỏi…', () =>
        api.post(`/api/ai/quiz/${u.id}`, { mode, difficulty, reuse: kind === 'reuse' }));
      if (r.note) toast(r.note, 5000);
      if (!r.cached && !r.offline_fallback) d.quiz_cached += 1;
      startQuiz(r.questions, mode, !!r.offline_fallback);
    } catch (err) { toast(errText(err), 5000); }
  });

  function startQuiz(questions, mode, offlineFlag = false) {
    quiz = { questions, mode, idx: 0, results: [], started: Date.now(), offline: offlineFlag };
    startQuestion();
  }
  function startQuestion() {
    const q = quiz.questions[quiz.idx];
    Object.assign(quiz, { tries: 0, hints: 0, given: '', checked: false, ok: false, undoStack: [] });
    if (q.type === 'order') { quiz.bank = shuffle(q.tiles.map((w, i) => ({ w, i }))); quiz.answer = []; }
    renderQuestion();
  }
  function renderQuestion(tier) {
    const q = quiz.questions[quiz.idx];
    const n = quiz.questions.length;
    const steps = quiz.questions.map((_, i) => html`<i class="${i < quiz.idx ? (quiz.results[i].correct ? 'done' : 'miss') : i === quiz.idx ? 'cur' : ''}"></i>`);
    let input;
    if (q.type === 'mcq') {
      input = html`<div class="opts">${q.options.map((o) => {
        let cls = '';
        if (quiz.checked) cls = norm(o) === norm(q.answer) ? 'right' : norm(o) === norm(quiz.given) ? 'wrong' : '';
        return html`<button class="opt ${cls}" data-opt="${o}" aria-pressed="${String(quiz.given === o)}" ${quiz.checked ? 'disabled' : ''}>${o}</button>`;
      })}</div>
      ${!quiz.checked && quiz.undoStack.length ? html`<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="undo">${icon('undo', '', 14)} Hoàn tác (Ctrl+Z)</button></div>` : ''}`;
    } else if (q.type === 'cloze') {
      input = html`<input type="text" id="cloze" autocomplete="off" spellcheck="false" placeholder="Gõ từ còn thiếu…" value="${quiz.given}" ${quiz.checked ? 'disabled' : ''} aria-label="Câu trả lời">`;
    } else {
      input = html`<div class="tiles answer" aria-label="Câu của bạn">${quiz.answer.map((t, i) => html`<button class="tile" data-untile="${i}" ${quiz.checked ? 'disabled' : ''}>${t.w}</button>`)}</div>
        <div class="tiles" style="margin-top:8px" aria-label="Các từ">${quiz.bank.map((t, i) => html`<button class="tile" data-tile="${i}" ${quiz.checked ? 'disabled' : ''}>${t.w}</button>`)}</div>
        ${quiz.checked ? '' : html`<div class="row" style="margin-top:6px">
          <button class="btn ghost sm" data-act="undo" ${quiz.answer.length ? '' : 'disabled'}>${icon('undo', '', 14)} Hoàn tác (Ctrl+Z)</button>
          <button class="btn ghost sm" data-act="reset-order" ${quiz.answer.length ? '' : 'disabled'}>${icon('reset', '', 14)} Xếp lại (R)</button></div>`}`;
    }
    const hintsShown = q.hints.slice(0, quiz.hints);
    mount(quizEl, html`<div class="spread">
        <div class="panel-title" style="margin:0">${quiz.mode === 'mastery' ? 'Thử thách tổng hợp' : 'Luyện tập'} · ${quiz.idx + 1}/${n}</div>
        <div class="row" style="gap:4px">
          ${quiz.offline ? html`<span class="chip warn">Offline</span>` : ''}
          <span class="chip">${q.skill}</span>
        </div>
      </div>
      <div class="progress-steps" style="margin-top:8px">${steps}</div>
      <div id="quiz-body">
      <p class="quiz-q">${q.type === 'order' ? 'Sắp xếp thành câu đúng:' : q.prompt}</p>
      ${input}
      ${hintsShown.map((h, i) => html`<div class="hint small"><b>Gợi ý ${i + 1}/${q.hints.length}:</b> ${h}</div>`)}
      ${quiz.checked ? html`<div class="feedback ${quiz.ok ? 'right' : 'wrong'}">
          <b>${quiz.ok ? (quiz.tries > 1 || quiz.hints ? 'Đúng rồi! Lần sau thử không cần gợi ý nhé.' : 'Chính xác! Bạn nắm chắc rồi.') : html`Chưa đúng — đáp án: <b>${q.answer}</b>`}</b>
          <div class="small" style="margin-top:4px">${q.explain}</div>
          <div class="row" style="margin-top:6px;gap:12px">
            <button class="say small" data-say="${fillGap(q)}">${icon('volume', '', 14)} Nghe câu đúng</button>
            ${quiz.ok ? '' : html`<a class="small btn-inline" href="#/tutor?unit=${u.id}&q=${encodeURIComponent(`Giải thích giúp mình câu này: "${q.prompt}" — mình trả lời "${quiz.given}", đáp án là "${q.answer}".`)}">${icon('message', '', 14)} Hỏi gia sư vì sao</a>`}
          </div>
        </div>
        <div class="row" style="margin-top:12px"><button class="btn primary" data-act="next">${quiz.idx + 1 < n ? 'Câu tiếp →' : 'Xem kết quả'} <span class="small">(Enter)</span></button></div>`
      : html`<div class="row" style="margin-top:14px">
          <button class="btn primary" data-act="check">Kiểm tra <span class="small">(Enter)</span></button>
          ${quiz.hints < q.hints.length ? html`<button class="btn" data-act="hint">${icon('lightbulb', '', 15)} Gợi ý ${quiz.hints + 1}/${q.hints.length} <span class="small">(H)</span></button>`
            : html`<button class="btn ghost" data-act="reveal">Xem đáp án</button>`}</div>
        ${quiz.tries === 1 ? html`<p class="small" style="color:var(--bad);margin-top:8px">Gần đúng rồi — xem gợi ý rồi thử lại một lần nữa.</p>` : ''}`}
      </div>`);
    if (tier) triggerJuice(tier, quizEl.querySelector('#quiz-body'));
    const c = quizEl.querySelector('#cloze');
    if (c && !quiz.checked) { c.focus(); c.addEventListener('input', () => { quiz.given = c.value; }); }
  }
  const currentGiven = () => {
    const q = quiz.questions[quiz.idx];
    if (q.type === 'order') return quiz.answer.map((t) => t.w).join(' ');
    if (q.type === 'cloze') return quizEl.querySelector('#cloze')?.value || '';
    return quiz.given;
  };
  function check() {
    const q = quiz.questions[quiz.idx];
    const given = currentGiven();
    if (!given.trim()) { toast('Hãy trả lời trước đã nhé.'); return; }
    quiz.given = given;
    quiz.tries += 1;
    if (grade(q, given)) {
      quiz.ok = true;
      quiz.checked = true;
      playCue('correct');
      renderQuestion('light');
    } else if (quiz.tries === 1) {
      quiz.hints = Math.max(quiz.hints, 1);
      if (q.type === 'mcq') quiz.given = '';
      playCue('wrong');
      renderQuestion('major');
    } else {
      quiz.ok = false;
      quiz.checked = true;
      playCue('wrong');
      renderQuestion('major');
    }
  }
  async function next() {
    const q = quiz.questions[quiz.idx];
    quiz.results.push({ ...q, given: quiz.given, correct: quiz.ok, hints: quiz.hints + (quiz.tries > 1 ? 1 : 0) });
    quiz.idx += 1;
    if (quiz.idx < quiz.questions.length) { startQuestion(); return; }
    const seconds = Math.round((Date.now() - quiz.started) / 1000);
    const wasOfflineQuiz = quiz.offline;
    try {
      const r = await api.post('/api/quiz/submit', {
        unit_id: u.id, kind: quiz.mode === 'mastery' ? 'mastery' : 'quiz', items: quiz.results, seconds,
      });
      state = r.state;
      renderPath();
      const up = r.state !== r.prev_state;
      if (up && ['proficient', 'mastered'].includes(r.state)) playCue('mastery');
      const pct = Math.round(r.score * 100);
      const msg = r.state === 'mastered' && up ? 'Đã làm chủ! Bạn giải bài trộn với bài cũ mà vẫn chắc tay.'
        : r.state === 'proficient' && up ? 'Thành thạo! Đúng ≥80% mà không cần gợi ý.'
        : pct >= 80 && r.hints ? 'Rất tốt! Lần tới thử không dùng gợi ý để lên Thành thạo.'
        : pct >= 60 ? 'Đang tiến bộ. Xem lại câu sai rồi làm bộ mới nhé.'
        : 'Chưa sao cả — đọc lại trang sách và phần tóm tắt, rồi thử bộ dễ hơn.';
      const wrong = quiz.results.filter((x) => !x.correct);
      renderQuizIdle(html`<div class="notice ${pct >= 80 ? 'ok' : ''}">
        <div class="spread"><b class="num" style="font-size:22px">${r.correct}/${r.total}</b>
          <span>${dot(r.prev_state)} → ${dot(r.state)} <b>${STATE_LABEL[r.state]}</b></span></div>
        <p style="margin:6px 0 0">${msg}</p>
        ${wasOfflineQuiz ? html`<p class="small muted" style="margin:4px 0 0">Bộ câu hỏi offline trích từ sách gốc — bật Ollama để tạo bài nâng cao hơn.</p>` : ''}
        ${wrong.length ? html`<p class="small muted" style="margin:4px 0 0">${wrong.length} câu sai đã vào thẻ ôn.</p>` : ''}</div>
        ${r.gaps.length ? html`<div class="notice" style="margin-top:10px"><div class="btn-inline"><b>${icon('wrench', '', 14)} Vá lỗ hổng:</b> bạn sai “${r.gaps[0].skill}” nhiều lần gần đây.</div>
          ${r.gaps.map((g) => html`<div><a href="#/unit/${g.unit.id}">Ôn nhanh: ${g.unit.book_title} — ${g.unit.title}</a></div>`)}</div>` : ''}
        ${wrong.map((x) => html`<div class="mistake small"><span>✗ ${x.prompt}</span><span>✓ <b>${x.answer}</b></span></div>`)}`);
      api.get('/api/cards?due=1').then((c) => setDue(c.due)).catch(() => {});
    } catch (err) { toast(err.message, 4000); renderQuizIdle(); }
    quiz = null;
  }
  const undo = () => {
    if (!quiz || quiz.checked) return;
    const q = quiz.questions[quiz.idx];
    if (q.type === 'order' && quiz.answer.length) {
      quiz.bank.push(quiz.answer.pop());
      playCue('click');
      renderQuestion('medium');
    } else if (q.type === 'mcq' && quiz.undoStack.length) {
      quiz.given = quiz.undoStack.pop();
      playCue('click');
      renderQuestion('medium');
    }
  };
  const resetOrder = () => {
    if (!quiz || quiz.checked || !quiz.answer?.length) return;
    quiz.bank.push(...quiz.answer.splice(0));
    playCue('click');
    renderQuestion('medium');
  };
  on(quizEl, '[data-opt]', 'click', (e, btn) => {
    if (quiz.given !== btn.dataset.opt) {
      quiz.undoStack.push(quiz.given);
      quiz.given = btn.dataset.opt;
      playCue('click');
      renderQuestion('medium');
    }
  });
  on(quizEl, '[data-tile]', 'click', (e, btn) => {
    const [t] = quiz.bank.splice(Number(btn.dataset.tile), 1);
    quiz.answer.push(t);
    playCue('click');
    renderQuestion('medium');
  });
  on(quizEl, '[data-untile]', 'click', (e, btn) => {
    const [t] = quiz.answer.splice(Number(btn.dataset.untile), 1);
    quiz.bank.push(t);
    playCue('click');
    renderQuestion('medium');
  });
  on(quizEl, '[data-act]', 'click', (e, btn) => {
    const a = btn.dataset.act;
    if (a === 'check') check();
    else if (a === 'next') next();
    else if (a === 'undo') undo();
    else if (a === 'reset-order') resetOrder();
    else if (a === 'hint') {
      const q = quiz.questions[quiz.idx];
      if (quiz.hints < q.hints.length) {
        quiz.given = currentGiven() || quiz.given;
        quiz.hints += 1;
        playCue('flip');
        renderQuestion('light');
      }
    } else if (a === 'reveal') {
      quiz.given = currentGiven() || '(xem đáp án)';
      quiz.ok = false;
      quiz.checked = true;
      quiz.hints += 1;
      renderQuestion();
    }
  });

  // ---------------- tab 3: studio local book audio player (A-B shadowing loop) + extend links
  const audioEl = root.querySelector('#panel-audio');
  let playerNode = null;
  const renderAudioPanel = () => {
    if (playerNode) {
      playerNode.pause();
      playerNode = null;
    }
    const matched = audioData.matched || [];
    const fallback = audioData.fallback_book_tracks || [];
    const baseTracks = matched.length ? matched : fallback;
    const accents = audioData.accents || [];
    const showAccentFilter = accents.includes('uk') && accents.includes('us');
    const filtered = showAccentFilter && audioAccent !== 'all'
      ? baseTracks.filter((t) => !t.accent || t.accent === 'both' || t.accent === audioAccent)
      : baseTracks;
    const tracks = filtered.length ? filtered : baseTracks;
    if (audioIdx >= tracks.length) audioIdx = 0;
    const current = tracks[audioIdx];
    const hasNoGrammarAudio = b.track === 'grammar' && !audioData.book_tracks_total;

    const playerHtml = tracks.length
      ? html`<div class="audio-player">
          <div class="spread" style="margin-bottom:6px;gap:6px">
            <div class="panel-title" style="margin:0">Audio gốc của sách</div>
            <div class="row" style="gap:6px">
              <span class="chip ${matched.length ? 'ok' : 'warn'}">${matched.length ? `${tracks.length} track khớp bài` : `${audioData.book_tracks_total} track trong sách`}</span>
              <button type="button" class="btn ghost sm" data-act="rescan-audio" aria-label="Quét lại audio" title="Quét lại audio">${icon('refresh', '', 14)}</button>
            </div>
          </div>
          ${!matched.length ? html`<p class="small muted" style="margin-bottom:6px">Chưa khớp riêng số bài — hiển thị toàn bộ track của sách.</p>` : ''}
          ${showAccentFilter ? html`<div class="spread" style="margin-bottom:8px;gap:6px">
            <span class="small muted">Giọng đọc:</span>
            <div class="seg" role="group" aria-label="Lọc giọng đọc">${[['all', 'Tất cả'], ['uk', 'UK'], ['us', 'US']].map(([k, lbl]) =>
              html`<button type="button" data-accent="${k}" aria-pressed="${String(audioAccent === k)}">${lbl}</button>`)}</div>
          </div>` : ''}
          <div class="row" style="gap:6px;flex-wrap:nowrap;align-items:center">
            <button type="button" class="btn sm" id="aud-prev" aria-label="Track trước" title="Track trước" ${audioIdx <= 0 ? 'disabled' : ''}>${icon('arrowLeft', '', 14)}</button>
            <select id="track-sel" aria-label="Chọn file audio" style="flex:1;min-width:0">${tracks.map((t, i) => html`<option value="${i}" title="${t.name}" ${i === audioIdx ? 'selected' : ''}>${t.label || t.name}</option>`)}</select>
            <button type="button" class="btn sm" id="aud-next" aria-label="Track tiếp theo" title="Track tiếp theo" ${audioIdx >= tracks.length - 1 ? 'disabled' : ''}>${icon('arrowRight', '', 14)}</button>
          </div>
          <audio id="book-audio" controls preload="none" src="${current.url}"></audio>
          <div class="audio-times"><span id="aud-cur">00:00</span><span id="aud-ab" class="muted">${loopA != null || loopB != null ? `Lặp A–B: ${loopA != null ? fmtTime(loopA) : '--'} → ${loopB != null ? fmtTime(loopB) : '--'}` : 'Lặp A–B: tắt'}</span><span id="aud-pos" class="muted">${audioIdx + 1}/${tracks.length}</span><span id="aud-dur">00:00</span></div>
          <div class="audio-controls">
            <button type="button" class="btn sm primary" id="aud-play">${icon('play', '', 14)}<span>Phát</span></button>
            <button type="button" class="btn sm" data-seek="-5">${icon('rewind', '', 14)}-5s</button>
            <button type="button" class="btn sm" data-seek="5">${icon('forward', '', 14)}+5s</button>
            <div class="seg" role="group" aria-label="Tốc độ phát">${SPEEDS.map((sp) => html`<button type="button" data-speed="${sp}" aria-pressed="${String(sp === 1.0)}">${sp}×</button>`)}</div>
          </div>
          <div class="ab-row spread">
            <div class="row" style="gap:6px">
              <span class="small muted">Shadowing:</span>
              <button type="button" class="btn sm" data-ab="a">Đặt A</button>
              <button type="button" class="btn sm" data-ab="b">Đặt B</button>
              <button type="button" class="btn ghost sm" data-ab="clear">Xóa A–B</button>
            </div>
            <label class="chip small" style="cursor:pointer"><input type="checkbox" id="aud-auto" ${audioAutoNext ? 'checked' : ''}> Tự chuyển</label>
          </div>
        </div>`
      : hasNoGrammarAudio
        ? html`<div class="audio-player">
            <div class="spread" style="margin-bottom:6px">
              <div class="panel-title btn-inline" style="margin:0">${icon('headphones', '', 14)}<span>Audio gốc của sách</span></div>
              <span class="chip">Không kèm audio</span>
            </div>
            <p class="small muted">Bộ sách DK Grammar không phát hành file audio kèm theo. Bạn có thể bấm biểu tượng loa cạnh từng câu ví dụ trong tab <b>Tóm tắt</b> để nghe bằng Web Speech API.</p>
          </div>`
        : html`<div class="audio-player">
            <div class="spread" style="margin-bottom:6px">
              <div class="panel-title btn-inline" style="margin:0">${icon('headphones', '', 14)}<span>Audio gốc của sách</span></div>
              <span class="chip">${audioData.book_tracks_total ? 'Bài này không có audio' : 'Chưa có file local'}</span>
            </div>
            ${audioData.book_tracks_total
              ? html`<p class="small muted">Sách này đã có ${audioData.book_tracks_total} file audio local nhưng mục này là phần giới thiệu hoặc bảng tham khảo không có track riêng.</p>`
              : html`<p class="small muted">Tải file MP3/M4A/WAV/OGG vào thư mục dưới đây rồi bấm Quét lại để phát ngay trong app (hỗ trợ tua ±5s, tốc độ &amp; lặp A–B):</p>
                  <p class="small" style="word-break:break-all"><code>${audioData.audio_dir}</code></p>`}
            <div class="row">
              ${d.audio_url && !audioData.book_tracks_total ? html`<a class="btn sm primary" href="${d.audio_url}" target="_blank" rel="noopener noreferrer">${icon('external', '', 14)}<span>Mở dkefe.com</span></a>` : ''}
              <button type="button" class="btn sm" data-act="rescan-audio">${icon('refresh', '', 14)}<span>Quét lại</span></button>
            </div>
          </div>`;

    mount(audioEl, html`${playerHtml}
      <div class="kp">
        <div class="small" style="font-weight:600">Đọc máy trình duyệt (Web Speech API)</div>
        <div class="muted small">Dùng nút biểu tượng loa cạnh từng câu ví dụ ở tab Tóm tắt để nghe giọng đọc máy khi chưa tải file audio gốc.</div>
      </div>
      <div class="panel-title" style="margin-top:16px">Luyện thêm với bài này</div>
      <div class="list">
        <a class="item" href="#/tutor?unit=${u.id}"><span class="muted">${icon('message', '', 16)}</span><span class="grow">Hỏi gia sư về bài này</span></a>
        <a class="item" href="#/tutor?unit=${u.id}&mode=roleplay"><span class="muted">${icon('users', '', 16)}</span><span class="grow">Hội thoại nhập vai theo bài</span></a>
        <a class="item" href="#/writing?unit=${u.id}"><span class="muted">${icon('pen', '', 16)}</span><span class="grow">Viết câu với cấu trúc của bài</span></a>
        ${d.grammar.filter(Boolean).map((g) => html`<a class="item" href="#/unit/${g.id}"><span class="muted">${icon('book', '', 16)}</span><span class="grow">Ngữ pháp sâu hơn: ${g.title}</span><span class="muted small">${g.book_title}</span></a>`)}
      </div>`);

    playerNode = audioEl.querySelector('#book-audio');
    if (playerNode) {
      const playBtn = audioEl.querySelector('#aud-play');
      const prevBtn = audioEl.querySelector('#aud-prev');
      const nextBtn = audioEl.querySelector('#aud-next');
      const selEl = audioEl.querySelector('#track-sel');
      const curEl = audioEl.querySelector('#aud-cur');
      const durEl = audioEl.querySelector('#aud-dur');
      const posEl = audioEl.querySelector('#aud-pos');
      const abEl = audioEl.querySelector('#aud-ab');
      const syncAb = () => {
        abEl.textContent = loopA != null || loopB != null
          ? `Lặp A–B: ${loopA != null ? fmtTime(loopA) : '--'} → ${loopB != null ? fmtTime(loopB) : '--'}`
          : 'Lặp A–B: tắt';
      };
      const syncPlay = () => {
        const paused = playerNode.paused;
        mount(playBtn, html`${icon(paused ? 'play' : 'pause', '', 14)}<span>${paused ? 'Phát' : 'Tạm dừng'}</span>`);
      };
      const selectTrack = (nextIdx, autoplay = false) => {
        const idx = Math.max(0, Math.min(tracks.length - 1, nextIdx));
        const rate = playerNode.playbackRate || 1.0;
        playerNode.pause();
        audioIdx = idx;
        loopA = null;
        loopB = null;
        selEl.value = String(idx);
        prevBtn.disabled = idx <= 0;
        nextBtn.disabled = idx >= tracks.length - 1;
        posEl.textContent = `${idx + 1}/${tracks.length}`;
        durEl.textContent = '00:00';
        curEl.textContent = '00:00';
        playerNode.src = tracks[idx].url;
        playerNode.playbackRate = rate;
        syncAb();
        if (autoplay) playerNode.play().catch(() => {});
      };
      playBtn.addEventListener('click', () => {
        if (playerNode.paused) playerNode.play().catch(() => {});
        else playerNode.pause();
      });
      prevBtn.addEventListener('click', () => selectTrack(audioIdx - 1, !playerNode.paused));
      nextBtn.addEventListener('click', () => selectTrack(audioIdx + 1, !playerNode.paused));
      playerNode.addEventListener('play', syncPlay);
      playerNode.addEventListener('pause', syncPlay);
      playerNode.addEventListener('ended', () => {
        if (audioAutoNext && audioIdx < tracks.length - 1) selectTrack(audioIdx + 1, true);
      });
      playerNode.addEventListener('loadedmetadata', () => { durEl.textContent = fmtTime(playerNode.duration); });
      playerNode.addEventListener('timeupdate', () => {
        if (!root.isConnected) { playerNode.pause(); return; }
        curEl.textContent = fmtTime(playerNode.currentTime);
        if (loopA != null && loopB != null && loopB > loopA && playerNode.currentTime >= loopB) {
          playerNode.currentTime = loopA;
        }
      });
      selEl.addEventListener('change', (e) => selectTrack(Number(e.target.value), false));
      audioEl.querySelector('#aud-auto').addEventListener('change', (e) => {
        audioAutoNext = e.target.checked;
        localStorage.setItem('audio_autonext', audioAutoNext ? '1' : '0');
      });
      audioEl.querySelectorAll('[data-accent]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioAccent = btn.dataset.accent;
          localStorage.setItem('audio_accent', audioAccent);
          audioIdx = 0;
          loopA = null;
          loopB = null;
          playerNode?.pause();
          renderAudioPanel();
        });
      });
      audioEl.querySelectorAll('[data-seek]').forEach((btn) => {
        btn.addEventListener('click', () => {
          playerNode.currentTime = Math.max(0, Math.min(playerNode.duration || 0, playerNode.currentTime + Number(btn.dataset.seek)));
        });
      });
      audioEl.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sp = Number(btn.dataset.speed);
          playerNode.playbackRate = sp;
          audioEl.querySelectorAll('[data-speed]').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
        });
      });
      audioEl.querySelectorAll('[data-ab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.ab;
          if (mode === 'a') {
            loopA = playerNode.currentTime;
            if (loopB != null && loopB <= loopA) loopB = null;
          } else if (mode === 'b') {
            if (loopA == null) loopA = 0;
            if (playerNode.currentTime > loopA) loopB = playerNode.currentTime;
          } else {
            loopA = null;
            loopB = null;
          }
          syncAb();
        });
      });
    }
  };
  on(audioEl, '[data-act="rescan-audio"]', 'click', async (e, btn) => {
    try {
      const fresh = await withBusy(btn, 'Đang quét…', () => api.get(`/api/units/${u.id}?rescan=1`));
      audioData = fresh.audio || audioData;
      audioIdx = 0;
      loopA = null;
      loopB = null;
      renderAudioPanel();
      toast(audioData.book_tracks_total ? `Tìm thấy ${audioData.book_tracks_total.toLocaleString('vi-VN')} file audio.` : 'Chưa tìm thấy file audio trong thư mục sách.');
    } catch (err) { toast(errText(err), 4000); }
  });

  const onKey = (e) => {
    if (!root.isConnected) {
      playerNode?.pause();
      activeStudio?.destroy();
      removeEventListener('keydown', onKey);
      return;
    }
    const typing = e.target.matches('input, textarea, select');
    if (!quiz || activePanel !== 'quiz') {
      if (!typing && e.key === '[' && d.prev) location.hash = `#/unit/${d.prev}`;
      else if (!typing && e.key === ']' && d.next) location.hash = `#/unit/${d.next}`;
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      if (e.target.matches('textarea')) return;
      e.preventDefault();
      if (quiz.checked) next(); else check();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if (!typing && !quiz.checked && e.key.toLowerCase() === 'h') {
      const q = quiz.questions[quiz.idx];
      if (quiz.hints < q.hints.length) {
        quiz.hints += 1;
        playCue('flip');
        renderQuestion('light');
      }
    } else if (!typing && !quiz.checked && e.key.toLowerCase() === 'r' && quiz.questions[quiz.idx].type === 'order') {
      resetOrder();
    }
  };
  addEventListener('keydown', onKey);

  renderPath();
  renderBrief();
  renderQuizIdle();
  renderAudioPanel();
}
