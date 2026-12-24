// App shell: hash router, theme, sound toggle, Cmd+K search dialog, AI status, study-time heartbeat.
import { api, html, mount, on, trackStyle } from './core.js';
import { isSoundOn, setSoundOn } from './feedback.js';
import { icon } from './icons.js';
import * as V from './views.js';
import { unitView } from './unit.js';
import { tutorView, writingView } from './coach.js';

export const state = { boot: null, ai: null };
const viewEl = document.getElementById('view');

const ROUTES = {
  today: V.todayView, roadmap: V.roadmapView, library: V.libraryView, book: V.bookView, unit: unitView,
  review: V.reviewView, tutor: tutorView, writing: writingView, progress: V.progressView,
  settings: V.settingsView, welcome: V.onboardingView,
};
const NAV_OF = { book: 'library', unit: 'library', welcome: 'settings' };
const QUICK_ROUTES = [
  ['#/today', 'sun', 'Hôm nay', 'Kế hoạch học tập vừa ngân sách phút'],
  ['#/roadmap', 'compass', 'Lộ trình', 'Thứ tự bài học cá nhân hóa'],
  ['#/library', 'library', 'Thư viện', '21 cuốn sách English for Everyone'],
  ['#/review', 'repeat', 'Ôn tập', 'Thẻ SM-2 đến hạn'],
  ['#/tutor', 'message', 'Gia sư AI', 'Hỏi đáp, nhập vai, sửa câu'],
  ['#/writing', 'pen', 'Luyện viết', 'Chấm bài và lưu nháp tự động'],
  ['#/progress', 'chart', 'Tiến độ', 'Biểu đồ 14 ngày & kỹ năng'],
  ['#/settings', 'settings', 'Cài đặt', 'Hồ sơ, AI, audio, sao lưu'],
];

export async function refreshBoot() {
  state.boot = await api.get('/api/bootstrap');
  setDue(state.boot.due);
  return state.boot;
}
export function setDue(n) {
  const b = document.getElementById('due-badge');
  b.textContent = n > 99 ? '99+' : String(n || 0);
  b.classList.toggle('hidden', !n);
}

function updateSoundBtn() {
  const btn = document.getElementById('sound-btn');
  if (!btn) return;
  const onState = isSoundOn();
  mount(btn, html`${icon(onState ? 'volume' : 'volumeOff', '', 15)}<span>${onState ? 'Bật' : 'Tắt'}</span>`);
  btn.setAttribute('aria-pressed', String(onState));
}

async function router() {
  const hash = location.hash.replace(/^#\/?/, '') || 'today';
  const [path, qs] = hash.split('?');
  const [name, arg] = path.split('/');
  if (!state.boot) await refreshBoot();
  if (!state.boot.onboarded && !['welcome', 'settings'].includes(name)) {
    location.replace('#/welcome');
    return;
  }
  const navName = NAV_OF[name] || name;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === navName) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const root = document.createElement('div');
  const warn = state.boot.books_found < state.boot.books_total
    ? html`<div class="notice bad small" style="margin-bottom:14px"><b>Thiếu sách PDF:</b> mới thấy ${state.boot.books_found}/${state.boot.books_total} cuốn trong <code>${state.boot.books_dir}</code>. Kiểm tra lại thư mục hoặc biến môi trường <code>BOOKS_DIR</code>.</div>`
    : '';
  const body = document.createElement('div');
  if (warn) {
    const banner = document.createElement('div');
    mount(banner, warn);
    root.append(banner, body);
  } else {
    root.append(body);
  }
  viewEl.replaceChildren(root);
  mount(body, html`<p class="muted"><span class="spinner"></span> Đang tải…</p>`);
  const fn = ROUTES[name] || V.todayView;
  try {
    await fn(body, arg ? decodeURIComponent(arg) : null, new URLSearchParams(qs || ''));
  } catch (e) {
    console.error(e);
    mount(body, html`<div class="notice bad"><b>Có lỗi khi tải trang.</b> ${e.message}</div>`);
  }
  window.scrollTo(0, 0);
}

export async function checkAI() {
  const el = document.getElementById('ai-status');
  try {
    state.ai = await api.get('/api/ai/models');
    const model = state.ai.config.model_chat;
    const ok = state.ai.ok && state.ai.models.some((m) => m.name === model);
    mount(el, html`<span class="ai-dot ${ok ? 'on' : 'off'}"></span>AI: ${ok ? model : state.ai.ok ? 'chưa chọn model' : 'offline (dùng sách)'}`);
  } catch {
    mount(el, html`<span class="ai-dot off"></span>AI: offline (dùng sách)`);
  }
}

