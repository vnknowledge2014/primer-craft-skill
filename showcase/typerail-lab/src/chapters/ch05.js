import lessonsData from '../content/lessons.json';
import bookExtras from '../content/act2to4Book.json';
import { computeAdtState } from '../model/fpDddModel.js';
import { renderAdtSvg } from '../views/diagrams2d.js';

const base = lessonsData.lessons[1];
const meta = { ...base, ...bookExtras.ch05, id: 'ch05', num: '05' };

export default {
  id: 'ch05',
  act: 'II',
  meta,
  getStage(state) {
    const a = state.adt;
    const vi = state.lang === 'vi';
    const c = computeAdtState(a);
    return {
      svg: renderAdtSvg(a, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Trạng thái phi pháp' : 'Illegal States', val: `${c.illegalStates}`, cls: c.illegalStates === 0 ? 'ok' : 'err' },
        { label: vi ? 'Hợp lệ' : 'Legal States', val: `${c.legalStates}`, cls: 'ok' },
        { label: vi ? 'Độ an toàn' : 'Type-Safe Share', val: `${c.safetyPct}%`, cls: c.safetyPct === 100 ? 'ok' : 'accent' },
        { label: vi ? 'Test cần viết' : 'Unit Tests Needed', val: `${c.unitTestsNeeded}`, cls: c.unitTestsNeeded <= 2 ? 'ok' : 'warn' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Tường kiểu:' : 'Type Walls:'}</span>
          <button type="button" class="seg-btn ok" data-action="adt-toggle" data-key="wrapNewtype" aria-pressed="${a.wrapNewtype}">newtype IDs</button>
          <button type="button" class="seg-btn ok" data-action="adt-toggle" data-key="splitSumType" aria-pressed="${a.splitSumType}">Sum Type Email</button>
          <button type="button" class="seg-btn ok" data-action="adt-toggle" data-key="guardNonEmpty" aria-pressed="${a.guardNonEmpty}">NonEmpty Cart</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { wrapNewtype: false, splitSumType: false, guardNonEmpty: false };
    const after = { wrapNewtype: true, splitSumType: true, guardNonEmpty: true };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: 6 trạng thái phi pháp' : 'Before: 6 illegal states',
      afterLabel: lang === 'vi' ? 'Sau: 0 trạng thái phi pháp' : 'After: 0 illegal states',
      beforeSvg: renderAdtSvg(before, lang),
      afterSvg: renderAdtSvg(after, lang),
      beforeCode: computeAdtState(before).code,
      afterCode: computeAdtState(after).code,
    };
  },
};
