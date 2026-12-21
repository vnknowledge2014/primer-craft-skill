// Pure Domain Models for Act IV (Ch 14, Ch 16, Ch 17) — ZERO DOM imports

// Ch 14 — Bounded Context Maps & Anti-Corruption Layer (B2 Ch 3)
export function computeContextMapState(cmap) {
  const { relation, legacyRenamed } = cmap;
  let coreBrokenFiles = 0;
  let shockStatus = 'Absorbed';
  if (legacyRenamed) {
    if (relation === 'shared') { coreBrokenFiles = 9; shockStatus = '9 domain files broken!'; }
    else if (relation === 'supplier') { coreBrokenFiles = 3; shockStatus = '3 workflow files edited'; }
    else { coreBrokenFiles = 0; shockStatus = '1 ACL adapter line updated!'; }
  }
  const code = relation === 'acl'
    ? [
        `-- Ch 14: Anti-Corruption Layer (B2 Ch 3)`,
        legacyRenamed
          ? `fromLegacy dto = mkAddr dto.zip_code_v2  -- ONLY ACL updated!`
          : `fromLegacy dto = mkAddr dto.zip`,
        `-- Order-Taking core files broken: ${coreBrokenFiles}`,
      ].join('\n')
    : (relation === 'shared'
        ? [
            `-- Shared Kernel Anti-pattern (tight cross-team coupling)`,
            `-- Legacy renamed zip -> zip_code_v2`,
            `-- Broken domain files across 3 teams: ${coreBrokenFiles}!`,
          ].join('\n')
        : [
            `-- Customer-Supplier (downstream conforms to upstream changes)`,
            `-- Upstream field change leaks into ${coreBrokenFiles} workflow file(s).`,
          ].join('\n'));
  return { relation, legacyRenamed, coreBrokenFiles, shockStatus, code };
}

// Ch 16 — Effect, Aff, CQS & CQRS (B1 Ch 22-23 + B2 Ch 12)
export function computeCqrsState(cqrs) {
  const { runtime, model, orderCount } = cqrs;
  const isAff = runtime === 'aff';
  const isCqrs = model === 'cqrs';
  const readLockMs = isCqrs ? 0 : orderCount * 45;
  const ioLabel = isAff ? 'Aff (async fiber, non-blocking)' : 'Effect (sync main thread)';
  const latencyMs = isAff ? 120 : 120 * orderCount;
  const code = [
    `-- Ch 16: ${ioLabel} + ${isCqrs ? 'CQRS' : 'CRUD'} (B1 Ch 22-23 + B2 Ch 12)`,
    isAff
      ? `runAll = parSequence [ loadPrice ids, loadAddr id ] -- ${latencyMs} ms`
      : `runAll = do p <- syncPrice; a <- syncAddr          -- ${latencyMs} ms`,
    isCqrs
      ? `saveOrder :: OrderPlaced -> Aff Unit   -- Write Event Stream\ngetSummary :: OrderId -> Aff Summary   -- Read Projection (${readLockMs} ms lock)`
      : `updateRow :: OrderRow -> Aff OrderRow  -- Shared table lock (${readLockMs} ms!)`,
  ].join('\n');
  return { isAff, isCqrs, readLockMs, latencyMs, ioLabel, code };
}

// Ch 17 — Full-Stack PureScript: FFI, HTTPure & Halogen (B1 Ch 26-30)
export function computeFullStackState(stackFull) {
  const { guardedFfi, renamedField } = stackFull;
  const ffiCrashRisk = guardedFfi ? '0%' : 'HIGH';
  const apiDriftErrors = renamedField ? 2 : 0; // compiler catches both HTTPure & Halogen!
  const silentMismatch = 0; // shared PureScript types forbid silent drift
  const code = [
    `-- Ch 17: Full-Stack Shared Types (B1 Ch 26-30)`,
    guardedFfi
      ? `parsePort :: Foreign -> Either Err Int  -- Safe decoder gate`
      : `foreign import unsafePort :: Foreign -> Int  -- CRASH RISK!`,
    renamedField
      ? `-- Renamed orderTotal -> grandTotal in Shared.Order.purs\n-- Compiler flags 2 exact places: HTTPure + Halogen (0 silent drift!)`
      : `import Shared.Order (OrderPlaced) -- HTTPure & Halogen stay synced`,
  ].join('\n');
  return { guardedFfi, renamedField, ffiCrashRisk, apiDriftErrors, silentMismatch, code };
}
