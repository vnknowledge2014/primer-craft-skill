// Lightweight Today view (loaded directly for fast first paint).
import { api, html, mount, on, toast, errText, withBusy, unitLabel } from './core.js';
import { icon } from './icons.js';
import { setDue } from './app.js';

const KIND_ICON = { review: 'repeat', gap: 'wrench', unit: 'book', writing: 'pen' };

export async function todayView(root) {
  const d = await api.get('/api/today');
  setDue(d.due);
  const p = d.profile;
  const pct = Math.min(100, Math.round((d.minutes_today / (d.daily_minutes || 20)) * 100));
  const link = (t) => (t.kind === 'review' ? '#/review' : t.kind === 'writing' ? '#/writing' : t.unit_id ? `#/unit/${t.unit_id}` : '#/roadmap');
  const ins = d.insight;
  mount(root, html`
    <div class="page-head spread">
      <div><h1>Chào ${p.name || 'bạn'}</h1>
        <p class="muted">${p.level_label} · ${p.goal_label} · mục tiêu ${d.daily_minutes} phút/ngày</p></div>
      <div class="row"><div class="goal-ring" style="--p:${pct}" role="img" aria-label="Đã học ${d.minutes_today} trên ${d.daily_minutes} phút hôm nay">
        <div>${d.minutes_today}<br><span class="small muted">/${d.daily_minutes}′</span></div></div></div>
    </div>
    <div class="two-col">
      <section class="card">
        <div class="panel-title">Kế hoạch hôm nay</div>
        ${d.tasks.length ? html`<div class="list">${d.tasks.map((t) => html`
          <a class="item" href="${link(t)}">
            <span class="muted">${icon(KIND_ICON[t.kind] || 'book', '', 19)}</span>
            <div class="grow"><div class="title">${t.title}${t.unit ? html` · ${unitLabel(t.unit)}` : ''}</div>
              <div class="muted small">${t.unit ? `${t.unit.book_title} · ` : ''}${t.detail || ''}</div></div>
            <span class="chip">${t.minutes}′</span></a>`)}</div>`
          : html`<p class="muted">Không có việc gì đến hạn. Hãy mở <a href="#/roadmap">lộ trình</a> để học bài mới.</p>`}
      </section>
      <aside class="stack">
        <section class="card">
          <div class="panel-title">Coach nhận xét</div>
          ${ins ? html`<p>${ins.summary}</p>
            ${(ins.focus || []).map((f) => html`<div class="kp"><b>${f.area}</b>
              <div class="small muted">${f.evidence}</div><div class="small">${f.action}</div>
              ${(f.units || []).filter(Boolean).map((u) => html`<a class="small btn-inline" href="#/unit/${u.id}">${icon('book', '', 13)} ${u.book_title}: ${u.title}</a><br>`)}</div>`)}
            ${ins.week_plan?.length ? html`<details><summary class="small">Kế hoạch tuần</summary><ul class="small">${ins.week_plan.map((x) => html`<li>${x}</li>`)}</ul></details>` : ''}`
          : html`<p class="muted small">Sau vài bài luyện tập, Coach sẽ phân tích điểm mạnh, điểm yếu và gợi ý bài cần vá.</p>`}
          <button class="btn sm" data-act="insight">${icon('search', '', 14)} ${ins ? 'Phân tích lại' : 'Phân tích tiến độ bằng AI'}</button>
        </section>
        ${d.weak.length ? html`<section class="card"><div class="panel-title">Lỗ hổng cần vá</div>
          ${d.weak.map((w) => html`<div class="spread small" style="padding:4px 0"><span class="btn-inline">${icon('wrench', '', 14)} <b>${w.skill}</b> · sai ${w.misses} lần</span>
            ${w.unit ? html`<a href="#/unit/${w.unit.id}">${w.unit.title}</a>` : ''}</div>`)}</section>` : ''}
      </aside>
    </div>`);
  on(root, '[data-act="insight"]', 'click', async (e, b) => {
    try {
      await withBusy(b, 'Coach đang phân tích…', () => api.post('/api/ai/insight'));
      todayView(root);
    } catch (err) { toast(errText(err), 4000); }
  });
}
