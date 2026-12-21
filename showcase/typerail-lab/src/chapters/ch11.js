import lessonsData from '../content/lessons.json';
import bookExtras from '../content/act2to4Book.json';
import { computeRailroadState } from '../model/fpDddModel.js';
import { renderRailroadSvg } from '../views/diagrams2d.js';

const base = lessonsData.lessons[2];
const meta = { ...base, ...bookExtras.ch11, id: 'ch11', num: '11' };

export default {
  id: 'ch11',
  act: 'III',
  meta,
  getStage(state) {
    const r = state.railroad;
    const vi = state.lang === 'vi';
    const c = computeRailroadState(r);
    return {
      svg: renderRailroadSvg(r, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Đường ray cuối' : 'Final Track', val: c.finalTrack, cls: c.finalTrack === 'Right' ? 'ok' : 'err' },
        { label: vi ? 'Lỗi báo ra' : 'Errors Reported', val: `${c.reportedCount} / ${c.totalActiveFaults}`, cls: c.unhandledSecondFault ? 'warn' : (c.reportedCount > 0 ? 'err' : 'ok') },
        { label: vi ? 'Chế độ' : 'Composition', val: r.mode === 'validation' ? 'ado / <*>' : 'do / >>=', cls: 'accent' },
        { label: vi ? 'Che lỗi thứ 2?' : 'Hides Fault #2?', val: c.unhandledSecondFault ? (vi ? 'CÓ' : 'YES') : (vi ? 'Không' : 'No'), cls: c.unhandledSecondFault ? 'warn' : 'ok' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Chế độ ray:' : 'Mode:'}</span>
          <button type="button" class="seg-btn" data-action="rail-mode" data-val="either" aria-pressed="${r.mode === 'either'}">Either (do / &gt;&gt;=)</button>
          <button type="button" class="seg-btn ok" data-action="rail-mode" data-val="validation" aria-pressed="${r.mode === 'validation'}">Applicative V (ado / &lt;*&gt;)</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Tiêm lỗi:' : 'Inject Faults:'}</span>
          <button type="button" class="seg-btn danger" data-action="rail-fault" data-key="faultCode" aria-pressed="${r.faultCode}">${vi ? 'Sai mã hàng' : 'Bad Code'}</button>
          <button type="button" class="seg-btn danger" data-action="rail-fault" data-key="faultAddress" aria-pressed="${r.faultAddress}">${vi ? 'Sai địa chỉ' : 'Invalid Address'}</button>
          <button type="button" class="seg-btn danger" data-action="rail-fault" data-key="faultPrice" aria-pressed="${r.faultPrice}">${vi ? 'Tràn giá' : 'Price Overflow'}</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { mode: 'either', faultCode: true, faultAddress: true, faultPrice: false, showAdapters: true };
    const after = { mode: 'validation', faultCode: true, faultAddress: true, faultPrice: false, showAdapters: true };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Either báo 1/2 lỗi' : 'Before: Either reports 1/2 faults',
      afterLabel: lang === 'vi' ? 'Sau: Applicative V gom đủ 2/2 lỗi' : 'After: Applicative V collects 2/2',
      beforeSvg: renderRailroadSvg(before, lang),
      afterSvg: renderRailroadSvg(after, lang),
      beforeCode: computeRailroadState(before).code,
      afterCode: computeRailroadState(after).code,
    };
  },
};
