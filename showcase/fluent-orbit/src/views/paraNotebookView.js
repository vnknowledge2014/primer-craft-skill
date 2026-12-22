// PARA Method Markdown Notebook with XSS-safe HTML preview, AI Auto-Sort, SM-2 & .db Export/Import
import { escapeHtml, renderSafeMarkdown } from './dom.js';

const FOLDERS = [
  { id: 'all', en: 'All Notes', vi: 'Tất cả ghi chú' },
  { id: 'projects', en: '1 · Projects', vi: '1 · Dự án' },
  { id: 'areas', en: '2 · Areas', vi: '2 · Lĩnh vực' },
  { id: 'resources', en: '3 · Resources', vi: '3 · Tài nguyên' },
  { id: 'archives', en: '4 · Archives', vi: '4 · Lưu trữ' },
];

const FOLDER_BADGE = {
  projects: 'badge-accent',
  areas: 'badge-ok',
  resources: 'badge-warn',
  archives: '',
};

export function renderParaNotebook({
  notes,
  activeFolder,
  searchQuery,
  activeNoteId,
  draftNote,
  lang,
}) {
  const allNotes = Array.isArray(notes) ? notes : [];
  const counts = { all: allNotes.length, projects: 0, areas: 0, resources: 0, archives: 0 };
  for (const n of allNotes) {
    if (counts[n.folder] != null) counts[n.folder]++;
  }

  const q = String(searchQuery || '').trim().toLowerCase();
  const visible = allNotes.filter((n) => {
    if (activeFolder !== 'all' && n.folder !== activeFolder) return false;
    if (!q) return true;
    const hay = `${n.title || ''} ${(n.tags || []).join(' ')} ${n.efeRef || ''} ${n.bodyMd || ''}`.toLowerCase();
    return hay.includes(q);
  });

  const note = draftNote || visible.find((n) => n.id === activeNoteId) || visible[0] || {
    id: 'new',
    folder: 'projects',
    title: '',
    tags: [],
    cefr: 'B1',
    skill: 'all',
    efeRef: '',
    bodyMd: '',
  };

  const tagsStr = Array.isArray(note.tags) ? note.tags.join(', ') : String(note.tags || '');
  const frontmatter = [
    '---',
    `title: ${note.title || 'Untitled Note'}`,
    `folder: ${note.folder || 'projects'}`,
    `cefr: ${note.cefr || 'B1'}`,
    `skill: ${note.skill || 'all'}`,
    `efe_ref: ${note.efeRef || '—'}`,
    `tags: [${tagsStr}]`,
    '---',
    '',
  ].join('\n');

  const foldersHtml = FOLDERS.map((f) => `
    <button type="button" class="para-folder-btn" data-action="para-folder" data-folder="${f.id}" aria-current="${activeFolder === f.id ? 'true' : 'false'}">
      <span>${lang === 'vi' ? f.vi : f.en}</span>
      <span class="mono muted">${counts[f.id] ?? 0}</span>
    </button>
  `).join('');

  const listHtml = visible.map((n) => `
    <button type="button" class="note-item" data-action="para-select" data-note-id="${escapeHtml(n.id)}" aria-current="${note.id === n.id ? 'true' : 'false'}">
      <div class="chip-row" style="justify-content:space-between;">
        <span class="badge ${FOLDER_BADGE[n.folder] || ''}">${escapeHtml(n.folder)}</span>
        <span class="mono muted" style="font-size:11px;">${escapeHtml(n.cefr || '')}</span>
      </div>
      <strong style="font-size:13.5px;">${escapeHtml(n.title || 'Untitled')}</strong>
      <span class="muted" style="font-size:12px;">${escapeHtml(n.efeRef || n.skill || '')}</span>
    </button>
  `).join('');

  return `
    <section class="card card-tight">
      <div class="section-head" style="margin-bottom:0;">
        <div>
          <span class="eyebrow">${lang === 'vi' ? 'Ghi chú Markdown · SQLite cục bộ' : 'Markdown Notebook · Local SQLite'}</span>
          <h2>${lang === 'vi' ? 'PARA Method Knowledge Base' : 'PARA Method Notebook'}</h2>
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-primary btn-sm btn-tactile" data-action="para-new">+ ${lang === 'vi' ? 'Ghi chú mới' : 'New Note'}</button>
          <button type="button" class="btn btn-sm" data-action="para-autosort">${lang === 'vi' ? 'AI Auto-Sort PARA' : 'AI Auto-Sort PARA'}</button>
          <button type="button" class="btn btn-sm" data-action="para-to-srs">${lang === 'vi' ? 'Tạo thẻ SM-2' : 'Create SM-2 Card'}</button>
          <button type="button" class="btn btn-sm" data-action="para-export-md">${lang === 'vi' ? 'Xuất .md' : 'Export .md'}</button>
          <button type="button" class="btn btn-sm" data-action="db-export">${lang === 'vi' ? 'Xuất .db' : 'Export .db'}</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            ${lang === 'vi' ? 'Nhập .db' : 'Import .db'}
            <input type="file" accept=".db,.sqlite,.sqlite3" class="sr-only" data-change="db-import">
          </label>
        </div>
      </div>
    </section>

    <div class="para-layout">
      <aside class="card card-tight" aria-label="PARA folders">
        <div class="eyebrow" style="margin-bottom:8px;">${lang === 'vi' ? 'Thư mục PARA' : 'PARA Folders'}</div>
        <div class="para-folder-list">${foldersHtml}</div>
      </aside>

      <section class="card card-tight" aria-label="Notes list">
        <label class="sr-only" for="para-search">${lang === 'vi' ? 'Tìm ghi chú' : 'Search notes'}</label>
        <input id="para-search" class="input" type="search" value="${escapeHtml(searchQuery || '')}" placeholder="${lang === 'vi' ? 'Tìm ghi chú, tag...' : 'Search notes, tags...'}" data-input="para-search" style="margin-bottom:10px;">
        <div class="note-list">
          ${listHtml || `<p class="muted">${lang === 'vi' ? 'Chưa có ghi chú phù hợp.' : 'No matching notes in this folder.'}</p>`}
        </div>
      </section>

      <section class="card" aria-label="Markdown editor and preview">
        <div style="display:grid;gap:10px;">
          <div class="chip-row" style="justify-content:space-between;">
            <span class="badge ${FOLDER_BADGE[note.folder] || ''}">${escapeHtml(note.folder || 'projects')}</span>
            <div class="chip-row">
              <button type="button" class="btn btn-ok btn-sm btn-tactile" data-action="para-save">${lang === 'vi' ? 'Lưu ghi chú' : 'Save Note'}</button>
              <button type="button" class="btn btn-err btn-sm" data-action="para-delete"${note.id === 'new' ? ' disabled' : ''}>${lang === 'vi' ? 'Xóa' : 'Delete'}</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">
            <label style="grid-column:1 / -1;display:grid;gap:3px;">
              <span class="muted">${lang === 'vi' ? 'Tiêu đề' : 'Title'}</span>
              <input class="input" data-input="para-field" data-field="title" value="${escapeHtml(note.title || '')}" placeholder="Note title...">
            </label>
            <label style="display:grid;gap:3px;">
              <span class="muted">${lang === 'vi' ? 'Thư mục' : 'Folder'}</span>
              <select class="select" data-change="para-field" data-field="folder">
                ${['projects', 'areas', 'resources', 'archives'].map((f) => `<option value="${f}"${note.folder === f ? ' selected' : ''}>${f}</option>`).join('')}
              </select>
            </label>
            <label style="display:grid;gap:3px;">
              <span class="muted">CEFR</span>
              <select class="select mono" data-change="para-field" data-field="cefr">
                ${['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((c) => `<option value="${c}"${note.cefr === c ? ' selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label style="display:grid;gap:3px;">
              <span class="muted">${lang === 'vi' ? 'Kỹ năng' : 'Skill'}</span>
              <select class="select" data-change="para-field" data-field="skill">
                ${['all', 'listening', 'speaking', 'reading', 'writing'].map((s) => `<option value="${s}"${note.skill === s ? ' selected' : ''}>${s}</option>`).join('')}
              </select>
            </label>
            <label style="display:grid;gap:3px;">
              <span class="muted">EFE Ref</span>
              <input class="input" data-input="para-field" data-field="efeRef" value="${escapeHtml(note.efeRef || '')}" placeholder="Level 2 · Unit 12">
            </label>
            <label style="grid-column:1 / -1;display:grid;gap:3px;">
              <span class="muted">${lang === 'vi' ? 'Tags (phân tách dấu phẩy)' : 'Tags (comma-separated)'}</span>
              <input class="input mono" data-input="para-field" data-field="tags" value="${escapeHtml(tagsStr)}" placeholder="ielts, grammar, task2">
            </label>
          </div>
        </div>

        <div class="para-editor-grid">
          <div style="display:grid;gap:6px;">
            <span class="eyebrow">${lang === 'vi' ? 'Markdown gốc' : 'Markdown Source'}</span>
            <label class="sr-only" for="para-body">${lang === 'vi' ? 'Nội dung Markdown' : 'Markdown body'}</label>
            <textarea id="para-body" class="textarea" style="min-height:320px;font-family:var(--font-mono);font-size:13px;" data-input="para-field" data-field="bodyMd" placeholder="# Notes...">${escapeHtml(note.bodyMd || '')}</textarea>
          </div>
          <div style="display:grid;gap:6px;">
            <span class="eyebrow">${lang === 'vi' ? 'Xem trước an toàn (XSS-free)' : 'Live Safe Preview'}</span>
            <div class="md-preview">${renderSafeMarkdown(frontmatter + (note.bodyMd || ''))}</div>
          </div>
        </div>
      </section>
    </div>
  `;
}
