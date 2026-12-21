// Pure Domain Models for Act II (Ch 06-08) & Act III (Ch 09, 10, 12, 13) — ZERO DOM imports

// Ch 06 — Smart Constructors, Value Objects, Entities & Aggregates
export function computeSmartCtorState(smart) {
  const { sample, eqMode, addressChanged, aggregateRoot } = smart;
  const codeValid = /^W\d{4}$/.test(sample);
  const codeReason = codeValid
    ? `Right (WidgetCode "${sample}")`
    : (sample === 'G12' ? 'Left "Must match W#### (4 digits)"' : 'Left "Empty code rejected"');
  const eqResult = eqMode === 'entity'
    ? (addressChanged ? 'True (same CustomerId)' : 'True (same CustomerId)')
    : (addressChanged ? 'False (address field changed)' : 'True (all fields match)');
  const eqSafe = eqMode === 'entity' || !addressChanged;
  const invariantsBroken = aggregateRoot ? 0 : 2;
  const code = [
    `-- Ch 06: Smart Constructor & Aggregate (B1 Ch 3, 6-7 + B2 Ch 5-6)`,
    `newtype WidgetCode = WidgetCode String -- raw ctor HIDDEN!`,
    `mkWidgetCode :: String -> Either Err WidgetCode`,
    `mkWidgetCode s = if matches "^W[0-9]{4}$" s`,
    `  then Right (WidgetCode s) else Left InvalidCode`,
    `-- mkWidgetCode "${sample}" == ${codeReason}`,
    ``,
    eqMode === 'entity'
      ? `instance Eq Customer where eq a b = a.id == b.id -- Entity identity`
      : `derive newtype instance Eq Address -- Value Object structural eq`,
    aggregateRoot
      ? `addOrderLine :: Line -> Order -> Either LimitErr Order -- Root guards total!`
      : `-- WARNING: Direct line push bypasses Order max-total rule!`,
  ].join('\n');

  return { codeValid, codeReason, eqResult, eqSafe, invariantsBroken, code };
}

// Ch 07 — State Machines via Types (B2 Ch 6-7)
export function computeStateMachineState(fsm) {
  const { cartState, itemsCount, typedMode, lastBlocked } = fsm;
  const allowedActions = cartState === 'empty'
    ? ['addItem']
    : (cartState === 'active' ? ['addItem', 'payCart'] : ['reset']);
  const illegalTransitionsPrevented = typedMode ? 3 : 0;
  const code = typedMode
    ? [
        `-- Ch 07: Typed Cart State Machine (B2 Ch 6-7)`,
        `data Cart`,
        `  = EmptyCart`,
        `  | ActiveCart (NonEmptyArray CartItem)`,
        `  | PaidCart PaidReceipt`,
        ``,
        `payCart :: ActiveCart -> Payment -> PaidCart`,
        `-- Current: ${cartState} (items: ${itemsCount})`,
        lastBlocked
          ? `-- COMPILER BLOCKED: cannot run that action in ${cartState}!`
          : `-- Allowed next: ${allowedActions.join(', ')}`,
      ].join('\n')
    : [
        `-- Untyped boolean flags (allows illegal transitions!)`,
        `type Cart = { items :: Array Item, isPaid :: Boolean }`,
        `-- Current: ${cartState} (items: ${itemsCount})`,
        `-- WARNING: payCart accepts EmptyCart or double-pays PaidCart!`,
      ].join('\n');
  return { cartState, itemsCount, typedMode, lastBlocked, allowedActions, illegalTransitionsPrevented, code };
}

// Ch 08 — Typeclasses, Semigroup (<>), Monoid & Foldable (B1 Ch 6-11)
export function computeAlgebraState(alg) {
  const { view, domain, foldDir, showLaws } = alg;
  const nums = [10, 20, 30];
  const assocLeft = domain === 'sum' ? ((10 + 20) + 30) : (domain === 'max' ? Math.max(Math.max(10, 20), 30) : Number('10' + '20' + '30'));
  const assocRight = domain === 'sum' ? (10 + (20 + 30)) : (domain === 'max' ? Math.max(10, Math.max(20, 30)) : Number('10' + '20' + '30'));
  const mempty = domain === 'sum' ? '0' : (domain === 'max' ? '-∞' : '""');
  const op = domain === 'sum' ? '+' : (domain === 'max' ? 'max' : '<>');
  const foldExpr = foldDir === 'foldl' ? '(((0 + 10) + 20) + 30) = 60' : '(10 + (20 + (30 + 0))) = 60';
  const lawsOk = assocLeft === assocRight;
  const code = view === 'monoid'
    ? [
        `-- Ch 08: Semigroup & Monoid (B1 Ch 8-9)`,
        `-- Domain: ${domain} | op: (${op}) | mempty: ${mempty}`,
        `leftAssoc  = (10 ${op} 20) ${op} 30  -- ${assocLeft}`,
        `rightAssoc = 10 ${op} (20 ${op} 30)  -- ${assocRight}`,
        showLaws ? `-- Associativity law holds: ${lawsOk}` : `-- Enable laws check to verify <>`,
        `-- Identity: x <> mempty == x`,
      ].join('\n')
    : [
        `-- Ch 08: Foldable over List (B1 Ch 10-11)`,
        `prices :: List Int`,
        `prices = 10 : 20 : 30 : Nil`,
        foldDir === 'foldl'
          ? `total = foldl (+) 0 prices  -- ${foldExpr}`
          : `total = foldr (+) 0 prices  -- ${foldExpr}`,
        `count = foldl (\\n _ -> n + 1) 0 prices  -- 3`,
      ].join('\n');
  return { nums, assocLeft, assocRight, mempty, op, foldExpr, lawsOk, code };
}

