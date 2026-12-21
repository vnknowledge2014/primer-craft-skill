// Pure Domain Engine for TypeRail Lab v3 (ZERO DOM or browser imports)
// Synthesizes PureScript FP (Scalfani, Ch 1-30) and Functional DDD (Wlaschin, Ch 1-13)

import { computeBoss3Diagnostics } from './act2to3Models.js';

export const STORAGE_KEY = 'typerail_lab_v4';
export const LEGACY_STORAGE_KEY_V3 = 'typerail_lab_v3';
export const LEGACY_STORAGE_KEY_V2 = 'typerail_lab_v2';
export const SCHEMA_VERSION = 4;

export const LIVE_CHAPTER_IDS = [
  'ch01', 'ch02', 'ch03', 'ch04',
  'ch05', 'ch06', 'ch07', 'ch08',
  'ch09', 'ch10', 'ch11', 'ch12', 'ch13',
  'ch14', 'ch15', 'ch16', 'ch17', 'ch18', 'ch19',
];

export const BOSS3_BASELINES = [
  { diMode: 'container', lmapUnified: true, valMode: 'applicative', traverseLines: true, stackMode: 'transformer' },
  { diMode: 'partial', lmapUnified: false, valMode: 'applicative', traverseLines: true, stackMode: 'transformer' },
  { diMode: 'partial', lmapUnified: true, valMode: 'either', traverseLines: false, stackMode: 'transformer' },
  { diMode: 'container', lmapUnified: false, valMode: 'raw', traverseLines: false, stackMode: 'pyramid' },
];

export function createInitialBoss3(caseIndex = 0) {
  const safeIdx = Math.max(0, Math.min(BOSS3_BASELINES.length - 1, caseIndex));
  return { caseIndex: safeIdx, levers: { ...BOSS3_BASELINES[safeIdx] }, moves: 0, hintLevel: 0, solvedCases: {}, undoStack: [] };
}

export const BOSS1_BASELINES = [
  // Case 1 — Introduce: Replace DB-first modeling with Event Storming
  { designMode: 'dbFirst', purity: 'pure', totality: 'total', curried: true, iteration: 'tailRec' },
  // Case 2 — Develop: Eliminate hidden global state & make function pure
  { designMode: 'eventStorm', purity: 'impure', totality: 'total', curried: true, iteration: 'tailRec' },
  // Case 3 — Twist: Make partial div total (Maybe) AND curry tax rate
  { designMode: 'eventStorm', purity: 'pure', totality: 'partial', curried: false, iteration: 'tailRec' },
  // Case 4 — Mastery: Combine all 4 Act I rules (Events + Pure + Total + TailRec)
  { designMode: 'dbFirst', purity: 'impure', totality: 'partial', curried: true, iteration: 'forLoop' },
];

export const BENCH_BASELINES = [
  { totalOutput: 'partial', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: true, ioSandwich: true, vipType: true },
  { totalOutput: 'total', sumTypes: false, nonEmptyGuard: false, smartCtor: false, railMode: 'validation', errorUnifier: true, dtoGate: true, ioSandwich: true, vipType: true },
  { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'raw', errorUnifier: false, dtoGate: true, ioSandwich: true, vipType: true },
  { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: false, ioSandwich: false, vipType: false },
];

export function createInitialBoss1(caseIndex = 0) {
  const safeIdx = Math.max(0, Math.min(BOSS1_BASELINES.length - 1, caseIndex));
  return {
    caseIndex: safeIdx,
    levers: { ...BOSS1_BASELINES[safeIdx] },
    moves: 0,
    hintLevel: 0,
    solvedCases: {},
    undoStack: [],
  };
}

export function createInitialBench(caseIndex = 0) {
  const safeIdx = Math.max(0, Math.min(BENCH_BASELINES.length - 1, caseIndex));
  return {
    caseIndex: safeIdx,
    levers: { ...BENCH_BASELINES[safeIdx] },
    moves: 0,
    hintLevel: 0,
    solvedCases: {},
    undoStack: [],
  };
}

export function createInitialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    activeChapterId: 'ch01',
    viewMode: 'book', // 'book' | 'lab'
    stepIndex: 0,
    lang: 'en',
    theme: 'auto',
    juiceEnabled: true,
    audioEnabled: false,
    inspectorTab: 'steps', // 'steps' | 'books'
    visitedChapters: { ch01: true },
    miniChecks: {}, // { [chapterId]: { selectedIdx, correct } }
    // Act I
    storm: {
      approach: 'ddd', // 'ddd' | 'dbFirst'
      contextLens: 'orderTaking', // 'orderTaking' | 'shipping' | 'billing'
    },
    pipe: {
      input: '120', // '120' | '0' | '-50' | 'abc'
      style: 'pure', // 'pure' | 'impure'
      taxRate: 0.1,
      curried: true,
      callCount: 1, // 1 | 2 (demonstrates Memoization)
    },
    rec: {
      style: 'tailRec', // 'tailRec' | 'forLoop'
      step: 0, // 0..3
      pipeOrder: true,
    },
    boss1: createInitialBoss1(0),
    // Acts II-IV
    adt: { wrapNewtype: false, splitSumType: false, guardNonEmpty: false },
    smart: { sample: 'W1234', eqMode: 'entity', addressChanged: false, aggregateRoot: true },
    fsm: { cartState: 'empty', itemsCount: 0, typedMode: true, lastBlocked: false },
    alg: { view: 'monoid', domain: 'sum', foldDir: 'foldl', showLaws: true },
    di: { style: 'partialApp', bakedCode: true, bakedAddr: true, bakedPrice: true },
    func: { box: 'either', valueOk: true, op: 'map' },
    railroad: { mode: 'either', faultCode: false, faultAddress: false, faultPrice: false, showAdapters: true },
    stack: { style: 'transformer', needConfig: true, needError: true, needDb: true },
    boss3: createInitialBoss3(0),
    cmap: { relation: 'acl', legacyRenamed: false },
    onion: { viewMode: 'onion', payload: 'valid', pureSandwich: true },
    cqrs: { runtime: 'aff', model: 'cqrs', orderCount: 1 },
    stackFull: { guardedFfi: true, renamedField: false },
    evolve: { shipping: false, vipFree: false, promoCode: false, businessHours: false },
    bench: createInitialBench(0),
  };
}

function cloneSnap(obj) {
  return {
    caseIndex: obj.caseIndex,
    levers: { ...obj.levers },
    moves: obj.moves,
    hintLevel: obj.hintLevel,
  };
}

