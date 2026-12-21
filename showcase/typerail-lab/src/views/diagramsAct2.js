// Accessible 2D SVG Renderers for Act II (Ch 06, Ch 07, Ch 08)
import { computeSmartCtorState, computeStateMachineState, computeAlgebraState } from '../model/act2to3Models.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function defs(p) {
  return `<defs>
    <marker id="${p}-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ink-2)"/></marker>
    <marker id="${p}-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--ok)"/></marker>
    <marker id="${p}-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--err)"/></marker>
    <marker id="${p}-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 8 5 L 1 9 z" fill="var(--accent)"/></marker>
  </defs>`;
}

// Ch 06 — Smart Constructor + Value Object vs Entity + Aggregate Root
export function renderSmartCtorSvg(smart, lang = 'en') {
  const c = computeSmartCtorState(smart);
  const title = lang === 'vi' ? 'Cổng Smart Constructor và gốc Aggregate' : 'Smart constructor gate and aggregate diagram';
  const desc = lang === 'vi'
    ? 'Kiểm tra mã WidgetCode qua hàm tạo thông minh, so sánh Value Object vs Entity và bảo vệ bất biến tại Aggregate Root.'
    : 'Validates WidgetCode through a smart constructor, compares Value Object vs Entity equality, and guards invariants at the root.';
  const gColor = c.codeValid ? 'var(--ok)' : 'var(--err)';
  const gBg = c.codeValid ? 'var(--ok-bg)' : 'var(--err-bg)';
  const eqColor = c.eqSafe ? 'var(--ok)' : 'var(--warn)';
  const eqBg = c.eqSafe ? 'var(--ok-bg)' : 'var(--warn-bg)';
  const aggColor = smart.aggregateRoot ? 'var(--ok)' : 'var(--err)';
  const aggBg = smart.aggregateRoot ? 'var(--ok-bg)' : 'var(--err-bg)';

  return `<svg viewBox="0 0 760 256" class="primer-svg" role="img" aria-labelledby="smc-t smc-d">
    <title id="smc-t">${esc(title)}</title>
    <desc id="smc-d">${esc(desc)}</desc>
    ${defs('smc')}
    <rect x="0" y="0" width="760" height="256" rx="12" fill="var(--sunk)"/>
    <path d="M 180 76 L 220 76" fill="none" stroke="${gColor}" stroke-width="2" marker-end="url(#smc-${c.codeValid ? 'ok' : 'err'})"/>
    <path d="M 444 76 L 484 76" fill="none" stroke="${aggColor}" stroke-width="2" marker-end="url(#smc-${smart.aggregateRoot ? 'ok' : 'err'})"/>
    <g data-node="smc-in">
      <rect x="24" y="36" width="156" height="80" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/>
      <text x="102" y="64" text-anchor="middle" class="svg-muted" font-size="10" font-weight="700">RAW INPUT</text>
      <text x="102" y="92" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="16" font-weight="700">"${esc(smart.sample)}"</text>
    </g>
    <g data-node="smc-gate">
      <rect x="224" y="36" width="220" height="80" rx="10" fill="${gBg}" stroke="${gColor}" stroke-width="1.75"/>
      <text x="334" y="62" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">mkWidgetCode (Gate)</text>
      <text x="334" y="84" text-anchor="middle" class="svg-mono" fill="${gColor}" font-size="10" font-weight="700">${c.codeValid ? 'Right WidgetCode' : 'Left InvalidCode'}</text>
      <text x="334" y="102" text-anchor="middle" class="svg-label" font-size="9">${c.codeValid ? '^W[0-9]{4}$ OK' : 'Raw ctor hidden'}</text>
    </g>
    <g data-node="smc-agg">
      <rect x="488" y="36" width="248" height="80" rx="10" fill="${aggBg}" stroke="${aggColor}" stroke-width="1.75"/>
      <text x="612" y="62" text-anchor="middle" class="svg-title" font-size="12" font-weight="700">Order Aggregate Root</text>
      <text x="612" y="84" text-anchor="middle" class="svg-mono" fill="${aggColor}" font-size="10" font-weight="700">${smart.aggregateRoot ? 'Invariants guarded (0 broken)' : 'BYPASSED (2 rules broken)'}</text>
      <text x="612" y="102" text-anchor="middle" class="svg-label" font-size="9">${smart.aggregateRoot ? 'Single entry: addOrderLine' : 'Direct array mutation allowed'}</text>
    </g>
    <g data-node="smc-eq">
      <rect x="24" y="148" width="712" height="84" rx="10" fill="${eqBg}" stroke="${eqColor}" stroke-width="1.5"/>
      <text x="44" y="176" class="svg-mono" fill="${eqColor}" font-size="11" font-weight="700">${smart.eqMode === 'entity' ? 'ENTITY EQUALITY (by CustomerId)' : 'VALUE OBJECT EQUALITY (all fields)'}</text>
      <text x="44" y="200" class="svg-title" font-size="13" font-weight="700">${esc(smart.addressChanged ? (lang === 'vi' ? 'Đã đổi địa chỉ khách hàng -> So sánh bản cũ & bản mới:' : 'Address changed -> Comparing old vs updated:') : (lang === 'vi' ? 'Giữ nguyên địa chỉ -> So sánh hai bản sao:' : 'Address unchanged -> Comparing two copies:'))}</text>
      <text x="712" y="196" text-anchor="end" class="svg-mono" fill="${eqColor}" font-size="14" font-weight="700">${esc(c.eqResult.split(' ')[0])}</text>
      <text x="44" y="220" class="svg-label" font-size="10">${esc(c.eqResult)}</text>
    </g>
  </svg>`;
}

