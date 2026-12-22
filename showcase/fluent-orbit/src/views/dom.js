// Shared safe DOM, i18n, and XSS-free Markdown helpers for Fluent Orbit views.

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function t(value, lang = 'en') {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return String(value[lang] ?? value.en ?? value.vi ?? '');
}

export function safeUrl(raw) {
  const s = String(raw ?? '').trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('#') || (s.startsWith('/') && !s.startsWith('//'))) {
    return escapeHtml(s);
  }
  return '#';
}

function renderInlineMarkdown(escapedLine) {
  return escapedLine
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)/g, (_m, label, url) => {
      const unescapedUrl = url
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
      return `<a href="${safeUrl(unescapedUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
}

// Strict escape-first Markdown renderer: zero raw HTML can ever execute.
export function renderSafeMarkdown(rawMd) {
  let src = String(rawMd ?? '').replace(/\r\n/g, '\n');
  let frontmatterHtml = '';

  const fmMatch = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fmMatch) {
    frontmatterHtml = `<div class="md-frontmatter">${escapeHtml(fmMatch[1].trim())}</div>`;
    src = src.slice(fmMatch[0].length);
  }

  const lines = src.split('\n');
  const out = [];
  let inCode = false;
  let codeBuf = [];
  let listType = null; // 'ul' | 'ol'

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    if (rawLine.trimStart().startsWith('```')) {
      if (inCode) {
        out.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        codeBuf = [];
        inCode = false;
      } else {
        closeList();
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeBuf.push(rawLine);
      continue;
    }

    const escaped = escapeHtml(rawLine);
    const trimmed = escaped.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      closeList();
      out.push('<hr>');
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      closeList();
      const lvl = heading[1].length;
      out.push(`<h${lvl}>${renderInlineMarkdown(heading[2])}</h${lvl}>`);
      continue;
    }

    if (trimmed.startsWith('&gt; ')) {
      closeList();
      out.push(`<blockquote>${renderInlineMarkdown(trimmed.slice(5))}</blockquote>`);
      continue;
    }

    const taskMatch = trimmed.match(/^[-*]\s+\[( |x|X)\]\s+(.*)$/);
    if (taskMatch) {
      if (listType !== 'ul') {
        closeList();
        out.push('<ul>');
        listType = 'ul';
      }
      const checked = taskMatch[1].toLowerCase() === 'x';
      const box = checked ? '&#9745;' : '&#9744;';
      out.push(`<li class="md-check">${box} ${renderInlineMarkdown(taskMatch[2])}</li>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        closeList();
        out.push('<ul>');
        listType = 'ul';
      }
      out.push(`<li>${renderInlineMarkdown(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        out.push('<ol>');
        listType = 'ol';
      }
      out.push(`<li>${renderInlineMarkdown(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInlineMarkdown(trimmed)}</p>`);
  }

  if (inCode) {
    out.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  closeList();

  return frontmatterHtml + (out.join('\n') || '<p class="muted">—</p>');
}

export function formatMMSS(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function sparkBurstHtml(fire = false) {
  return `<span class="spark-burst${fire ? ' fire' : ''}" aria-hidden="true">${'<i class="spark-dot"></i>'.repeat(6)}</span>`;
}