// Ch 01 — Event Storming & Ubiquitous Language (Book 2 Ch 1-2)
export function computeStormState(storm) {
  const { approach, contextLens } = storm;
  const isDdd = approach === 'ddd';
  const dialectMeta = {
    orderTaking: {
      nameEn: 'Order-Taking',
      nameVi: 'Nhận đơn',
      word: 'Order = ValidatedOrder',
      fields: 'lines :: NonEmptyArray OrderLine',
      code: [
        `-- Dialect: Order-Taking Context (Book 2 Ch 1-2)`,
        `data OrderTakingCommand = PlaceOrder UnvalidatedOrder`,
        `data OrderTakingEvent`,
        `  = OrderPlaced ValidatedOrder`,
        `  | OrderAcknowledged OrderId Email`,
        `  | BillableOrderPlaced OrderId AmountToBill`,
      ].join('\n'),
    },
    shipping: {
      nameEn: 'Shipping',
      nameVi: 'Giao vận',
      word: 'Order = ShippingPackage',
      fields: 'weight :: Kilograms, addr :: PostalAddress',
      code: [
        `-- Dialect: Shipping Context (ignores prices & taxes!)`,
        `type ShippingPackage =`,
        `  { orderId :: OrderId`,
        `  , addr    :: PostalAddress`,
        `  , weight  :: Kilograms`,
        `  }`,
      ].join('\n'),
    },
    billing: {
      nameEn: 'Billing',
      nameVi: 'Hóa đơn',
      word: 'Order = BillableInvoice',
      fields: 'amountToBill :: USD, dueDate :: Date',
      code: [
        `-- Dialect: Billing Context (ignores item weights!)`,
        `type BillableInvoice =`,
        `  { orderId      :: OrderId`,
        `  , amountToBill :: USD`,
        `  , billingEmail :: EmailAddress`,
        `  }`,
      ].join('\n'),
    },
  };

  const d = dialectMeta[contextLens] || dialectMeta.orderTaking;
  const code = isDdd
    ? d.code
    : [
        `-- Anti-pattern: Database-Driven Design (18 coupled columns)`,
        `CREATE TABLE orders (`,
        `  id INT, email TEXT, is_verified INT,`,
        `  weight_kg FLOAT, shipping_label TEXT, -- Shipping mixed in!`,
        `  invoice_pdf BLOB, paid_flag INT,      -- Billing mixed in!`,
        `  status TEXT                           -- Ambiguous jargon!`,
        `);`,
        `-- Result: 3 jargon collisions, 18 coupled columns`,
      ].join('\n');

  return {
    isDdd,
    eventsCount: isDdd ? 3 : 0,
    jargonCollisions: isDdd ? 0 : 3,
    coupledColumns: isDdd ? 0 : 18,
    dialect: d,
    code,
  };
}

// Ch 02 — Purity, Memoization & Total Functions (Book 1 Ch 1-2 + Book 2 Ch 8)
export function computePipeState(pipe) {
  const { input, style, taxRate, curried, callCount = 1 } = pipe;
  const numeric = Number(input);
  const isNum = input.trim() !== '' && Number.isFinite(numeric);
  const isZero = isNum && numeric === 0;
  const isNeg = isNum && numeric < 0;
  const ratePct = Math.round(taxRate * 100);
  const secondCall = callCount >= 2;

  let status = 'ok';
  let outputLabel = '';
  const sideEffects = style === 'pure' ? 0 : 2;
  let crashRisk = false;

  if (style === 'impure') {
    if (!isNum) {
      status = 'err';
      outputLabel = 'NaN / TypeError';
      crashRisk = true;
    } else if (isZero) {
      status = 'err';
      outputLabel = 'Runtime Crash (÷ 0)';
      crashRisk = true;
    } else if (isNeg) {
      status = 'warn';
      outputLabel = `Mutated total: ${(numeric * (1 + taxRate)).toFixed(2)}`;
    } else {
      status = 'warn';
      outputLabel = `Global +${(numeric * (1 + taxRate)).toFixed(2)}`;
    }
  } else {
    if (!isNum) {
      status = 'ok';
      outputLabel = 'Nothing';
    } else if (isZero) {
      status = 'ok';
      outputLabel = 'Nothing (Safe)';
    } else if (isNeg) {
      status = 'ok';
      outputLabel = 'Nothing (< 0)';
    } else {
      status = 'ok';
      outputLabel = `Just ${(numeric * (1 + taxRate)).toFixed(2)} USD`;
    }
  }

  const memoStatus = style === 'pure'
    ? (secondCall ? 'Cache Hit (0 ms)' : 'Ready (Pure)')
    : (secondCall ? 'UNSAFE (Global!)' : 'Blocked');

  const code = style === 'pure'
    ? [
        curried ? `-- Curried partial application (B1 Ch 2 + B2 Ch 8)` : `-- Uncurried record argument`,
        curried
          ? `applyTax :: Number -> Number -> Number`
          : `applyTax :: { rate :: Number, price :: Number } -> Number`,
        curried
          ? `applyTax rate price = price * (1.0 + rate)`
          : `applyTax args = args.price * (1.0 + args.rate)`,
        curried
          ? `addVat = applyTax ${taxRate.toFixed(2)}  -- locked rate: ${ratePct}%`
          : `addVat p = applyTax { rate: ${taxRate.toFixed(2)}, price: p }`,
        ``,
        `-- Total function + safe memoization (${memoStatus})`,
        `safeUnit :: Number -> Maybe Number`,
        `safeUnit n = if n > 0.0 then Just (addVat n) else Nothing`,
        `-- Call ${callCount}x with "${input}": ${outputLabel}`,
      ].join('\n')
    : [
        `-- Impure / partial JS-style logic (breaks memoization!)`,
        `var globalTax = ${taxRate.toFixed(2)} // hidden input`,
        `var auditLog = []          // hidden mutation`,
        `function priceItem(raw) {`,
        `  let n = parseFloat(raw)  // NaN on "${input}"`,
        `  if (n === 0) throw Error("Divide by zero")`,
        `  auditLog.push(n)         // side effect on call ${callCount}x`,
        `  return n * (1 + globalTax)`,
        `}`,
        `// Output: ${outputLabel}`,
      ].join('\n');

  return {
    status,
    outputLabel,
    sideEffects,
    crashRisk,
    isTotal: style === 'pure',
    ratePct,
    memoStatus,
    memoSafe: style === 'pure',
    callCount,
    code,
    steps: [
      { id: 'in', label: 'Raw Input', value: `"${input}"`, ok: true },
      { id: 'parse', label: style === 'pure' ? 'parsePos' : 'parseFloat', value: isNum && numeric > 0 ? (style === 'pure' ? `Just ${numeric}` : `${numeric}`) : (style === 'pure' ? 'Nothing' : (isZero ? '0!' : 'NaN!')), ok: style === 'pure' || (isNum && numeric > 0) },
      { id: 'tax', label: curried ? `addVat (${ratePct}%)` : `applyTax`, value: status === 'err' ? 'CRASH' : (outputLabel.includes('Nothing') ? 'Skip' : (secondCall && style === 'pure' ? 'CACHED' : `${(numeric * (1 + taxRate)).toFixed(1)}`)), ok: status !== 'err' },
      { id: 'out', label: 'Output', value: outputLabel, ok: style === 'pure' },
    ],
  };
}