export function applyTheme(mode = localStorage.getItem('theme') || 'auto') {
  const dark = mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const tb = document.getElementById('theme-btn');
  if (tb) mount(tb, html`${icon(dark ? 'sun' : 'moon', '', 15)}<span>${dark ? 'Sáng' : 'Tối'}</span>`);
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  applyTheme(next);
}

// ---------- Cmd+K native dialog ----------
const cmdk = document.getElementById('cmdk-dialog');
const cmdkInput = document.getElementById('cmdk-input');
const cmdkResults = document.getElementById('cmdk-results');
let cmdkTimer;

function renderQuickRoutes() {
  mount(cmdkResults, html`<div class="cmdk-group">Đi nhanh</div>
    <div class="list">${QUICK_ROUTES.map(([href, ico, label, desc]) => html`<a class="item" href="${href}" data-cmdk-link>
      <span class="muted">${icon(ico, '', 17)}</span>
      <div class="grow"><div class="title">${label}</div><div class="muted small">${desc}</div></div></a>`)}</div>`);
}

function openCmdk() {
  if (!cmdk || cmdk.open) return;
  cmdkInput.value = '';
  renderQuickRoutes();
  cmdk.showModal();
  cmdkInput.focus();
}

function closeCmdk() {
  if (cmdk?.open) cmdk.close();
}

cmdkInput?.addEventListener('input', () => {
  clearTimeout(cmdkTimer);
  const term = cmdkInput.value.trim();
  if (!term) { renderQuickRoutes(); return; }
  cmdkTimer = setTimeout(async () => {
    try {
      const r = await api.get(`/api/search?q=${encodeURIComponent(term)}`);
      mount(cmdkResults, html`
        <div class="cmdk-group">Bài học (${r.units.length})</div>
        ${r.units.length ? html`<div class="list">${r.units.slice(0, 6).map((u) => html`<a class="item" href="#/unit/${u.unit_id}" data-cmdk-link style="${trackStyle(u.track)}">
          <div class="grow"><div class="title">${u.title}</div><div class="muted small">${u.book_title} · ${u.cefr}</div></div>
          <span class="chip track">${u.cefr}</span></a>`)}</div>` : html`<p class="muted small">Không có bài học khớp.</p>`}
        <div class="cmdk-group">Trang sách (${r.pages.length})</div>
        ${r.pages.length ? html`<div class="list">${r.pages.slice(0, 5).map((p) => html`<a class="item" href="${p.unit_id ? `#/unit/${p.unit_id}` : '#/library'}" data-cmdk-link>
          <div class="grow"><div class="title small">${p.book_title} · tr.${p.page}</div><div class="muted small">${p.snip}</div></div></a>`)}</div>` : html`<p class="muted small">Không thấy trang sách khớp.</p>`}`);
    } catch {
      mount(cmdkResults, html`<p class="notice bad small">Không tìm được lúc này.</p>`);
    }
  }, 220);
});

cmdkInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    closeCmdk();
  }
});

cmdk?.addEventListener('click', (e) => {
  if (e.target === cmdk || e.target.closest('[data-cmdk-link], [data-act="close-cmdk"]')) {
    closeCmdk();
  }
});

cmdk?.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeCmdk();
});

on(document.body, '[data-act="open-cmdk"]', 'click', openCmdk);
on(document.body, '[data-act="close-cmdk"]', 'click', closeCmdk);
on(document.body, '[data-act="toggle-theme"]', 'click', toggleTheme);
on(document.body, '[data-act="toggle-sound"]', 'click', () => {
  setSoundOn(!isSoundOn());
  updateSoundBtn();
});

addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (cmdk?.open) closeCmdk(); else openCmdk();
  }
});

// study-time heartbeat: count a minute only when the tab is visible and used recently
let lastInput = Date.now();
['pointerdown', 'keydown', 'scroll', 'input'].forEach((ev) =>
  addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true }));
setInterval(() => {
  if (document.visibilityState === 'visible' && Date.now() - lastInput < 120000) {
    api.post('/api/activity', { seconds: 60 }).catch(() => {});
  }
}, 60000);

applyTheme();
updateSoundBtn();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
addEventListener('hashchange', () => { closeCmdk(); router(); });
router();
checkAI();