// Ch 09 — Workflows as Pipelines & Partial Application DI (B2 Ch 7, 9)
export function computeWorkflowDiState(di) {
  const { style, bakedCode, bakedAddr, bakedPrice } = di;
  const isPartial = style === 'partialApp';
  const bakedCount = [bakedCode, bakedAddr, bakedPrice].filter(Boolean).length;
  const mocksNeeded = isPartial ? 0 : 3;
  const readyPipe = isPartial && bakedCount === 3;
  const code = isPartial
    ? [
        `-- Ch 09: Dependency Injection via Partial Application (B2 Ch 9)`,
        `validateOrder :: CheckCode -> CheckAddr -> RawOrder -> ValidOrder`,
        `validate = validateOrder ${bakedCode ? 'prodCheckCode' : '_checkCode'} ${bakedAddr ? 'prodCheckAddr' : '_checkAddr'}`,
        `price    = priceOrder    ${bakedPrice ? 'prodGetPrice' : '_getPrice'}`,
        ``,
        readyPipe
          ? `-- Pipeline ready! Each step takes only 1 Order argument.`
          : `-- Bake all 3 services to unlock a 1-arg pipeline (${bakedCount}/3).`,
      ].join('\n')
    : [
        `-- OOP Container Anti-pattern: hidden constructor wiring`,
        `class PlaceOrderService {`,
        `  constructor(db, http, logger) { /* 3 stateful mocks needed! */ }`,
        `  execute(raw) { /* hidden calls inside method body */ }`,
        `}`,
      ].join('\n');
  return { isPartial, bakedCount, mocksNeeded, readyPipe, code };
}

// Ch 10 — Functor (<$>) & Bifunctor (lmap) (B1 Ch 12-15 + B2 Ch 10)
export function computeFunctorState(func) {
  const { box, valueOk, op } = func;
  const boxName = box === 'maybe' ? 'Maybe' : (box === 'either' ? 'Either String' : 'Array');
  let inputStr = '';
  let outputStr = '';
  if (box === 'maybe') {
    inputStr = valueOk ? 'Just 100' : 'Nothing';
    outputStr = op === 'lmap'
      ? 'N/A (Maybe has no error payload)'
      : (valueOk ? (op === 'law' ? 'Just 100 == identity' : 'Just 110') : 'Nothing');
  } else if (box === 'either') {
    inputStr = valueOk ? 'Right 100' : 'Left "bad"';
    if (op === 'map') outputStr = valueOk ? 'Right 110' : 'Left "bad" (untouched)';
    else if (op === 'lmap') outputStr = valueOk ? 'Right 100 (untouched)' : 'Left (ValErr "bad")';
    else outputStr = valueOk ? 'Right 100 == identity' : 'Left "bad" == identity';
  } else {
    inputStr = valueOk ? '[10, 20]' : '[]';
    outputStr = op === 'lmap' ? 'N/A (single type param)' : (valueOk ? (op === 'law' ? '[10, 20] == identity' : '[11, 22]') : '[]');
  }
  const channelNote = op === 'lmap' ? (box === 'either' ? 'Left channel updated' : 'Needs Bifunctor (Either)') : 'Value channel mapped';
  const code = [
    `-- Ch 10: Functor & Bifunctor (B1 Ch 12-15 + B2 Ch 10)`,
    `-- Box: ${boxName} | Op: ${op}`,
    op === 'map'
      ? `result = map (\\n -> n + 10) (${inputStr})  -- ${outputStr}`
      : (op === 'lmap'
          ? `result = lmap ValErr (${inputStr})      -- ${outputStr}`
          : `lawId  = map identity (${inputStr}) == (${inputStr})  -- True!`),
    `-- ${channelNote}`,
  ].join('\n');
  return { boxName, inputStr, outputStr, channelNote, code };
}