// Ch 03 — Currying, Pipes (>>>) & Tail Recursion (Book 1 Ch 2-5)
const REC_ITEMS = [10, 20, 30];
export function computeRecursionState(rec) {
  const { style, step, pipeOrder = true } = rec;
  const clamped = Math.max(0, Math.min(3, step));
  const rem = REC_ITEMS.slice(clamped);
  const acc = REC_ITEMS.slice(0, clamped).reduce((a, b) => a + b, 0);
  const done = clamped === 3;
  const activeHead = done ? null : REC_ITEMS[clamped];
  const isTail = style === 'tailRec';
  const mutations = isTail ? 0 : clamped + 1;
  const patternMatched = done ? 'Nil -> acc' : `Cons ${activeHead} xs`;

  const code = isTail
    ? [
        `-- Tail-recursive List sum (B1 Ch 1.2.2 + Ch 3.2.4, 0 mutations)`,
        `sumPrices :: List Int -> Int`,
        `sumPrices = go 0`,
        `  where`,
        `  go acc Nil         = acc              ${done ? '<-- MATCHED! (' + acc + ')' : ''}`,
        `  go acc (Cons x xs) = go (acc + x) xs  ${!done ? '<-- x=' + activeHead + ', acc=' + acc : ''}`,
        ``,
        pipeOrder
          ? `-- Forward composition (>>>): readable left-to-right\nformatTotal = sumPrices >>> addTax >>> showUsd`
          : `-- Backward composition (<<<): right-to-left\nformatTotal = showUsd <<< addTax <<< sumPrices`,
      ].join('\n')
    : [
        `-- Imperative loop (mutates i and total in place!)`,
        `let total = 0;`,
        `for (let i = 0; i < items.length; i++) {`,
        `  total += items[i]; // mutation #${mutations} (i=${Math.min(clamped, 2)}, total=${acc})`,
        `}`,
        `// Harder to reason about shared state or parallelize.`,
      ].join('\n');

  return {
    items: REC_ITEMS,
    rem,
    acc,
    step: clamped,
    done,
    activeHead,
    isTail,
    mutations,
    stackSpace: isTail ? 'O(1)' : 'mut',
    patternMatched,
    code,
  };
}

// Ch 04 — Act I Boss: Pure Pricing Arena (Nintendo 4-step)
export function computeBoss1Diagnostics(boss1) {
  const { caseIndex, levers, moves, hintLevel } = boss1;
  const eventPct = levers.designMode === 'eventStorm' ? 100 : 20;
  const purityPct = levers.purity === 'pure' ? 100 : 25;
  const totalityPct = levers.totality === 'total' ? (levers.curried ? 100 : 75) : 20;
  const immutabilityPct = levers.iteration === 'tailRec' ? 100 : 30;

  let passed = false;
  let msgEn = '';
  let msgVi = '';
  let targetStars = 0;

  if (caseIndex === 0) {
    passed = levers.designMode === 'eventStorm';
    msgEn = passed ? 'PASS: Domain speaks in past-tense events.' : 'FAIL: DB table mixes 3 contexts and jargon.';
    msgVi = passed ? 'ĐẠT: Miền giao tiếp bằng các sự kiện thì quá khứ.' : 'LỖI: Bảng DB trộn lẫn 3 ngữ cảnh và thuật ngữ.';
    if (passed) targetStars = moves <= 1 && hintLevel === 0 ? 3 : (moves <= 2 ? 2 : 1);
  } else if (caseIndex === 1) {
    passed = levers.purity === 'pure';
    msgEn = passed ? 'PASS: Sealed pure function enables memoization.' : 'FAIL: Hidden global state breaks memoization.';
    msgVi = passed ? 'ĐẠT: Hàm thuần kín cho phép ghi nhớ kết quả.' : 'LỖI: Biến toàn cục ngầm phá vỡ memoization.';
    if (passed) targetStars = moves <= 1 && hintLevel === 0 ? 3 : (moves <= 2 ? 2 : 1);
  } else if (caseIndex === 2) {
    passed = levers.totality === 'total' && levers.curried;
    msgEn = passed ? 'PASS: Total Maybe output plus reusable curried addVat.' : 'FAIL: Need Total Maybe output AND Curried tax rate.';
    msgVi = passed ? 'ĐẠT: Đầu ra toàn phần Maybe kèm hàm addVat đã curry.' : 'LỖI: Cần bật đồng thời Toàn phần (Maybe) và Curried.';
    if (passed) targetStars = moves <= 2 && hintLevel <= 1 ? 3 : (moves <= 4 ? 2 : 1);
  } else {
    passed = levers.designMode === 'eventStorm' && levers.purity === 'pure' && levers.totality === 'total' && levers.iteration === 'tailRec';
    msgEn = passed ? 'PASS: Act I cleared! Zero crashes, zero mutations.' : 'FAIL: Seal Events, Purity, Totality, and TailRec.';
    msgVi = passed ? 'ĐẠT: Vượt màn Phần I! 0 crash, 0 biến đột biến.' : 'LỖI: Cần đạt đủ Events, Thuần, Toàn phần và Đệ quy đuôi.';
    if (passed) targetStars = moves <= 3 && hintLevel <= 1 ? 3 : (moves <= 5 ? 2 : 1);
  }

  return { eventPct, purityPct, totalityPct, immutabilityPct, passed, targetStars, msgEn, msgVi };
}

