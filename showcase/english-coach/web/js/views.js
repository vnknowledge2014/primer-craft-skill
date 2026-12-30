// Views: onboarding, today, roadmap, library/book, review, progress, settings.
import {
  api, html, mount, on, toast, dot, trackStyle, PHASE_LABEL, STATE_LABEL, errText, withBusy, speak,
  unitLabel, englishVoices, studyChartSvg, skillProfileSvg,
} from './core.js';
import { isSoundOn, setSoundOn, isJuiceOn, setJuiceOn, playCue } from './feedback.js';
import { icon, spotIllustration } from './icons.js';
import { state, refreshBoot, checkAI, applyTheme, setDue } from './app.js';

const LEVEL_DESC = {
  junior: 'Làm quen từ đầu, học qua hình ảnh (bộ Junior).',
  a1: 'Biết rất ít. Bắt đầu từ chào hỏi, giới thiệu bản thân.',
  a2: 'Nói được câu đơn giản về bản thân và việc hằng ngày.',
  b1: 'Giao tiếp được chủ đề quen thuộc, muốn trôi chảy hơn.',
  b2: 'Khá tự tin, muốn chính xác và tự nhiên hơn.',
};
const GOAL_DESC = {
  general: 'Nói chuyện hằng ngày, xem phim, kết bạn.',
  work: 'Email, họp, thuyết trình, phỏng vấn.',
  exam: 'Ngữ pháp chắc, từ vựng rộng, viết tốt.',
  travel: 'Hỏi đường, gọi món, đặt phòng.',
};
const FOCUS = { grammar: 'Ngữ pháp', vocab: 'Từ vựng', speaking: 'Nói', writing: 'Viết', listening: 'Nghe' };

// 12-question placement check, A1 -> B2 (offline, pre-authored)
const PLACEMENT = [
  ['She ___ a teacher.', ['is', 'are', 'am', 'be'], 0],
  ['___ you like coffee?', ['Do', 'Does', 'Are', 'Is'], 0],
  ['There ___ two books on the table.', ['are', 'is', 'be', 'am'], 0],
  ['I ___ to the cinema last night.', ['went', 'go', 'have gone', 'was go'], 0],
  ['My brother is ___ than me.', ['taller', 'more tall', 'tallest', 'the tallest'], 0],
  ['We ___ dinner when the phone rang.', ['were having', 'had', 'have', 'are having'], 0],
  ['I ___ here since 2019.', ['have lived', 'live', 'am living', 'lived'], 0],
  ['If it rains tomorrow, we ___ at home.', ['will stay', 'would stay', 'stayed', 'had stayed'], 0],
  ['The report ___ by the manager yesterday.', ['was written', 'wrote', 'has written', 'is writing'], 0],
  ['If I ___ more time, I would learn Japanese.', ['had', 'have', 'would have', 'will have'], 0],
  ['She asked me where I ___.', ['lived', 'do live', 'did I live', 'does live'], 0],
  ['By next June, they ___ the new office.', ['will have finished', 'will finish', 'are finishing', 'finish'], 0],
];
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

// ------------------------------------------------------------ onboarding
export async function onboardingView(root) {
  const boot = state.boot;
  const p = {
    level: 'a2', goal: 'general', daily_minutes: 20, focus: ['grammar', 'speaking'], explain_lang: 'vi',
    name: '', interests: '', job: '', ...boot.profile,
  };
  let step = 0;
  let placement = null;
  const total = 5;
  const choice = (key, val, title, desc) => html`
    <button class="choice" data-set="${key}" data-val="${val}" aria-pressed="${String(p[key] === val)}">
      <b>${title}</b><span class="muted small">${desc}</span></button>`;

  function render() {
    const head = html`<p class="step-hint">Bước ${step + 1}/${total}</p>`;
    let body;
    if (step === 0) {
      body = html`
        <div style="margin-bottom:8px">${spotIllustration('welcome')}</div>
        <h1>Chào bạn! Mình là Coach</h1>
        <p>Mình giúp bạn học theo bộ sách <b>English for Everyone</b> (21 cuốn có sẵn trong máy).
           Mình sẽ chọn bài phù hợp, tạo bài luyện từ chính trang sách, nhắc ôn đúng lúc và sửa lỗi cho bạn.</p>
        <p class="muted small">Chỉ 4 câu hỏi ngắn. Mỗi câu đã có lựa chọn gợi ý sẵn — bạn có thể đổi lại bất cứ lúc nào trong Cài đặt.</p>
        <label class="field"><span>Mình nên gọi bạn là gì? (không bắt buộc)</span>
          <input type="text" id="name" maxlength="40" value="${p.name}" placeholder="Ví dụ: Minh" autocomplete="nickname"></label>
        <div class="field"><span style="font-weight:600;display:block;margin-bottom:4px;font-size:14px">Giải thích bằng</span>
          <div class="seg" role="group">
            <button data-set="explain_lang" data-val="vi" aria-pressed="${String(p.explain_lang === 'vi')}">Tiếng Việt (gợi ý)</button>
            <button data-set="explain_lang" data-val="mix" aria-pressed="${String(p.explain_lang === 'mix')}">Song ngữ</button>
            <button data-set="explain_lang" data-val="en" aria-pressed="${String(p.explain_lang === 'en')}">English</button>
          </div></div>`;
    } else if (step === 1) {
      if (placement && placement.i < PLACEMENT.length) {
        const [q, opts] = PLACEMENT[placement.i];
        body = html`<h2>Kiểm tra nhanh · câu ${placement.i + 1}/12</h2>
          <p class="quiz-q">${q}</p>
          <div class="opts">${placement.order[placement.i].map((o) =>
            html`<button class="opt" data-place="${o}">${opts[o]}</button>`)}</div>
          <p class="muted small" style="margin-top:12px">Không chắc thì cứ chọn — đừng đoán quá lâu.</p>`;
      } else {
        body = html`<h2>Trình độ hiện tại của bạn?</h2>
          ${placement ? html`<div class="notice ok">Bạn đúng ${placement.score}/12 câu → gợi ý <b>${boot.levels[p.level]}</b>.</div>` : ''}
          <div class="choice-grid" style="margin-top:12px">${Object.entries(boot.levels).map(([k, v]) => choice('level', k, v, LEVEL_DESC[k]))}</div>
          <p style="margin-top:14px"><button class="btn" data-act="placement">Chưa chắc? Làm bài kiểm tra 12 câu (≈3 phút)</button></p>`;
      }
    } else if (step === 2) {
      body = html`<h2>Bạn học tiếng Anh để làm gì?</h2>
        <div class="choice-grid">${Object.entries(boot.goals).map(([k, v]) => choice('goal', k, v, GOAL_DESC[k]))}</div>`;
    } else if (step === 3) {
      body = html`<h2>Mỗi ngày bạn dành bao nhiêu phút?</h2>
        <p class="muted">Đều đặn quan trọng hơn học dồn. 20 phút/ngày là mức bền vững.</p>
        <div class="choice-grid">${[10, 20, 30, 45, 60].map((n) =>
          choice('daily_minutes', n, `${n} phút`, n === 20 ? 'Gợi ý' : n < 20 ? 'Nhẹ nhàng' : 'Tăng tốc'))}</div>`;
    } else {
      body = html`<h2>Bạn muốn tập trung vào đâu?</h2>
        <div class="row" style="margin-bottom:14px">${Object.entries(FOCUS).map(([k, v]) =>
          html`<button class="choice" style="padding:8px 14px" data-focus="${k}" aria-pressed="${String(p.focus.includes(k))}">${v}</button>`)}</div>
        <label class="field"><span>Công việc / bối cảnh của bạn</span>
          <input type="text" id="job" maxlength="100" value="${p.job}" placeholder="Ví dụ: lập trình viên, sinh viên, kế toán"></label>
        <label class="field"><span>Sở thích (để ví dụ gần gũi hơn)</span>
          <input type="text" id="interests" maxlength="200" value="${p.interests}" placeholder="Ví dụ: bóng đá, nấu ăn, công nghệ"></label>`;
    }
    const inQuiz = step === 1 && placement && placement.i < PLACEMENT.length;
    mount(root, html`<div class="onb card">${head}${body}
      ${inQuiz ? '' : html`<div class="spread" style="margin-top:18px">
        <button class="btn ghost" data-act="back" ${step === 0 ? 'disabled' : ''}>← Quay lại</button>
        <button class="btn primary" data-act="next">${step === total - 1 ? 'Tạo lộ trình của tôi' : 'Tiếp tục →'}</button></div>`}</div>`);
  }
  const grab = () => {
    for (const k of ['name', 'job', 'interests']) {
      const el = root.querySelector(`#${k}`);
      if (el) p[k] = el.value.trim();
    }
  };
  on(root, '[data-set]', 'click', (e, b) => {
    grab();
    const v = b.dataset.val;
    p[b.dataset.set] = b.dataset.set === 'daily_minutes' ? Number(v) : v;
    render();
  });
  on(root, '[data-focus]', 'click', (e, b) => {
    grab();
    const k = b.dataset.focus;
    p.focus = p.focus.includes(k) ? p.focus.filter((x) => x !== k) : [...p.focus, k];
    render();
  });
  on(root, '[data-place]', 'click', (e, b) => {
    const [, , right] = PLACEMENT[placement.i];
    if (Number(b.dataset.place) === right) placement.score += 1;
    placement.i += 1;
    if (placement.i >= PLACEMENT.length) {
      const s = placement.score;
      p.level = s <= 3 ? 'a1' : s <= 6 ? 'a2' : s <= 9 ? 'b1' : 'b2';
    }
    render();
  });
  on(root, '[data-act]', 'click', async (e, b) => {
    grab();
    const act = b.dataset.act;
    if (act === 'placement') {
      placement = { i: 0, score: 0, order: PLACEMENT.map((q) => shuffle(q[1].map((_, i) => i))) };
      render();
    } else if (act === 'back') { step = Math.max(0, step - 1); render(); }
    else if (act === 'next') {
      if (step < total - 1) { step += 1; render(); return; }
      await withBusy(b, 'Đang lưu…', async () => {
        await api.put('/api/profile', p);
        await refreshBoot();
        toast('Đã tạo lộ trình riêng cho bạn!');
        location.hash = '#/today';
      });
    }
  });
  render();
}

