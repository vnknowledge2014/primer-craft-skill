// Accessible Editorial 2D SVG Renderers (primer-diagrams contract)
// Every SVG: role="img", aria-labelledby, <title> first child (<=60 chars), <desc>,
// 4px grid, <=9 nodes, <=12 arrows, orthogonal <path> elbows only (zero diagonal <line>).

import {
  computePipeState,
  computeAdtState,
  computeRailroadState,
  computeOnionState,
  computeEvolveState,
  computeBenchDiagnostics,
} from '../model/fpDddModel.js';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function defsArrows(prefix) {
  return `<defs>
    <marker id="${prefix}-arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ink-2)"/>
    </marker>
    <marker id="${prefix}-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ok)"/>
    </marker>
    <marker id="${prefix}-arr-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 8 5 L 1 9 z" fill="var(--err)"/>
    </marker>
    <marker id="${prefix}-arr-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 8 5 L 1 9 z" fill="var(--accent)"/>
    </marker>
  </defs>`;
}

// Lesson 1 — Pure Pipe & Currying
export function renderPipeSvg(pipe, lang = 'en') {
  const c = computePipeState(pipe);
  const title = lang === 'vi' ? 'Sơ đồ ống hàm thuần và currying' : 'Pure pipe and currying diagram';
  const desc = lang === 'vi'
    ? 'Dữ liệu đi qua bốn bước: đầu vào, kiểm tra số dương, hàm addVat đã curry và đầu ra an toàn hoặc lỗi runtime.'
    : 'Data flows across four nodes: raw input, parse check, curried addVat transform, and total Maybe output or crash.';

  const xs = [24, 208, 392, 576];
  const nodeW = 160;
  const nodeH = 88;
  const nodeY = 88;

  const isImpure = pipe.style === 'impure';
  const leakLine = isImpure
    ? `<path d="M 472 176 L 472 224 Q 472 232 480 232 L 560 232" fill="none" stroke="var(--err)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#pipe-arr-err)"/>
       <rect x="568" y="212" width="168" height="40" rx="8" fill="var(--err-bg)" stroke="var(--err)" stroke-width="1.5"/>
       <text x="652" y="230" text-anchor="middle" class="svg-mono svg-err" font-size="11" font-weight="600">globalTax / auditLog</text>
       <text x="652" y="244" text-anchor="middle" class="svg-label" font-size="10">${lang === 'vi' ? 'Rò rỉ tác dụng phụ' : 'Side-effect leak'}</text>
       <path d="M 288 88 L 288 48 Q 288 40 296 40 L 420 40" fill="none" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4 3"/>
       <text x="356" y="34" text-anchor="middle" class="svg-mono svg-warn" font-size="10">${lang === 'vi' ? 'Biến toàn cục ẩn' : 'Hidden global input'}</text>`
    : `<rect x="208" y="212" width="344" height="36" rx="8" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1"/>
       <text x="380" y="234" text-anchor="middle" class="svg-mono svg-ok" font-size="11" font-weight="600">${lang === 'vi' ? 'Ống kín: 0 biến toàn cục · 0 crash' : 'Sealed pipe: 0 globals · 0 runtime crashes'}</text>`;

  const connectors = [0, 1, 2].map((i) => {
    const x1 = xs[i] + nodeW;
    const x2 = xs[i + 1];
    const ok = c.steps[i + 1].ok;
    const stroke = ok ? 'var(--ok)' : 'var(--err)';
    const mk = ok ? 'pipe-arr-ok' : 'pipe-arr-err';
    return `<path d="M ${x1} 132 L ${x2} 132" fill="none" stroke="${stroke}" stroke-width="2" marker-end="url(#${mk})"/>`;
  }).join('');

  const curriedBadge = pipe.curried
    ? `<rect x="392" y="36" width="160" height="36" rx="8" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/>
       <text x="472" y="52" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="600">rate = ${pipe.taxRate.toFixed(2)}</text>
       <text x="472" y="65" text-anchor="middle" class="svg-label" font-size="9">${lang === 'vi' ? 'Đã khóa (Curried)' : 'Locked (Curried)'}</text>
       <path d="M 472 72 L 472 88" fill="none" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#pipe-arr-accent)"/>`
    : '';

  const nodes = c.steps.map((st, i) => {
    const isFocal = i === 2;
    const stroke = !st.ok
      ? 'var(--err)'
      : (isFocal ? 'var(--accent)' : 'var(--line-strong)');
    const fill = !st.ok
      ? 'var(--err-bg)'
      : (isFocal ? 'var(--accent-bg)' : 'var(--surface)');
    const valColor = !st.ok ? 'var(--err)' : (i === 3 ? 'var(--ok)' : 'var(--ink)');
    return `<g data-node="pipe-${st.id}">
      <rect x="${xs[i]}" y="${nodeY}" width="${nodeW}" height="${nodeH}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${isFocal || !st.ok ? '1.75' : '1.25'}"/>
      <text x="${xs[i] + nodeW / 2}" y="${nodeY + 26}" text-anchor="middle" class="svg-muted" font-size="10" font-weight="600">${i === 0 ? 'INPUT' : (i === 3 ? 'OUTPUT' : `STEP ${i}`)}</text>
      <text x="${xs[i] + nodeW / 2}" y="${nodeY + 46}" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(st.label)}</text>
      <text x="${xs[i] + nodeW / 2}" y="${nodeY + 68}" text-anchor="middle" class="svg-mono" fill="${valColor}" font-size="11" font-weight="600">${esc(st.value)}</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="pipe-title pipe-desc">
    <title id="pipe-title">${esc(title)}</title>
    <desc id="pipe-desc">${esc(desc)}</desc>
    ${defsArrows('pipe')}
    <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)" />
    ${connectors}
    ${curriedBadge}
    ${leakLine}
    ${nodes}
  </svg>`;
}

// Lesson 2 — Algebraic Data Types & Illegal States
export function renderAdtSvg(adt, lang = 'en') {
  const c = computeAdtState(adt);
  const title = lang === 'vi' ? 'Không gian trạng thái kiểu đại số ADT' : 'Algebraic data type state space diagram';
  const desc = lang === 'vi'
    ? 'So sánh 6 trạng thái hợp lệ và các trạng thái phi pháp bị chặn bởi newtype, Sum Type và NonEmptyArray.'
    : 'Shows six legal domain states and three illegal pairs sealed by newtype, sum types, and NonEmptyArray.';

  const colX = [24, 272, 520];
  const colW = 216;
  const groups = [
    {
      id: 'ids',
      title: lang === 'vi' ? '1. Mã định danh (IDs)' : '1. Identifiers (IDs)',
      kind: adt.wrapNewtype ? 'newtype WidgetCode' : 'type = String / Int',
      okLabel: 'WidgetCode "W1234"',
      badLabel: lang === 'vi' ? 'Trộn OrderId với Qty' : 'OrderId as OrderQty',
      sealed: adt.wrapNewtype,
    },
    {
      id: 'email',
      title: lang === 'vi' ? '2. Email khách (OR)' : '2. Customer Email (OR)',
      kind: adt.splitSumType ? 'data Email = U | V' : '{ email, isVerified }',
      okLabel: 'Verified VerifiedEmail',
      badLabel: lang === 'vi' ? 'Verified nhưng thiếu token' : 'Verified + token: null',
      sealed: adt.splitSumType,
    },
    {
      id: 'cart',
      title: lang === 'vi' ? '3. Giỏ hàng (NonEmpty)' : '3. Shopping Cart (State)',
      kind: adt.guardNonEmpty ? 'NonEmptyArray Item' : 'items :: Array Item',
      okLabel: 'Active (NonEmpty Item)',
      badLabel: lang === 'vi' ? 'Đã trả tiền nhưng 0 món' : 'Paid cart with [] items',
      sealed: adt.guardNonEmpty,
    },
  ];

  const blocks = groups.map((g, i) => {
    const x = colX[i];
    const headerStroke = g.sealed ? 'var(--ok)' : 'var(--err)';
    const badFill = g.sealed ? 'var(--sunk)' : 'var(--err-bg)';
    const badStroke = g.sealed ? 'var(--line)' : 'var(--err)';
    const badTag = g.sealed ? (lang === 'vi' ? 'ĐÃ CHẶN BỞI COMPILER' : 'BLOCKED AT COMPILE') : (lang === 'vi' ? 'PHI PHÁP (LỖI NGẦM)' : 'ILLEGAL (COMPILES!)');
    const badTextColor = g.sealed ? 'var(--muted)' : 'var(--err)';
    const strike = g.sealed ? 'text-decoration="line-through"' : '';
    return `<g data-node="adt-${g.id}">
      <rect x="${x}" y="24" width="${colW}" height="184" rx="10" fill="var(--surface)" stroke="${headerStroke}" stroke-width="1.5"/>
      <text x="${x + colW / 2}" y="48" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">${esc(g.title)}</text>
      <text x="${x + colW / 2}" y="66" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="600">${esc(g.kind)}</text>
      <g>
        <rect x="${x + 12}" y="80" width="${colW - 24}" height="48" rx="6" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1"/>
        <text x="${x + colW / 2}" y="99" text-anchor="middle" class="svg-mono svg-ok" font-size="9" font-weight="700">${lang === 'vi' ? 'HỢP LỆ (LEGAL)' : 'LEGAL STATE'}</text>
        <text x="${x + colW / 2}" y="116" text-anchor="middle" class="svg-label" font-size="10" font-weight="600">${esc(g.okLabel)}</text>
        <rect x="${x + 12}" y="140" width="${colW - 24}" height="52" rx="6" fill="${badFill}" stroke="${badStroke}" stroke-width="${g.sealed ? '1' : '1.5'}" ${g.sealed ? 'stroke-dasharray="4 3"' : ''}/>
        <text x="${x + colW / 2}" y="159" text-anchor="middle" class="svg-mono" fill="${badTextColor}" font-size="9" font-weight="700">${esc(badTag)}</text>
        <text x="${x + colW / 2}" y="177" text-anchor="middle" class="svg-label" fill="${badTextColor}" font-size="10" ${strike}>${esc(g.badLabel)}</text>
      </g>
    </g>`;
  }).join('');

  const meterW = Math.round((c.legalStates / c.totalStates) * 520);
  const meterColor = c.illegalStates === 0 ? 'var(--ok)' : 'var(--accent)';

  return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="adt-title adt-desc">
    <title id="adt-title">${esc(title)}</title>
    <desc id="adt-desc">${esc(desc)}</desc>
    <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)" />
    ${blocks}
    <g data-node="adt-meter">
      <rect x="24" y="220" width="712" height="36" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
      <text x="40" y="242" class="svg-label" font-size="11" font-weight="600">${lang === 'vi' ? 'Độ an toàn kiểu' : 'Type-safe share'}</text>
      <rect x="148" y="232" width="520" height="12" rx="6" fill="var(--sunk)"/>
      <rect x="148" y="232" width="${meterW}" height="12" rx="6" fill="${meterColor}"/>
      <text x="720" y="242" text-anchor="end" class="svg-mono" fill="${meterColor}" font-size="11" font-weight="700">${c.safetyPct}%</text>
    </g>
  </svg>`;
}

// Lesson 3 — Two-Track Railroad Oriented Programming
export function renderRailroadSvg(railroad, lang = 'en') {
  const c = computeRailroadState(railroad);
  const title = lang === 'vi' ? 'Đường ray hai làn xử lý lỗi Railroad' : 'Two-track railroad error handling diagram';
  const desc = lang === 'vi'
    ? 'So sánh đường ray Right thành công ở trên và đường ray Left lỗi ở dưới theo chế độ Either dừng sớm hoặc Applicative gom đủ lỗi.'
    : 'Shows the green Right track above and crimson Left track below comparing Monadic Either fail-fast and Applicative V accumulation.';

  const xs = [24, 208, 392, 576];
  const nodeW = 148;
  const topY = 92;
  const botY = 192;
  const isVal = railroad.mode === 'validation';

  // Rail baseline tracks (horizontal orthogonal tracks)
  let rails = `
    <path d="M 16 ${topY} L 744 ${topY}" fill="none" stroke="var(--ok)" stroke-width="2.5" opacity="0.35"/>
    <path d="M 16 ${botY} L 744 ${botY}" fill="none" stroke="var(--err)" stroke-width="2.5" opacity="0.35"/>
  `;

  // Active flow overlay computed orthogonally (no diagonal <line>)
  const firstFailIdx = c.stations.findIndex((s) => s.failed);
  if (firstFailIdx === -1) {
    rails += `<path d="M 16 ${topY} L 744 ${topY}" fill="none" stroke="var(--ok)" stroke-width="3.5"/>`;
  } else {
    const dropX = xs[firstFailIdx] + 144;
    rails += `<path d="M 16 ${topY} L ${dropX} ${topY}" fill="none" stroke="var(--ok)" stroke-width="3.5"/>`;
    // Orthogonal switch elbow down right edge (clear of centered adapter label masks)
    rails += `<path d="M ${dropX} ${topY} L ${dropX} ${botY - 8} Q ${dropX} ${botY} ${dropX + 8} ${botY} L 744 ${botY}" fill="none" stroke="var(--err)" stroke-width="3.5"/>`;
    // In Applicative mode, also highlight second independent validation shunt cleanly on far left edge
    if (isVal && railroad.faultCode && railroad.faultAddress) {
      rails += `<path d="M 32 ${topY} L 32 ${botY - 8} Q 32 ${botY} 40 ${botY} L 204 ${botY}" fill="none" stroke="var(--err)" stroke-width="2.5" stroke-dasharray="5 3"/>`;
    }
    if (isVal && railroad.faultPrice && firstFailIdx === 0) {
      rails += `<path d="M 282 ${topY} L 282 ${botY - 8} Q 282 ${botY} 290 ${botY} L 340 ${botY}" fill="none" stroke="var(--warn)" stroke-width="2.5" stroke-dasharray="4 3"/>`;
    }
  }

  // Track labels (masks declared before station nodes)
  const trackLabels = `
    <rect x="24" y="20" width="196" height="24" rx="4" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1"/>
    <text x="122" y="36" text-anchor="middle" class="svg-mono svg-ok" font-size="10" font-weight="700">${isVal ? 'Valid (Top Track)' : 'Right (Happy Track)'}</text>
    <rect x="524" y="20" width="212" height="24" rx="4" fill="${isVal ? 'var(--accent-bg)' : 'var(--surface)'}" stroke="var(--accent)" stroke-width="1"/>
    <text x="630" y="36" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">${isVal ? 'MODE: ado / &lt;*&gt; (ALL)' : 'MODE: do / &gt;&gt;= (FIRST)'}</text>
    <rect x="24" y="224" width="224" height="24" rx="4" fill="var(--err-bg)" stroke="var(--err)" stroke-width="1"/>
    <text x="136" y="240" text-anchor="middle" class="svg-mono svg-err" font-size="10" font-weight="700">${isVal ? 'Invalid [Err1, Err2...]' : 'Left (Short-Circuit Track)'}</text>
    <rect x="464" y="224" width="272" height="24" rx="4" fill="${c.reportedCount > 0 ? 'var(--err-bg)' : 'var(--ok-bg)'}" stroke="${c.reportedCount > 0 ? 'var(--err)' : 'var(--ok)'}" stroke-width="1"/>
    <text x="600" y="240" text-anchor="middle" class="svg-mono" fill="${c.reportedCount > 0 ? 'var(--err)' : 'var(--ok)'}" font-size="10" font-weight="700">${esc(c.resultLabel)}</text>
  `;

  const stationNodes = c.stations.map((st, i) => {
    const x = xs[i];
    const stroke = st.failed ? 'var(--err)' : (st.skipped ? 'var(--line)' : 'var(--ok)');
    const fill = st.failed ? 'var(--err-bg)' : (st.skipped ? 'var(--surface)' : 'var(--ok-bg)');
    const statusText = st.failed
      ? (st.errors.join(' + '))
      : (st.skipped ? (lang === 'vi' ? 'Bỏ qua' : 'Skipped') : (lang === 'vi' ? 'Đi qua' : 'Passed'));
    const statusColor = st.failed ? 'var(--err)' : (st.skipped ? 'var(--muted)' : 'var(--ok)');
    const adapterTag = railroad.showAdapters
      ? `<rect x="${x + nodeW / 2 - 42}" y="135" width="84" height="18" rx="4" fill="var(--sunk)" data-mask="true"/>
         <text x="${x + nodeW / 2}" y="148" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="600">${esc(st.adapter)}</text>`
      : '';
    return `<g data-node="rail-${st.id}">
      <rect x="${x}" y="60" width="${nodeW}" height="64" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${st.failed ? '1.75' : '1.25'}"/>
      <text x="${x + nodeW / 2}" y="84" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">${esc(st.name)}</text>
      <text x="${x + nodeW / 2}" y="106" text-anchor="middle" class="svg-mono" fill="${statusColor}" font-size="10" font-weight="600">${esc(statusText.length > 21 ? `${st.errors.length} errors` : statusText)}</text>
      ${adapterTag}
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="rail-title rail-desc">
    <title id="rail-title">${esc(title)}</title>
    <desc id="rail-desc">${esc(desc)}</desc>
    ${defsArrows('rail')}
    <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)" />
    ${rails}
    ${trackLabels}
    ${stationNodes}
  </svg>`;
}

// Lesson 4 — Onion Architecture / Pure I/O Sandwich + DTO Gate
export function renderOnionSvg(onion, lang = 'en') {
  const c = computeOnionState(onion);
  const title = onion.viewMode === 'onion'
    ? (lang === 'vi' ? 'Sơ đồ kiến trúc Hành và cổng DTO' : 'Onion architecture and DTO gate diagram')
    : (lang === 'vi' ? 'Sơ đồ Bánh kẹp thuần Aff và lõi Pure' : 'Pure IO sandwich architecture diagram');
  const desc = lang === 'vi'
    ? 'Minh họa ranh giới JSON Argonaut ở ngoài, phụ thuộc chỉ hướng vào lõi Pure và tách I/O Aff ra hai đầu.'
    : 'Shows Argonaut DTO validation at the outer wall, inward-only dependencies, and Aff I/O isolated at the edges.';

  if (onion.viewMode === 'sandwich') {
    const pureBg = onion.pureSandwich ? 'var(--ok-bg)' : 'var(--err-bg)';
    const pureStroke = onion.pureSandwich ? 'var(--ok)' : 'var(--err)';
    const centerText = onion.pureSandwich
      ? (lang === 'vi' ? 'Lõi Pure 100% · 0 mock test' : '100% Pure Core · 0 test mocks')
      : (lang === 'vi' ? 'Lẫn DB + Email · Cần 4 mock' : 'DB + Email mixed · 4 mocks');

    return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="onion-title onion-desc">
      <title id="onion-title">${esc(title)}</title>
      <desc id="onion-desc">${esc(desc)}</desc>
      ${defsArrows('onion')}
      <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)" />
      <path d="M 192 136 L 236 136" fill="none" stroke="${c.dtoRejected ? 'var(--err)' : 'var(--ok)'}" stroke-width="2" marker-end="url(#${c.dtoRejected ? 'onion-arr-err' : 'onion-arr-ok'})"/>
      <path d="M 380 88 L 380 108" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#onion-arr-accent)"/>
      <path d="M 380 164 L 380 184" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#onion-arr-accent)"/>
      <path d="M 564 136 L 604 136" fill="none" stroke="${c.dtoRejected ? 'var(--err)' : 'var(--ok)'}" stroke-width="2" marker-end="url(#${c.dtoRejected ? 'onion-arr-err' : 'onion-arr-ok'})"/>
      <g data-node="sand-dto">
        <rect x="24" y="88" width="168" height="96" rx="10" fill="${c.dtoRejected ? 'var(--err-bg)' : 'var(--surface)'}" stroke="${c.dtoRejected ? 'var(--err)' : 'var(--accent)'}" stroke-width="1.5"/>
        <text x="108" y="120" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">Argonaut DTO Gate</text>
        <text x="108" y="140" text-anchor="middle" class="svg-mono" fill="${c.dtoRejected ? 'var(--err)' : 'var(--ok)'}" font-size="10" font-weight="700">${c.dtoRejected ? 'REJECTED!' : 'DECODED OK'}</text>
        <text x="108" y="158" text-anchor="middle" class="svg-label" font-size="10">${esc(c.reason)}</text>
      </g>
      <g data-node="sand-top">
        <rect x="236" y="28" width="328" height="60" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/>
        <text x="400" y="54" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">1. Top Bun · Aff Read Edge</text>
        <text x="400" y="72" text-anchor="middle" class="svg-mono svg-accent" font-size="10">loadCatalogDb :: Aff Catalog</text>
      </g>
      <g data-node="sand-core">
        <rect x="236" y="108" width="328" height="56" rx="10" fill="${pureBg}" stroke="${pureStroke}" stroke-width="1.75"/>
        <text x="400" y="132" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">2. Center · decideOrder (Domain)</text>
        <text x="400" y="150" text-anchor="middle" class="svg-mono" fill="${pureStroke}" font-size="10" font-weight="700">${esc(centerText)}</text>
      </g>
      <g data-node="sand-bot">
        <rect x="236" y="184" width="328" height="60" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/>
        <text x="400" y="210" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">3. Bottom Bun · Aff Write Edge</text>
        <text x="400" y="228" text-anchor="middle" class="svg-mono svg-accent" font-size="10">saveOrder &amp; publishEvents :: Aff Unit</text>
      </g>
      <g data-node="sand-events">
        <rect x="604" y="88" width="132" height="96" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.25"/>
        <text x="670" y="122" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">Events Out</text>
        <text x="670" y="142" text-anchor="middle" class="svg-mono svg-ok" font-size="10">${c.dtoRejected ? '0 emitted' : 'OrderPlaced'}</text>
        <text x="670" y="160" text-anchor="middle" class="svg-label" font-size="10">Shipping · Bill</text>
      </g>
    </svg>`;
  }

  // Onion Rings + Bounded Context Map (orthogonal arrows pointing inward)
  const coreStroke = onion.pureSandwich ? 'var(--ok)' : 'var(--err)';
  const coreFill = onion.pureSandwich ? 'var(--ok-bg)' : 'var(--err-bg)';
  return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="onion-title onion-desc">
    <title id="onion-title">${esc(title)}</title>
    <desc id="onion-desc">${esc(desc)}</desc>
    ${defsArrows('onion')}
    <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)" />
    <g data-zone="onion-edges">
      <rect x="24" y="20" width="496" height="232" rx="16" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/>
      <text x="40" y="42" class="svg-mono svg-muted" font-size="10" font-weight="700">OUTER EDGE · HTTPure · DB · Argonaut DTO</text>
    </g>
    <g data-zone="onion-workflow">
      <rect x="64" y="56" width="416" height="176" rx="14" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/>
      <text x="80" y="78" class="svg-mono svg-accent" font-size="10" font-weight="700">APPLICATION · Workflows &amp; ACL Adapter</text>
    </g>
    <g data-node="onion-core">
      <rect x="128" y="96" width="288" height="104" rx="12" fill="${coreFill}" stroke="${coreStroke}" stroke-width="1.75"/>
      <text x="272" y="130" text-anchor="middle" class="svg-title" font-size="14" font-weight="700">PURE DOMAIN CORE</text>
      <text x="272" y="150" text-anchor="middle" class="svg-mono" fill="${coreStroke}" font-size="10" font-weight="700">${onion.pureSandwich ? '0 IO · 0 Mocks · Types First' : 'WARNING: DB LEAK INSIDE'}</text>
      <text x="272" y="172" text-anchor="middle" class="svg-label" font-size="10">${esc(c.trustStatus)}</text>
    </g>
    <path d="M 64 148 L 124 148" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#onion-arr-accent)"/>
    <path d="M 480 148 L 420 148" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#onion-arr-accent)"/>
    <path d="M 520 84 L 560 84" fill="none" stroke="${c.dtoRejected ? 'var(--err)' : 'var(--ink-2)'}" stroke-width="2" marker-end="url(#${c.dtoRejected ? 'onion-arr-err' : 'onion-arr-ink'})"/>
    <path d="M 520 188 L 560 188" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#onion-arr-ok)"/>
    <g data-node="ctx-acl">
      <rect x="564" y="44" width="172" height="80" rx="10" fill="${c.dtoRejected ? 'var(--err-bg)' : 'var(--surface)'}" stroke="${c.dtoRejected ? 'var(--err)' : 'var(--line-strong)'}" stroke-width="1.5"/>
      <text x="650" y="72" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">DTO / ACL Gate</text>
      <text x="650" y="92" text-anchor="middle" class="svg-mono" fill="${c.dtoRejected ? 'var(--err)' : 'var(--ok)'}" font-size="10" font-weight="700">${c.dtoRejected ? 'BLOCKED' : 'TRUSTED'}</text>
      <text x="650" y="108" text-anchor="middle" class="svg-label" font-size="9">${esc(c.reason)}</text>
    </g>
    <g data-node="ctx-downstream">
      <rect x="564" y="148" width="172" height="80" rx="10" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/>
      <text x="650" y="176" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">Bounded Contexts</text>
      <text x="650" y="196" text-anchor="middle" class="svg-mono svg-ok" font-size="10" font-weight="600">Shipping · Billing</text>
      <text x="650" y="212" text-anchor="middle" class="svg-label" font-size="9">${lang === 'vi' ? 'Giao tiếp qua Events' : 'Connected via Events'}</text>
    </g>
  </svg>`;
}

// Lesson 5 — Compiler-Guided Evolution
export function renderEvolveSvg(evolve, lang = 'en') {
  const c = computeEvolveState(evolve);
  const hit = new Set(c.affectedStages);
  const title = lang === 'vi' ? 'Radar tác động thay đổi từ trình biên dịch' : 'Compiler-guided change impact diagram';
  const desc = lang === 'vi'
    ? 'Hiển thị các nút trong luồng PlaceOrder cần sửa khi thêm phí vận chuyển, VIP, mã giảm giá hoặc lớp bọc giờ làm việc.'
    : 'Highlights the exact PlaceOrder pipeline stages flagged by PureScript when business rules change.';

  const stages = [
    { id: 'validate', label: 'validateOrder', sub: evolve.promoCode ? '+Maybe Promo' : 'Unchanged' },
    { id: 'price', label: 'priceOrder', sub: [evolve.shipping && '+Shipping', evolve.vipFree && '+VIP'].filter(Boolean).join(' ') || 'Unchanged' },
    { id: 'ack', label: 'ackOrder', sub: evolve.shipping ? '+Total w/ Ship' : 'Unchanged' },
    { id: 'events', label: 'createEvents', sub: [evolve.shipping && '+ShipEvt', evolve.promoCode && '+Promo'].filter(Boolean).join(' ') || 'Unchanged' },
  ];
  const xs = [24, 208, 392, 576];

  const arrows = [0, 1, 2].map((i) => {
    const x1 = xs[i] + 156;
    const x2 = xs[i + 1];
    return `<path d="M ${x1} 120 L ${x2} 120" fill="none" stroke="var(--ink-2)" stroke-width="2" marker-end="url(#evo-arr-ink)"/>`;
  }).join('');

  const nodes = stages.map((st, i) => {
    const touched = hit.has(st.id);
    const stroke = touched ? 'var(--accent)' : 'var(--line-strong)';
    const fill = touched ? 'var(--accent-bg)' : 'var(--surface)';
    const badgeColor = touched ? 'var(--accent)' : 'var(--ok)';
    const badgeText = touched ? (lang === 'vi' ? 'COMPILER CHỈ RA' : 'GUIDED EDIT') : (lang === 'vi' ? 'AN TOÀN' : 'UNTOUCHED');
    return `<g data-node="evo-${st.id}">
      <rect x="${xs[i]}" y="72" width="156" height="96" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${touched ? '2' : '1.25'}"/>
      <text x="${xs[i] + 78}" y="96" text-anchor="middle" class="svg-mono" fill="${badgeColor}" font-size="9" font-weight="700">${badgeText}</text>
      <text x="${xs[i] + 78}" y="122" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(st.label)}</text>
      <text x="${xs[i] + 78}" y="146" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">${esc(st.sub)}</text>
    </g>`;
  }).join('');

  const wrapperBand = evolve.businessHours
    ? `<rect x="24" y="20" width="708" height="32" rx="8" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.5"/>
       <text x="378" y="40" text-anchor="middle" class="svg-mono svg-ok" font-size="11" font-weight="700">HTTPure Edge Wrapper: onlyDuringBusinessHours (Core 0 edits)</text>`
    : `<rect x="24" y="20" width="708" height="32" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 3"/>
       <text x="378" y="40" text-anchor="middle" class="svg-mono svg-muted" font-size="10">HTTPure Edge: direct workflow call</text>`;

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="evo-title evo-desc">
    <title id="evo-title">${esc(title)}</title>
    <desc id="evo-desc">${esc(desc)}</desc>
    ${defsArrows('evo')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)" />
    ${wrapperBand}
    ${arrows}
    ${nodes}
    <g data-node="evo-summary">
      <rect x="24" y="192" width="708" height="36" rx="8" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1"/>
      <text x="378" y="214" text-anchor="middle" class="svg-mono svg-ok" font-size="11" font-weight="700">${lang === 'vi' ? `Số mục trình biên dịch hướng dẫn: ${c.editsCount} · Lỗi im lặng: 0` : `Compiler-guided edits: ${c.editsCount} · Silent runtime bugs: 0`}</text>
    </g>
  </svg>`;
}