// Ch 12 — Monad Transformers (ReaderT / ExceptT / Aff) (B1 Ch 18-21)
export function computeTransformerState(stack) {
  const { style, needConfig, needError, needDb } = stack;
  const isStack = style === 'transformer';
  const layers = [needConfig && 'ReaderT Config', needError && 'ExceptT Err', needDb && 'Aff'].filter(Boolean);
  const depth = isStack ? 1 : layers.length;
  const lifts = isStack ? (needDb ? 1 : 0) : 0;
  const code = isStack
    ? [
        `-- Ch 12: Flat Monad Transformer Stack (B1 Ch 20-21)`,
        `type AppM a = ${layers.length ? layers.join(' (') + ')'.repeat(layers.length - 1) : 'Identity'} a`,
        `runStep :: AppM OrderId`,
        `runStep = do`,
        needConfig ? `  cfg <- ask              -- read Config without passing args` : `  -- config disabled`,
        needDb ? `  row <- liftAff loadRow  -- 1 lift from Aff` : `  -- db disabled`,
        needError ? `  when bad (throwError InvalidOrder)` : `  -- error channel disabled`,
        `  pure row.id`,
      ].join('\n')
    : [
        `-- Pyramid Anti-pattern: nested case/callback indentation (${depth} levels)`,
        `runStep cfg = loadRow cfg \\row ->`,
        `  case validate row of`,
        `    Left err -> pure (Left err)`,
        `    Right ok -> case price ok of ... -- deeply nested!`,
      ].join('\n');
  return { isStack, layers, depth, lifts, code };
}

// Ch 13 — Act III Boss: Full PlaceOrder Rail Arena (Nintendo 4-step)
export function computeBoss3Diagnostics(boss3) {
  const { caseIndex, levers, moves, hintLevel } = boss3;
  const diPct = levers.diMode === 'partial' ? 100 : 25;
  const mapPct = levers.lmapUnified ? 100 : 30;
  const valPct = levers.valMode === 'applicative' ? (levers.traverseLines ? 100 : 70) : (levers.valMode === 'either' ? 50 : 20);
  const stackPct = levers.stackMode === 'transformer' ? 100 : 25;

  let passed = false;
  let msgEn = '';
  let msgVi = '';
  let targetStars = 0;

  if (caseIndex === 0) {
    passed = levers.diMode === 'partial';
    msgEn = passed ? 'PASS: Partial application injects services cleanly.' : 'FAIL: OOP container hides 3 dependencies.';
    msgVi = passed ? 'ĐẠT: Partial application tiêm phụ thuộc sạch sẽ.' : 'LỖI: Container ẩn 3 phụ thuộc bên trong.';
    if (passed) targetStars = moves <= 1 && hintLevel === 0 ? 3 : (moves <= 2 ? 2 : 1);
  } else if (caseIndex === 1) {
    passed = levers.lmapUnified;
    msgEn = passed ? 'PASS: lmap aligns every error onto one rail.' : 'FAIL: Mismatched error types break composition.';
    msgVi = passed ? 'ĐẠT: lmap đồng nhất mọi lỗi về chung một đường ray.' : 'LỖI: Kiểu lỗi lệch nhau làm đứt dây chuyền.';
    if (passed) targetStars = moves <= 1 && hintLevel === 0 ? 3 : (moves <= 2 ? 2 : 1);
  } else if (caseIndex === 2) {
    passed = levers.valMode === 'applicative' && levers.traverseLines;
    msgEn = passed ? 'PASS: Applicative V + traverse check all lines together.' : 'FAIL: Need Applicative V AND traverse over lines.';
    msgVi = passed ? 'ĐẠT: Applicative V + traverse kiểm tra đủ mọi dòng hàng.' : 'LỖI: Cần bật cả Applicative V lẫn traverse.';
    if (passed) targetStars = moves <= 2 && hintLevel <= 1 ? 3 : (moves <= 4 ? 2 : 1);
  } else {
    passed = diPct === 100 && mapPct === 100 && valPct === 100 && stackPct === 100;
    msgEn = passed ? 'PASS: Act III cleared! Full PlaceOrder rail complete.' : 'FAIL: Bring Partial DI, lmap, V+traverse, and Stack to 100%.';
    msgVi = passed ? 'ĐẠT: Vượt màn Phần III! Hoàn tất dây chuyền PlaceOrder.' : 'LỖI: Đưa đủ 4 trụ cột Phần III lên 100%.';
    if (passed) targetStars = moves <= 4 && hintLevel <= 1 ? 3 : (moves <= 6 ? 2 : 1);
  }

  return { diPct, mapPct, valPct, stackPct, passed, targetStars, msgEn, msgVi };
}
