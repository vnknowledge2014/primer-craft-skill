import lessonsData from '../content/lessons.json';
import bookExtras from '../content/act2to4Book.json';
import { computeOnionState } from '../model/fpDddModel.js';
import { renderOnionSvg } from '../views/diagrams2d.js';

const base = lessonsData.lessons[3];
const meta = { ...base, ...bookExtras.ch15, id: 'ch15', num: '15' };

export default {
  id: 'ch15',
  act: 'IV',
  meta,
  getStage(state) {
    const o = state.onion;
    const vi = state.lang === 'vi';
    const c = computeOnionState(o);
    return {
      svg: renderOnionSvg(o, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Cổng DTO' : 'DTO Gate', val: c.dtoRejected ? (vi ? 'ĐÃ CHẶN' : 'BLOCKED') : (vi ? 'HỢP LỆ' : 'PASSED'), cls: c.dtoRejected ? 'err' : 'ok' },
        { label: vi ? 'Mock cần test' : 'Mocks Needed', val: `${c.mocksNeeded}`, cls: c.mocksNeeded === 0 ? 'ok' : 'err' },
        { label: vi ? 'I/O trong lõi' : 'IO in Core', val: `${c.ioCallsInCore}`, cls: c.ioCallsInCore === 0 ? 'ok' : 'err' },
        { label: vi ? 'Góc nhìn' : 'Diagram View', val: o.viewMode === 'onion' ? 'Onion' : 'Sandwich', cls: 'accent' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Sơ đồ:' : 'View:'}</span>
          <button type="button" class="seg-btn" data-action="onion-view" data-val="onion" aria-pressed="${o.viewMode === 'onion'}">Onion Rings</button>
          <button type="button" class="seg-btn" data-action="onion-view" data-val="sandwich" aria-pressed="${o.viewMode === 'sandwich'}">Pure Sandwich</button>
          <button type="button" class="seg-btn ok" data-action="onion-sandwich" aria-pressed="${o.pureSandwich}">Pure Core</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Gói JSON:' : 'JSON Payload:'}</span>
          <button type="button" class="seg-btn ok" data-action="onion-payload" data-val="valid" aria-pressed="${o.payload === 'valid'}">${vi ? 'Hợp lệ' : 'Valid JSON'}</button>
          <button type="button" class="seg-btn danger" data-action="onion-payload" data-val="missingZip" aria-pressed="${o.payload === 'missingZip'}">${vi ? 'Thiếu Zip' : 'Missing Zip'}</button>
          <button type="button" class="seg-btn danger" data-action="onion-payload" data-val="negQty" aria-pressed="${o.payload === 'negQty'}">${vi ? 'Số lượng âm' : 'Negative Qty'}</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { viewMode: 'sandwich', payload: 'valid', pureSandwich: false };
    const after = { viewMode: 'sandwich', payload: 'valid', pureSandwich: true };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Trộn DB/Email (4 mocks)' : 'Before: Tangled I/O (4 mocks)',
      afterLabel: lang === 'vi' ? 'Sau: Bánh kẹp thuần (0 mocks)' : 'After: Pure Sandwich (0 mocks)',
      beforeSvg: renderOnionSvg(before, lang),
      afterSvg: renderOnionSvg(after, lang),
      beforeCode: computeOnionState(before).code,
      afterCode: computeOnionState(after).code,
    };
  },
};