// Ch 05 — Algebraic Data Types & Illegal States (Book 1 Ch 3,8-9 + Book 2 Ch 4-6)
export function computeAdtState(adt) {
  const { wrapNewtype, splitSumType, guardNonEmpty } = adt;
  const illegalSwappedIds = wrapNewtype ? 0 : 2;
  const illegalEmailStates = splitSumType ? 0 : 2;
  const illegalCartStates = guardNonEmpty ? 0 : 2;
  const illegalStates = illegalSwappedIds + illegalEmailStates + illegalCartStates;
  const legalStates = 6;
  const totalStates = legalStates + illegalStates;
  const unitTestsNeeded = 2 + illegalStates * 2;
  const safetyPct = Math.round((legalStates / totalStates) * 100);

  const lines = [
    `-- B1 Ch 3, 8-9 + B2 Ch 4-6: Make Illegal States Unrepresentable`,
    wrapNewtype
      ? `newtype WidgetCode = WidgetCode String\nnewtype OrderQty   = OrderQty Int`
      : `type WidgetCode = String  -- WARNING: swappable with OrderId!\ntype OrderQty   = Int     -- WARNING: allows -5 or 0!`,
    ``,
    splitSumType
      ? `data CustomerEmail\n  = Unverified EmailAddress\n  | Verified VerifiedEmail`
      : `type CustomerEmail = { email :: String, isVerified :: Boolean, token :: Maybe String }`,
    ``,
    guardNonEmpty
      ? `data ShoppingCart\n  = Empty\n  | Active (NonEmptyArray CartItem)\n  | Paid PaidCart`
      : `type ShoppingCart = { items :: Array CartItem, isPaid :: Boolean }`,
  ];

  return { illegalStates, legalStates, totalStates, unitTestsNeeded, safetyPct, code: lines.join('\n') };
}

// Ch 11 — Two-Track Railroad Oriented Programming (Book 1 Ch 12-19 + Book 2 Ch 7,10)
export function computeRailroadState(railroad) {
  const { mode, faultCode, faultAddress, faultPrice } = railroad;
  const activeValidationErrors = [];
  if (faultCode) activeValidationErrors.push('BadWidgetCode');
  if (faultAddress) activeValidationErrors.push('InvalidAddress');
  const allActiveErrors = [...activeValidationErrors];
  if (faultPrice) allActiveErrors.push('PriceOverflow');
  const isValidation = mode === 'validation';

  const stations = [
    { id: 'validate', name: 'validateOrder', adapter: isValidation ? 'ado / <*>' : 'do / >>=', failed: faultCode || faultAddress, errors: activeValidationErrors, skipped: false, rail: (faultCode || faultAddress) ? 'left' : 'right' },
    { id: 'price', name: 'priceOrder', adapter: 'lmap', failed: faultPrice && (isValidation ? true : !(faultCode || faultAddress)), errors: faultPrice ? ['PriceOverflow'] : [], skipped: !faultPrice && (faultCode || faultAddress), rail: (faultCode || faultAddress) ? 'left' : (faultPrice ? 'left' : 'right') },
    { id: 'ack', name: 'ackOrder', adapter: 'map (<$>)', failed: false, errors: [], skipped: allActiveErrors.length > 0, rail: allActiveErrors.length > 0 ? 'left' : 'right' },
    { id: 'events', name: 'createEvents', adapter: 'traverse', failed: false, errors: [], skipped: allActiveErrors.length > 0, rail: allActiveErrors.length > 0 ? 'left' : 'right' },
  ];

  const reportedErrors = isValidation
    ? (activeValidationErrors.length > 0 ? activeValidationErrors : (faultPrice ? ['PriceOverflow'] : []))
    : allActiveErrors.slice(0, 1);

  const finalTrack = reportedErrors.length > 0 ? 'Left' : 'Right';
  const resultLabel = reportedErrors.length > 0
    ? (isValidation ? `Invalid [${reportedErrors.join(', ')}]` : `Left ${reportedErrors[0]}`)
    : (isValidation ? 'Valid OrderPlaced' : 'Right OrderPlaced');

  const code = isValidation
    ? [
        `-- Applicative Validation (B1 Ch 16-17 + B2 Ch 10)`,
        `validateOrder :: UnvalidatedOrder -> V (NonEmptyArray Err) ValidatedOrder`,
        `validateOrder raw = ado`,
        `  code <- checkWidget raw.code     -- ${faultCode ? 'FAIL: BadWidgetCode' : 'OK'}`,
        `  addr <- checkAddress raw.address -- ${faultAddress ? 'FAIL: InvalidAddress' : 'OK'}`,
        `  in { code, addr }`,
        `-- Result: ${resultLabel}`,
      ].join('\n')
    : [
        `-- Monadic Either (B1 Ch 18-19 + B2 Ch 10)`,
        `placeOrder :: UnvalidatedOrder -> Either PlaceOrderError (Array Event)`,
        `placeOrder raw = do`,
        `  valid  <- lmap ValidationErr (validateOrder raw) -- ${faultCode || faultAddress ? 'SHORT-CIRCUIT!' : 'Right'}`,
        `  priced <- lmap PricingErr    (priceOrder valid)`,
        `  let ack = acknowledgeOrder priced`,
        `  pure (createEvents priced ack)`,
        `-- Result: ${resultLabel}`,
      ].join('\n');

  return {
    stations,
    finalTrack,
    resultLabel,
    reportedErrors,
    reportedCount: reportedErrors.length,
    totalActiveFaults: allActiveErrors.length,
    unhandledSecondFault: !isValidation && activeValidationErrors.length > 1,
    code,
  };
}