// Ch 07 — Typed Cart State Machine
export function renderStateMachineSvg(fsm, lang = 'en') {
  const c = computeStateMachineState(fsm);
  const title = lang === 'vi' ? 'Máy trạng thái giỏ hàng bằng kiểu' : 'Typed shopping cart state machine';
  const desc = lang === 'vi'
    ? 'Ba kiểu trạng thái tách biệt: EmptyCart, ActiveCart và PaidCart; chặn thanh toán rỗng và trả tiền lặp.'
    : 'Three distinct types: EmptyCart, ActiveCart, and PaidCart preventing empty or double payments.';

  const nodes = [
    { id: 'empty', x: 24, name: 'EmptyCart', sub: '0 items' },
    { id: 'active', x: 272, name: 'ActiveCart', sub: `${Math.max(1, c.itemsCount)} item(s)` },
    { id: 'paid', x: 520, name: 'PaidCart', sub: 'Receipt locked' },
  ];
  const cards = nodes.map((n) => {
    const active = c.cartState === n.id;
    return `<g data-node="fsm-${n.id}">
      <rect x="${n.x}" y="52" width="216" height="104" rx="12" fill="${active ? 'var(--accent-bg)' : 'var(--surface)'}" stroke="${active ? 'var(--accent)' : 'var(--line-strong)'}" stroke-width="${active ? '2.25' : '1.25'}"/>
      <text x="${n.x + 108}" y="82" text-anchor="middle" class="svg-mono" fill="${active ? 'var(--accent)' : 'var(--muted)'}" font-size="10" font-weight="700">${active ? 'CURRENT STATE' : 'TYPE'}</text>
      <text x="${n.x + 108}" y="110" text-anchor="middle" class="svg-title" font-size="15" font-weight="700">${n.name}</text>
      <text x="${n.x + 108}" y="134" text-anchor="middle" class="svg-mono svg-ink2" font-size="11">${esc(active ? `${c.itemsCount} item(s)` : n.sub)}</text>
    </g>`;
  }).join('');

  const bannerColor = c.lastBlocked ? 'var(--ok)' : (c.typedMode ? 'var(--accent)' : 'var(--err)');
  const bannerBg = c.lastBlocked ? 'var(--ok-bg)' : (c.typedMode ? 'var(--accent-bg)' : 'var(--err-bg)');
  const bannerText = c.lastBlocked
    ? (lang === 'vi' ? 'COMPILER CHẶN: không thể thực hiện bước chuyển này!' : 'COMPILER BLOCKED: illegal transition rejected!')
    : (c.typedMode
        ? (lang === 'vi' ? `Hợp lệ: chặn 3 bước chuyển sai · Đang ở ${c.cartState}` : `Typed mode: 3 illegal transitions blocked · State: ${c.cartState}`)
        : (lang === 'vi' ? 'Cảnh báo: Cờ boolean cho phép thanh toán giỏ rỗng & trả 2 lần!' : 'Warning: Boolean flags allow empty pay & double pay!'));

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="fsm-t fsm-d">
    <title id="fsm-t">${esc(title)}</title>
    <desc id="fsm-d">${esc(desc)}</desc>
    ${defs('fsm')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <path d="M 240 104 L 268 104" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#fsm-ok)"/>
    <path d="M 488 104 L 516 104" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#fsm-ok)"/>
    <rect x="234" y="24" width="60" height="18" rx="4" fill="var(--sunk)"/>
    <text x="254" y="37" text-anchor="middle" class="svg-mono svg-ok" font-size="10" font-weight="700">addItem</text>
    <rect x="476" y="24" width="60" height="18" rx="4" fill="var(--sunk)"/>
    <text x="502" y="37" text-anchor="middle" class="svg-mono svg-ok" font-size="10" font-weight="700">payCart</text>
    ${cards}
    <g data-node="fsm-banner">
      <rect x="24" y="180" width="712" height="44" rx="8" fill="${bannerBg}" stroke="${bannerColor}" stroke-width="1.5"/>
      <text x="380" y="207" text-anchor="middle" class="svg-mono" fill="${bannerColor}" font-size="11" font-weight="700">${esc(bannerText)}</text>
    </g>
  </svg>`;
}

// Ch 08 — Semigroup / Monoid Associativity & Foldable Reduction
export function renderMonoidFoldSvg(alg, lang = 'en') {
  const c = computeAlgebraState(alg);
  const title = alg.view === 'monoid'
    ? (lang === 'vi' ? 'Định luật kết hợp Semigroup và Monoid' : 'Semigroup associativity and Monoid identity')
    : (lang === 'vi' ? 'Phép gập Foldable foldl và foldr' : 'Foldable foldl and foldr reduction diagram');
  const desc = lang === 'vi'
    ? 'So sánh hai cách đặt ngoặc kết hợp của Monoid hoặc thứ tự gập danh sách [10, 20, 30] thành 60.'
    : 'Compares Monoid parenthesizations or foldl vs foldr reducing [10, 20, 30] to 60.';

  if (alg.view === 'fold') {
    const isLeft = alg.foldDir === 'foldl';
    return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="alg-t alg-d">
      <title id="alg-t">${esc(title)}</title>
      <desc id="alg-d">${esc(desc)}</desc>
      ${defs('alg')}
      <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
      <path d="M 192 84 L 228 84" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#alg-acc)"/>
      <path d="M 396 84 L 432 84" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#alg-acc)"/>
      <path d="M 600 84 L 628 84" fill="none" stroke="var(--ok)" stroke-width="2" marker-end="url(#alg-ok)"/>
      <g data-node="fld-0"><rect x="24" y="44" width="168" height="80" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.5"/><text x="108" y="72" text-anchor="middle" class="svg-muted" font-size="10" font-weight="700">${isLeft ? 'STEP 1 (LEFT)' : 'STEP 1 (RIGHT)'}</text><text x="108" y="100" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="14" font-weight="700">${isLeft ? '0 + 10 = 10' : '30 + 0 = 30'}</text></g>
      <g data-node="fld-1"><rect x="232" y="44" width="164" height="80" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/><text x="314" y="72" text-anchor="middle" class="svg-accent" font-size="10" font-weight="700">STEP 2</text><text x="314" y="100" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="14" font-weight="700">${isLeft ? '10 + 20 = 30' : '20 + 30 = 50'}</text></g>
      <g data-node="fld-2"><rect x="436" y="44" width="164" height="80" rx="10" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="1.5"/><text x="518" y="72" text-anchor="middle" class="svg-accent" font-size="10" font-weight="700">STEP 3</text><text x="518" y="100" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="14" font-weight="700">${isLeft ? '30 + 30 = 60' : '10 + 50 = 60'}</text></g>
      <g data-node="fld-out"><rect x="632" y="44" width="104" height="80" rx="10" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="2"/><text x="684" y="72" text-anchor="middle" class="svg-ok" font-size="10" font-weight="700">TOTAL</text><text x="684" y="102" text-anchor="middle" class="svg-mono svg-ok" font-size="22" font-weight="700">60</text></g>
      <g data-node="fld-expr"><rect x="24" y="160" width="712" height="56" rx="10" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/><text x="380" y="193" text-anchor="middle" class="svg-mono svg-ink2" font-size="13" font-weight="700">${esc(alg.foldDir)} (+) 0 [10,20,30]  =&gt;  ${esc(c.foldExpr)}</text></g>
    </svg>`;
  }

  return `<svg viewBox="0 0 760 248" class="primer-svg" role="img" aria-labelledby="alg-t alg-d">
    <title id="alg-t">${esc(title)}</title>
    <desc id="alg-d">${esc(desc)}</desc>
    ${defs('alg')}
    <rect x="0" y="0" width="760" height="248" rx="12" fill="var(--sunk)"/>
    <g data-node="mon-left">
      <rect x="24" y="36" width="328" height="108" rx="10" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.75"/>
      <text x="188" y="64" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">LEFT GROUPING</text>
      <text x="188" y="96" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="16" font-weight="700">(10 ${esc(c.op)} 20) ${esc(c.op)} 30</text>
      <text x="188" y="124" text-anchor="middle" class="svg-mono svg-ok" font-size="14" font-weight="700">= ${c.assocLeft}</text>
    </g>
    <rect x="360" y="72" width="40" height="36" rx="8" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.5"/>
    <text x="380" y="95" text-anchor="middle" class="svg-mono svg-ok" font-size="16" font-weight="700">==</text>
    <g data-node="mon-right">
      <rect x="408" y="36" width="328" height="108" rx="10" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.75"/>
      <text x="572" y="64" text-anchor="middle" class="svg-mono svg-accent" font-size="10" font-weight="700">RIGHT GROUPING</text>
      <text x="572" y="96" text-anchor="middle" class="svg-mono" fill="var(--ink)" font-size="16" font-weight="700">10 ${esc(c.op)} (20 ${esc(c.op)} 30)</text>
      <text x="572" y="124" text-anchor="middle" class="svg-mono svg-ok" font-size="14" font-weight="700">= ${c.assocRight}</text>
    </g>
    <g data-node="mon-id">
      <rect x="24" y="168" width="712" height="52" rx="10" fill="var(--ok-bg)" stroke="var(--ok)" stroke-width="1.5"/>
      <text x="380" y="199" text-anchor="middle" class="svg-mono svg-ok" font-size="12" font-weight="700">Monoid Identity: x ${esc(c.op)} ${esc(c.mempty)} == x  ·  Law verified: ${c.lawsOk ? 'TRUE' : 'FALSE'}</text>
    </g>
  </svg>`;
}
