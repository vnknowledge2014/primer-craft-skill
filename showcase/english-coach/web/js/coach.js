// AI tutor chat (tutor / role-play / correction) and writing feedback.
import {
  api, html, mount, md, on, toast, errText, withBusy, speak, englishOnly, canListen, listen, streamChat, unitLabel,
} from './core.js';
import { playCue } from './feedback.js';
import { icon, spotIllustration } from './icons.js';
import { state } from './app.js';

const DRAFT_KEY = 'ec_writing_draft';
const MODES = [['tutor', 'message', 'Hỏi đáp'], ['roleplay', 'users', 'Nhập vai'], ['correct', 'pen', 'Sửa câu']];

function suggestions(mode, unit) {
  if (mode === 'roleplay') {
    return unit ? ["Let's start the role-play!", 'Make it a bit harder, please.']
      : ['Scene: meeting a new colleague at work.', 'Scene: ordering food at a restaurant.', 'Scene: a job interview for my position.', 'Scene: checking in at a hotel.'];
  }
  if (mode === 'correct') return ['Yesterday I go to office and meet my boss.', 'She don’t like coffee, she prefer tea.'];
  const base = ['Present perfect khác past simple thế nào?', 'Khi nào dùng “a”, “an”, “the”?', 'Cho mình 5 cụm từ hay dùng khi họp online.'];
  return unit ? [`Tóm tắt bài “${unit.title}” trong 3 ý`, `Cho mình 5 câu ví dụ về: ${unit.new_language || unit.title}`, 'Đố mình 3 câu về bài này (đừng cho đáp án ngay)'] : base;
}