// Ch 15 — Onion Architecture / Pure I/O Sandwich (Book 1 Ch 22-25 + Book 2 Ch 3,11-12)
export function computeOnionState(onion) {
  const { payload, pureSandwich, viewMode } = onion;
  const payloadValid = payload === 'valid';
  const dtoRejected = !payloadValid;
  const mocksNeeded = pureSandwich ? 0 : 4;
  const ioCallsInCore = pureSandwich ? 0 : 3;
  const trustStatus = dtoRejected ? 'Blocked at DTO Gate' : 'Entered Pure Core';
  const reason = payload === 'missingZip'
    ? 'Missing field "postalCode"'
    : (payload === 'negQty' ? 'OrderQty (-3) violates 1..1000' : 'Valid JSON -> Domain type');

  const code = pureSandwich
    ? [
        `-- Pure I/O Sandwich (B1 Ch 22-25 + B2 Ch 3, 11-12)`,
        `handleOrder :: Json -> Aff (Either OrderError (Array Event))`,
        `handleOrder rawJson = case decodeJson rawJson of`,
        `  Left err -> pure (Left (DtoError err))  -- ${dtoRejected ? 'REJECTED HERE!' : 'passed'}`,
        `  Right dto -> do`,
        `    catalog <- loadCatalogDb dto.codes    -- 1. Aff Read`,
        `    let result = decideOrder catalog dto  -- 2. Pure Core (0 mocks!)`,
        `    saveAndPublish result                 -- 3. Aff Write`,
        `    pure result`,
      ].join('\n')
    : [
        `-- Tangled I/O (DB & HTTP inside domain logic)`,
        `processOrder :: Json -> Aff Unit`,
        `processOrder raw = do`,
        `  price <- fetchDbPrice raw    -- DB coupled inside workflow`,
        `  sendEmailNow raw.email       -- Side effect mid-calculation`,
        `  writeInvoiceNow price        -- Needs 4 mocks to unit test!`,
      ].join('\n');

  return { viewMode, payloadValid, dtoRejected, mocksNeeded, ioCallsInCore, trustStatus, reason, code };
}

// Ch 18 — Compiler-Guided Evolution (Book 1 Ch 26-30 + Book 2 Ch 13)
export function computeEvolveState(evolve) {
  const { shipping, vipFree, promoCode, businessHours } = evolve;
  const activeCount = [shipping, vipFree, promoCode, businessHours].filter(Boolean).length;
  const affectedStages = [];
  const edits = [];
  if (shipping) { affectedStages.push('price', 'ack', 'events'); edits.push('Add PricedOrderWithShipping record'); }
  if (vipFree) { affectedStages.push('price'); edits.push('Add data CustomerStatus = Normal | Vip'); }
  if (promoCode) { affectedStages.push('validate', 'price', 'events'); edits.push('Add Maybe PromoCode to OrderLine'); }
  if (businessHours) { affectedStages.push('edge'); edits.push('Wrap workflow in onlyDuringBusinessHours'); }

  const code = [
    `-- B2 Ch 13 + B1 Ch 26-30: Compiler-Guided Evolution`,
    `-- Changes: ${activeCount} | Silent runtime bugs: 0`,
    vipFree ? `data CustomerStatus = Normal | Vip CustomerId` : `-- CustomerStatus: unchanged`,
    promoCode ? `type OrderLine = { code :: WidgetCode, promo :: Maybe PromoCode }` : `-- OrderLine: no promo code`,
    shipping ? `type PricedOrderWithShipping = { base :: PricedOrder, shipping :: Price }` : `-- Shipping: flat`,
    businessHours ? `apiHandler = onlyDuringBusinessHours placeOrderWorkflow` : `-- apiHandler = placeOrderWorkflow`,
  ].join('\n');

  return { activeCount, affectedStages: Array.from(new Set(affectedStages)), editsCount: edits.length, edits, silentBugs: 0, code };
}

// Ch 19 — Capstone Master Bench (Nintendo 4-step)
export function computeBenchDiagnostics(bench) {
  const { caseIndex, levers, moves, hintLevel } = bench;
  const purityPct = levers.totalOutput === 'total' ? (levers.ioSandwich ? 100 : 52) : 25;
  let illegalStates = 0;
  if (!levers.sumTypes) illegalStates += 2;
  if (!levers.nonEmptyGuard) illegalStates += 2;
  if (!levers.smartCtor) illegalStates += 2;
  let errorCoveragePct = 20;
  if (levers.railMode === 'either') errorCoveragePct = levers.errorUnifier ? 72 : 55;
  if (levers.railMode === 'validation') errorCoveragePct = levers.errorUnifier ? 100 : 80;
  let boundaryPct = 100;
  if (!levers.dtoGate) boundaryPct -= 40;
  if (!levers.ioSandwich) boundaryPct -= 40;
  if (!levers.vipType) boundaryPct -= 20;

  let passed = false;
  let compilerMsgEn = '';
  let compilerMsgVi = '';
  let targetStars = 0;

  if (caseIndex === 0) {
    passed = levers.totalOutput === 'total';
    compilerMsgEn = passed ? 'PASS: safeDiv returns Maybe Int. Zero crash on zero.' : 'FAIL: Partial div crashes when denominator is 0.';
    compilerMsgVi = passed ? 'ĐẠT: safeDiv trả về Maybe Int. Không crash khi chia 0.' : 'LỖI: Hàm div chưa toàn phần, crash khi mẫu số bằng 0.';
    if (passed) targetStars = moves <= 1 && hintLevel === 0 ? 3 : (moves <= 2 ? 2 : 1);
  } else if (caseIndex === 1) {
    passed = illegalStates === 0;
    compilerMsgEn = passed ? 'PASS: 0 illegal states remain. Types guard every rule.' : `FAIL: ${illegalStates} illegal states still compile.`;
    compilerMsgVi = passed ? 'ĐẠT: 0 trạng thái phi pháp. Kiểu dữ liệu chặn mọi sai lệch.' : `LỖI: Còn ${illegalStates} trạng thái phi pháp vẫn biên dịch được.`;
    if (passed) targetStars = moves <= 3 && hintLevel <= 1 ? 3 : (moves <= 5 ? 2 : 1);
  } else if (caseIndex === 2) {
    passed = levers.railMode === 'validation' && levers.errorUnifier;
    compilerMsgEn = passed ? 'PASS: Applicative V + lmap report both faults together.' : (levers.railMode === 'raw' ? 'FAIL: Raw throws drop tracks.' : (levers.railMode === 'either' ? 'PARTIAL: Either hides fault #2.' : 'PARTIAL: Enable lmap error unifier.'));
    compilerMsgVi = passed ? 'ĐẠT: Applicative V + lmap gom đủ cả 2 lỗi cùng lúc.' : (levers.railMode === 'raw' ? 'LỖI: Hàm thô ném exception.' : (levers.railMode === 'either' ? 'CHƯA ĐỦ: Either che mất lỗi #2.' : 'CHƯA ĐỦ: Bật lmap để đồng nhất lỗi.'));
    if (passed) targetStars = moves <= 2 && hintLevel <= 1 ? 3 : (moves <= 4 ? 2 : 1);
  } else {
    passed = levers.dtoGate && levers.ioSandwich && levers.vipType;
    compilerMsgEn = passed ? 'PASS: Boundary sealed, pure core isolated, VIP typed.' : `FAIL: Boundary integrity ${boundaryPct}%. Fix remaining walls.`;
    compilerMsgVi = passed ? 'ĐẠT: Cổng DTO kín, lõi thuần 100%, VIP đã có Sum Type.' : `LỖI: Độ an toàn ranh giới ${boundaryPct}%. Đóng kín các lớp còn hở.`;
    if (passed) targetStars = moves <= 3 && hintLevel <= 1 ? 3 : (moves <= 5 ? 2 : 1);
  }

  return { purityPct, illegalStates, errorCoveragePct, boundaryPct, passed, targetStars, compilerStatus: passed ? 'pass' : 'fail', compilerMsgEn, compilerMsgVi };
}