// --------------------------------------------------------------- roadmap
function fmtEta(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s <= 0) return '';
  if (s >= 3600) return `~${Math.floor(s / 3600)}g${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}p`;
  if (s >= 60) return `~${Math.floor(s / 60)}p${String(s % 60).padStart(2, '0')}s`;
  return `~${s}s`;
}

function precompileBarHtml(st, labelText, btnLabel, options, selectedIdx) {
  const running = !!st.running;
  const doneTotal = (st.done || 0) + (st.cached_skipped || 0);
  const pct = st.total > 0 ? Math.min(100, Math.round(((st.done || 0) + (st.failed || 0)) / st.total * 100)) : 0;
  const eta = running ? fmtEta(st.eta_seconds) : '';
  const curLabel = st.current_unit_id
    ? `Đang biên dịch ${st.current_unit_id}${st.current_chunks_total > 1 ? ` (phần ${st.current_chunk}/${st.current_chunks_total})` : ''} · ${st.current_title || ''}`
    : '';
  return html`
    <div class="spread" style="gap:8px;flex-wrap:wrap">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="chip ${running ? 'warn' : 'ok'}">${running ? 'Đang chạy nền' : 'Sẵn sàng'}</span>
        <span class="small"><b>${labelText}</b>${st.cached_total != null ? html` · <span class="muted">Tổng cache: ${st.cached_total}/${st.units_total}</span>` : ''}</span>
      </div>
      <div class="pc-controls">
        ${!running && options && options.length ? html`<select class="pc-select" data-pc="scope" aria-label="Chọn phạm vi biên dịch">${options.map((opt, idx) =>
          html`<option value="${idx}" ${idx === selectedIdx ? 'selected' : ''}>${opt.label}</option>`)}</select>` : ''}
        ${running
          ? html`<button type="button" class="btn sm" data-pc="stop">${icon('stop', '', 13)}<span>Dừng</span></button>`
          : html`<button type="button" class="btn sm primary" data-pc="start">${icon('sparkles', '', 13)}<span>${btnLabel}</span></button>`}
      </div>
    </div>
    ${running ? html`
      <div class="small muted" style="margin-top:6px">${st.scope_label ? `${st.scope_label} · ` : ''}${curLabel} · xong ${doneTotal}, lỗi ${st.failed || 0}, chờ ${st.queue_len || 0}${eta ? ` · còn ${eta}` : ''}</div>
      <div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div>` : (st.last_error ? html`<div class="small muted" style="margin-top:4px">Ghi chú gần nhất: ${st.last_error}</div>` : '')}`;
}