export async function tutorView(root, arg, params) {
  let mode = params.get('mode') || 'tutor';
  let unitId = params.get('unit') || null;
  let chatId = params.get('chat') ? Number(params.get('chat')) : null;
  let unit = unitId ? (await api.get(`/api/units/${unitId}`)).unit : null;
  let messages = [];
  let autoSpeak = mode === 'roleplay';
  let busy = false;
  let streamCtrl = null;
  if (chatId) {
    const c = await api.get(`/api/chats/${chatId}`);
    messages = c.messages;
    mode = c.mode;
    if (c.unit_id && !unit) { unitId = c.unit_id; unit = (await api.get(`/api/units/${unitId}`)).unit; }
  }
  const chats = (await api.get('/api/chats')).items;

  mount(root, html`<div class="page-head spread"><div><h1>Gia sư AI</h1>
      <p class="muted small">Coach dựa trên sách của bạn và hồ sơ học tập. Khi hỏi đáp án bài tập, Coach gợi ý từng bước trước.</p></div>
    <div class="seg" role="group" aria-label="Chế độ">${MODES.map(([k, ico, v]) => html`<button data-mode="${k}" aria-pressed="${String(mode === k)}">${icon(ico, '', 15)}<span>${v}</span></button>`)}</div></div>
    <div class="chat-layout">
      <aside class="chat-list card sunk" style="padding:10px">
        <a class="btn sm" href="#/tutor${unitId ? `?unit=${unitId}` : ''}" style="width:100%">${icon('plus', '', 15)} Cuộc trò chuyện mới</a>
        <div class="list" style="margin-top:8px">${chats.map((c) => html`<div class="item small">
          <a class="grow" href="#/tutor?chat=${c.id}" style="${c.id === chatId ? 'font-weight:700' : ''}">${c.title}</a>
          <button class="btn ghost sm" data-delchat="${c.id}" aria-label="Xóa">×</button></div>`)}</div>
      </aside>
      <section class="chat-box card" style="padding:12px 14px">
        <div class="spread small" style="margin-bottom:6px">
          <span id="ctx" class="btn-inline">${unit ? html`${icon('book', '', 15)} Đang học: <a href="#/unit/${unit.id}">${unitLabel(unit)}</a> <button class="btn ghost sm" data-act="clear-unit" aria-label="Bỏ ngữ cảnh bài">×</button>` : html`<span class="muted">Không gắn bài cụ thể</span>`}</span>
          <label class="row"><input type="checkbox" id="autospeak" ${autoSpeak ? 'checked' : ''}> ${icon('volume', '', 15)} Tự đọc câu tiếng Anh</label></div>
        <div class="messages" id="msgs" aria-live="polite"></div>
        <div class="suggests" id="sugg"></div>
        <form class="composer" id="form">
          <textarea id="input" rows="1" placeholder="${mode === 'roleplay' ? 'Trả lời bằng tiếng Anh… (Enter để gửi)' : 'Hỏi Coach bất cứ điều gì… (Enter để gửi, Shift+Enter xuống dòng)'}" aria-label="Tin nhắn"></textarea>
          ${canListen() ? html`<button type="button" class="btn" id="mic-btn" data-act="mic" aria-label="Nói tiếng Anh" title="Nói tiếng Anh (nhận giọng bằng dịch vụ của trình duyệt)">${icon('mic', '', 17)}</button>` : ''}
          <button type="button" class="btn hidden" id="stop" data-act="stop">${icon('stop', '', 15)} Dừng</button>
          <button class="btn primary" id="send">${icon('send', '', 15)} Gửi</button></form>
      </section></div>`);

  const msgsEl = root.querySelector('#msgs');
  const input = root.querySelector('#input');
  const renderMsgs = () => {
    mount(msgsEl, messages.length ? html`${messages.map((m, i) => (m.role === 'user'
      ? html`<div class="msg user">${m.content}</div>`
      : html`<div class="msg assistant">${md(m.content, m.units || [])}
          <div class="tools"><button class="say small" data-speak="${i}" aria-label="Nghe phần tiếng Anh">${icon('volume', '', 15)} Nghe</button></div></div>`))}`
      : html`<div class="muted" style="margin:auto;text-align:center;max-width:420px">
          ${spotIllustration('empty-chat')}
          ${mode === 'roleplay' ? 'Chọn một tình huống bên dưới, rồi nói chuyện với Coach bằng tiếng Anh. Coach sẽ nhắc lỗi nhẹ nhàng sau mỗi lượt.'
          : mode === 'correct' ? 'Gửi câu tiếng Anh của bạn. Coach sửa và giải thích từng chỗ.'
          : 'Hỏi về ngữ pháp, từ vựng, cách nói tự nhiên — hoặc nhờ Coach đố bạn.'}</div>`);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  };
  const renderSugg = () => {
    mount(root.querySelector('#sugg'), messages.length > 1 ? '' : html`${suggestions(mode, unit).map((s) => html`<button class="chip" data-sugg="${s}" style="cursor:pointer">${s}</button>`)}`);
  };
  async function send(text) {
    const msg = (text ?? input.value).trim();
    if (!msg || busy) return;
    busy = true;
    input.value = '';
    messages.push({ role: 'user', content: msg }, { role: 'assistant', content: '' });
    renderMsgs();
    renderSugg();
    const sendBtn = root.querySelector('#send');
    const stopBtn = root.querySelector('#stop');
    sendBtn.disabled = true;
    stopBtn.classList.remove('hidden');
    streamCtrl = new AbortController();
    try {
      const r = await streamChat({ message: msg, mode, unit_id: unitId, chat_id: chatId }, (txt, meta) => {
        Object.assign(messages[messages.length - 1], { content: txt, units: meta.units });
        const last = msgsEl.lastElementChild;
        if (last) mount(last, html`${md(txt, meta.units)}`);
        msgsEl.scrollTop = msgsEl.scrollHeight;
      }, streamCtrl.signal);
      if (r.aborted) {
        toast('Đã dừng trả lời. Phần đã nhận vẫn được giữ lại.');
      } else if (!chatId && r.chatId) {
        chatId = r.chatId;
        history.replaceState(null, '', `#/tutor?chat=${chatId}`);
        const item = document.createElement('div');
        item.className = 'item small';
        mount(item, html`<a class="grow" href="#/tutor?chat=${chatId}" style="font-weight:700">${msg.slice(0, 60)}</a>
          <button class="btn ghost sm" data-delchat="${chatId}" aria-label="Xóa">×</button>`);
        root.querySelector('.chat-list .list').prepend(item);
      }
      renderMsgs();
      if (!r.aborted && autoSpeak) speak(englishOnly(r.text));
    } catch (err) {
      messages.splice(-2, 2);
      renderMsgs();
      renderSugg();
      toast(errText(err), 5000);
      input.value = msg;
    } finally {
      streamCtrl = null;
      busy = false;
      sendBtn.disabled = false;
      stopBtn.classList.add('hidden');
      input.focus();
    }
  }
  root.querySelector('#form').addEventListener('submit', (e) => { e.preventDefault(); send(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
  });
  root.querySelector('#autospeak').addEventListener('change', (e) => { autoSpeak = e.target.checked; });
  on(root, '[data-sugg]', 'click', (e, b) => send(b.dataset.sugg));
  on(root, '[data-speak]', 'click', (e, b) => {
    const t = englishOnly(messages[Number(b.dataset.speak)].content);
    if (t) speak(t); else toast('Tin nhắn này không có câu tiếng Anh để đọc.');
  });
  on(root, '[data-mode]', 'click', (e, b) => {
    const q = new URLSearchParams({ mode: b.dataset.mode });
    if (unitId) q.set('unit', unitId);
    location.hash = `#/tutor?${q}`;
  });
  on(root, '[data-act="stop"]', 'click', () => streamCtrl?.abort());
  on(root, '[data-act="clear-unit"]', 'click', () => { location.hash = `#/tutor?mode=${mode}`; });
  on(root, '[data-act="mic"]', 'click', async (e, b) => {
    try {
      mount(b, html`${icon('stop', '', 16)}`);
      const said = await listen();
      input.value = (input.value ? `${input.value} ` : '') + said;
      input.focus();
    } catch (err) { toast(`Micro: ${err.message}`); } finally { mount(b, html`${icon('mic', '', 17)}`); }
  });
  on(root, '[data-delchat]', 'click', async (e, b) => {
    await api.del(`/api/chats/${b.dataset.delchat}`);
    if (Number(b.dataset.delchat) === chatId) location.hash = '#/tutor';
    else b.closest('.item').remove();
  });
  renderMsgs();
  renderSugg();
  if (params.get('q')) { input.value = params.get('q'); input.focus(); }
}

// ----------------------------------------------------------------- writing
function writingTasks(profile, unit) {
  const goal = profile.goal || 'general';
  const low = ['junior', 'a1', 'a2'].includes(profile.level);
  const byGoal = {
    work: low ? ['Giới thiệu bản thân và công việc của bạn (5 câu).', 'Viết email ngắn xin nghỉ một ngày.', 'Kể về một ngày làm việc của bạn.']
      : ['Email cập nhật tiến độ dự án cho quản lý.', 'Đề xuất một cải tiến cho nhóm của bạn.', 'Trả lời khách hàng phàn nàn một cách lịch sự.'],
    exam: low ? ['Mô tả căn phòng của bạn.', 'Kể về kỳ nghỉ gần nhất.', 'Viết về người bạn thân.']
      : ['IELTS Task 2: Should students learn online or in class? (≈150 từ)', 'Mô tả một biểu đồ bạn tự nghĩ ra.', 'Ưu và nhược điểm của làm việc từ xa.'],
    travel: ['Viết email đặt phòng khách sạn.', 'Kể về chuyến đi đáng nhớ nhất.', 'Hỏi đường và cảm ơn người giúp bạn.'],
    general: low ? ['Giới thiệu bản thân (5 câu).', 'Kể về cuối tuần của bạn.', 'Mô tả món ăn bạn thích.']
      : ['Kể về một thói quen bạn muốn thay đổi.', 'Ý kiến của bạn về mạng xã hội.', 'Một bộ phim bạn thích và lý do.'],
  };
  const list = byGoal[goal] || byGoal.general;
  return unit ? [`Viết 5 câu dùng: ${unit.new_language || unit.title}`, ...list] : list;
}

export async function writingView(root, arg, params) {
  const unitId = params.get('unit');
  const unit = unitId ? (await api.get(`/api/units/${unitId}`)).unit : null;
  const profile = state.boot.profile;
  const tasks = writingTasks(profile, unit);
  const past = (await api.get('/api/writings')).items;
  const savedDraft = localStorage.getItem(DRAFT_KEY) || '';
  mount(root, html`<div class="page-head"><h1>Luyện viết</h1>
    <p class="muted">Bản nháp tự lưu trên máy bạn. Coach sửa lỗi chuyên sâu khi bật Ollama, hoặc kiểm tra lỗi cơ bản offline.</p></div>
    <div class="two-col">
      <section class="card">
        <label class="field"><span>Đề bài</span><select id="task">${tasks.map((t) => html`<option>${t}</option>`)}<option value="">Tự do</option></select></label>
        <textarea id="text" placeholder="Write here in English…" spellcheck="false" aria-label="Bài viết">${savedDraft}</textarea>
        <div class="spread" style="margin-top:8px"><span class="small muted num" id="wc">0 từ</span>
          <div class="row"><button type="button" class="btn ghost sm" data-act="clear-draft">Xóa nháp</button>
            <button class="btn primary" data-act="check">${icon('sparkles', '', 15)} Chấm bài</button></div></div>
        <div id="fb" style="margin-top:14px"></div>
      </section>
      <aside class="card"><div class="panel-title">Bài đã viết</div>
        ${past.length ? html`<div class="list">${past.map((w) => html`<details class="item" style="display:block">
          <summary class="small"><b>${w.cefr || '?'}</b> · ${w.errors} lỗi · ${w.created_at.slice(0, 10)} — ${w.task || 'Tự do'}</summary>
          <p class="small" style="white-space:pre-wrap;margin-top:6px">${w.text}</p>
          <p class="small"><b>Đã sửa:</b> ${w.feedback.corrected || ''}</p></details>`)}</div>`
        : html`<p class="muted small">Chưa có bài nào.</p>`}</aside></div>`);
  const text = root.querySelector('#text');
  const wc = root.querySelector('#wc');
  const syncWc = () => { wc.textContent = `${(text.value.match(/\S+/g) || []).length} từ`; };
  syncWc();
  text.addEventListener('input', () => {
    syncWc();
    localStorage.setItem(DRAFT_KEY, text.value);
  });
  on(root, '[data-act="clear-draft"]', 'click', () => {
    text.value = '';
    localStorage.removeItem(DRAFT_KEY);
    syncWc();
    toast('Đã xóa bản nháp.');
  });
  let last = null;
  on(root, '[data-act="check"]', 'click', async (e, b) => {
    try {
      const r = await withBusy(b, 'Coach đang chấm…', () => api.post('/api/ai/writing', { text: text.value, task: root.querySelector('#task').value }));
      last = r.feedback;
      const f = r.feedback;
      if (!f.errors.length) playCue('correct');
      mount(root.querySelector('#fb'), html`
        <div class="spread"><h2 style="margin:0;font-size:18px">Nhận xét</h2>
          <div class="row" style="gap:6px">${r.offline_fallback ? html`<span class="chip warn">Kiểm tra offline</span>` : ''}<span class="chip ok">Ước lượng: ${f.cefr}</span></div></div>
        <p class="notice ok small btn-inline" style="margin-top:8px;width:100%">${icon('thumbUp', '', 15)}<span>${f.praise}</span></p>
        ${f.errors.length ? html`<h3>Lỗi cần sửa (${f.errors.length})</h3>${f.errors.map((x) => html`<div class="mistake small">
          <span>✗ <s>${x.original}</s> → ✓ <b>${x.fix}</b> <span class="chip">${x.type}</span></span><span class="muted">${x.explain}</span></div>`)}
          <button class="btn sm" data-act="cards" style="margin-top:8px">${icon('plus', '', 14)} Thêm ${f.errors.length} lỗi vào thẻ ôn</button>`
          : html`<p class="notice ok">Không có lỗi nào. Tuyệt vời!</p>`}
        <h3 style="margin-top:14px">Bản đã sửa</h3><p class="kp" style="white-space:pre-wrap">${f.corrected}</p>
        <h3>Phiên bản tự nhiên hơn <button class="say" data-say="${f.better_version}" aria-label="Nghe">${icon('volume', '', 15)}</button></h3>
        <p class="kp" style="white-space:pre-wrap">${f.better_version}</p>
        <p class="small"><b>Bước tiếp theo:</b> ${f.next_step}</p>`);
    } catch (err) { toast(errText(err), 5000); }
  });
  on(root, '[data-act="cards"]', 'click', async (e, b) => {
    let n = 0;
    for (const x of last.errors) {
      const r = await api.post('/api/cards', { front: x.original, back: x.fix, example: x.explain, unit_id: unitId || '' });
      n += r.added;
    }
    toast(`Đã thêm ${n} thẻ lỗi để ôn.`);
    b.disabled = true;
  });
  on(root, '[data-say]', 'click', (e, b) => speak(b.dataset.say));
}
