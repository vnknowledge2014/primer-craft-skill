import act2 from '../content/act2.json';
import { computeSmartCtorState } from '../model/act2to3Models.js';
import { renderSmartCtorSvg } from '../views/diagramsAct2.js';

const meta = act2.chapters.ch06;

export default {
  id: 'ch06', act: 'II', meta,
  getStage(state) {
    const s = state.smart;
    const vi = state.lang === 'vi';
    const c = computeSmartCtorState(s);
    return {
      svg: renderSmartCtorSvg(s, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Mã hàng' : 'Code Gate', val: c.codeValid ? 'Valid' : 'Rejected', cls: c.codeValid ? 'ok' : 'err' },
        { label: vi ? 'So sánh bằng' : 'Eq Result', val: c.eqResult.split(' ')[0], cls: c.eqSafe ? 'ok' : 'warn' },
        { label: vi ? 'Chế độ Eq' : 'Kind', val: s.eqMode === 'entity' ? 'Entity (ID)' : 'Value Object', cls: 'accent' },
        { label: vi ? 'Bất biến lỗi' : 'Broken Rules', val: `${c.invariantsBroken}`, cls: c.invariantsBroken === 0 ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Mã mẫu:' : 'Code Sample:'}</span>
          ${['W1234', 'G12', ''].map((v) => `<button type="button" class="seg-btn" data-action="smart-sample" data-val="${v}" aria-pressed="${s.sample === v}">"${v || '(empty)'}"</button>`).join('')}
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Phép Eq:' : 'Equality:'}</span>
          <button type="button" class="seg-btn ok" data-action="smart-eq" data-val="entity" aria-pressed="${s.eqMode === 'entity'}">Entity (ID)</button>
          <button type="button" class="seg-btn" data-action="smart-eq" data-val="value" aria-pressed="${s.eqMode === 'value'}">Value Object</button>
          <button type="button" class="seg-btn" data-action="smart-addr" aria-pressed="${s.addressChanged}">${vi ? 'Đổi địa chỉ' : 'Address Edited'}</button>
          <button type="button" class="seg-btn ok" data-action="smart-agg" aria-pressed="${s.aggregateRoot}">Aggregate Root</button>
        </div>
      `,
    };
  },
};
