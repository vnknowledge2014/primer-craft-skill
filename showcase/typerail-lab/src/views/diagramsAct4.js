// Accessible 2D SVG Renderers for Act IV (Ch 14, Ch 16, Ch 17)
import { computeContextMapState, computeCqrsState, computeFullStackState } from '../model/act4Models.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function defs(p) {
  return `<defs>
    <marker id="${p}-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ink-2)"/></marker>
    <marker id="${p}-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ok)"/></marker>
    <marker id="${p}-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--err)"/></marker>
    <marker id="${p}-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--accent)"/></marker>
  </defs>`;
}

// Ch 14 — Context Map & Anti-Corruption Layer
export function renderContextMapSvg(cmap, lang = 'en') {
  const c = computeContextMapState(cmap);
  const title = lang === 'vi' ? 'Bản đồ ngữ cảnh và lớp chống ô nhiễm ACL' : 'Bounded context map and ACL diagram';
  const desc = lang === 'vi'
    ? 'Cho thấy lớp ACL chắn đứng thay đổi zip_code_v2 từ API cũ để bảo vệ lõi Order-Taking.'
    : 'Shows the ACL translator absorbing legacy API renames before reaching the Order-Taking core.';
  const coreOk = c.coreBrokenFiles === 0;
  const col = coreOk ? 'var(--ok)' : 'var(--err)';
  const bg = coreOk ? 'var(--ok-bg)' : 'var(--err-bg)';
  const midLabel = cmap.relation === 'acl' ? 'ACL Adapter' : (cmap.relation === 'supplier' ? 'Conformist' : 'Shared Kernel');

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="cm-t cm-d">
    <title id="cm-t">${esc(title)}</title>
    <desc id="cm-d">${esc(desc)}</desc>
    ${defs('cm')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 212 96 L 268 96" fill="none" stroke="${cmap.legacyRenamed ? 'var(--warn)' : 'var(--ink-2)'}" stroke-width="2" marker-end="url(#cm-ink)"/>
    <path d="M 468 96 L 524 96" fill="none" stroke="${col}" stroke-width="2" marker-end="url(#cm-${coreOk ? 'ok' : 'err'})"/>
    <g data-node="cm-leg">
      <rect x="24" y="48" width="188" height="96" rx="10" fill="${cmap.legacyRenamed ? 'var(--warn-bg)' : 'var(--surface)'}" stroke="${cmap.legacyRenamed ? 'var(--warn)' : 'var(--line-strong)'}" stroke-width="1.5"/>
      <text x="118" y="78" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Legacy Address API</text>
      <text x="118" y="106" text-anchor="middle" class="svg-mono" fill="${cmap.legacyRenamed ? 'var(--warn)' : 'var(--ink-2)'}" font-size="11" font-weight="700">${cmap.legacyRenamed ? 'zip_code_v2!' : 'zip'}</text>
      <text x="118" y="128" text-anchor="middle" class="svg-label" font-size="10">Upstream system</text>
    </g>
    <g data-node="cm-mid">
      <rect x="272" y="48" width="196" height="96" rx="10" fill="${cmap.relation === 'acl' ? 'var(--accent-bg)' : 'var(--err-bg)'}" stroke="${cmap.relation === 'acl' ? 'var(--accent)' : 'var(--err)'}" stroke-width="2"/>
      <text x="370" y="84" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${midLabel}</text>
      <text x="370" y="108" text-anchor="middle" class="svg-mono" fill="${cmap.relation === 'acl' ? 'var(--accent)' : 'var(--err)'}" font-size="10" font-weight="700">${cmap.relation === 'acl' ? 'Shields core' : 'Leaks schema'}</text>
    </g>
    <g data-node="cm-core">
      <rect x="528" y="48" width="208" height="96" rx="10" fill="${bg}" stroke="${col}" stroke-width="1.75"/>
      <text x="632" y="78" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Order-Taking Core</text>
      <text x="632" y="106" text-anchor="middle" class="svg-mono" fill="${col}" font-size="12" font-weight="700">${c.coreBrokenFiles} files broken</text>
      <text x="632" y="128" text-anchor="middle" class="svg-label" font-size="10">${esc(c.shockStatus)}</text>
    </g>
    <g data-node="cm-sum">
      <rect x="24" y="176" width="712" height="44" rx="8" fill="${bg}" stroke="${col}" stroke-width="1.5"/>
      <text x="380" y="203" text-anchor="middle" class="svg-mono" fill="${col}" font-size="11" font-weight="700">${cmap.legacyRenamed ? `Legacy rename shock: ${c.shockStatus}` : 'Click Rename Field to simulate an upstream breaking change'}</text>
    </g>
  </svg>`;
}

// Ch 16 — Effect / Aff + CQS / CQRS
export function renderCqrsSvg(cqrs, lang = 'en') {
  const c = computeCqrsState(cqrs);
  const title = lang === 'vi' ? 'Mô hình CQRS và sợi bất đồng bộ Aff' : 'CQRS read write split and Aff diagram';
  const desc = lang === 'vi'
    ? 'So sánh bảng CRUD dùng chung bị khóa với luồng ghi sự kiện tách rời bảng đọc và sợi Aff song song.'
    : 'Compares shared CRUD table locks against CQRS event writes, read projections, and parallel Aff fibers.';
  const col = c.isCqrs ? 'var(--ok)' : 'var(--err)';
  const bg = c.isCqrs ? 'var(--ok-bg)' : 'var(--err-bg)';

  if (!c.isCqrs) {
    return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="cq-t cq-d">
      <title id="cq-t">${esc(title)}</title>
      <desc id="cq-d">${esc(desc)}</desc>
      ${defs('cq')}
      <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
      <path d="M 200 100 L 256 100" fill="none" stroke="var(--err)" stroke-width="2" marker-end="url(#cq-err)"/>
      <path d="M 560 100 L 504 100" fill="none" stroke="var(--err)" stroke-width="2" marker-end="url(#cq-err)"/>
      <g data-node="cq-w"><rect x="24" y="60" width="176" height="80" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/><text x="112" y="104" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Writes (${cqrs.orderCount}x)</text></g>
      <g data-node="cq-db"><rect x="260" y="52" width="240" height="96" rx="10" fill="var(--err-bg)" stroke="var(--err)" stroke-width="2"/><text x="380" y="92" text-anchor="middle" class="svg-title" font-size="14" font-weight="700">Shared CRUD Table</text><text x="380" y="118" text-anchor="middle" class="svg-mono svg-err" font-size="11" font-weight="700">Lock wait: ${c.readLockMs} ms</text></g>
      <g data-node="cq-r"><rect x="564" y="60" width="172" height="80" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/><text x="650" y="104" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Reads (${cqrs.orderCount}x)</text></g>
      <g data-node="cq-sum"><rect x="24" y="176" width="712" height="44" rx="8" fill="var(--warn-bg)" stroke="var(--warn)" stroke-width="1.5"/><text x="380" y="203" text-anchor="middle" class="svg-mono svg-warn" font-size="11" font-weight="700">${esc(c.ioLabel)} · IO Latency: ${c.latencyMs} ms · Lock wait: ${c.readLockMs} ms</text></g>
    </svg>`;
  }

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="cq-t cq-d">
    <title id="cq-t">${esc(title)}</title>
    <desc id="cq-d">${esc(desc)}</desc>
    ${defs('cq')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 240 84 L 268 84" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#cq-acc)"/>
    <path d="M 488 84 L 516 84" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#cq-ok)"/>
    <g data-node="cq-cmd"><rect x="24" y="40" width="216" height="88" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.75"/><text x="132" y="74" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Command (Write)</text><text x="132" y="98" text-anchor="middle" class="svg-mono svg-accent" font-size="10">${cqrs.orderCount}x OrderPlaced</text></g>
    <g data-node="cq-evt"><rect x="272" y="40" width="216" height="88" rx="10" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/><text x="380" y="74" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Event Stream</text><text x="380" y="98" text-anchor="middle" class="svg-mono svg-ok" font-size="10">Append-only</text></g>
    <g data-node="cq-read"><rect x="520" y="40" width="216" height="88" rx="10" fill="${bg}" stroke="${col}" stroke-width="1.75"/><text x="628" y="74" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Read Projection</text><text x="628" y="98" text-anchor="middle" class="svg-mono svg-ok" font-size="10">Lock wait: 0 ms</text></g>
    <g data-node="cq-sum"><rect x="24" y="168" width="712" height="48" rx="8" fill="${c.isAff ? 'var(--ok-bg)' : 'var(--warn-bg)'}" stroke="${c.isAff ? 'var(--ok)' : 'var(--warn)'}" stroke-width="1.5"/><text x="380" y="197" text-anchor="middle" class="svg-mono" fill="${c.isAff ? 'var(--ok)' : 'var(--warn)'}" font-size="11" font-weight="700">${esc(c.ioLabel)} · Latency: ${c.latencyMs} ms · Read Lock: 0 ms</text></g>
  </svg>`;
}

// Ch 17 — Full-Stack Shared PureScript Types (FFI -> HTTPure -> Shared -> Halogen)
export function renderFullStackSvg(stackFull, lang = 'en') {
  const c = computeFullStackState(stackFull);
  const title = lang === 'vi' ? 'Kiến trúc Full-Stack PureScript dùng chung kiểu' : 'Full-stack shared PureScript types diagram';
  const desc = lang === 'vi'
    ? 'Dùng chung Shared.Order giữa backend HTTPure và frontend Halogen với cổng FFI an toàn.'
    : 'Shares Shared.Order between HTTPure backend and Halogen frontend with a safe FFI gate.';
  const fCol = c.guardedFfi ? 'var(--ok)' : 'var(--err)';
  const fBg = c.guardedFfi ? 'var(--ok-bg)' : 'var(--err-bg)';
  const sCol = c.renamedField ? 'var(--accent)' : 'var(--ok)';
  const sBg = c.renamedField ? 'var(--accent-bg)' : 'var(--ok-bg)';

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="fs-t fs-d">
    <title id="fs-t">${esc(title)}</title>
    <desc id="fs-d">${esc(desc)}</desc>
    ${defs('fs')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 180 96 L 204 96" fill="none" stroke="${fCol}" stroke-width="2" marker-end="url(#fs-${c.guardedFfi ? 'ok' : 'err'})"/>
    <path d="M 364 96 L 392 96" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#fs-acc)"/>
    <path d="M 552 96 L 576 96" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#fs-acc)"/>
    <g data-node="fs-ffi"><rect x="24" y="52" width="156" height="88" rx="10" fill="${fBg}" stroke="${fCol}" stroke-width="1.75"/><text x="102" y="84" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">FFI Gate</text><text x="102" y="108" text-anchor="middle" class="svg-mono" fill="${fCol}" font-size="10" font-weight="700">${c.guardedFfi ? 'Safe Decoder' : 'UNSAFE JS!'}</text><text x="102" y="126" text-anchor="middle" class="svg-label" font-size="9">Risk: ${c.ffiCrashRisk}</text></g>
    <g data-node="fs-srv"><rect x="208" y="52" width="156" height="88" rx="10" fill="${sBg}" stroke="${sCol}" stroke-width="1.75"/><text x="286" y="84" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">HTTPure</text><text x="286" y="108" text-anchor="middle" class="svg-mono" fill="${sCol}" font-size="10" font-weight="700">${c.renamedField ? 'Flagged #1' : 'Synced'}</text><text x="286" y="126" text-anchor="middle" class="svg-label" font-size="9">Backend API</text></g>
    <g data-node="fs-shr"><rect x="396" y="52" width="156" height="88" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="2"/><text x="474" y="84" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Shared.Order</text><text x="474" y="108" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">${c.renamedField ? 'grandTotal' : 'orderTotal'}</text><text x="474" y="126" text-anchor="middle" class="svg-label" font-size="9">Single source</text></g>
    <g data-node="fs-ui"><rect x="580" y="52" width="156" height="88" rx="10" fill="${sBg}" stroke="${sCol}" stroke-width="1.75"/><text x="658" y="84" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">Halogen UI</text><text x="658" y="108" text-anchor="middle" class="svg-mono" fill="${sCol}" font-size="10" font-weight="700">${c.renamedField ? 'Flagged #2' : 'Synced'}</text><text x="658" y="126" text-anchor="middle" class="svg-label" font-size="9">MVU Component</text></g>
    <g data-node="fs-sum"><rect x="24" y="172" width="712" height="44" rx="8" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.5"/><text x="380" y="199" text-anchor="middle" class="svg-mono svg-ok" font-size="11" font-weight="700">Compiler catches: ${c.apiDriftErrors} · Silent API drift: 0</text></g>
  </svg>`;
}
