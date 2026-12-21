// Accessible Editorial 2D SVG Renderers for Act I (Ch 01, Ch 03, Ch 04)
// Obeys primer-diagrams: role="img", <title> first child, 4px grid, orthogonal <path> only.

import {
  computeStormState,
  computeRecursionState,
  computeBoss1Diagnostics,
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

// Ch 01 — Event Storming Board vs DB-First Anti-Pattern
export function renderEventStormSvg(storm, lang = 'en') {
  const c = computeStormState(storm);
  const title = lang === 'vi' ? 'Bảng Event Storming và ngữ cảnh giới hạn' : 'Event Storming and bounded context map';
  const desc = lang === 'vi'
    ? 'So sánh bảng SQL trộn 3 ngữ cảnh với luồng Lệnh -> Workflow -> Sự kiện miền và từ vựng riêng của từng Ngữ cảnh.'
    : 'Compares a coupled SQL table against Command -> Workflow -> Domain Events and per-context dialects.';

  if (!c.isDdd) {
    return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="storm-title storm-desc">
      <title id="storm-title">${esc(title)}</title>
      <desc id="storm-desc">${esc(desc)}</desc>
      ${defsArrows('storm')}
      <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)"/>
      <path d="M 200 72 L 260 72 L 260 112" fill="none" stroke="var(--err)" stroke-width="2" marker-end="url(#storm-arr-err)"/>
      <path d="M 560 72 L 500 72 L 500 112" fill="none" stroke="var(--err)" stroke-width="2" marker-end="url(#storm-arr-err)"/>
      <path d="M 380 212 L 380 232" fill="none" stroke="var(--err)" stroke-width="2"/>
      <g data-node="storm-sales">
        <rect x="24" y="40" width="176" height="60" rx="8" fill="var(--surface)" stroke="var(--err)" stroke-width="1.5"/>
        <text x="112" y="66" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">${lang === 'vi' ? 'Đội Bán hàng' : 'Sales Team'}</text>
        <text x="112" y="84" text-anchor="middle" class="svg-mono svg-err" font-size="10">"Order" = Cart</text>
      </g>
      <g data-node="storm-ship">
        <rect x="560" y="40" width="176" height="60" rx="8" fill="var(--surface)" stroke="var(--err)" stroke-width="1.5"/>
        <text x="648" y="66" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">${lang === 'vi' ? 'Đội Giao vận' : 'Shipping Team'}</text>
        <text x="648" y="84" text-anchor="middle" class="svg-mono svg-err" font-size="10">"Order" = Box</text>
      </g>
      <g data-node="storm-db">
        <rect x="196" y="116" width="368" height="96" rx="10" fill="var(--err-bg)" stroke="var(--err)" stroke-width="2"/>
        <text x="380" y="144" text-anchor="middle" class="svg-mono svg-err" font-size="11" font-weight="700">TABLE orders (18 COUPLED COLUMNS)</text>
        <text x="380" y="166" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">id, email, weight_kg, invoice_pdf, status...</text>
        <text x="380" y="190" text-anchor="middle" class="svg-label" font-size="11" font-weight="600">${lang === 'vi' ? 'Xung đột thuật ngữ: 3 · Sự kiện miền: 0' : 'Jargon collisions: 3 · Domain events: 0'}</text>
      </g>
      <g data-node="storm-warn">
        <rect x="140" y="228" width="480" height="28" rx="6" fill="var(--warn-bg)" stroke="var(--warn)" stroke-width="1"/>
        <text x="380" y="246" text-anchor="middle" class="svg-mono svg-warn" font-size="10" font-weight="700">${lang === 'vi' ? 'Sửa 1 cột làm gãy cả 3 phòng ban' : 'Changing one column breaks all three teams'}</text>
      </g>
    </svg>`;
  }

  const dialectCards = [
    { id: 'orderTaking', x: 24, label: lang === 'vi' ? 'Nhận đơn' : 'Order-Taking', sub: 'ValidatedOrder' },
    { id: 'shipping', x: 272, label: lang === 'vi' ? 'Giao vận' : 'Shipping', sub: 'ShippingPackage' },
    { id: 'billing', x: 520, label: lang === 'vi' ? 'Hóa đơn' : 'Billing', sub: 'BillableInvoice' },
  ];

  const dialects = dialectCards.map((d) => {
    const active = storm.contextLens === d.id;
    return `<g data-node="ctx-${d.id}">
      <rect x="${d.x}" y="176" width="216" height="72" rx="10" fill="${active ? 'var(--accent-bg)' : 'var(--surface)'}" stroke="${active ? 'var(--accent)' : 'var(--line-strong)'}" stroke-width="${active ? '2' : '1.25'}"/>
      <text x="${d.x + 108}" y="202" text-anchor="middle" class="svg-mono" fill="${active ? 'var(--accent)' : 'var(--muted)'}" font-size="9" font-weight="700">${active ? (lang === 'vi' ? 'NGỮ CẢNH ĐANG XEM' : 'ACTIVE DIALECT') : 'BOUNDED CONTEXT'}</text>
      <text x="${d.x + 108}" y="222" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(d.label)}</text>
      <text x="${d.x + 108}" y="238" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">${esc(d.sub)}</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 760 272" class="primer-svg" role="img" aria-labelledby="storm-title storm-desc">
    <title id="storm-title">${esc(title)}</title>
    <desc id="storm-desc">${esc(desc)}</desc>
    ${defsArrows('storm')}
    <rect x="0" y="0" width="760" height="272" rx="12" fill="var(--sunk)"/>
    <path d="M 212 80 L 268 80" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#storm-arr-accent)"/>
    <path d="M 484 80 L 540 80" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#storm-arr-ok)"/>
    <path d="M 376 132 L 376 156 L 132 156 L 132 172" fill="none" stroke="var(--line-strong)" stroke-width="1.5" marker-end="url(#storm-arr-ink)"/>
    <path d="M 376 132 L 376 172" fill="none" stroke="var(--line-strong)" stroke-width="1.5" marker-end="url(#storm-arr-ink)"/>
    <path d="M 376 132 L 376 156 L 628 156 L 628 172" fill="none" stroke="var(--line-strong)" stroke-width="1.5" marker-end="url(#storm-arr-ink)"/>
    <g data-node="storm-cmd">
      <rect x="24" y="32" width="188" height="96" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.75"/>
      <text x="118" y="58" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">COMMAND</text>
      <text x="118" y="84" text-anchor="middle" class="svg-title" font-size="14" font-weight="700">PlaceOrder</text>
      <text x="118" y="106" text-anchor="middle" class="svg-label" font-size="10">${lang === 'vi' ? 'Yêu cầu từ khách' : 'Incoming request'}</text>
    </g>
    <g data-node="storm-wf">
      <rect x="272" y="32" width="212" height="96" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/>
      <text x="378" y="58" text-anchor="middle" class="svg-mono svg-muted" font-size="10" font-weight="700">WORKFLOW</text>
      <text x="378" y="84" text-anchor="middle" class="svg-title" font-size="14" font-weight="700">Order-Taking</text>
      <text x="378" y="106" text-anchor="middle" class="svg-label" font-size="10">${lang === 'vi' ? '1 ngữ cảnh · 0 xung đột' : '1 dialect · 0 clashes'}</text>
    </g>
    <g data-node="storm-evts">
      <rect x="544" y="32" width="192" height="96" rx="10" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.75"/>
      <text x="640" y="54" text-anchor="middle" class="svg-mono svg-ok" font-size="10" font-weight="700">DOMAIN EVENTS</text>
      <text x="640" y="76" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">OrderPlaced</text>
      <text x="640" y="94" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">OrderAcknowledged</text>
      <text x="640" y="112" text-anchor="middle" class="svg-mono svg-ink2" font-size="10">BillableOrderPlaced</text>
    </g>
    ${dialects}
  </svg>`;
}

// Ch 03 — List Pattern Matching & Tail Recursion Visualizer
export function renderRecursionSvg(rec, lang = 'en') {
  const c = computeRecursionState(rec);
  const title = lang === 'vi' ? 'Minh họa khớp mẫu List và đệ quy đuôi' : 'List pattern matching and tail recursion diagram';
  const desc = lang === 'vi'
    ? 'Theo dõi danh sách 10 : 20 : 30 : Nil rút gọn từng bước và cộng dồn vào acc bằng đệ quy đuôi hoặc vòng lặp biến đổi.'
    : 'Traces 10 : 20 : 30 : Nil folding into acc step by step using tail recursion or a mutable loop.';

  const cells = [
    { val: '10', idx: 0 },
    { val: '20', idx: 1 },
    { val: '30', idx: 2 },
    { val: 'Nil', idx: 3 },
  ];
  const xs = [24, 196, 368, 540];
  const cellW = 140;

  const arrows = [0, 1, 2].map((i) => `<path d="M ${xs[i] + cellW} 104 L ${xs[i + 1]} 104" fill="none" stroke="var(--ink-2)" stroke-width="2" marker-end="url(#rec-arr-ink)"/>`).join('');

  const boxes = cells.map((cell, i) => {
    const isActive = i === c.step;
    const isDone = i < c.step;
    const isNil = i === 3;
    const stroke = isActive
      ? (c.isTail ? 'var(--accent)' : 'var(--err)')
      : (isDone ? 'var(--ok)' : 'var(--line-strong)');
    const fill = isActive
      ? (c.isTail ? 'var(--accent-bg)' : 'var(--err-bg)')
      : (isDone ? 'var(--ok-bg)' : 'var(--surface)');
    const tag = isActive
      ? (isNil ? (lang === 'vi' ? 'ĐIỂM DỪNG' : 'BASE CASE') : (c.isTail ? 'HEAD (x)' : 'i++'))
      : (isDone ? (lang === 'vi' ? 'ĐÃ CỘNG' : 'ADDED') : (isNil ? 'END' : 'TAIL (xs)'));
    return `<g data-node="rec-c${i}">
      <rect x="${xs[i]}" y="60" width="${cellW}" height="88" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${isActive ? '2' : '1.25'}"/>
      <text x="${xs[i] + cellW / 2}" y="84" text-anchor="middle" class="svg-mono" fill="${isActive ? stroke : 'var(--muted)'}" font-size="9" font-weight="700">${esc(tag)}</text>
      <text x="${xs[i] + cellW / 2}" y="114" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="20" font-weight="700">${cell.val}</text>
      <text x="${xs[i] + cellW / 2}" y="134" text-anchor="middle" class="svg-label" font-size="10">${isNil ? '[]' : `Cons ${cell.val}`}</text>
    </g>`;
  }).join('');

  const pipeText = rec.pipeOrder
    ? 'sumPrices &gt;&gt;&gt; addTax &gt;&gt;&gt; showUsd'
    : 'showUsd &lt;&lt;&lt; addTax &lt;&lt;&lt; sumPrices';

  return `<svg viewBox="0 0 760 264" class="primer-svg" role="img" aria-labelledby="rec-title rec-desc">
    <title id="rec-title">${esc(title)}</title>
    <desc id="rec-desc">${esc(desc)}</desc>
    ${defsArrows('rec')}
    <rect x="0" y="0" width="760" height="264" rx="12" fill="var(--sunk)"/>
    <g data-node="rec-head-banner">
      <rect x="24" y="16" width="712" height="32" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
      <text x="40" y="36" class="svg-mono svg-accent" font-size="11" font-weight="700">${esc(c.patternMatched)}</text>
      <text x="720" y="36" text-anchor="end" class="svg-mono svg-ink2" font-size="11">${pipeText}</text>
    </g>
    ${arrows}
    ${boxes}
    <g data-node="rec-acc">
      <rect x="24" y="176" width="712" height="64" rx="10" fill="${c.isTail ? 'var(--ok-bg)' : 'var(--err-bg)'}" stroke="${c.isTail ? 'var(--ok)' : 'var(--err)'}" stroke-width="1.5"/>
      <text x="48" y="204" class="svg-mono" fill="${c.isTail ? 'var(--ok)' : 'var(--err)'}" font-size="13" font-weight="700">${c.isTail ? `acc = ${c.acc}` : `mut total = ${c.acc} (mutations: ${c.mutations})`}</text>
      <text x="48" y="224" class="svg-label" font-size="11">${c.done ? (c.isTail ? (lang === 'vi' ? 'Hoàn tất: trả về 60 với 0 biến đột biến!' : 'Done: returned 60 with 0 mutations!') : (lang === 'vi' ? `Hoàn tất: trả về 60 (${c.mutations} lần đột biến)` : `Done: returned 60 (${c.mutations} mutations)`)) : (c.isTail ? (lang === 'vi' ? 'Lời gọi cuối -> Tối ưu O(1) stack' : 'Tail call -> O(1) stack frame') : (lang === 'vi' ? 'Ghi đè biến i và total tại chỗ' : 'Overwrites i and total in place'))}</text>
      <text x="712" y="214" text-anchor="end" class="svg-mono" fill="${c.isTail ? 'var(--ok)' : 'var(--err)'}" font-size="18" font-weight="700">${c.stackSpace}</text>
    </g>
  </svg>`;
}

// Ch 04 — Act I Boss Blueprint + 4-bar Analyzer
export function renderBoss1Svg(boss1, lang = 'en') {
  const d = computeBoss1Diagnostics(boss1);
  const l = boss1.levers;
  const title = lang === 'vi' ? 'Sơ đồ đấu trường Boss Phần I' : 'Act I boss arena architecture diagram';
  const desc = lang === 'vi'
    ? 'Bốn lớp nền tảng Phần I: Sự kiện miền, Hàm thuần, Toàn phần + Curried và Đệ quy đuôi.'
    : 'Four Act I foundation gates: Event Storming, Purity, Totality plus Currying, and Tail Recursion.';

  const blocks = [
    { id: 'ev', title: '1. Events', sub: l.designMode === 'eventStorm' ? 'Event Storm' : 'DB-First Table', ok: l.designMode === 'eventStorm' },
    { id: 'pu', title: '2. Purity', sub: l.purity === 'pure' ? 'Sealed Pipe' : 'Global Leak', ok: l.purity === 'pure' },
    { id: 'to', title: '3. Totality', sub: l.totality === 'total' ? (l.curried ? 'Maybe+Curry' : 'Maybe only') : 'Partial Crash', ok: l.totality === 'total' && l.curried },
    { id: 'tr', title: '4. Recursion', sub: l.iteration === 'tailRec' ? 'TailRec O(1)' : 'Mutable Loop', ok: l.iteration === 'tailRec' },
  ];
  const xs = [24, 208, 392, 576];
  const arrows = [0, 1, 2].map((i) => `<path d="M ${xs[i] + 156} 88 L ${xs[i + 1]} 88" fill="none" stroke="${blocks[i].ok && blocks[i + 1].ok ? 'var(--ok)' : 'var(--ink-2)'}" stroke-width="2" marker-end="url(#${blocks[i].ok && blocks[i + 1].ok ? 'b1-arr-ok' : 'b1-arr-ink'})"/>`).join('');

  const cards = blocks.map((b, i) => `<g data-node="b1-${b.id}">
    <rect x="${xs[i]}" y="36" width="156" height="104" rx="10" fill="${b.ok ? 'var(--ok-bg)' : 'var(--err-bg)'}" stroke="${b.ok ? 'var(--ok)' : 'var(--err)'}" stroke-width="1.75"/>
    <text x="${xs[i] + 78}" y="68" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(b.title)}</text>
    <text x="${xs[i] + 78}" y="92" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="11" font-weight="700">${esc(b.sub)}</text>
    <text x="${xs[i] + 78}" y="118" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="10" font-weight="700">${b.ok ? (lang === 'vi' ? 'ĐẠT' : 'PASS') : (lang === 'vi' ? 'CẦN SỬA' : 'FIX ME')}</text>
  </g>`).join('');

  const msg = lang === 'vi' ? d.msgVi : d.msgEn;
  const col = d.passed ? 'var(--ok)' : 'var(--err)';
  const bg = d.passed ? 'var(--ok-bg)' : 'var(--err-bg)';

  return `<svg viewBox="0 0 760 220" class="primer-svg" role="img" aria-labelledby="b1-title b1-desc">
    <title id="b1-title">${esc(title)}</title>
    <desc id="b1-desc">${esc(desc)}</desc>
    ${defsArrows('b1')}
    <rect x="0" y="0" width="760" height="220" rx="12" fill="var(--sunk)"/>
    ${arrows}
    ${cards}
    <g data-node="b1-status">
      <rect x="24" y="160" width="708" height="40" rx="8" fill="${bg}" stroke="${col}" stroke-width="1.5"/>
      <text x="378" y="185" text-anchor="middle" class="svg-mono" fill="${col}" font-size="11" font-weight="700">${esc(msg)}</text>
    </g>
  </svg>`;
}

export function renderBoss1AnalyzerSvg(boss1, lang = 'en') {
  const d = computeBoss1Diagnostics(boss1);
  const title = lang === 'vi' ? 'Biểu đồ sẵn sàng Phần I' : 'Act I readiness analyzer gauges';
  const desc = lang === 'vi'
    ? 'Bốn thanh phần trăm cho Sự kiện miền, Hàm thuần, Toàn phần và Bất biến.'
    : 'Four live percentage bars for Event Clarity, Purity, Totality, and Immutability.';

  const bars = [
    { label: lang === 'vi' ? 'Sự kiện (Events)' : 'Event Clarity', pct: d.eventPct },
    { label: lang === 'vi' ? 'Thuần khiết (Purity)' : 'Purity', pct: d.purityPct },
    { label: lang === 'vi' ? 'Toàn phần (Totality)' : 'Totality', pct: d.totalityPct },
    { label: lang === 'vi' ? 'Bất biến (TailRec)' : 'Immutability', pct: d.immutabilityPct },
  ];

  const rows = bars.map((b, i) => {
    const y = 24 + i * 32;
    const fillW = Math.max(8, Math.round((b.pct / 100) * 480));
    const color = b.pct === 100 ? 'var(--ok)' : (b.pct >= 55 ? 'var(--warn)' : 'var(--err)');
    return `<g>
      <text x="24" y="${y + 12}" class="svg-label" font-size="11" font-weight="600">${esc(b.label)}</text>
      <rect x="184" y="${y}" width="480" height="16" rx="8" fill="var(--sunk)"/>
      <rect x="184" y="${y}" width="${fillW}" height="16" rx="8" fill="${color}"/>
      <text x="732" y="${y + 12}" text-anchor="end" class="svg-mono" fill="${color}" font-size="11" font-weight="700">${b.pct}%</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 760 156" class="primer-svg analyzer-svg" role="img" aria-labelledby="b1an-title b1an-desc">
    <title id="b1an-title">${esc(title)}</title>
    <desc id="b1an-desc">${esc(desc)}</desc>
    <rect x="0" y="0" width="760" height="156" rx="12" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
    ${rows}
  </svg>`;
}