function attachPrecompilePolling(root, barEl, initialStatus, { labelFn, btnLabel, payload, options, onSettled }) {
  let timer = null;
  let wasRunning = !!(initialStatus && initialStatus.running);
  let selectedIdx = 0;
  const paint = (st) => {
    mount(barEl, precompileBarHtml(st, labelFn(st), btnLabel, options, selectedIdx));
  };
  paint(initialStatus || {});

  barEl.addEventListener('change', (e) => {
    if (e.target.matches('[data-pc="scope"]')) {
      selectedIdx = Number(e.target.value) || 0;
    }
  });

  const stopTimer = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };
  const poll = async () => {
    if (!root.isConnected) {
      stopTimer();
      return;
    }
    try {
      const st = await api.get('/api/precompile/status');
      paint(st);
      if (wasRunning && !st.running) {
        stopTimer();
        wasRunning = false;
        if (onSettled) onSettled(st);
      } else {
        wasRunning = !!st.running;
      }
    } catch {
      stopTimer();
    }
  };
  const ensureTimer = () => {
    if (!timer && root.isConnected) {
      timer = setInterval(poll, 2200);
    }
  };
  if (wasRunning) ensureTimer();

  on(barEl, '[data-pc="start"]', 'click', async (e, b) => {
    const activePayload = options && options[selectedIdx] ? options[selectedIdx].payload : payload;
    try {
      const st = await withBusy(b, 'Đang xếp hàng…', () => api.post('/api/precompile', activePayload));
      paint(st);
      if (st.running) {
        wasRunning = true;
        ensureTimer();
        toast(`Đã xếp hàng ${st.enqueued} bài (${st.scope_label || 'biên dịch nền'}).`);
      } else {
        toast('Các bài trong phạm vi này đã được biên dịch sẵn.');
      }
    } catch (err) {
      toast(errText(err), 4000);
    }
  });
  on(barEl, '[data-pc="stop"]', 'click', async (e, b) => {
    try {
      const st = await withBusy(b, 'Đang dừng…', () => api.post('/api/precompile/stop'));
      stopTimer();
      wasRunning = false;
      paint(st);
      toast('Đã dừng hàng đợi biên dịch nền.');
    } catch (err) {
      toast(errText(err), 4000);
    }
  });
}

export async function roadmapView(root) {
  const d = await api.get('/api/roadmap');
  const p = d.profile;
  const diag = d.diagnostic;
  const firstOpen = d.steps.findIndex((s) => s.state !== 'proficient' && s.state !== 'mastered');
  const top15Count = Math.min(15, d.steps.length);
  const top15Compiled = d.steps.slice(0, top15Count).filter((s) => s.compiled).length;
  mount(root, html`
    <div class="page-head spread"><div><h1>Lộ trình của bạn</h1>
      <p class="muted">${p.level_label} · ${p.goal_label} · tập trung: ${(p.focus || []).map((f) => FOCUS[f]).join(', ') || '—'}</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="btn primary" href="#/diagnostic">${icon('sparkles', '', 15)}<span>Phỏng vấn AI &amp; Test trình độ</span></a>
        <a class="btn" href="#/settings">Đổi mục tiêu</a>
      </div></div>
    <section class="card sunk precompile-bar" id="rm-precompile"></section>
    ${diag ? html`<section class="card skill-summary" style="margin-bottom:14px">
      <div class="spread" style="margin-bottom:8px;gap:8px;flex-wrap:wrap">
        <div class="panel-title" style="margin:0">Hồ sơ năng lực gần nhất</div>
        <div class="row" style="gap:6px"><span class="chip ok">CEFR ${String(diag.recommended_level || '').toUpperCase()}</span><span class="small muted">${diag.created_at || ''}</span></div>
      </div>
      ${skillProfileSvg(diag.skills || [])}
      <p class="small" style="margin:8px 0 6px">${diag.coach_summary || ''}</p>
      ${(diag.weak_skills || []).length ? html`<div class="row" style="gap:6px;flex-wrap:wrap"><span class="small muted">Đang ưu tiên vá:</span>${diag.weak_skills.map((w) => html`<span class="chip warn">${w}</span>`)}</div>` : ''}
    </section>` : ''}
    <p class="muted small">Lộ trình đi theo giáo trình chính, chèn bài vá lỗ hổng từ bài chẩn đoán, chủ đề mục tiêu và bài ngữ pháp liên quan.
      Bài được tính là xong khi đạt <b>Thành thạo</b> (làm đúng ≥ 80% mà không cần gợi ý).</p>
    <section class="card"><div class="list">${d.steps.map((s, i) => html`
      <a class="item" href="#/unit/${s.unit.id}" style="${trackStyle(s.unit.track)}">
        <span class="unit-num">${i + 1}</span>${dot(s.state)}
        <div class="grow"><div class="title">${unitLabel(s.unit)} ${i === firstOpen ? html`<span class="chip ok">Tiếp theo</span>` : ''} ${s.compiled ? html`<span class="chip ok">Sẵn sàng</span>` : ''}</div>
          <div class="muted small">${s.unit.book_title} · ${s.unit.cefr} · ${s.reason}</div></div>
        <span class="chip track">${PHASE_LABEL[s.phase]}</span></a>`)}</div>
      ${d.steps.length ? '' : html`<p class="muted">Bạn đã hoàn thành lộ trình hiện tại. Hãy nâng trình độ trong Cài đặt.</p>`}
    </section>
    ${d.done.length ? html`<details class="card sunk" style="margin-top:14px"><summary>Đã thành thạo (${d.done.length})</summary>
      <div class="list">${d.done.map((u) => html`<a class="item" href="#/unit/${u.id}">${dot(u.state)}<span class="grow">${unitLabel(u)}</span><span class="muted small">${u.book_title}</span></a>`)}</div></details>` : ''}`);
  attachPrecompilePolling(root, root.querySelector('#rm-precompile'), d.precompile || {}, {
    labelFn: (st) => `Đã biên dịch sẵn ${st.roadmap_cached ?? top15Compiled}/${st.roadmap_total || top15Count} bài đầu`,
    btnLabel: 'Bắt đầu biên dịch',
    options: [
      { label: 'Một phần: 15 bài đầu lộ trình (+ Practice)', payload: { scope: 'roadmap', limit: 15, include_pairs: true } },
      { label: 'Một phần: 30 bài đầu lộ trình (+ Practice)', payload: { scope: 'roadmap', limit: 30, include_pairs: true } },
      { label: 'Một phần: Toàn bộ lộ trình hiện tại', payload: { scope: 'roadmap', limit: 0, include_pairs: true } },
      { label: 'Tất cả: Toàn bộ 21 cuốn (1.387 bài)', payload: { scope: 'all', limit: 0, include_pairs: false } },
    ],
    onSettled: () => roadmapView(root),
  });
}

