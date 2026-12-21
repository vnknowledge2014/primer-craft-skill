// Accessible 2D SVG Renderers for Act III (Ch 09, Ch 10, Ch 12, Ch 13)
import {
  computeWorkflowDiState,
  computeFunctorState,
  computeTransformerState,
  computeBoss3Diagnostics,
} from '../model/act2to3Models.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function defs(p) {
  return `<defs>
    <marker id="${p}-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ink-2)"/></marker>
    <marker id="${p}-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ok)"/></marker>
    <marker id="${p}-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--err)"/></marker>
    <marker id="${p}-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--accent)"/></marker>
  </defs>`;
}

// Ch 09 — Partial Application DI Pipeline
export function renderWorkflowDiSvg(di, lang = 'en') {
  const c = computeWorkflowDiState(di);
  const title = lang === 'vi' ? 'Tiêm phụ thuộc bằng partial application' : 'Dependency injection via partial application';
  const desc = lang === 'vi'
    ? 'So sánh gắn sẵn dịch vụ ở đầu vào dây chuyền với OOP container ẩn phụ thuộc.'
    : 'Compares baking services into single-argument pipeline steps versus an OOP DI container.';

  if (!c.isPartial) {
    return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="di-t di-d">
      <title id="di-t">${esc(title)}</title>
      <desc id="di-d">${esc(desc)}</desc>
      ${defs('di')}
      <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
      <g data-node="di-oop">
        <rect x="148" y="44" width="464" height="160" rx="12" fill="var(--err-bg)" stroke="var(--err)" stroke-width="2"/>
        <text x="380" y="84" text-anchor="middle" class="svg-title" font-size="16" font-weight="700">PlaceOrderService (OOP Container)</text>
        <text x="380" y="114" text-anchor="middle" class="svg-mono svg-err" font-size="11" font-weight="700">constructor(db, http, logger)</text>
        <text x="380" y="144" text-anchor="middle" class="svg-label" font-size="11">${lang === 'vi' ? 'Ẩn 3 phụ thuộc bên trong · Cần 3 mock để unit test' : '3 hidden dependencies · Needs 3 stateful mocks'}</text>
        <text x="380" y="176" text-anchor="middle" class="svg-mono svg-err" font-size="12" font-weight="700">Mocks Needed: 3</text>
      </g>
    </svg>`;
  }

  const svcs = [
    { id: 'code', x: 24, label: 'checkCode', on: di.bakedCode },
    { id: 'addr', x: 272, label: 'checkAddr', on: di.bakedAddr },
    { id: 'price', x: 520, label: 'getPrice', on: di.bakedPrice },
  ];
  const topBoxes = svcs.map((s) => `<g data-node="di-${s.id}">
    <rect x="${s.x}" y="24" width="216" height="52" rx="8" fill="${s.on ? 'var(--accent-bg)' : 'var(--surface)'}" stroke="${s.on ? 'var(--accent)' : 'var(--line-strong)'}" stroke-width="1.5"/>
    <text x="${s.x + 108}" y="54" text-anchor="middle" class="svg-mono" fill="${s.on ? 'var(--accent)' : 'var(--muted)'}" font-size="11" font-weight="700">${s.on ? `Baked: ${s.label}` : `Missing: ${s.label}`}</text>
  </g>
  <path d="M ${s.x + 108} 76 L ${s.x + 108} 112" fill="none" stroke="${s.on ? 'var(--accent)' : 'var(--line-strong)'}" stroke-width="2" ${s.on ? '' : 'stroke-dasharray="4 3"'} marker-end="url(#di-${s.on ? 'acc' : 'ink'})"/>`).join('');

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="di-t di-d">
    <title id="di-t">${esc(title)}</title>
    <desc id="di-d">${esc(desc)}</desc>
    ${defs('di')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    ${topBoxes}
    <path d="M 240 160 L 268 160" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#di-ok)"/>
    <path d="M 488 160 L 516 160" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#di-ok)"/>
    <g data-node="di-p1"><rect x="24" y="116" width="216" height="88" rx="10" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/><text x="132" y="154" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">validateCode</text><text x="132" y="176" text-anchor="middle" class="svg-mono svg-ok" font-size="10">Raw -&gt; Code</text></g>
    <g data-node="di-p2"><rect x="272" y="116" width="216" height="88" rx="10" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/><text x="380" y="154" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">validateAddr</text><text x="380" y="176" text-anchor="middle" class="svg-mono svg-ok" font-size="10">Code -&gt; Valid</text></g>
    <g data-node="di-p3"><rect x="520" y="116" width="216" height="88" rx="10" fill="${c.readyPipe ? 'var(--ok-bg)' : 'var(--surface)'}" stroke="${c.readyPipe ? 'var(--ok)' : 'var(--warn)'}" stroke-width="1.75"/><text x="628" y="154" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">priceOrder</text><text x="628" y="176" text-anchor="middle" class="svg-mono" fill="${c.readyPipe ? 'var(--ok)' : 'var(--warn)'}" font-size="10">${c.readyPipe ? 'Valid -&gt; Priced (0 mocks)' : `Bake ${c.bakedCount}/3 first`}</text></g>
  </svg>`;
}

// Ch 10 — Functor & Bifunctor (map vs lmap)
export function renderFunctorSvg(func, lang = 'en') {
  const c = computeFunctorState(func);
  const title = lang === 'vi' ? 'Minh họa Functor map và Bifunctor lmap' : 'Functor map and Bifunctor lmap diagram';
  const desc = lang === 'vi'
    ? 'Cho thấy map chỉ đổi giá trị bên trong kênh Right còn lmap chỉ đổi kênh lỗi bên trái Left.'
    : 'Shows map transforming the Right value channel while lmap transforms the Left error channel.';
  const okCol = func.valueOk ? 'var(--ok)' : 'var(--err)';
  const okBg = func.valueOk ? 'var(--ok-bg)' : 'var(--err-bg)';
  const opBadge = func.op === 'map' ? 'map (+10)' : (func.op === 'lmap' ? 'lmap ValErr' : 'map identity');

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="fun-t fun-d">
    <title id="fun-t">${esc(title)}</title>
    <desc id="fun-d">${esc(desc)}</desc>
    ${defs('fun')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 272 116 L 484 116" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#fun-acc)"/>
    <rect x="304" y="88" width="152" height="22" rx="6" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1"/>
    <text x="380" y="103" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">${esc(opBadge)}</text>
    <g data-node="fun-in">
      <rect x="24" y="48" width="244" height="136" rx="12" fill="${okBg}" stroke="${okCol}" stroke-width="1.75"/>
      <text x="146" y="78" text-anchor="middle" class="svg-mono" fill="${okCol}" font-size="10" font-weight="700">INPUT (${esc(c.boxName)})</text>
      <text x="146" y="122" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="16" font-weight="700">${esc(c.inputStr)}</text>
      <text x="146" y="158" text-anchor="middle" class="svg-label" font-size="10">${func.valueOk ? 'Value slot active' : 'Empty / Error slot active'}</text>
    </g>
    <g data-node="fun-out">
      <rect x="488" y="48" width="248" height="136" rx="12" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
      <text x="612" y="78" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">OUTPUT</text>
      <text x="612" y="122" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="13" font-weight="700">${esc(c.outputStr.length > 26 ? c.outputStr.slice(0, 26) : c.outputStr)}</text>
      <text x="612" y="158" text-anchor="middle" class="svg-label" font-size="10">${esc(c.channelNote)}</text>
    </g>
    <g data-node="fun-note">
      <rect x="24" y="200" width="712" height="32" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
      <text x="380" y="220" text-anchor="middle" class="svg-mono svg-ink2" font-size="11">${esc(c.outputStr)}</text>
    </g>
  </svg>`;
}

// Ch 12 — Monad Transformer Stack vs Nested Pyramid
export function renderTransformerSvg(stack, lang = 'en') {
  const c = computeTransformerState(stack);
  const title = lang === 'vi' ? 'Chồng Monad Transformer phẳng so với lồng sâu' : 'Monad transformer stack vs nested pyramid';
  const desc = lang === 'vi'
    ? 'Xếp ReaderT Config, ExceptT Err và Aff thành một khối do phẳng thay vì 3 cấp lồng nhau.'
    : 'Stacks ReaderT Config, ExceptT Err, and Aff into a flat do block instead of three nested callbacks.';

  if (!c.isStack) {
    return `<svg viewBox="0 0 760 256" class="primer-svg" role="img" aria-labelledby="mt-t mt-d">
      <title id="mt-t">${esc(title)}</title>
      <desc id="mt-d">${esc(desc)}</desc>
      <rect x="0" y="0" width="760" height="256" rx="12" fill="var(--sunk)"/>
      <g data-zone="mt-p1"><rect x="24" y="24" width="712" height="208" rx="12" fill="var(--err-bg)" stroke="var(--err)" stroke-width="1.5"/><text x="44" y="48" class="svg-mono svg-err" font-size="11" font-weight="700">1. loadRow cfg \\row -&gt;</text></g>
      <g data-zone="mt-p2"><rect x="76" y="64" width="628" height="148" rx="10" fill="var(--warn-bg)" stroke="var(--warn)" stroke-width="1.5"/><text x="96" y="88" class="svg-mono svg-warn" font-size="11" font-weight="700">2.   case validate row of</text></g>
      <g data-node="mt-p3"><rect x="132" y="108" width="540" height="84" rx="8" fill="var(--surface)" stroke="var(--err)" stroke-width="1.75"/><text x="402" y="144" text-anchor="middle" class="svg-mono svg-err" font-size="13" font-weight="700">3.     case price ok of ... (Depth: ${c.depth})</text><text x="402" y="168" text-anchor="middle" class="svg-label" font-size="11">Hard to read, edit, or compose</text></g>
    </svg>`;
  }

  const trays = [
    { id: 'cfg', label: 'ReaderT Config', sub: 'ask', on: stack.needConfig, y: 28 },
    { id: 'err', label: 'ExceptT Err', sub: 'throwError', on: stack.needError, y: 96 },
    { id: 'aff', label: 'Aff (Async DB)', sub: 'liftAff', on: stack.needDb, y: 164 },
  ];
  const cards = trays.map((tr) => `<g data-node="mt-${tr.id}">
    <rect x="64" y="${tr.y}" width="632" height="52" rx="10" fill="${tr.on ? 'var(--ok-bg)' : 'var(--surface)'}" stroke="${tr.on ? 'var(--ok)' : 'var(--line)'}" stroke-width="${tr.on ? '1.75' : '1'}" ${tr.on ? '' : 'stroke-dasharray="4 3"'}/>
    <text x="92" y="${tr.y + 31}" class="svg-title" font-size="14" font-weight="700">${esc(tr.label)}</text>
    <text x="668" y="${tr.y + 31}" text-anchor="end" class="svg-mono" fill="${tr.on ? 'var(--ok)' : 'var(--muted)'}" font-size="11" font-weight="700">${tr.on ? esc(tr.sub) : 'off'}</text>
  </g>`).join('');

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="mt-t mt-d">
    <title id="mt-t">${esc(title)}</title>
    <desc id="mt-d">${esc(desc)}</desc>
    ${defs('mt')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 380 80 L 380 96" fill="none" stroke="var(--accent)" stroke-width="2"/>
    <path d="M 380 148 L 380 164" fill="none" stroke="var(--accent)" stroke-width="2"/>
    ${cards}
  </svg>`;
}

// Ch 13 — Act III Boss Blueprint + Analyzer
export function renderBoss3Svg(boss3, lang = 'en') {
  const d = computeBoss3Diagnostics(boss3);
  const l = boss3.levers;
  const title = lang === 'vi' ? 'Sơ đồ đấu trường Boss Phần III' : 'Act III boss placeorder rail diagram';
  const desc = lang === 'vi'
    ? 'Bốn trạm Phần III: Partial DI, lmap, Applicative V + traverse và Monad Transformer Stack.'
    : 'Four Act III gates: Partial DI, lmap error unification, Applicative V + traverse, and Transformer Stack.';

  const blocks = [
    { id: 'di', title: '1. Partial DI', sub: l.diMode === 'partial' ? '0 mocks' : 'Container', ok: d.diPct === 100 },
    { id: 'mp', title: '2. lmap Rail', sub: l.lmapUnified ? 'Unified Err' : 'Mismatched', ok: d.mapPct === 100 },
    { id: 'vl', title: '3. V + traverse', sub: d.valPct === 100 ? 'All lines' : l.valMode, ok: d.valPct === 100 },
    { id: 'st', title: '4. AppM Stack', sub: l.stackMode === 'transformer' ? 'Depth 1' : 'Pyramid', ok: d.stackPct === 100 },
  ];
  const xs = [24, 208, 392, 576];
  const arrows = [0, 1, 2].map((i) => `<path d="M ${xs[i] + 156} 88 L ${xs[i + 1]} 88" fill="none" stroke="${blocks[i].ok && blocks[i + 1].ok ? 'var(--ok)' : 'var(--ink-2)'}" stroke-width="2" marker-end="url(#b3-${blocks[i].ok && blocks[i + 1].ok ? 'ok' : 'ink'})"/>`).join('');
  const cards = blocks.map((b, i) => `<g data-node="b3-${b.id}">
    <rect x="${xs[i]}" y="36" width="156" height="104" rx="10" fill="${b.ok ? 'var(--ok-bg)' : 'var(--err-bg)'}" stroke="${b.ok ? 'var(--ok)' : 'var(--err)'}" stroke-width="1.75"/>
    <text x="${xs[i] + 78}" y="68" text-anchor="middle" class="svg-title" font-size="13" font-weight="700">${esc(b.title)}</text>
    <text x="${xs[i] + 78}" y="92" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="11" font-weight="700">${esc(b.sub)}</text>
    <text x="${xs[i] + 78}" y="118" text-anchor="middle" class="svg-mono" fill="${b.ok ? 'var(--ok)' : 'var(--err)'}" font-size="10" font-weight="700">${b.ok ? 'PASS' : 'FIX ME'}</text>
  </g>`).join('');
  const col = d.passed ? 'var(--ok)' : 'var(--err)';
  const bg = d.passed ? 'var(--ok-bg)' : 'var(--err-bg)';

  return `<svg viewBox="0 0 760 220" class="primer-svg" role="img" aria-labelledby="b3-t b3-d">
    <title id="b3-t">${esc(title)}</title>
    <desc id="b3-d">${esc(desc)}</desc>
    ${defs('b3')}
    <rect x="0" y="0" width="760" height="220" rx="12" fill="var(--sunk)"/>
    ${arrows}${cards}
    <g data-node="b3-status"><rect x="24" y="160" width="708" height="40" rx="8" fill="${bg}" stroke="${col}" stroke-width="1.5"/><text x="378" y="185" text-anchor="middle" class="svg-mono" fill="${col}" font-size="11" font-weight="700">${esc(lang === 'vi' ? d.msgVi : d.msgEn)}</text></g>
  </svg>`;
}

export function renderBoss3AnalyzerSvg(boss3, lang = 'en') {
  const d = computeBoss3Diagnostics(boss3);
  const title = lang === 'vi' ? 'Đồng hồ đo tiến độ Phần III' : 'Act III readiness analyzer gauges';
  const desc = lang === 'vi' ? 'Bốn thanh phần trăm cho Partial DI, lmap, V+traverse và Stack.' : 'Four live bars for Partial DI, lmap, V+traverse, and Transformer Stack.';
  const bars = [
    { label: 'Partial DI', pct: d.diPct },
    { label: 'lmap Rail', pct: d.mapPct },
    { label: 'V + traverse', pct: d.valPct },
    { label: 'AppM Stack', pct: d.stackPct },
  ];
  const rows = bars.map((b, i) => {
    const y = 24 + i * 32;
    const w = Math.max(8, Math.round((b.pct / 100) * 480));
    const col = b.pct === 100 ? 'var(--ok)' : (b.pct >= 50 ? 'var(--warn)' : 'var(--err)');
    return `<g><text x="24" y="${y + 12}" class="svg-label" font-size="11" font-weight="600">${b.label}</text><rect x="184" y="${y}" width="480" height="16" rx="8" fill="var(--sunk)"/><rect x="184" y="${y}" width="${w}" height="16" rx="8" fill="${col}"/><text x="732" y="${y + 12}" text-anchor="end" class="svg-mono" fill="${col}" font-size="11" font-weight="700">${b.pct}%</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 760 156" class="primer-svg analyzer-svg" role="img" aria-labelledby="b3an-t b3an-d">
    <title id="b3an-t">${esc(title)}</title>
    <desc id="b3an-d">${esc(desc)}</desc>
    <rect x="0" y="0" width="760" height="156" rx="12" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>
    ${rows}
  </svg>`;
}
