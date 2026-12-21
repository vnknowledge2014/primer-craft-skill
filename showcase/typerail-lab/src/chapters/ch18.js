import lessonsData from '../content/lessons.json';
import bookExtras from '../content/act2to4Book.json';
import { computeEvolveState } from '../model/fpDddModel.js';
import { renderEvolveSvg } from '../views/diagrams2d.js';

const base = lessonsData.lessons[4];
const meta = { ...base, ...bookExtras.ch18, id: 'ch18', num: '18' };

export default {
  id: 'ch18',
  act: 'IV',
  meta,
  getStage(state) {
    const e = state.evolve;
    const vi = state.lang === 'vi';
    const c = computeEvolveState(e);
    return {
      svg: renderEvolveSvg(e, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Thay đổi bật' : 'Changes Active', val: `${c.activeCount} / 4`, cls: 'accent' },
        { label: vi ? 'Bước bị chạm' : 'Stages Touched', val: `${c.affectedStages.length}`, cls: c.affectedStages.length > 0 ? 'accent' : 'ok' },
        { label: vi ? 'Việc Compiler chỉ' : 'Compiler Edits', val: `${c.editsCount}`, cls: 'ok' },
        { label: vi ? 'Lỗi im lặng' : 'Silent Bugs', val: '0', cls: 'ok' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Yêu cầu mới:' : 'Requirements:'}</span>
          <button type="button" class="seg-btn" data-action="evo-toggle" data-key="shipping" aria-pressed="${e.shipping}">${vi ? '+Phí ship' : '+Shipping Cost'}</button>
          <button type="button" class="seg-btn" data-action="evo-toggle" data-key="vipFree" aria-pressed="${e.vipFree}">${vi ? '+VIP Free Ship' : '+VIP Free Ship'}</button>
          <button type="button" class="seg-btn" data-action="evo-toggle" data-key="promoCode" aria-pressed="${e.promoCode}">${vi ? '+Mã giảm giá' : '+Promo Code'}</button>
          <button type="button" class="seg-btn ok" data-action="evo-toggle" data-key="businessHours" aria-pressed="${e.businessHours}">${vi ? '+Giờ làm việc (Edge)' : '+Business Hours'}</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { shipping: false, vipFree: false, promoCode: false, businessHours: false };
    const after = { shipping: true, vipFree: true, promoCode: true, businessHours: true };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Luồng PlaceOrder cơ bản' : 'Before: Baseline workflow',
      afterLabel: lang === 'vi' ? 'Sau: 4 yêu cầu mới, 0 lỗi im lặng' : 'After: 4 rule changes, 0 silent bugs',
      beforeSvg: renderEvolveSvg(before, lang),
      afterSvg: renderEvolveSvg(after, lang),
      beforeCode: computeEvolveState(before).code,
      afterCode: computeEvolveState(after).code,
    };
  },
};