// --------------------------------------------------------- library/book
export async function libraryView(root, arg, params) {
  const books = state.boot.books;
  const tracks = [...new Set(books.map((b) => b.track))];
  mount(root, html`
    <div class="page-head"><h1>Thư viện</h1><p class="muted">21 cuốn · ${books.reduce((s, b) => s + b.units, 0)} bài. Tìm theo chủ đề, ngữ pháp hoặc từ khóa trong sách.</p></div>
    <input type="search" id="q" placeholder="Tìm: present perfect, ordering food, phrasal verbs with get…" value="${params.get('q') || ''}" aria-label="Tìm trong thư viện">
    <div id="results" style="margin-top:14px"></div>
    <div id="shelves">${tracks.map((t) => html`
      <h2 style="margin-top:24px">${books.find((b) => b.track === t).track_label}</h2>
      <div class="grid">${books.filter((b) => b.track === t).map((b) => {
        const pct = b.units ? Math.round((b.done / b.units) * 100) : 0;
        const lit = Math.round((pct / 100) * 5);
        return html`<a class="card track" href="#/book/${b.id}" style="${trackStyle(b.track)};color:inherit;text-decoration:none">
          <div class="spread"><span class="chip track">${b.cefr}</span>
            <span class="row" style="gap:6px"><span class="track-dots" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => html`<i class="${i < lit ? 'on' : ''}"></i>`)}</span><span class="muted small num">${b.done}/${b.units}</span></span></div>
          <h3 style="margin-top:10px">${b.title}</h3>
          <p class="muted small">${b.title_vi} · ${b.page_count} trang${b.audio_count > 0 ? html` · <span class="btn-inline" style="vertical-align:middle">${icon('headphones', '', 13)} ${b.audio_count.toLocaleString('vi-VN')} audio</span>` : ''}</p>
          <div class="bar"><i style="width:${pct}%"></i></div></a>`;
      })}</div>`)}</div>`);
  const q = root.querySelector('#q');
  const results = root.querySelector('#results');
  const shelves = root.querySelector('#shelves');
  let timer;
  const run = async () => {
    const term = q.value.trim();
    shelves.classList.toggle('hidden', !!term);
    if (!term) { results.innerHTML = ''; return; }
    const r = await api.get(`/api/search?q=${encodeURIComponent(term)}`);
    mount(results, html`<div class="two-col">
      <section class="card"><div class="panel-title">Bài học phù hợp</div>
        ${r.units.length ? html`<div class="list">${r.units.map((u) => html`<a class="item" href="#/unit/${u.unit_id}" style="${trackStyle(u.track)}">
          <div class="grow"><div class="title">${u.title}</div><div class="muted small">${u.book_title} · ${u.cefr}</div></div>
          <span class="chip track">${u.cefr}</span></a>`)}</div>` : html`<p class="muted">Không có bài nào.</p>`}</section>
      <section class="card"><div class="panel-title">Trang sách có từ khóa</div>
        ${r.pages.length ? html`<div class="list">${r.pages.map((x) => html`<a class="item" href="${x.unit_id ? `#/unit/${x.unit_id}` : '#/library'}">
          <div class="grow"><div class="title small">${x.book_title} · tr.${x.page}${x.unit_title ? ` · ${x.unit_title}` : ''}</div>
          <div class="muted small">${x.snip}</div></div></a>`)}</div>` : html`<p class="muted">Không thấy trang nào.</p>`}</section></div>`);
  };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 280); });
  if (q.value) run();
}

export async function bookView(root, bookId) {
  const [d, pc] = await Promise.all([api.get(`/api/books/${bookId}`), api.get('/api/precompile/status').catch(() => ({}))]);
  const b = d.book;
  const kindChip = (k) => (k === 'vocab' ? html`<span class="chip">Từ vựng</span>` : k === 'review' ? html`<span class="chip">Ôn tập</span>` : '');
  let lastSection = null;
  const rows = d.units.map((u) => {
    const sec = u.section && u.section !== lastSection ? html`<div class="section-label">${u.section}</div>` : '';
    lastSection = u.section;
    return html`${sec}<a class="item" href="#/unit/${u.id}"><span class="unit-num">${u.num ?? u.seq}</span>${dot(u.state)}
      <div class="grow"><div class="title">${u.title} ${kindChip(u.kind)} ${u.compiled ? html`<span class="chip ok">Sẵn sàng</span>` : ''}</div>
      ${u.new_language ? html`<div class="muted small">${u.new_language}</div>` : ''}</div>
      <span class="muted small num">tr.${u.start_page}</span></a>`;
  });
  const done = d.units.filter((u) => ['proficient', 'mastered'].includes(u.state)).length;
  const compiledN = d.compiled_count ?? d.units.filter((u) => u.compiled).length;
  mount(root, html`<p class="small"><a href="#/library" class="btn-inline">${icon('arrowLeft', '', 14)}<span>Thư viện</span></a></p>
    <div class="page-head" style="${trackStyle(b.track)}"><span class="chip track">${b.cefr}</span>
      <h1 style="margin-top:8px">${b.title}</h1><p class="muted">${b.title_vi} · ${d.units.length} bài · đã thành thạo ${done} · đã biên dịch sẵn ${compiledN}/${d.units.length}</p></div>
    <section class="card sunk precompile-bar" id="bk-precompile"></section>
    <section class="card"><div class="list">${rows}</div></section>`);
  const bookOpts = [
    { label: 'Một phần: 15 bài chưa biên dịch tiếp theo', payload: { scope: 'book', book_id: b.id, limit: 15, include_pairs: false } },
    { label: `Một phần: Toàn bộ cuốn này (${d.units.length} bài)`, payload: { scope: 'book', book_id: b.id, limit: 0, include_pairs: false } },
  ];
  if (b.pair_id) {
    bookOpts.push({ label: 'Một phần: Cuốn này + sách song hành', payload: { scope: 'book', book_id: b.id, limit: 0, include_pairs: true } });
  }
  bookOpts.push({ label: 'Tất cả: Toàn bộ 21 cuốn (1.387 bài)', payload: { scope: 'all', limit: 0, include_pairs: false } });
  attachPrecompilePolling(root, root.querySelector('#bk-precompile'), pc, {
    labelFn: () => `Sách này: đã biên dịch sẵn ${compiledN}/${d.units.length} bài`,
    btnLabel: 'Bắt đầu biên dịch',
    options: bookOpts,
    onSettled: () => bookView(root, bookId),
  });
}

// ---------------------------------------------------------------- review
export async function reviewView(root, arg, params) {
  if (params.get('tab') === 'all') return cardsManager(root);
  const d = await api.get('/api/cards?due=1');
  setDue(d.due);
  const queue = [...d.cards];
  let flipped = false;
  let done = 0;
  const again = [];
  function render() {
    const c = queue[0];
    if (!c) {
      mount(root, html`<div class="page-head spread"><h1>Ôn tập</h1><a class="btn" href="#/review?tab=all">Quản lý thẻ</a></div>
        <div class="card flash">${spotIllustration('empty-review')}<h2>${done ? `Xong ${done} thẻ hôm nay!` : 'Không có thẻ đến hạn'}</h2>
        <p class="muted">${done ? 'Não bạn cần thời gian để củng cố. Hẹn gặp lại vào lần ôn tới.' : 'Thẻ mới đến từ từ vựng bài học và câu bạn làm sai.'}</p>
        <a class="btn primary" href="#/today">Về trang Hôm nay</a></div>`);
      return;
    }
    const isMistake = c.source === 'mistake';
    mount(root, html`<div class="page-head spread"><div><h1>Ôn tập</h1><p class="muted">Còn ${queue.length} thẻ · đã ôn ${done}</p></div>
      <a class="btn" href="#/review?tab=all">Quản lý thẻ</a></div>
      <div class="card flash pop" aria-live="polite">
        <span class="chip">${isMistake ? 'Câu từng làm sai' : c.source === 'vocab' ? 'Từ vựng' : 'Thẻ của bạn'}</span>
        <div class="front">${c.front} ${isMistake ? '' : html`<button class="say" data-say="${c.front}" aria-label="Nghe">${icon('volume', '', 17)}</button>`}</div>
        ${flipped ? html`<hr style="width:60%">
          <div class="back"><b>${c.back}</b> ${c.ipa ? html`<span class="mono small muted">${c.ipa}</span>` : ''}</div>
          ${c.example ? html`<div class="muted">${c.example} ${isMistake ? '' : html`<button class="say" data-say="${c.example}" aria-label="Nghe ví dụ">${icon('volume', '', 15)}</button>`}</div>` : ''}`
          : html`<button class="btn primary" data-act="flip">Lật thẻ <span class="small">(Space)</span></button>`}
      </div>
      ${flipped ? html`<div class="grades">
        <button class="btn" data-grade="0">Quên<small>xem lại ngay · 1</small></button>
        <button class="btn" data-grade="1">Khó<small>sớm hơn · 2</small></button>
        <button class="btn primary" data-grade="2">Nhớ<small>bình thường · 3</small></button>
        <button class="btn" data-grade="3">Dễ<small>giãn xa · 4</small></button></div>` : ''}`);
  }
  async function grade(g) {
    const c = queue.shift();
    flipped = false;
    done += 1;
    playCue(g >= 2 ? 'correct' : 'click');
    try { await api.post(`/api/cards/${c.id}/review`, { grade: g }); } catch (e) { toast(e.message); }
    if (g === 0 && !again.includes(c.id)) { again.push(c.id); queue.push(c); }
    setDue(Math.max(0, queue.length));
    render();
  }
  on(root, '[data-act="flip"]', 'click', () => { flipped = true; playCue('flip'); render(); });
  on(root, '[data-grade]', 'click', (e, b) => grade(Number(b.dataset.grade)));
  on(root, '[data-say]', 'click', (e, b) => speak(b.dataset.say));
  const onKey = (e) => {
    if (!root.isConnected) { removeEventListener('keydown', onKey); return; }
    if (e.target.matches('input, textarea')) return;
    if (e.code === 'Space' && queue.length && !flipped) { e.preventDefault(); flipped = true; playCue('flip'); render(); }
    else if (flipped && ['1', '2', '3', '4'].includes(e.key)) grade(Number(e.key) - 1);
  };
  addEventListener('keydown', onKey);
  render();
}

async function cardsManager(root) {
  const d = await api.get('/api/cards');
  const SRC = { vocab: 'Từ vựng', mistake: 'Câu sai', manual: 'Tự thêm' };
  mount(root, html`<p class="small"><a href="#/review" class="btn-inline">${icon('arrowLeft', '', 14)}<span>Ôn tập</span></a></p><div class="page-head"><h1>Thẻ ghi nhớ (${d.cards.length})</h1></div>
    <form class="card row" id="add" style="align-items:flex-end">
      <label class="field" style="flex:1;margin:0"><span>Mặt trước (tiếng Anh)</span><input type="text" name="front" required maxlength="200"></label>
      <label class="field" style="flex:1;margin:0"><span>Mặt sau (nghĩa)</span><input type="text" name="back" required maxlength="200"></label>
      <label class="field" style="flex:1;margin:0"><span>Ví dụ</span><input type="text" name="example" maxlength="300"></label>
      <button class="btn primary">Thêm thẻ</button></form>
    <section class="card" style="margin-top:14px"><div class="list">${d.cards.map((c) => html`<div class="item">
      <div class="grow"><div class="title">${c.front}</div><div class="muted small">${c.back}</div></div>
      <span class="chip">${SRC[c.source] || c.source}</span><span class="muted small num">${c.due}</span>
      <button class="btn ghost sm" data-del="${c.id}" aria-label="Xóa thẻ">${icon('trash', '', 15)}</button></div>`)}</div></section>`);
  root.querySelector('#add').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    await api.post('/api/cards', Object.fromEntries(f));
    toast('Đã thêm thẻ');
    cardsManager(root);
  });
  on(root, '[data-del]', 'click', async (e, b) => {
    await api.del(`/api/cards/${b.dataset.del}`);
    b.closest('.item').remove();
  });
}

// -------------------------------------------------------------- progress
export async function progressView(root) {
  const s = await api.get('/api/stats');
  const goal = state.boot.profile.daily_minutes || 20;
  const total14 = s.days.reduce((a, d) => a + d.minutes, 0);
  const activeDays = s.days.filter((d) => d.minutes >= 5).length;
  mount(root, html`<div class="page-head"><h1>Tiến độ</h1>
    <p class="muted">14 ngày qua: ${total14} phút · ${activeDays} ngày có học · độ chính xác ${s.accuracy_14d != null ? `${Math.round(s.accuracy_14d * 100)}%` : '—'} trên ${s.answers_14d} câu</p></div>
    <div class="two-col">
      <section class="card"><div class="panel-title">Phút học mỗi ngày (mục tiêu ${goal}′)</div>
        ${studyChartSvg(s.days, goal)}
        <div class="panel-title" style="margin-top:20px">Theo nhóm sách</div>
        ${s.tracks.filter((t) => t.track !== 'guide').map((t) => html`<div style="margin-bottom:10px;${trackStyle(t.track)}">
          <div class="spread small"><span>${t.label}</span><span class="muted"><span class="num">${t.done}/${t.units}</span> thành thạo · <span class="num">${t.started}</span> đã mở</span></div>
          <div class="bar"><i style="width:${Math.round((t.done / Math.max(1, t.units)) * 100)}%"></i></div></div>`)}
      </section>
      <aside class="stack">
        <section class="card"><div class="panel-title">Kỹ năng (30 ngày)</div>
          ${s.skills.length ? html`<table class="vocab-table">${s.skills.map((k) => {
            const pct = Math.round((k.correct / k.total) * 100);
            return html`<tr><td>${k.skill}</td><td class="num">${k.correct}/${k.total}</td>
              <td><span class="chip ${pct >= 80 ? 'ok' : pct >= 60 ? 'warn' : 'bad'}">${pct}%</span></td></tr>`;
          })}</table>` : html`<p class="muted small">Chưa có dữ liệu. Làm bài luyện tập trong mỗi bài học.</p>`}</section>
        <section class="card"><div class="panel-title">Thẻ & bài viết</div>
          <p class="small btn-inline">${icon('repeat', '', 14)}<span>${s.cards.total} thẻ · ${s.cards.learned} đã ôn · ${s.cards.mature} nhớ lâu (≥21 ngày) · ${s.cards.reviews_7d} lượt ôn/7 ngày</span></p>
          <p class="small btn-inline">${icon('pen', '', 14)}<span>${s.writings.count} bài viết${s.writings.recent_cefr.length ? ` · gần đây: ${s.writings.recent_cefr.join(', ')}` : ''}</span></p>
          ${s.writing_errors.length ? html`<p class="small">Lỗi viết hay gặp: ${s.writing_errors.map((x) => `${x.category} ×${x.n}`).join(' · ')}</p>` : ''}
          <p class="small">Trạng thái bài: ${Object.entries(s.states).map(([k, v]) => `${STATE_LABEL[k] || k} ${v}`).join(' · ') || '—'}</p>
        </section>
      </aside></div>`);
}

// -------------------------------------------------------------- settings
export async function settingsView(root) {
  const [boot, models, pcInit] = await Promise.all([
    refreshBoot(),
    api.get('/api/ai/models'),
    api.get('/api/precompile/status').catch(() => ({ cached_total: 0, units_total: 1387, by_book: {}, by_track: {} })),
  ]);
  const p = boot.profile;
  const cfg = models.config;
  const TRACK_NAME = {
    core: 'Giáo trình chính', grammar: 'Ngữ pháp', vocabulary: 'Từ vựng',
    idioms: 'Thành ngữ & Cụm ĐT', business: 'Công việc', junior: 'Thiếu nhi', guide: 'Giáo viên',
  };
  const pcTotal = pcInit.units_total || boot.units_total || 1387;
  const pcCached = pcInit.cached_total ?? boot.compiled_units ?? 0;
  const pcPct = pcTotal ? Math.round((pcCached / pcTotal) * 100) : 0;
  const opts = (sel) => {
    const list = models.models.length ? models.models : [{ name: sel, cloud: sel.includes('cloud') }];
    const has = list.some((m) => m.name === sel);
    const all = has || !sel ? list : [{ name: sel, cloud: false }, ...list];
    const group = (cloud) => all.filter((m) => !!m.cloud === cloud).map((m) =>
      html`<option value="${m.name}" ${m.name === sel ? 'selected' : ''}>${m.name}${m.params ? ` (${m.params})` : ''}</option>`);
    return html`<optgroup label="Cloud (qua Ollama, nhanh)">${group(true)}</optgroup><optgroup label="Chạy trên máy (offline)">${group(false)}</optgroup>`;
  };
  const voices = englishVoices();
  const theme = localStorage.getItem('theme') || 'auto';
  mount(root, html`<div class="page-head"><h1>Cài đặt</h1></div>
    <div class="two-col">
      <form class="card" id="profile"><div class="panel-title">Hồ sơ học tập</div>
        <label class="field"><span>Tên</span><input type="text" name="name" maxlength="40" value="${p.name || ''}"></label>
        <label class="field"><span>Trình độ</span><select name="level">${Object.entries(boot.levels).map(([k, v]) =>
          html`<option value="${k}" ${p.level === k ? 'selected' : ''}>${v}</option>`)}</select></label>
        <label class="field"><span>Mục tiêu</span><select name="goal">${Object.entries(boot.goals).map(([k, v]) =>
          html`<option value="${k}" ${p.goal === k ? 'selected' : ''}>${v}</option>`)}</select></label>
        <label class="field"><span>Phút mỗi ngày</span><input type="number" name="daily_minutes" min="5" max="180" value="${p.daily_minutes || 20}"></label>
        <div class="field"><span style="font-weight:600;display:block;margin-bottom:4px;font-size:14px">Tập trung</span><div class="row">${Object.entries(FOCUS).map(([k, v]) =>
          html`<label class="chip"><input type="checkbox" name="focus" value="${k}" ${(p.focus || []).includes(k) ? 'checked' : ''}> ${v}</label>`)}</div></div>
        <label class="field"><span>Công việc / bối cảnh</span><input type="text" name="job" maxlength="100" value="${p.job || ''}"></label>
        <label class="field"><span>Sở thích</span><input type="text" name="interests" maxlength="200" value="${p.interests || ''}"></label>
        <label class="field"><span>Ngôn ngữ giải thích</span><select name="explain_lang">
          ${[['vi', 'Tiếng Việt'], ['mix', 'Song ngữ'], ['en', 'English']].map(([k, v]) => html`<option value="${k}" ${p.explain_lang === k ? 'selected' : ''}>${v}</option>`)}</select></label>
        <label class="field"><span>Giọng audio ưu tiên</span><select name="preferred_accent">
          ${[['all', 'Tất cả (UK & US)'], ['uk', 'Anh-Anh (UK)'], ['us', 'Anh-Mỹ (US)']].map(([k, v]) => html`<option value="${k}" ${(p.preferred_accent || 'all') === k ? 'selected' : ''}>${v}</option>`)}</select></label>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn primary">Lưu hồ sơ</button>
          <a class="btn" href="#/diagnostic">${icon('sparkles', '', 15)}<span>Phỏng vấn AI &amp; Test lại trình độ</span></a>
        </div></form>
      <div class="stack">
        <form class="card" id="ai"><div class="panel-title">AI (Ollama hoặc OpenAI-compatible)</div>
          ${models.ok ? html`<div class="notice ok small">Đã kết nối ${cfg.base_url} · ${models.models.length} model.</div>`
            : html`<div class="notice bad small">Không kết nối được AI: ${models.error}<br>
              Mở Terminal và chạy <code>ollama serve</code>. Model cloud cần <code>ollama signin</code>. Bài học, sách và ôn tập vẫn dùng được khi không có AI.</div>`}
          <label class="field" style="margin-top:12px"><span>Nhà cung cấp</span><select name="provider">
            <option value="ollama" ${cfg.provider === 'ollama' ? 'selected' : ''}>Ollama (local + :cloud)</option>
            <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI-compatible (LM Studio, OpenRouter…)</option></select></label>
          <label class="field"><span>Địa chỉ</span><input type="url" name="base_url" value="${cfg.base_url}"></label>
          <label class="field"><span>Model cho Gia sư (chat)</span><select name="model_chat">${opts(cfg.model_chat)}</select></label>
          <label class="field"><span>Model tạo bài học & bài luyện</span><select name="model_content">${opts(cfg.model_content)}</select></label>
          <p class="small muted">Đã kiểm thử trên máy này: <b>gemma4:31b-cloud</b> nhanh (~2 giây) và chính xác nhất.
            <b>gemma4:e4b</b> chạy offline nhưng chậm (~1 phút/lần, CPU Intel) và giải thích kém chính xác hơn.</p>
          <label class="field"><span>API key (chỉ cho OpenAI-compatible)</span><input type="password" name="api_key" value="${cfg.api_key}" autocomplete="off"></label>
          <label class="field"><span>Độ sáng tạo (temperature): <span class="num">${cfg.temperature}</span></span>
            <input type="range" name="temperature" min="0" max="1" step="0.1" value="${cfg.temperature}"></label>
          <div class="row"><button class="btn primary">Lưu AI</button><button type="button" class="btn" data-act="test">Thử kết nối</button></div>
          <p class="small" id="test-out"></p></form>
        <section class="card"><div class="panel-title">Giọng đọc & giao diện</div>
          <label class="field"><span>Giọng đọc tiếng Anh</span><select id="voice"><option value="">Tự chọn (en-US)</option>
            ${voices.map((v) => html`<option value="${v.name}" ${localStorage.getItem('voice') === v.name ? 'selected' : ''}>${v.name} (${v.lang})</option>`)}</select></label>
          <label class="field"><span>Tốc độ đọc</span><select id="rate">${[0.75, 0.85, 0.95, 1.05].map((r) =>
            html`<option value="${r}" ${String(localStorage.getItem('rate') || 0.95) === String(r) ? 'selected' : ''}>${r}×</option>`)}</select></label>
          <div class="row"><button class="btn sm" data-act="say">${icon('volume', '', 14)} Nghe thử</button></div>
          <div class="field" style="margin-top:12px"><span style="font-weight:600;display:block;margin-bottom:4px;font-size:14px">Giao diện</span><div class="seg">
            ${[['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']].map(([k, v]) =>
              html`<button type="button" data-theme="${k}" aria-pressed="${String(theme === k)}">${v}</button>`)}</div></div>
          <div class="row" style="margin-top:12px">
            <label class="chip"><input type="checkbox" id="opt-sound" ${isSoundOn() ? 'checked' : ''}> Âm thanh phản hồi (WebAudio)</label>
            <label class="chip"><input type="checkbox" id="opt-juice" ${isJuiceOn() ? 'checked' : ''}> Chuyển động nhấn (Juice)</label>
          </div></section>
        <section class="card"><div class="panel-title">Thư mục sách, Audio & dữ liệu</div>
          <p class="small"><b>Thư mục sách PDF:</b> <code>${boot.books_dir}</code><br>
            <span class="chip ${boot.books_found === boot.books_total ? 'ok' : 'bad'}" style="margin-top:4px">${boot.books_found}/${boot.books_total} PDF sẵn sàng</span></p>
          <p class="small"><b>Thư mục Audio gốc:</b> <code>${boot.audio_dir}</code><br>
            <span class="chip ${boot.audio_files_found > 0 ? 'ok' : 'warn'}" style="margin-top:4px">${boot.audio_files_found.toLocaleString('vi-VN')} file audio (${boot.audio_books_ready || 0}/18 cuốn)</span>
            <button type="button" class="btn sm" data-act="rescan-all-audio" style="margin-left:6px">${icon('refresh', '', 13)} Quét lại audio</button></p>
          <p class="small"><b>Bài tương tác 1:1 đã cache:</b>
            <span class="chip ok" id="st-pc-chip" style="margin-left:4px">${pcCached.toLocaleString('vi-VN')}/${pcTotal.toLocaleString('vi-VN')} bài (${pcPct}%)</span></p>
          <div class="bar" style="margin:6px 0 10px"><i id="st-pc-bar" style="width:${pcPct}%"></i></div>
          <div class="pc-tracks" id="st-pc-tracks">${Object.entries(pcInit.by_track || {}).map(([tr, info]) =>
            html`<span class="chip ${info.cached === info.total && info.total > 0 ? 'ok' : ''}">${TRACK_NAME[tr] || tr}: ${info.cached}/${info.total}</span>`)}</div>
          <div class="card sunk" style="padding:12px;margin:10px 0">
            <div class="panel-title" style="margin-bottom:8px">Biên dịch tương tác 1:1 (Tất cả / Một phần)</div>
            <label class="field" style="margin-bottom:8px"><span>Phạm vi</span>
              <select id="pc-mode">
                <option value="roadmap15">Một phần: 15 bài đầu lộ trình</option>
                <option value="roadmap30">Một phần: 30 bài đầu lộ trình</option>
                <option value="track">Một phần: Theo nhóm sách (track)</option>
                <option value="book">Một phần: Theo 1 cuốn sách cụ thể</option>
                <option value="all">Tất cả: Toàn bộ 21 cuốn (${pcTotal.toLocaleString('vi-VN')} bài)</option>
              </select></label>
            <label class="field hidden" id="pc-track-wrap" style="margin-bottom:8px"><span>Nhóm sách</span>
              <select id="pc-track">${Object.entries(TRACK_NAME).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select></label>
            <label class="field hidden" id="pc-book-wrap" style="margin-bottom:8px"><span>Cuốn sách</span>
              <select id="pc-book">${boot.books.map((bk) => {
                const info = (pcInit.by_book || {})[bk.id] || { cached: 0, total: bk.units };
                return html`<option value="${bk.id}">${bk.title} (${info.cached}/${info.total})</option>`;
              })}</select></label>
            <div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:10px">
              <label class="chip"><input type="checkbox" id="pc-pairs" checked> Gồm sách song hành (Practice)</label>
              <label class="chip"><input type="checkbox" id="pc-refresh"> Biên dịch lại bài đã có</label>
              <label class="chip"><input type="checkbox" id="pc-offline"> Chế độ offline</label>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button type="button" class="btn primary sm" data-act="pc-run">${icon('sparkles', '', 13)}<span>Bắt đầu biên dịch</span></button>
              <button type="button" class="btn sm hidden" data-act="pc-stop">${icon('stop', '', 13)}<span>Dừng</span></button>
            </div>
            <div id="st-pc-live" class="small muted" style="margin-top:6px"></div>
          </div>
          <p class="small muted">Tiến độ, thẻ, bài viết và lịch sử chat nằm trong <code>data/learner.db</code> trên máy này. Không gửi đi đâu ngoài model AI bạn chọn.</p>
          <div class="row"><a class="btn" href="/api/export" download>${icon('download', '', 15)} Sao lưu (.db)</a>
            <label class="btn">${icon('upload', '', 15)} Khôi phục<input type="file" id="import" accept=".db" class="sr-only"></label></div></section>
      </div></div>`);
  root.querySelector('#profile').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = Object.fromEntries(f);
    body.focus = f.getAll('focus');
    body.daily_minutes = Number(body.daily_minutes);
    await api.put('/api/profile', body);
    if (body.preferred_accent) localStorage.setItem('audio_accent', body.preferred_accent);
    await refreshBoot();
    toast('Đã lưu hồ sơ. Lộ trình đã cập nhật.');
  });
  const aiForm = root.querySelector('#ai');
  aiForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(aiForm));
    body.temperature = Number(body.temperature);
    try {
      await api.put('/api/ai/config', body);
      toast('Đã lưu cài đặt AI');
      checkAI();
      settingsView(root);
    } catch (err) { toast(err.message, 4000); }
  });
  aiForm.querySelector('[name=temperature]').addEventListener('input', (e) => {
    e.target.closest('label').querySelector('.num').textContent = e.target.value;
  });
  on(root, '[data-act="test"]', 'click', async (e, b) => {
    const out = root.querySelector('#test-out');
    try {
      const r = await withBusy(b, 'Đang gọi…', () => api.post('/api/ai/test', { model: aiForm.model_chat.value }));
      mount(out, html`${icon('checkCircle', '', 14)} <b>${r.model}</b> trả lời sau ${r.stats.seconds ?? '?'} giây: “${r.reply}”`);
    } catch (err) { mount(out, html`${icon('xCircle', '', 14)} ${errText(err)}`); }
  });
  root.querySelector('#voice').addEventListener('change', (e) => localStorage.setItem('voice', e.target.value));
  root.querySelector('#rate').addEventListener('change', (e) => localStorage.setItem('rate', e.target.value));
  on(root, '[data-act="say"]', 'click', () => speak('Hello! Nice to meet you. My name is Coach.'));
  on(root, '[data-act="rescan-all-audio"]', 'click', async (e, b) => {
    try {
      const st = await withBusy(b, 'Đang quét…', () => api.post('/api/audio/rescan'));
      await refreshBoot();
      toast(`Đã quét lại: ${st.audio_files_found.toLocaleString('vi-VN')} file audio (${st.audio_books_ready}/18 cuốn).`);
      settingsView(root);
    } catch (err) { toast(errText(err), 4000); }
  });
  const pcModeEl = root.querySelector('#pc-mode');
  const pcTrackWrap = root.querySelector('#pc-track-wrap');
  const pcBookWrap = root.querySelector('#pc-book-wrap');
  const pcRunBtn = root.querySelector('[data-act="pc-run"]');
  const pcStopBtn = root.querySelector('[data-act="pc-stop"]');
  const pcLive = root.querySelector('#st-pc-live');
  const pcChip = root.querySelector('#st-pc-chip');
  const pcBar = root.querySelector('#st-pc-bar');
  const pcTracksEl = root.querySelector('#st-pc-tracks');
  let pcTimer = null;

  const syncPcMode = () => {
    const mode = pcModeEl.value;
    pcTrackWrap.classList.toggle('hidden', mode !== 'track');
    pcBookWrap.classList.toggle('hidden', mode !== 'book');
  };
  pcModeEl.addEventListener('change', syncPcMode);
  syncPcMode();

  const renderPcStatus = (st) => {
    const tot = st.units_total || pcTotal;
    const c = st.cached_total ?? 0;
    const pct = tot ? Math.round((c / tot) * 100) : 0;
    if (pcChip) pcChip.textContent = `${c.toLocaleString('vi-VN')}/${tot.toLocaleString('vi-VN')} bài (${pct}%)`;
    if (pcBar) pcBar.style.width = `${pct}%`;
    if (pcTracksEl && st.by_track) {
      mount(pcTracksEl, html`${Object.entries(st.by_track).map(([tr, info]) =>
        html`<span class="chip ${info.cached === info.total && info.total > 0 ? 'ok' : ''}">${TRACK_NAME[tr] || tr}: ${info.cached}/${info.total}</span>`)}`);
    }
    const running = !!st.running;
    pcRunBtn.classList.toggle('hidden', running);
    pcStopBtn.classList.toggle('hidden', !running);
    if (running) {
      const eta = fmtEta(st.eta_seconds);
      pcLive.textContent = `${st.scope_label ? `${st.scope_label} · ` : ''}Đang biên dịch ${st.current_unit_id || ''} · xong ${(st.done || 0) + (st.cached_skipped || 0)}, lỗi ${st.failed || 0}, chờ ${st.queue_len || 0}${eta ? ` · còn ${eta}` : ''}`;
    } else {
      pcLive.textContent = st.last_error ? `Ghi chú gần nhất: ${st.last_error}` : '';
    }
  };
  const stopPcTimer = () => { if (pcTimer) { clearInterval(pcTimer); pcTimer = null; } };
  const pollPc = async () => {
    if (!root.isConnected) { stopPcTimer(); return; }
    try {
      const st = await api.get('/api/precompile/status');
      renderPcStatus(st);
      if (!st.running) stopPcTimer();
    } catch { stopPcTimer(); }
  };
  const ensurePcTimer = () => { if (!pcTimer && root.isConnected) pcTimer = setInterval(pollPc, 2200); };
  renderPcStatus(pcInit);
  if (pcInit.running) ensurePcTimer();

  on(root, '[data-act="pc-run"]', 'click', async (e, b) => {
    const mode = pcModeEl.value;
    const body = {
      include_pairs: root.querySelector('#pc-pairs').checked,
      refresh: root.querySelector('#pc-refresh').checked,
      offline: root.querySelector('#pc-offline').checked,
    };
    if (mode === 'roadmap15') { body.scope = 'roadmap'; body.limit = 15; }
    else if (mode === 'roadmap30') { body.scope = 'roadmap'; body.limit = 30; }
    else if (mode === 'track') { body.scope = 'track'; body.track = root.querySelector('#pc-track').value; body.limit = 0; }
    else if (mode === 'book') { body.scope = 'book'; body.book_id = root.querySelector('#pc-book').value; body.limit = 0; }
    else { body.scope = 'all'; body.limit = 0; body.include_pairs = false; }
    try {
      const st = await withBusy(b, 'Đang xếp hàng…', () => api.post('/api/precompile', body));
      renderPcStatus(st);
      if (st.running) {
        ensurePcTimer();
        toast(`Đã xếp hàng ${st.enqueued} bài (${st.scope_label || ''}).`);
      } else {
        toast('Các bài trong phạm vi này đã được biên dịch sẵn.');
      }
    } catch (err) { toast(errText(err), 4000); }
  });
  on(root, '[data-act="pc-stop"]', 'click', async (e, b) => {
    try {
      const st = await withBusy(b, 'Đang dừng…', () => api.post('/api/precompile/stop'));
      stopPcTimer();
      renderPcStatus(st);
      toast('Đã dừng hàng đợi biên dịch nền.');
    } catch (err) { toast(errText(err), 4000); }
  });
  on(root, '[data-theme]', 'click', (e, b) => {
    localStorage.setItem('theme', b.dataset.theme);
    applyTheme(b.dataset.theme);
    root.querySelectorAll('[data-theme]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  root.querySelector('#opt-sound').addEventListener('change', (e) => {
    setSoundOn(e.target.checked);
    const navBtn = document.getElementById('sound-btn');
    if (navBtn) {
      mount(navBtn, html`${icon(e.target.checked ? 'volume' : 'volumeOff', '', 15)}<span>${e.target.checked ? 'Bật' : 'Tắt'}</span>`);
      navBtn.setAttribute('aria-pressed', String(e.target.checked));
    }
  });
  root.querySelector('#opt-juice').addEventListener('change', (e) => setJuiceOn(e.target.checked));
  root.querySelector('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = await fetch('/api/import', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
    const d = await res.json();
    toast(res.ok ? `Đã khôi phục. Bản cũ lưu tại backups/${d.backup}` : d.error, 5000);
    if (res.ok) { await refreshBoot(); location.hash = '#/today'; }
  });
}