// Lesson 6 — Play Arena Case Blueprint + Live Type-Safety Analyzer SVG
export function renderBenchSvg(bench, lang = 'en') {
  const diag = computeBenchDiagnostics(bench);
  const title = lang === 'vi' ? 'Sơ đồ hệ thống của bài thực hành hiện tại' : 'Current architect bench case blueprint';
  const desc = lang === 'vi'
    ? 'Hiển thị trạng thái đạt hoặc lỗi của bốn lớp kiến trúc: Hàm toàn phần, Kiểu ADT, Đường ray lỗi và Cổng ranh giới.'
    : 'Shows pass or fail status across four layers: Total functions, ADT walls, Error rail, and Boundary DTO sandwich.';

  const l = bench.levers;
  const blocks = [
    { id: 'total', title: '1. Total Pipe', sub: l.totalOutput === 'total' ? 'Maybe (Safe)' : 'Partial (Crash)', ok: l.totalOutput === 'total' },
    { id: 'adt', title: '2. ADT Walls', sub: `${diag.illegalStates} illegal`, ok: diag.illegalStates === 0 },
    { id: 'rail', title: '3. Error Rail', sub: l.railMode === 'validation' && l.errorUnifier ? 'V + lmap' : (l.railMode === 'either' ? 'Either (1 err)' : 'Raw throw'), ok: l.railMode === 'validation' && l.errorUnifier },
    { id: 'edge', title: '4. Edge Gate', sub: `${diag.boundaryPct}% sealed`, ok: diag.boundaryPct === 100 },
  ];
  const xs = [24, 208, 392, 576];
  const arrows = [0, 1, 2].map((i) => `<path d="M ${xs[i] + 156} 88 L ${xs[i + 1]} 88" fill="none" stroke="${blocks[i].ok && blocks[i + 1].ok ? 'var(--ok)' : 'var(--ink-2)'}" stroke-width="2" marker-end="url(#${blocks[i].ok && blocks[i + 1].ok ? 'bnc-arr-ok' : 'bnc-arr-ink'})"/>`).join('');

  const cards = blocks.map((b, i) => `<g data-node="bench-${b.id}">
    <rect x="${xs[i]}" y="36" width="156" height="104" rx="10" fill="${b.ok ? 'var(--ok-bg)' : 'var(--err-bg)'}" stroke="${b.ok ? 'var(--ok)' : 'var(--err)'}" stroke-width="1.75"/>
    <text x="${xs[i] + 78}" y="68" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(b.title)}</text>
    <text x="${xs[i] + 78}" y="92" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="11" font-weight="700">${esc(b.sub)}</text>
    <text x="${xs[i] + 78}" y="118" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="10" font-weight="700">${b.ok ? (lang === 'vi' ? 'ĐẠT' : 'PASS') : (lang === 'vi' ? 'CẦN SỬA' : 'FIX ME')}</text>
  </g>`).join('');

  const bannerColor = diag.passed ? 'var(--ok)' : 'var(--err)';
  const bannerBg = diag.passed ? 'var(--ok-bg)' : 'var(--err-bg)';
  const msg = lang === 'vi' ? diag.compilerMsgVi : diag.compilerMsgEn;

  return `<svg viewBox="0 0 760 220" class="primer-svg" role="img" aria-labelledby="bnc-title bnc-desc">
    <title id="bnc-title">${esc(title)}</title>
    <desc id="bnc-desc">${esc(desc)}</desc>
    ${defsArrows('bnc')}
    <rect x="0" y="0" width="760" height="220" rx="12" fill="var(--sunk)" />
    ${arrows}
    ${cards}
    <g data-node="bench-status">
      <rect x="24" y="160" width="708" height="40" rx="8" fill="${bannerBg}" stroke="${bannerColor}" stroke-width="1.5"/>
      <text x="378" y="185" text-anchor="middle" class="svg-mono" fill="${bannerColor}" font-size="11" font-weight="700">${esc(msg)}</text>
    </g>
  </svg>`;
}

