// Unit view: book pages (stage) + coach panel (5-beat Khan SVG arc, offline fallback, 3-tier hints, Undo/Reset, audio).
import {
  api, html, mount, on, toast, dot, trackStyle, STATE_LABEL, errText, withBusy, speak, unitLabel, masteryArcSvg,
} from './core.js';
import { playCue, triggerJuice } from './feedback.js';
import { setDue } from './app.js';

const DIFF = [['easy', 'Dễ'], ['normal', 'Vừa'], ['hard', 'Khó']];
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const norm = (s) => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
const words = (s) => norm(s).match(/[\w']+/g) || [];
const fillGap = (q) => (q.type === 'order' ? q.answer : q.prompt.replace(/_{2,}/, q.answer));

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
  let difficulty = 'normal';
  let quiz = null; // {questions, idx, results[], mode, started, tries, hints, given, checked, bank, answer, undoStack, offline}

  const tabs = [{ id: 'main', label: b.kind === 'practice' ? 'Trang bài tập' : 'Trang sách', book: u.book_id, s: u.start_page, e: u.end_page }];
  if (d.pair) {
    const isPractice = /practice/i.test(d.pair.book_title);
    tabs.push({ id: 'pair', label: isPractice ? 'Bài tập tương ứng' : 'Giáo trình tương ứng', book: d.pair.book_id, s: d.pair.start_page, e: d.pair.end_page });
  }
  if (d.answers) {
    const end = Math.min(d.answers.end, d.answers.start + 3);
    tabs.push({ id: 'ans', label: 'Đáp án', book: d.answers.book_id, s: d.answers.start, e: end, section: d.answers.section });
  }
  let tab = tabs[0];
  let zoom = false;

  mount(root, html`
    <p class="small"><a href="#/book/${b.id}">← ${b.title}</a></p>
    <div class="page-head spread" style="${trackStyle(b.track)}">
      <div><div class="row"><span class="chip track">${b.cefr}</span><span class="chip">${b.title_vi}</span></div>
        <h1 style="margin-top:8px">${unitLabel(u)}</h1>
        <div class="row small">${[['New language', u.new_language], ['Vocabulary', u.vocabulary], ['New skill', u.new_skill]]
          .filter((x) => x[1]).map(([k, v]) => html`<span class="chip"><b>${k}:</b>&nbsp;${v}</span>`)}</div></div>
      <div class="row"><span id="state-pill" class="chip">${dot(state)} ${STATE_LABEL[state]}</span>
        ${d.prev ? html`<a class="btn sm" href="#/unit/${d.prev}" aria-label="Bài trước" title="Phím [">←</a>` : ''}
        ${d.next ? html`<a class="btn sm" href="#/unit/${d.next}" title="Phím ]">Bài sau →</a>` : ''}</div>
    </div>
    <div class="unit-layout">
      <section class="book-stage">
        <div class="spread" style="margin-bottom:8px">
          <div class="seg" role="tablist">${tabs.map((t) => html`<button role="tab" data-tab="${t.id}" aria-selected="${String(t === tab)}">${t.label}</button>`)}</div>
          <div class="row"><button class="btn sm" data-act="zoom">🔍 Phóng to</button>
            ${d.audio_url ? html`<a class="btn sm" href="${d.audio_url}" target="_blank" rel="noopener noreferrer" title="Audio chính thức của sách (cần đăng ký tài khoản DK)">🎧 Audio sách</a>` : ''}</div>
        </div>
        <div class="pages" id="pages"></div>
      </section>
      <aside class="coach-panel">
        <section class="card" id="path"></section>
        <section class="card" id="brief"></section>
        <section class="card" id="quiz"></section>
        <section class="card">
          <div class="panel-title">Luyện thêm</div>
          <div class="list">
            <a class="item" href="#/tutor?unit=${u.id}">💬 <span class="grow">Hỏi gia sư về bài này</span></a>
            <a class="item" href="#/tutor?unit=${u.id}&mode=roleplay">🗣️ <span class="grow">Hội thoại nhập vai theo bài</span></a>
            <a class="item" href="#/writing?unit=${u.id}">✍️ <span class="grow">Viết câu với cấu trúc của bài</span></a>
            ${d.grammar.filter(Boolean).map((g) => html`<a class="item" href="#/unit/${g.id}">📘 <span class="grow">Ngữ pháp sâu hơn: ${g.title}</span><span class="muted small">${g.book_title}</span></a>`)}
          </div></section>
      </aside>
    </div>`);

  const pagesEl = root.querySelector('#pages');
  const renderPages = () => {
    const nums = range(tab.s, tab.e);
    mount(pagesEl, html`${tab.section ? html`<p class="notice small">Chưa xác định được trang đáp án riêng của bài này — đây là phần đầu mục Answers. Tìm số bài <b>${u.num ?? ''}</b>.</p>` : ''}
      ${nums.map((n, i) => html`<img loading="${i ? 'lazy' : 'eager'}" fetchpriority="${i ? 'auto' : 'high'}" decoding="async" src="/api/page/${tab.book}/${n}.jpg?w=${zoom ? 1600 : 1000}" alt="Trang ${n}" width="1000" height="1190">`)}`);
    pagesEl.classList.toggle('zoom', zoom);
    pagesEl.scrollTop = 0;
  };
  on(root, '[data-tab]', 'click', (e, btn) => {
    tab = tabs.find((t) => t.id === btn.dataset.tab);
    root.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === btn)));
    playCue('click');
    renderPages();
  });
  on(root, '[data-act="zoom"]', 'click', (e, btn) => {
    zoom = !zoom;
    btn.textContent = zoom ? '🔍 Thu nhỏ' : '🔍 Phóng to';
    renderPages();
  });
  renderPages();

  // ---------------- learning path (Khan 5-beat arc SVG + checklist)
  const pathEl = root.querySelector('#path');
  const renderPath = () => {
    const rank = ['not_started', 'attempted', 'familiar', 'proficient', 'mastered'].indexOf(state);
    const step = (done, label, hint) => html`<div class="item"><span aria-hidden="true">${done ? '✅' : '⬜'}</span>
      <div class="grow"><div class="${done ? '' : 'title'}">${label}</div><div class="muted small">${hint}</div></div></div>`;
    mount(pathEl, html`<div class="panel-title">Chu trình 5 nhịp Khan</div>
      ${masteryArcSvg(state, !!brief)}
      <div class="list" style="margin-top:6px">
      ${step(true, '1. Trực giác & Trang sách', 'Xem trang gốc, đọc to các câu ví dụ.')}
      ${step(!!brief, '2. Tóm tắt & Ví dụ mẫu', 'Rút ý chính, mẫu câu và từ mới (hoạt động cả khi offline).')}
      ${step(rank >= 2, '3. Điền bước then chốt', 'Tự hoàn thành câu hỏi dùng gợi ý Socratic 3 tầng → Quen.')}
      ${step(rank >= 3, '4. Luyện tập có hướng dẫn', 'Đạt ≥80% không cần gợi ý → Thành thạo.')}
      ${step(rank >= 4, '5. Thử thách tổng hợp → Làm chủ', 'Trộn bài này với bài cũ, đạt ≥80% → Làm chủ.')}</div>`);
    mount(root.querySelector('#state-pill'), html`${dot(state)} ${STATE_LABEL[state]}`);
  };

  // ---------------- brief
  const briefEl = root.querySelector('#brief');
  const renderBrief = () => {
    if (!brief) {
      mount(briefEl, html`<div class="panel-title">Tóm tắt bài học</div>
        <p class="muted small">Coach đọc ${u.end_page - u.start_page + 1} trang sách của bài và tóm tắt bằng tiếng Việt (tự dùng bản offline trích từ sách gốc nếu Ollama chưa bật).</p>
        <button class="btn primary" data-act="brief">✨ Tạo tóm tắt</button>`);
      return;
    }
    mount(briefEl, html`<div class="spread" style="margin-bottom:8px">
        <div class="panel-title" style="margin:0">Tóm tắt bài học</div>
        ${briefOffline ? html`<span class="chip warn">Chế độ offline (từ sách gốc)</span>` : ''}
      </div>
      <p>${brief.summary}</p>
      ${brief.key_points.map((k) => html`<div class="kp"><div>${k.point}</div>
        ${k.pattern ? html`<div class="pattern">${k.pattern}</div>` : ''}
        ${k.examples.map((ex) => html`<div class="small">• ${ex} <button class="say" data-say="${ex}" aria-label="Nghe">🔊</button></div>`)}</div>`)}
      ${brief.vocabulary.length ? html`<h2 class="sub" style="margin-top:12px">Từ vựng</h2>
        <table class="vocab-table">${brief.vocabulary.map((v) => html`<tr>
          <td><b>${v.word}</b> <button class="say" data-say="${v.word}" aria-label="Nghe ${v.word}">🔊</button><div class="ipa">${v.ipa} ${v.pos ? `· ${v.pos}` : ''}</div></td>
          <td>${v.meaning}<div class="muted small">${v.example}</div></td></tr>`)}</table>
        <button class="btn sm" data-act="cards" style="margin-top:8px">＋ Thêm ${brief.vocabulary.length} từ vào thẻ ôn</button>` : ''}
      ${brief.common_mistakes.length ? html`<h2 class="sub" style="margin-top:14px">Lỗi hay gặp</h2>${brief.common_mistakes.map((m) => html`
        <div class="mistake small"><span>✗ <s>${m.wrong}</s></span>${m.right ? html`<span>✓ <b>${m.right}</b></span>` : ''}<span class="muted">${m.why}</span></div>`)}` : ''}
      ${brief.personal_tip ? html`<div class="notice ok small" style="margin-top:12px">💡 ${brief.personal_tip}</div>` : ''}
      <div class="spread small muted" style="margin-top:10px"><span>${briefModel || ''}</span>
        <button class="btn ghost sm" data-act="brief-refresh">${briefOffline ? '↻ Nâng cấp bằng AI' : '↻ Tạo lại'}</button></div>`);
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

  // ---------------- quiz (3-tier Socratic hints + Undo/Reset + WebAudio/Juice)
  const quizEl = root.querySelector('#quiz');
  const renderQuizIdle = (result) => {
    const canMaster = ['proficient', 'mastered'].includes(state);
    mount(quizEl, html`<div class="panel-title">Luyện tập</div>
      ${result || html`<p class="muted small">Câu hỏi trích từ trang sách gốc, có <b>3 tầng gợi ý Socratic</b> và hoàn tác. Hoạt động 100% cả khi Ollama offline.</p>`}
      <div class="row" style="margin:10px 0"><span class="small muted">Độ khó</span>
        <div class="seg">${DIFF.map(([k, v]) => html`<button data-diff="${k}" aria-pressed="${String(difficulty === k)}">${v}</button>`)}</div></div>
      <div class="row"><button class="btn primary" data-quiz="practice">🎯 Tạo bài luyện (6 câu)</button>
        ${d.quiz_cached ? html`<button class="btn" data-quiz="reuse">↺ Làm lại bộ đã lưu</button>` : ''}</div>
      ${canMaster ? html`<div style="margin-top:10px"><button class="btn" data-quiz="mastery">🏆 Thử thách tổng hợp (8 câu, trộn bài cũ)</button></div>` : ''}`);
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
      ${!quiz.checked && quiz.undoStack.length ? html`<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="undo">↶ Hoàn tác (Ctrl+Z)</button></div>` : ''}`;
    } else if (q.type === 'cloze') {
      input = html`<input type="text" id="cloze" autocomplete="off" spellcheck="false" placeholder="Gõ từ còn thiếu…" value="${quiz.given}" ${quiz.checked ? 'disabled' : ''} aria-label="Câu trả lời">`;
    } else {
      input = html`<div class="tiles answer" aria-label="Câu của bạn">${quiz.answer.map((t, i) => html`<button class="tile" data-untile="${i}" ${quiz.checked ? 'disabled' : ''}>${t.w}</button>`)}</div>
        <div class="tiles" style="margin-top:8px" aria-label="Các từ">${quiz.bank.map((t, i) => html`<button class="tile" data-tile="${i}" ${quiz.checked ? 'disabled' : ''}>${t.w}</button>`)}</div>
        ${quiz.checked ? '' : html`<div class="row" style="margin-top:6px">
          <button class="btn ghost sm" data-act="undo" ${quiz.answer.length ? '' : 'disabled'}>↶ Hoàn tác (Ctrl+Z)</button>
          <button class="btn ghost sm" data-act="reset-order" ${quiz.answer.length ? '' : 'disabled'}>↺ Xếp lại (R)</button></div>`}`;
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
          <button class="say small" data-say="${fillGap(q)}">🔊 Nghe câu đúng</button>
          ${quiz.ok ? '' : html`<a class="small" href="#/tutor?unit=${u.id}&q=${encodeURIComponent(`Giải thích giúp mình câu này: "${q.prompt}" — mình trả lời "${quiz.given}", đáp án là "${q.answer}".`)}">💬 Hỏi gia sư vì sao</a>`}
        </div>
        <div class="row" style="margin-top:12px"><button class="btn primary" data-act="next">${quiz.idx + 1 < n ? 'Câu tiếp →' : 'Xem kết quả'} <span class="small">(Enter)</span></button></div>`
      : html`<div class="row" style="margin-top:14px">
          <button class="btn primary" data-act="check">Kiểm tra <span class="small">(Enter)</span></button>
          ${quiz.hints < q.hints.length ? html`<button class="btn" data-act="hint">💡 Gợi ý ${quiz.hints + 1}/${q.hints.length} <span class="small">(H)</span></button>`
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
        ${r.gaps.length ? html`<div class="notice" style="margin-top:10px"><b>🩹 Vá lỗ hổng:</b> bạn sai “${r.gaps[0].skill}” nhiều lần gần đây.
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
  const onKey = (e) => {
    if (!root.isConnected) { removeEventListener('keydown', onKey); return; }
    const typing = e.target.matches('input, textarea, select');
    if (!quiz) {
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
}