export function applyAction(state, action) {
  const events = [];
  const next = {
    ...state,
    visitedChapters: { ...state.visitedChapters },
    miniChecks: { ...state.miniChecks },
    storm: { ...state.storm },
    pipe: { ...state.pipe },
    rec: { ...state.rec },
    boss1: { ...state.boss1, levers: { ...state.boss1.levers }, solvedCases: { ...state.boss1.solvedCases }, undoStack: [...state.boss1.undoStack] },
    adt: { ...state.adt },
    smart: { ...state.smart },
    fsm: { ...state.fsm },
    alg: { ...state.alg },
    di: { ...state.di },
    func: { ...state.func },
    railroad: { ...state.railroad },
    stack: { ...state.stack },
    boss3: { ...state.boss3, levers: { ...state.boss3.levers }, solvedCases: { ...state.boss3.solvedCases }, undoStack: [...state.boss3.undoStack] },
    cmap: { ...state.cmap },
    onion: { ...state.onion },
    cqrs: { ...state.cqrs },
    stackFull: { ...state.stackFull },
    evolve: { ...state.evolve },
    bench: { ...state.bench, levers: { ...state.bench.levers }, solvedCases: { ...state.bench.solvedCases }, undoStack: [...state.bench.undoStack] },
  };

  switch (action.type) {
    case 'SELECT_CHAPTER': {
      const id = LIVE_CHAPTER_IDS.includes(action.id) ? action.id : 'ch01';
      next.activeChapterId = id;
      next.stepIndex = 0;
      next.visitedChapters[id] = true;
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'SET_VIEW_MODE': {
      next.viewMode = action.mode === 'lab' ? 'lab' : 'book';
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'SELECT_STEP': {
      next.stepIndex = Math.max(0, action.index);
      if (action.preset) {
        if (next.activeChapterId === 'ch01') Object.assign(next.storm, action.preset);
        if (next.activeChapterId === 'ch02') Object.assign(next.pipe, action.preset);
        if (next.activeChapterId === 'ch03') Object.assign(next.rec, action.preset);
        if (next.activeChapterId === 'ch05') Object.assign(next.adt, action.preset);
        if (next.activeChapterId === 'ch06') Object.assign(next.smart, action.preset);
        if (next.activeChapterId === 'ch07') Object.assign(next.fsm, action.preset);
        if (next.activeChapterId === 'ch08') Object.assign(next.alg, action.preset);
        if (next.activeChapterId === 'ch09') Object.assign(next.di, action.preset);
        if (next.activeChapterId === 'ch10') Object.assign(next.func, action.preset);
        if (next.activeChapterId === 'ch11') Object.assign(next.railroad, action.preset);
        if (next.activeChapterId === 'ch12') Object.assign(next.stack, action.preset);
        if (next.activeChapterId === 'ch14') Object.assign(next.cmap, action.preset);
        if (next.activeChapterId === 'ch15') Object.assign(next.onion, action.preset);
        if (next.activeChapterId === 'ch16') Object.assign(next.cqrs, action.preset);
        if (next.activeChapterId === 'ch17') Object.assign(next.stackFull, action.preset);
        if (next.activeChapterId === 'ch18') Object.assign(next.evolve, action.preset);
      }
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'ANSWER_MINI_CHECK': {
      next.miniChecks[action.chapterId] = { selectedIdx: action.selectedIdx, correct: Boolean(action.correct) };
      events.push(
        { type: 'juice', tier: action.correct ? 'medium' : 'light' },
        { type: 'audio', sound: action.correct ? 'solve' : 'fault' },
      );
      break;
    }
    case 'SET_LANG': next.lang = action.lang === 'vi' ? 'vi' : 'en'; break;
    case 'SET_THEME': next.theme = ['auto', 'light', 'dark'].includes(action.theme) ? action.theme : 'auto'; break;
    case 'TOGGLE_JUICE': next.juiceEnabled = !next.juiceEnabled; break;
    case 'TOGGLE_AUDIO': next.audioEnabled = !next.audioEnabled; break;
    case 'SET_INSPECTOR_TAB': next.inspectorTab = action.tab === 'books' ? 'books' : 'steps'; break;

    // Act I
    case 'UPDATE_STORM': {
      Object.assign(next.storm, action.patch);
      events.push({ type: 'juice', tier: next.storm.approach === 'dbFirst' ? 'medium' : 'light' }, { type: 'audio', sound: next.storm.approach === 'dbFirst' ? 'fault' : 'tick' });
      break;
    }
    case 'UPDATE_PIPE': {
      Object.assign(next.pipe, action.patch);
      const calc = computePipeState(next.pipe);
      events.push({ type: 'juice', tier: calc.crashRisk ? 'major' : 'light' }, { type: 'audio', sound: calc.crashRisk ? 'fault' : 'tick' });
      break;
    }
    case 'UPDATE_REC': {
      Object.assign(next.rec, action.patch);
      next.rec.step = Math.max(0, Math.min(3, next.rec.step));
      events.push({ type: 'juice', tier: next.rec.step === 3 && next.rec.style === 'tailRec' ? 'medium' : 'light' }, { type: 'audio', sound: next.rec.step === 3 && next.rec.style === 'tailRec' ? 'solve' : 'tick' });
      break;
    }
    case 'BOSS1_SELECT_CASE': {
      const idx = Math.max(0, Math.min(BOSS1_BASELINES.length - 1, action.caseIndex));
      next.boss1 = { ...next.boss1, caseIndex: idx, levers: { ...BOSS1_BASELINES[idx] }, moves: 0, hintLevel: 0, undoStack: [] };
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BOSS1_SET_LEVER': {
      const { key, value } = action;
      if (next.boss1.levers[key] === value) break;
      const wasPassed = computeBoss1Diagnostics(next.boss1).passed;
      next.boss1.undoStack.push(cloneSnap(next.boss1));
      if (next.boss1.undoStack.length > 30) next.boss1.undoStack.shift();
      next.boss1.levers[key] = value;
      next.boss1.moves += 1;
      const diag = computeBoss1Diagnostics(next.boss1);
      if (diag.passed && !wasPassed) {
        const prev = next.boss1.solvedCases[next.boss1.caseIndex];
        next.boss1.solvedCases[next.boss1.caseIndex] = { stars: Math.max(prev?.stars || 0, diag.targetStars), moves: prev ? Math.min(prev.moves, next.boss1.moves) : next.boss1.moves };
        events.push({ type: 'juice', tier: 'major', burst: true }, { type: 'audio', sound: 'solve' });
      } else {
        events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: diag.passed ? 'tick' : 'fault' });
      }
      break;
    }
    case 'BOSS1_UNDO': {
      const snap = next.boss1.undoStack.pop();
      if (snap) {
        next.boss1.caseIndex = snap.caseIndex;
        next.boss1.levers = { ...snap.levers };
        next.boss1.moves = snap.moves;
        next.boss1.hintLevel = snap.hintLevel;
        events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      }
      break;
    }
    case 'BOSS1_RESET': {
      next.boss1.undoStack.push(cloneSnap(next.boss1));
      next.boss1.levers = { ...BOSS1_BASELINES[next.boss1.caseIndex] };
      next.boss1.moves = 0;
      next.boss1.hintLevel = 0;
      events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BOSS1_HINT': {
      if (next.boss1.hintLevel < 3) {
        next.boss1.hintLevel += 1;
        events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: 'tick' });
      }
      break;
    }

    // Acts II-IV
    // Acts II-IV New Chapters (Ch 06-10, 12-14, 16-17)
    case 'UPDATE_SMART': Object.assign(next.smart, action.patch); events.push({ type: 'juice', tier: /^W\d{4}$/.test(next.smart.sample) ? 'light' : 'medium' }, { type: 'audio', sound: /^W\d{4}$/.test(next.smart.sample) ? 'tick' : 'fault' }); break;
    case 'FSM_ACTION': {
      const a = action.cmd;
      next.fsm.lastBlocked = false;
      if (a === 'reset') { next.fsm.cartState = 'empty'; next.fsm.itemsCount = 0; }
      else if (a === 'addItem') {
        if (next.fsm.cartState === 'paid' && next.fsm.typedMode) { next.fsm.lastBlocked = true; events.push({ type: 'juice', tier: 'major' }, { type: 'audio', sound: 'fault' }); break; }
        next.fsm.itemsCount += 1;
        next.fsm.cartState = next.fsm.cartState === 'paid' ? 'paid' : 'active';
      } else if (a === 'payCart') {
        if (next.fsm.cartState !== 'active' && next.fsm.typedMode) { next.fsm.lastBlocked = true; events.push({ type: 'juice', tier: 'major' }, { type: 'audio', sound: 'fault' }); break; }
        next.fsm.cartState = 'paid';
      }
      events.push({ type: 'juice', tier: next.fsm.cartState === 'paid' ? 'medium' : 'light' }, { type: 'audio', sound: next.fsm.cartState === 'paid' ? 'solve' : 'tick' });
      break;
    }
    case 'FSM_TOGGLE_MODE': next.fsm.typedMode = !next.fsm.typedMode; next.fsm.lastBlocked = false; events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'UPDATE_ALG': Object.assign(next.alg, action.patch); events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'UPDATE_DI': Object.assign(next.di, action.patch); events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'UPDATE_FUNC': Object.assign(next.func, action.patch); events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'UPDATE_STACK': Object.assign(next.stack, action.patch); events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'BOSS3_SELECT_CASE': {
      const idx = Math.max(0, Math.min(BOSS3_BASELINES.length - 1, action.caseIndex));
      next.boss3 = { ...next.boss3, caseIndex: idx, levers: { ...BOSS3_BASELINES[idx] }, moves: 0, hintLevel: 0, undoStack: [] };
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BOSS3_SET_LEVER': {
      const { key, value } = action;
      if (next.boss3.levers[key] === value) break;
      const wasPassed = computeBoss3Diagnostics(next.boss3).passed;
      next.boss3.undoStack.push(cloneSnap(next.boss3));
      if (next.boss3.undoStack.length > 30) next.boss3.undoStack.shift();
      next.boss3.levers[key] = value;
      next.boss3.moves += 1;
      const diag = computeBoss3Diagnostics(next.boss3);
      if (diag.passed && !wasPassed) {
        const prev = next.boss3.solvedCases[next.boss3.caseIndex];
        next.boss3.solvedCases[next.boss3.caseIndex] = { stars: Math.max(prev?.stars || 0, diag.targetStars), moves: prev ? Math.min(prev.moves, next.boss3.moves) : next.boss3.moves };
        events.push({ type: 'juice', tier: 'major', burst: true }, { type: 'audio', sound: 'solve' });
      } else {
        events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: diag.passed ? 'tick' : 'fault' });
      }
      break;
    }
    case 'BOSS3_UNDO': {
      const snap = next.boss3.undoStack.pop();
      if (snap) {
        next.boss3.caseIndex = snap.caseIndex;
        next.boss3.levers = { ...snap.levers };
        next.boss3.moves = snap.moves;
        next.boss3.hintLevel = snap.hintLevel;
        events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      }
      break;
    }
    case 'BOSS3_RESET': next.boss3.undoStack.push(cloneSnap(next.boss3)); next.boss3.levers = { ...BOSS3_BASELINES[next.boss3.caseIndex] }; next.boss3.moves = 0; next.boss3.hintLevel = 0; break;
    case 'BOSS3_HINT': if (next.boss3.hintLevel < 3) next.boss3.hintLevel += 1; break;
    case 'UPDATE_CMAP': Object.assign(next.cmap, action.patch); events.push({ type: 'juice', tier: next.cmap.legacyRenamed && next.cmap.relation !== 'acl' ? 'major' : 'light' }, { type: 'audio', sound: next.cmap.legacyRenamed && next.cmap.relation !== 'acl' ? 'fault' : 'tick' }); break;
    case 'UPDATE_CQRS': Object.assign(next.cqrs, action.patch); events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' }); break;
    case 'UPDATE_FULLSTACK': Object.assign(next.stackFull, action.patch); events.push({ type: 'juice', tier: !next.stackFull.guardedFfi ? 'medium' : 'light' }, { type: 'audio', sound: !next.stackFull.guardedFfi ? 'fault' : 'tick' }); break;

    case 'UPDATE_ADT': {
      Object.assign(next.adt, action.patch);
      const calc = computeAdtState(next.adt);
      events.push({ type: 'juice', tier: calc.illegalStates === 0 ? 'medium' : 'light' }, { type: 'audio', sound: calc.illegalStates === 0 ? 'solve' : 'tick' });
      break;
    }
    case 'UPDATE_RAILROAD': {
      Object.assign(next.railroad, action.patch);
      const hasFault = next.railroad.faultCode || next.railroad.faultAddress || next.railroad.faultPrice;
      events.push({ type: 'juice', tier: hasFault ? 'medium' : 'light' }, { type: 'audio', sound: hasFault ? 'fault' : 'tick' });
      break;
    }
    case 'UPDATE_ONION': {
      Object.assign(next.onion, action.patch);
      const calc = computeOnionState(next.onion);
      events.push({ type: 'juice', tier: calc.dtoRejected || !next.onion.pureSandwich ? 'medium' : 'light' }, { type: 'audio', sound: calc.dtoRejected ? 'fault' : 'tick' });
      break;
    }
    case 'UPDATE_EVOLVE': {
      Object.assign(next.evolve, action.patch);
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BENCH_SELECT_CASE': {
      const idx = Math.max(0, Math.min(BENCH_BASELINES.length - 1, action.caseIndex));
      next.bench = { ...next.bench, caseIndex: idx, levers: { ...BENCH_BASELINES[idx] }, moves: 0, hintLevel: 0, undoStack: [] };
      events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BENCH_SET_LEVER': {
      const { key, value } = action;
      if (next.bench.levers[key] === value) break;
      const wasPassed = computeBenchDiagnostics(next.bench).passed;
      next.bench.undoStack.push(cloneSnap(next.bench));
      if (next.bench.undoStack.length > 30) next.bench.undoStack.shift();
      next.bench.levers[key] = value;
      next.bench.moves += 1;
      const diag = computeBenchDiagnostics(next.bench);
      if (diag.passed && !wasPassed) {
        const prev = next.bench.solvedCases[next.bench.caseIndex];
        next.bench.solvedCases[next.bench.caseIndex] = { stars: Math.max(prev?.stars || 0, diag.targetStars), moves: prev ? Math.min(prev.moves, next.bench.moves) : next.bench.moves };
        events.push({ type: 'juice', tier: 'major', burst: true }, { type: 'audio', sound: 'solve' });
      } else {
        events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: diag.passed ? 'tick' : 'fault' });
      }
      break;
    }
    case 'BENCH_UNDO': {
      const snap = next.bench.undoStack.pop();
      if (snap) {
        next.bench.caseIndex = snap.caseIndex;
        next.bench.levers = { ...snap.levers };
        next.bench.moves = snap.moves;
        next.bench.hintLevel = snap.hintLevel;
        events.push({ type: 'juice', tier: 'light' }, { type: 'audio', sound: 'tick' });
      }
      break;
    }
    case 'BENCH_RESET': {
      next.bench.undoStack.push(cloneSnap(next.bench));
      next.bench.levers = { ...BENCH_BASELINES[next.bench.caseIndex] };
      next.bench.moves = 0;
      next.bench.hintLevel = 0;
      events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: 'tick' });
      break;
    }
    case 'BENCH_HINT': {
      if (next.bench.hintLevel < 3) {
        next.bench.hintLevel += 1;
        events.push({ type: 'juice', tier: 'medium' }, { type: 'audio', sound: 'tick' });
      }
      break;
    }
    default: break;
  }

  return { state: next, events };
}