export function renderAnalyzerSvg(bench, lang = 'en') {
  const d = computeBenchDiagnostics(bench);
  const title = lang === 'vi' ? 'Biểu đồ đo độ an toàn kiểu trực tiếp' : 'Live type-safety analyzer gauges';
  const desc = lang === 'vi'
    ? 'Bốn thanh đo phần trăm phản ứng tức thời: Purity, Legal States, Error Rail và Boundary Wall.'
    : 'Four live proportional bars tracking Purity, Legal States, Error Rail, and Boundary Wall percentages.';

  const legalPct = Math.round(((6 - d.illegalStates) / 6) * 100);
  const bars = [
    { id: 'purity', label: lang === 'vi' ? 'Thuần khiết (Purity)' : 'Purity', pct: d.purityPct },
    { id: 'legal', label: lang === 'vi' ? 'Kiểu kín (Legal)' : 'Legal States', pct: legalPct },
    { id: 'rail', label: lang === 'vi' ? 'Đường ray lỗi (Rail)' : 'Error Rail', pct: d.errorCoveragePct },
    { id: 'edge', label: lang === 'vi' ? 'Ranh giới (Boundary)' : 'Boundary Wall', pct: d.boundaryPct },
  ];

  const rows = bars.map((b, i) => {
    const y = 24 + i * 32;
    const fillW = Math.max(8, Math.round((b.pct / 100) * 480));
    const color = b.pct === 100 ? 'var(--ok)' : (b.pct >= 55 ? 'var(--warn)' : 'var(--err)');
    return `<g>
      <text x="24" y="${y + 12}" class="svg-label" font-size="11" font-weight="600">${esc(b.label)}</text>
      <rect x="184" y="${y}" width="480" height="16" rx="8" fill="var(--sunk)" />
      <rect x="184" y="${y}" width="${fillW}" height="16" rx="8" fill="${color}" />
      <text x="732" y="${y + 12}" text-anchor="end" class="svg-mono" fill="${color}" font-size="11" font-weight="700">${b.pct}%</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 760 156" class="primer-svg analyzer-svg" role="img" aria-labelledby="an-title an-desc">
    <title id="an-title">${esc(title)}</title>
    <desc id="an-desc">${esc(desc)}</desc>
    <rect x="0" y="0" width="760" height="156" rx="12" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
    ${rows}
  </svg>`;
}
