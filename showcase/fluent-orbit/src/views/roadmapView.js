// 21-Book English for Everyone Interactive Roadmap View
import { escapeHtml, t } from './dom.js';
import { renderRoadmapSvg } from './diagramsSvg.js';

export function renderRoadmapView({ bookCatalog, lessons, activeTier, searchQuery, lang }) {
  const tiers = Array.isArray(bookCatalog?.tiers) ? bookCatalog.tiers : [];
  const books = Array.isArray(bookCatalog?.books) ? bookCatalog.books : [];
  const counts = {};
  for (const b of books) {
    counts[b.tier] = (counts[b.tier] || 0) + 1;
  }

  const q = String(searchQuery || '').trim().toLowerCase();
  const filtered = books.filter((b) => {
    if (activeTier !== 'all' && Number(b.tier) !== Number(activeTier)) return false;
    if (!q) return true;
    const inMeta = `${b.title} ${b.track || ''} ${b.cefr || ''} ${b.ieltsBand || ''} ${b.folder || ''}`.toLowerCase().includes(q);
    if (inMeta) return true;
    return Array.isArray(b.units) && b.units.some((u) => String(u.title || '').toLowerCase().includes(q));
  });

  const tierPills = [
    `<button type="button" class="pill-toggle${activeTier === 'all' ? ' selected' : ''}" data-action="roadmap-tier" data-tier="all">${lang === 'vi' ? 'Tất cả' : 'All'} (${books.length})</button>`,
    ...tiers.map((tier) => {
      const sel = String(activeTier) === String(tier.tier);
      const shortName = t(tier.name, lang).split('(')[0].trim();
      return `<button type="button" class="pill-toggle${sel ? ' selected' : ''}" data-action="roadmap-tier" data-tier="${tier.tier}">T${tier.tier} · ${escapeHtml(shortName)} (${counts[tier.tier] || 0})</button>`;
    }),
  ].join('');

  const svgActive = activeTier === 'all' ? 1 : Number(activeTier);

  const cardsHtml = filtered.map((b) => {
    const units = Array.isArray(b.units) ? b.units : [];
    const matchingUnits = q ? units.filter((u) => String(u.title || '').toLowerCase().includes(q)) : units;
    const previewUnits = matchingUnits.slice(0, 4);
    const allUnitsHtml = matchingUnits.slice(0, 40).map((u) =>
      `<li><span class="mono muted">p.${escapeHtml(u.page ?? '—')}</span> ${escapeHtml(u.title || '')}</li>`
    ).join('');
    const linkedLesson = (lessons || []).find((l) => Number(l.tier) === Math.max(1, Number(b.tier)));

    return `
      <article class="book-card">
        <div class="chip-row" style="justify-content: space-between;">
          <span class="badge badge-accent mono">TIER ${escapeHtml(b.tier)}</span>
          <span class="badge mono">${escapeHtml(b.cefr || '')} · ${escapeHtml(b.ieltsBand || '')}</span>
        </div>
        <h3>${escapeHtml(b.title)}</h3>
        <div class="muted mono">${escapeHtml(b.pages || 0)} ${lang === 'vi' ? 'trang' : 'pages'} · ${escapeHtml(b.unitCount ?? units.length)} ${lang === 'vi' ? 'bài/mục' : 'units'}</div>
        ${previewUnits.length ? `<ul class="book-units">${previewUnits.map((u) => `<li><span class="mono muted">p.${escapeHtml(u.page ?? '—')}</span> ${escapeHtml(u.title)}</li>`).join('')}</ul>` : `<p class="muted">${lang === 'vi' ? 'Sách hình ảnh / tra cứu.' : 'Illustrated visual reference edition.'}</p>`}
        ${matchingUnits.length > 4 ? `
          <details>
            <summary class="muted" style="cursor:pointer;font-size:12.5px;font-weight:600;">${lang === 'vi' ? `Xem thêm (${Math.min(matchingUnits.length, 40)} mục)` : `Show unit index (${Math.min(matchingUnits.length, 40)})`}</summary>
            <ul class="book-units" style="margin-top:6px;max-height:180px;overflow-y:auto;">${allUnitsHtml}</ul>
          </details>` : ''}
        <div class="chip-row" style="margin-top:auto;padding-top:8px;">
          ${linkedLesson ? `<button type="button" class="btn btn-sm" data-action="jump-lesson" data-lesson-id="${escapeHtml(linkedLesson.id)}">${lang === 'vi' ? 'Học bài' : 'Open Lesson'} ${escapeHtml(linkedLesson.num)}</button>` : ''}
          <button type="button" class="btn btn-sm btn-ghost" data-action="ask-tutor-book" data-book-title="${escapeHtml(b.title)}">${lang === 'vi' ? 'Hỏi Gia sư AI' : 'Ask Tutor'}</button>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section class="card" aria-label="${lang === 'vi' ? 'Lộ trình 21 sách' : '21-Book Roadmap'}">
      <div class="section-head">
        <div>
          <span class="eyebrow">${lang === 'vi' ? 'Thư viện English for Everyone' : 'English for Everyone Library'}</span>
          <h2>${lang === 'vi' ? 'Lộ trình Novice → IELTS Master (21 sách)' : 'Novice → IELTS Master Roadmap (21 Books)'}</h2>
        </div>
        <span class="badge badge-ok mono">${escapeHtml(bookCatalog?.totalBooks || 21)} Books · ${escapeHtml(bookCatalog?.totalPages || 5136)} pp</span>
      </div>
      <div class="diagram-frame">${renderRoadmapSvg(tiers, svgActive, counts, lang)}</div>
      <div class="chip-row" style="margin-top:14px;justify-content:space-between;">
        <div class="chip-row">${tierPills}</div>
        <label class="sr-only" for="roadmap-search">${lang === 'vi' ? 'Tìm sách hoặc bài học' : 'Search books or units'}</label>
        <input id="roadmap-search" class="input" style="max-width:280px;" type="search" value="${escapeHtml(searchQuery || '')}" placeholder="${lang === 'vi' ? 'Tìm sách, unit, chủ đề...' : 'Search books, units, topics...'}" data-input="roadmap-search">
      </div>
    </section>
    <section class="book-grid" aria-label="${lang === 'vi' ? 'Danh sách sách' : 'Book catalog'}">
      ${cardsHtml || `<div class="card muted">${lang === 'vi' ? 'Không tìm thấy sách khớp từ khóa.' : 'No books or units match your filter.'}</div>`}
    </section>
  `;
}