export function serializeProgress(state) {
  return JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    activeChapterId: state.activeChapterId,
    viewMode: state.viewMode,
    lang: state.lang,
    theme: state.theme,
    juiceEnabled: state.juiceEnabled,
    visitedChapters: state.visitedChapters,
    miniChecks: state.miniChecks,
    boss1Solved: state.boss1.solvedCases,
    boss3Solved: state.boss3.solvedCases,
    benchSolved: state.bench.solvedCases,
  });
}

export function hydrateProgress(rawJson, baseState = createInitialState()) {
  if (!rawJson) return baseState;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return baseState;
    if (parsed.schemaVersion === 1) return { ...baseState, lang: parsed.lang === 'vi' ? 'vi' : 'en' };
    if (parsed.schemaVersion === 2) {
      const vMap = { 0: 'ch02', 1: 'ch05', 2: 'ch11', 3: 'ch15', 4: 'ch18', 5: 'ch19' };
      const visited = { ch01: true };
      Object.keys(parsed.visitedLessons || {}).forEach((k) => { if (vMap[k]) visited[vMap[k]] = true; });
      return { ...baseState, lang: parsed.lang === 'vi' ? 'vi' : 'en', theme: ['auto', 'light', 'dark'].includes(parsed.theme) ? parsed.theme : 'auto', juiceEnabled: parsed.juiceEnabled !== false, visitedChapters: visited, bench: { ...baseState.bench, solvedCases: parsed.solvedCases || {} } };
    }
    if (parsed.schemaVersion === 3 || parsed.schemaVersion === SCHEMA_VERSION) {
      return {
        ...baseState,
        activeChapterId: LIVE_CHAPTER_IDS.includes(parsed.activeChapterId) ? parsed.activeChapterId : 'ch01',
        viewMode: parsed.viewMode === 'lab' ? 'lab' : 'book',
        lang: parsed.lang === 'vi' ? 'vi' : 'en',
        theme: ['auto', 'light', 'dark'].includes(parsed.theme) ? parsed.theme : 'auto',
        juiceEnabled: parsed.juiceEnabled !== false,
        visitedChapters: { ch01: true, ...(parsed.visitedChapters || {}) },
        miniChecks: parsed.miniChecks && typeof parsed.miniChecks === 'object' ? parsed.miniChecks : {},
        boss1: { ...baseState.boss1, solvedCases: parsed.boss1Solved || {} },
        boss3: { ...baseState.boss3, solvedCases: parsed.boss3Solved || {} },
        bench: { ...baseState.bench, solvedCases: parsed.benchSolved || {} },
      };
    }
  } catch {
    return baseState;
  }
  return baseState;
}
