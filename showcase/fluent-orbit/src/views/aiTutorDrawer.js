// Embedded Local-First AI Tutor Drawer (Ollama gemma4:31b-cloud + BYOK Cloud Proxy + OpenAI-Compat + Offline)
import { escapeHtml, renderSafeMarkdown } from './dom.js';

export function renderAiTutorDrawer({
  aiConfig,
  settingsOpen,
  connStatus,
  corsHint,
  messages,
  streaming,
  pendingQuestion,
  composerText,
  lang,
}) {
  const cfg = aiConfig || {
    providerMode: 'ollama-local',
    baseUrl: 'http://127.0.0.1:11434',
    model: 'gemma4:31b-cloud',
    apiKey: '',
  };

  const msgsHtml = (messages || []).map((m) => {
    const toolList = Array.isArray(m.tools) ? m.tools : (Array.isArray(m.meta?.tools) ? m.meta.tools : []);
    const traces = toolList.length
      ? `<div class="tool-trace-row">${toolList.map((toolItem) => `<span class="tool-pill">${escapeHtml(typeof toolItem === 'string' ? toolItem : (toolItem?.name || ''))}</span>`).join('')}</div>`
      : '';
    if (m.role === 'user') {
      return `<div class="msg-bubble user">${escapeHtml(m.content || '')}</div>`;
    }
    return `<div class="msg-bubble assistant">${traces}${renderSafeMarkdown(m.content || '')}</div>`;
  }).join('');

  const aguiHtml = pendingQuestion ? `
    <div class="agui-card" role="group" aria-label="Tutor clarification prompt">
      <div class="eyebrow">${lang === 'vi' ? 'Phỏng vấn /grill-me' : '/grill-me Checkpoint'}</div>
      <strong style="font-size:13.5px;">${escapeHtml(pendingQuestion.question || '')}</strong>
      ${pendingQuestion.context ? `<p class="muted">${escapeHtml(pendingQuestion.context)}</p>` : ''}
      <div class="chip-row">
        ${(pendingQuestion.options || []).map((opt) => `<button type="button" class="btn btn-sm btn-primary" data-action="tutor-choice" data-choice="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`).join('')}
      </div>
    </div>
  ` : '';

  return `
    <div class="tutor-scrim" data-action="tutor-close" aria-hidden="true"></div>
    <aside class="tutor-drawer" id="ai-tutor-drawer" aria-label="${lang === 'vi' ? 'Gia sư AI cục bộ' : 'Local-first AI Tutor'}">
      <div class="tutor-head">
        <div>
          <div style="font-family:var(--font-display);font-weight:700;font-size:14.5px;">${lang === 'vi' ? 'Gia sư AI · Orbi Tutor' : 'Orbi AI Tutor'}</div>
          <div class="mono muted" style="font-size:11px;">${escapeHtml(cfg.providerMode)} · ${escapeHtml(cfg.model || 'gemma4:31b-cloud')}</div>
        </div>
        <div class="chip-row">
          <button type="button" class="btn btn-sm" data-action="tutor-settings-toggle" aria-expanded="${settingsOpen ? 'true' : 'false'}">${lang === 'vi' ? 'Cấu hình' : 'Settings'}</button>
          <button type="button" class="btn btn-sm btn-ghost" data-action="tutor-close" aria-label="Close tutor">×</button>
        </div>
      </div>

      <div class="tutor-settings"${settingsOpen ? '' : ' hidden'}>
        <label style="display:grid;gap:2px;">
          <span class="muted">${lang === 'vi' ? 'Chế độ kết nối' : 'Provider Mode'}</span>
          <select class="select" data-change="ai-cfg" data-field="providerMode">
            <option value="ollama-local"${cfg.providerMode === 'ollama-local' ? ' selected' : ''}>Ollama Local (127.0.0.1:11434)</option>
            <option value="ollama-cloud"${cfg.providerMode === 'ollama-cloud' ? ' selected' : ''}>BYOK Cloud Proxy (/api/ollama-cloud)</option>
            <option value="openai-compat"${cfg.providerMode === 'openai-compat' ? ' selected' : ''}>OpenAI-Compat Endpoint</option>
            <option value="offline"${cfg.providerMode === 'offline' ? ' selected' : ''}>Offline (Zero-Network Fallback)</option>
          </select>
        </label>
        <label style="display:grid;gap:2px;">
          <span class="muted">Base URL</span>
          <input class="input mono" data-input="ai-cfg" data-field="baseUrl" value="${escapeHtml(cfg.baseUrl || '')}" placeholder="http://127.0.0.1:11434">
        </label>
        <label style="display:grid;gap:2px;">
          <span class="muted">Model</span>
          <input class="input mono" data-input="ai-cfg" data-field="model" value="${escapeHtml(cfg.model || 'gemma4:31b-cloud')}" placeholder="gemma4:31b-cloud">
        </label>
        <label style="display:grid;gap:2px;">
          <span class="muted">${lang === 'vi' ? 'API Key (chỉ lưu cục bộ trong trình duyệt)' : 'API Key (saved locally in IndexedDB/SQLite only)'}</span>
          <input class="input mono" type="password" autocomplete="off" data-input="ai-cfg" data-field="apiKey" value="${escapeHtml(cfg.apiKey || '')}" placeholder="Optional for local Ollama">
        </label>
        <div class="chip-row">
          <button type="button" class="btn btn-sm btn-primary" data-action="tutor-save-cfg">${lang === 'vi' ? 'Lưu' : 'Save'}</button>
          <button type="button" class="btn btn-sm" data-action="tutor-test-conn">${lang === 'vi' ? 'Kiểm tra kết nối' : 'Test Connection'}</button>
        </div>
        ${connStatus ? `<div class="badge ${connStatus.ok ? 'badge-ok' : 'badge-warn'}" style="white-space:normal;">${escapeHtml(connStatus.message)}</div>` : ''}
        ${corsHint ? `<pre class="md-frontmatter" style="margin:0;">${escapeHtml(corsHint)}</pre>` : ''}
      </div>

      <div class="tutor-quick-chips">
        <button type="button" class="pill-toggle" data-action="tutor-quick" data-prompt="/grill-me help me choose the right English for Everyone book roadmap and IELTS weekly sprint">/grill-me</button>
        <button type="button" class="pill-toggle" data-action="tutor-quick-grade">${lang === 'vi' ? 'Chấm bài Writing' : 'Grade Writing'}</button>
        <button type="button" class="pill-toggle" data-action="tutor-quick" data-prompt="Auto-sort my PARA notebook inbox notes and explain each folder choice.">Sort PARA</button>
        <button type="button" class="pill-toggle" data-action="tutor-quick" data-prompt="Search the 21 English for Everyone books for listening connected speech units.">21 Books</button>
      </div>

      <div class="tutor-messages" id="tutor-messages" aria-live="polite">
        ${msgsHtml || `<div class="msg-bubble assistant">${renderSafeMarkdown(lang === 'vi'
          ? 'Xin chào! Mình là **Orbi Tutor**. Mình chạy **offline-first** và có thể kết nối `gemma4:31b-cloud` qua Ollama để chấm IELTS, tra cứu 21 sách và sắp xếp ghi chú PARA.'
          : 'Hi! I am **Orbi Tutor**. I work **offline-first** and connect to `gemma4:31b-cloud` via Ollama to grade IELTS drafts, search all 21 books, and organize PARA notes.')}</div>`}
        ${aguiHtml}
      </div>

      <form class="tutor-form" id="tutor-form">
        <label class="sr-only" for="tutor-input">${lang === 'vi' ? 'Nhắn cho gia sư AI' : 'Message AI tutor'}</label>
        <input id="tutor-input" class="input" data-input="tutor-composer" value="${escapeHtml(composerText || '')}" placeholder="${lang === 'vi' ? 'Hỏi IELTS, tra sách, tạo thẻ...' : 'Ask IELTS, search books, sort PARA...'}" autocomplete="off">
        ${streaming
          ? `<button type="button" class="btn btn-err" data-action="tutor-stop">${lang === 'vi' ? 'Dừng' : 'Stop'}</button>`
          : `<button type="submit" class="btn btn-primary">${lang === 'vi' ? 'Gửi' : 'Send'}</button>`}
      </form>
    </aside>
  `;
}
