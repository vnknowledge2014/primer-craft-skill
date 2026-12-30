// Diagnostic onboarding: AI /grill-me interview + adaptive CAT placement + real DK audio listening + contextual writing/speaking + Roadmap v2 preview.
import {
  api, html, mount, on, toast, errText, withBusy, speak, canListen, listen,
  trackStyle, PHASE_LABEL, unitLabel, skillProfileSvg,
} from './core.js';
import { playCue } from './feedback.js';
import { icon, spotIllustration } from './icons.js';
import { state, refreshBoot } from './app.js';

const ACCENT_LABEL = { all: 'Anh-Anh & Anh-Mỹ', uk: 'Anh-Anh (UK)', us: 'Anh-Mỹ (US)' };

export async function diagnosticView(root) {
  const boot = state.boot;
  const prof = boot.profile || {};
  let stage = 'start'; // start | interview | cat | listening | writing | speaking | report
  let name = prof.name || '';
  let explainLang = prof.explain_lang || 'vi';
  let history = []; // {role, content}
  let currentTurn = null;
  let interviewMode = '';
  let extracted = null;
  let interviewSummary = '';

  let placement = null;
  let catCurrent = null;
  let catAnswers = [];
  let catTotal = 8;
  let lastCatGraded = null;

  let listenIdx = 0;
  let listenAnswers = [];
  let slowMode = false;

  let writingText = '';
  let speakingText = '';
  let reportData = null;
  let overrideLevel = '';

  const renderStepper = (activeIdx) => {
    const labels = ['Bắt đầu', 'Phỏng vấn AI', 'Test thích ứng', 'Nghe DK', 'Viết & Nói', 'Lộ trình'];
    return html`<div class="diag-steps" role="list" aria-label="Tiến trình đánh giá">${labels.map((lbl, i) =>
      html`<div class="diag-step ${i < activeIdx ? 'done' : i === activeIdx ? 'cur' : ''}" role="listitem"><span class="num">${i + 1}</span><span>${lbl}</span></div>`)}</div>`;
  };

  function render() {
    let content;
    if (stage === 'start') {
      content = html`${renderStepper(0)}
        <div style="margin:12px 0 8px">${spotIllustration('welcome')}</div>
        <h1>Phỏng vấn AI &amp; Đánh giá trình độ</h1>
        <p>Thay vì chỉ làm bài ngữ pháp cố định, Coach sẽ hỏi nhanh <b>4 câu về mục tiêu thực tế</b>, đo năng lực thích ứng từ A1–B2 kết hợp <b>audio gốc DK</b> và viết ngắn, rồi dựng lộ trình vá đúng lỗ hổng của bạn.</p>
        <label class="field"><span>Mình nên gọi bạn là gì? (không bắt buộc)</span>
          <input type="text" id="dg-name" maxlength="40" value="${name}" placeholder="Ví dụ: Minh" autocomplete="nickname"></label>
        <div class="field"><span style="font-weight:600;display:block;margin-bottom:4px;font-size:14px">Ngôn ngữ giải thích</span>
          <div class="seg" role="group">
            <button type="button" data-lang="vi" aria-pressed="${String(explainLang === 'vi')}">Tiếng Việt</button>
            <button type="button" data-lang="mix" aria-pressed="${String(explainLang === 'mix')}">Song ngữ</button>
            <button type="button" data-lang="en" aria-pressed="${String(explainLang === 'en')}">English</button>
          </div></div>
        <div class="row" style="margin-top:18px;flex-wrap:wrap;gap:10px">
          <button type="button" class="btn primary" data-act="start-interview">${icon('sparkles', '', 16)}<span>Bắt đầu AI phỏng vấn &amp; Test trình độ (~5 phút)</span></button>
          <a class="btn ghost" href="#/welcome?quick=1">Thiết lập nhanh thủ công (30 giây)</a>
        </div>`;
    } else if (stage === 'interview') {
      const done = !!(currentTurn && currentTurn.done);
      const userCount = history.filter((m) => m.role === 'user').length;
      content = html`${renderStepper(1)}
        <div class="spread" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <h2 style="margin:0">Phỏng vấn cá nhân hóa</h2>
          <span class="chip ${interviewMode === 'ai' ? 'ok' : ''}">${interviewMode === 'ai' ? 'AI · live' : 'Chế độ offline'} · lượt ${Math.min(userCount + (done ? 0 : 1), 4)}/4</span>
        </div>
        <div class="interview-log">
          ${history.map((m) => html`<div class="msg ${m.role === 'user' ? 'user' : 'assistant'} small">${m.content}</div>`)}
        </div>
        ${done ? html`<div class="notice ok" style="margin-top:12px">
            <p style="margin:0 0 8px"><b>Coach đã nắm rõ bối cảnh:</b> ${interviewSummary || 'Sẵn sàng kiểm tra trình độ đa kỹ năng.'}</p>
            <div class="row" style="flex-wrap:wrap;gap:6px">
              <span class="chip">${boot.goals[extracted?.goal] || extracted?.goal || 'general'}</span>
              <span class="chip">Giọng: ${ACCENT_LABEL[extracted?.preferred_accent] || 'Anh-Anh & Anh-Mỹ'}</span>
              <span class="chip">${extracted?.daily_minutes || 20} phút/ngày</span>
              ${(extracted?.target_topics || []).map((t) => html`<span class="chip">${t}</span>`)}
            </div>
          </div>
          <div class="spread" style="margin-top:16px">
            <button type="button" class="btn ghost" data-act="restart-interview">Phỏng vấn lại</button>
            <button type="button" class="btn primary" data-act="start-placement"><span>Làm bài test thích ứng</span>${icon('arrowRight', '', 15)}</button>
          </div>`
          : html`<div class="interview-card" style="margin-top:12px">
              <div class="chip-picks">${(currentTurn?.choices || []).map((c) =>
                html`<button type="button" class="opt-chip" data-choice="${c}">${c}</button>`)}</div>
              <form id="iv-form" class="composer" style="border-top:0;padding-top:10px">
                <input type="text" id="iv-input" maxlength="320" placeholder="${currentTurn?.placeholder || 'Hoặc tự nhập câu trả lời của bạn...'}" aria-label="Câu trả lời phỏng vấn">
                <button type="submit" class="btn primary" id="iv-send">${icon('send', '', 15)}<span>Gửi</span></button>
              </form>
              <div class="spread" style="margin-top:10px">
                <button type="button" class="btn ghost sm" data-act="back-start">${icon('arrowLeft', '', 14)} Quay lại</button>
                ${userCount >= 2 ? html`<button type="button" class="btn sm" data-act="finish-interview-early">Chuyển thẳng sang bài test →</button>` : html`<span class="small muted">Mỗi lượt 1 câu ngắn</span>`}
              </div>
            </div>`}`;
    } else if (stage === 'cat' && catCurrent) {
      const pct = Math.round((catAnswers.length / catTotal) * 100);
      content = html`${renderStepper(2)}
        <div class="spread" style="margin-bottom:8px">
          <h2 style="margin:0">Ngữ pháp &amp; Từ vựng thích ứng</h2>
          <span class="chip">Câu ${catAnswers.length + 1}/${catTotal} · Mức ${String(catCurrent.cefr).toUpperCase()}</span>
        </div>
        <div class="bar" style="margin-bottom:14px"><i style="width:${pct}%"></i></div>
        <p class="small muted" style="margin-bottom:6px">${catCurrent.dim === 'vocab' ? 'Từ vựng' : 'Ngữ pháp'} · chủ điểm: <b>${catCurrent.skill}</b></p>
        <p class="quiz-q">${catCurrent.prompt}</p>
        <div class="opts">${catCurrent.options.map((opt, idx) =>
          html`<button type="button" class="opt" data-cat-idx="${idx}">${opt}</button>`)}</div>
        ${lastCatGraded ? html`<p class="small muted" style="margin-top:12px">Câu trước: ${lastCatGraded.correct ? '✓ Chính xác — nâng độ khó.' : '✗ Chưa đúng — điều chỉnh về câu phù hợp hơn.'}</p>`
          : html`<p class="small muted" style="margin-top:12px">Câu hỏi tự tăng/giảm độ khó từ A1 tới B2 dựa theo từng câu trả lời của bạn.</p>`}`;
    } else if (stage === 'listening' && placement) {
      const items = placement.listening || [];
      const cur = items[listenIdx];
      content = html`${renderStepper(3)}
        <div class="spread" style="margin-bottom:8px">
          <h2 style="margin:0">Kiểm tra Nghe (Audio gốc DK)</h2>
          <span class="chip">Clip ${listenIdx + 1}/${items.length} · Mức ${String(cur.cefr).toUpperCase()}</span>
        </div>
        <div class="bar" style="margin-bottom:14px"><i style="width:${Math.round((listenIdx / items.length) * 100)}%"></i></div>
        <div class="listen-card">
          ${cur.audio_url
            ? html`<audio id="dg-audio" controls preload="none" src="${cur.audio_url}"></audio>
                <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
                  <button type="button" class="btn sm primary" data-act="dg-play">${icon('play', '', 14)}<span>Nghe clip</span></button>
                  <button type="button" class="btn sm" data-act="dg-slow" aria-pressed="${String(slowMode)}">${slowMode ? 'Tốc độ: 0.85×' : 'Tốc độ: 1.0×'}</button>
                </div>`
            : html`<div class="row" style="gap:8px"><button type="button" class="btn sm primary" data-act="dg-tts">${icon('volume', '', 14)}<span>Nghe câu đọc máy</span></button>
                <span class="small muted">Không tìm thấy file audio local — dùng giọng trình duyệt.</span></div>`}
        </div>
        <p class="quiz-q" style="margin-top:14px">${cur.prompt}</p>
        <div class="opts">${cur.options.map((opt, idx) =>
          html`<button type="button" class="opt" data-ls-idx="${idx}">${opt}</button>`)}</div>
        <div class="spread" style="margin-top:12px">
          <span class="small muted">Có thể nghe lại nhiều lần trước khi chọn.</span>
          <button type="button" class="btn ghost sm" data-act="skip-listening">Bỏ qua phần Nghe</button>
        </div>`;
    } else if (stage === 'writing') {
      const words = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;
      content = html`${renderStepper(4)}
        <div class="spread" style="margin-bottom:8px">
          <h2 style="margin:0">Viết ngắn theo mục tiêu</h2>
          <span class="chip">${words} từ</span>
        </div>
        <p class="kp">${placement?.writing_prompt || 'Viết 3–4 câu về bản thân và mục tiêu học tiếng Anh.'}</p>
        <textarea id="dg-writing" rows="5" maxlength="1500" placeholder="Ví dụ: I work as a software developer in Hanoi. Every day I join standup meetings..." aria-label="Bài viết chẩn đoán">${writingText}</textarea>
        <div class="spread" style="margin-top:14px;flex-wrap:wrap;gap:8px">
          <button type="button" class="btn ghost" data-act="skip-writing">Bỏ qua phần Viết</button>
          <button type="button" class="btn primary" data-act="next-speaking"><span>Tiếp tục</span>${icon('arrowRight', '', 15)}</button>
        </div>`;
    } else if (stage === 'speaking') {
      content = html`${renderStepper(4)}
        <div class="spread" style="margin-bottom:8px">
          <h2 style="margin:0">Kiểm tra Nói ngắn (tùy chọn)</h2>
          <span class="chip">Tùy chọn</span>
        </div>
        <p class="kp">${placement?.speaking_prompt || 'Nói 2–3 câu tự giới thiệu bản thân và sở thích.'}</p>
        ${canListen()
          ? html`<div class="row" style="margin-bottom:10px;gap:8px">
              <button type="button" class="btn sm" id="dg-mic" data-act="dg-mic">${icon('mic', '', 15)}<span>Bắt đầu nói</span></button>
              <span class="small muted">Nhận giọng bằng dịch vụ trình duyệt — bạn có thể sửa lại văn bản bên dưới.</span>
            </div>`
          : html`<p class="small muted">Trình duyệt này không hỗ trợ micro tự động; bạn có thể gõ nhanh câu định nói hoặc bỏ qua.</p>`}
        <textarea id="dg-speaking" rows="4" maxlength="1000" placeholder="Bản ghi lời nói sẽ hiện ở đây (hoặc tự gõ / bỏ qua)..." aria-label="Lời nói chẩn đoán">${speakingText}</textarea>
        <div class="spread" style="margin-top:14px;flex-wrap:wrap;gap:8px">
          <button type="button" class="btn ghost" data-act="submit-diag">Bỏ qua &amp; Xem kết quả</button>
          <button type="button" class="btn primary" data-act="submit-diag">${icon('checkCircle', '', 15)}<span>Hoàn tất &amp; Tạo lộ trình cá nhân</span></button>
        </div>`;
    } else if (stage === 'report' && reportData) {
      const diag = reportData.diagnostic;
      const preview = reportData.roadmap_preview || [];
      content = html`${renderStepper(5)}
        <div class="spread" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div>
            <h1 style="margin:0">Hồ sơ năng lực &amp; Lộ trình của bạn</h1>
            <p class="muted small" style="margin:4px 0 0">Đề xuất: <b>${boot.levels[diag.recommended_level] || diag.recommended_level.toUpperCase()}</b> · ${diag.mode === 'ai' ? 'Phân tích AI' : 'Phân tích Offline'}</p>
          </div>
          <span class="chip ok">CEFR ${String(diag.recommended_level).toUpperCase()}</span>
        </div>
        <div class="skill-summary card sunk">
          ${skillProfileSvg(diag.skills || [])}
          <p class="small" style="margin:10px 0 0">${diag.coach_summary}</p>
        </div>
        <div class="row" style="margin:12px 0;gap:6px;flex-wrap:wrap">
          <span class="small muted">Ưu tiên vá sớm:</span>
          ${(diag.weak_skills || []).length
            ? diag.weak_skills.map((sk) => html`<span class="chip warn">${sk}</span>`)
            : html`<span class="chip ok">Không có lỗ hổng lớn</span>`}
        </div>
        <div class="field"><span style="font-weight:600;display:block;margin-bottom:4px;font-size:14px">Muốn tự chỉnh lại cấp độ bắt đầu?</span>
          <select id="dg-override" aria-label="Điều chỉnh trình độ">
            ${Object.entries(boot.levels).map(([k, lbl]) =>
              html`<option value="${k}" ${(overrideLevel || reportData.profile.level) === k ? 'selected' : ''}>${lbl}</option>`)}
          </select></div>
        <div class="panel-title" style="margin-top:16px">Xem trước 6 bước đầu tiên trong lộ trình v2</div>
        <div class="list">${preview.slice(0, 6).map((s, i) => html`
          <a class="item" href="#/unit/${s.unit.id}" style="${trackStyle(s.unit.track)}">
            <span class="unit-num">${i + 1}</span>
            <div class="grow"><div class="title">${unitLabel(s.unit)}</div>
              <div class="muted small">${s.unit.book_title} · ${s.reason}</div></div>
            <span class="chip track">${PHASE_LABEL[s.phase] || s.phase}</span></a>`)}</div>
        <div class="spread" style="margin-top:18px;flex-wrap:wrap;gap:10px">
          <button type="button" class="btn ghost" data-act="restart-all">Làm lại đánh giá</button>
          <button type="button" class="btn primary" data-act="enter-app"><span>Vào học ngay</span>${icon('arrowRight', '', 15)}</button>
        </div>`;
    }

    mount(root, html`<div class="onb card diag-card">${content}</div>`);

    // Bind dynamic form elements
    const ivForm = root.querySelector('#iv-form');
    if (ivForm) {
      const ivInput = root.querySelector('#iv-input');
      ivForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const txt = ivInput.value.trim();
        if (!txt) return;
        await sendInterviewAnswer(txt);
      });
    }
    const wEl = root.querySelector('#dg-writing');
    if (wEl) wEl.addEventListener('input', () => {
      writingText = wEl.value;
      const chip = root.querySelector('.spread .chip');
      if (chip) chip.textContent = `${writingText.trim() ? writingText.trim().split(/\s+/).length : 0} từ`;
    });
    const spEl = root.querySelector('#dg-speaking');
    if (spEl) spEl.addEventListener('input', () => { speakingText = spEl.value; });
    const ovEl = root.querySelector('#dg-override');
    if (ovEl) ovEl.addEventListener('change', () => { overrideLevel = ovEl.value; });
  }

  async function callInterview(btn = null) {
    const run = () => api.post('/api/diagnostic/interview', { history, name, explain_lang: explainLang });
    const res = btn ? await withBusy(btn, 'Coach đang chuẩn bị…', run) : await run();
    currentTurn = res;
    interviewMode = res.mode || 'offline';
    if (res.done) {
      extracted = res.extracted || extracted || {};
      interviewSummary = res.summary || '';
      playCue('correct');
    } else if (res.question) {
      history.push({ role: 'assistant', content: res.question });
    }
    stage = 'interview';
    render();
  }

  async function sendInterviewAnswer(text) {
    history.push({ role: 'user', content: text });
    playCue('click');
    render();
    const sendBtn = root.querySelector('#iv-send');
    try {
      await callInterview(sendBtn);
    } catch (err) {
      history.pop();
      toast(errText(err), 4000);
      render();
    }
  }

  async function startPlacement(btn) {
    try {
      const q = new URLSearchParams({ goal: extracted?.goal || 'general', job: extracted?.job || '' });
      const data = await withBusy(btn, 'Đang chuẩn bị bài test…', () => api.get(`/api/diagnostic/placement?${q}`));
      placement = data;
      catTotal = data.cat_total || 8;
      catCurrent = data.first_cat;
      catAnswers = [];
      lastCatGraded = null;
      listenIdx = 0;
      listenAnswers = [];
      stage = catCurrent ? 'cat' : 'listening';
      render();
    } catch (err) {
      toast(errText(err), 4000);
    }
  }

  async function evaluateAll(btn) {
    try {
      const data = await withBusy(btn, 'Đang chấm điểm & tạo lộ trình…', () => api.post('/api/diagnostic/evaluate', {
        name,
        explain_lang: explainLang,
        extracted: extracted || {},
        cat_answers: catAnswers.map((a) => ({ id: a.id, chosen_idx: a.chosen_idx })),
        listening_answers: listenAnswers,
        writing_text: writingText,
        writing_task: placement?.writing_prompt || 'diagnostic writing',
        speaking_text: speakingText,
      }));
      reportData = data;
      overrideLevel = data.profile?.level || '';
      if (data.profile?.preferred_accent) {
        localStorage.setItem('audio_accent', data.profile.preferred_accent);
      }
      await refreshBoot();
      playCue('correct');
      stage = 'report';
      render();
    } catch (err) {
      toast(errText(err), 5000);
    }
  }

  on(root, '[data-lang]', 'click', (e, b) => {
    const nm = root.querySelector('#dg-name');
    if (nm) name = nm.value.trim();
    explainLang = b.dataset.lang;
    render();
  });

  on(root, '[data-choice]', 'click', (e, b) => sendInterviewAnswer(b.dataset.choice));

  on(root, '[data-cat-idx]', 'click', async (e, b) => {
    if (!catCurrent) return;
    const chosen = Number(b.dataset.catIdx);
    const buttons = root.querySelectorAll('[data-cat-idx]');
    buttons.forEach((x) => { x.disabled = true; });
    try {
      const res = await api.post('/api/diagnostic/placement/step', {
        item_id: catCurrent.id,
        chosen_idx: chosen,
        answered: catAnswers,
        max_items: catTotal,
      });
      catAnswers = res.answered;
      lastCatGraded = res.graded;
      playCue(res.graded.correct ? 'correct' : 'wrong');
      if (res.done) {
        stage = (placement?.listening || []).length ? 'listening' : 'writing';
      } else {
        catCurrent = res.next_item;
      }
      render();
    } catch (err) {
      toast(errText(err), 4000);
      buttons.forEach((x) => { x.disabled = false; });
    }
  });

  on(root, '[data-ls-idx]', 'click', (e, b) => {
    root.querySelector('#dg-audio')?.pause();
    const cur = placement.listening[listenIdx];
    listenAnswers.push({ id: cur.id, chosen_idx: Number(b.dataset.lsIdx) });
    playCue('click');
    listenIdx += 1;
    if (listenIdx >= placement.listening.length) stage = 'writing';
    render();
  });

  on(root, '[data-act]', 'click', async (e, b) => {
    const act = b.dataset.act;
    if (act === 'start-interview') {
      const nm = root.querySelector('#dg-name');
      if (nm) name = nm.value.trim();
      history = [];
      extracted = null;
      interviewSummary = '';
      try { await callInterview(b); } catch (err) { toast(errText(err), 4000); }
    } else if (act === 'restart-interview') {
      history = [];
      extracted = null;
      interviewSummary = '';
      try { await callInterview(b); } catch (err) { toast(errText(err), 4000); }
    } else if (act === 'finish-interview-early') {
      extracted = extracted || {
        goal: 'general', focus: ['grammar', 'speaking'], job: '', interests: '',
        preferred_accent: 'all', daily_minutes: 20, pain_points: [], target_topics: [], self_level: '',
      };
      await startPlacement(b);
    } else if (act === 'back-start') {
      stage = 'start';
      render();
    } else if (act === 'start-placement') {
      await startPlacement(b);
    } else if (act === 'dg-play') {
      const aud = root.querySelector('#dg-audio');
      if (aud) {
        aud.playbackRate = slowMode ? 0.85 : 1.0;
        aud.currentTime = 0;
        aud.play().catch(() => {});
      }
    } else if (act === 'dg-slow') {
      slowMode = !slowMode;
      const aud = root.querySelector('#dg-audio');
      if (aud) aud.playbackRate = slowMode ? 0.85 : 1.0;
      b.textContent = slowMode ? 'Tốc độ: 0.85×' : 'Tốc độ: 1.0×';
      b.setAttribute('aria-pressed', String(slowMode));
    } else if (act === 'dg-tts') {
      const cur = placement.listening[listenIdx];
      speak(cur.tts_text, slowMode ? 0.82 : 0.95);
    } else if (act === 'skip-listening') {
      root.querySelector('#dg-audio')?.pause();
      stage = 'writing';
      render();
    } else if (act === 'skip-writing') {
      writingText = '';
      stage = 'speaking';
      render();
    } else if (act === 'next-speaking') {
      stage = 'speaking';
      render();
    } else if (act === 'dg-mic') {
      try {
        mount(b, html`${icon('stop', '', 15)}<span>Đang nghe…</span>`);
        const said = await listen();
        speakingText = (speakingText ? `${speakingText} ` : '') + said;
        render();
      } catch (err) {
        toast(`Micro: ${err.message}`);
        mount(b, html`${icon('mic', '', 15)}<span>Bắt đầu nói</span>`);
      }
    } else if (act === 'submit-diag') {
      await evaluateAll(b);
    } else if (act === 'restart-all') {
      stage = 'start';
      history = [];
      catAnswers = [];
      listenAnswers = [];
      writingText = '';
      speakingText = '';
      reportData = null;
      render();
    } else if (act === 'enter-app') {
      if (overrideLevel && reportData && overrideLevel !== reportData.profile.level) {
        await api.put('/api/profile', { level: overrideLevel });
        await refreshBoot();
      }
      toast('Đã áp dụng lộ trình cá nhân hóa v2!');
      location.hash = '#/today';
    }
  });

  render();
}
