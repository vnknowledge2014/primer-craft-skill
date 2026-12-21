import act1 from '../content/act1.json';
import { computeRecursionState } from '../model/fpDddModel.js';
import { renderRecursionSvg } from '../views/diagramsAct1.js';

const meta = act1.chapters.ch03;

export default {
  id: 'ch03',
  act: 'I',
  meta,
  getStage(state) {
    const r = state.rec;
    const vi = state.lang === 'vi';
    const c = computeRecursionState(r);
    return {
      svg: renderRecursionSvg(r, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Mẫu khớp' : 'Pattern', val: c.patternMatched, cls: 'accent' },
        { label: vi ? 'Cộng dồn' : 'Accumulator', val: `${c.acc}`, cls: c.done ? 'ok' : 'accent' },
        { label: vi ? 'Đột biến' : 'Mutations', val: `${c.mutations}`, cls: c.mutations === 0 ? 'ok' : 'err' },
        { label: vi ? 'Bộ nhớ Stack' : 'Stack Space', val: c.stackSpace, cls: c.isTail ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Cách lặp:' : 'Iteration:'}</span>
          <button type="button" class="seg-btn ok" data-action="rec-style" data-val="tailRec" aria-pressed="${r.style === 'tailRec'}">Tail Recursion</button>
          <button type="button" class="seg-btn danger" data-action="rec-style" data-val="forLoop" aria-pressed="${r.style === 'forLoop'}">for Loop</button>
          <button type="button" class="seg-btn" data-action="rec-pipe" aria-pressed="${r.pipeOrder}">${r.pipeOrder ? '>>> (L->R)' : '<<< (R->L)'}</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Bước:' : 'Stepper:'}</span>
          <button type="button" class="seg-btn" data-action="rec-step" data-val="${Math.max(0, r.step - 1)}" ${r.step === 0 ? 'disabled' : ''}>← ${vi ? 'Lùi' : 'Prev'}</button>
          <button type="button" class="seg-btn ok" data-action="rec-step" data-val="${Math.min(3, r.step + 1)}" ${r.step === 3 ? 'disabled' : ''}>${vi ? 'Bước tiếp' : 'Next Step'} →</button>
          <button type="button" class="icon-btn" data-action="rec-step" data-val="0">${vi ? 'Đặt lại' : 'Reset'}</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { style: 'forLoop', step: 2, pipeOrder: true };
    const after = { style: 'tailRec', step: 3, pipeOrder: true };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Vòng lặp ghi đè biến' : 'Before: Mutable for-loop',
      afterLabel: lang === 'vi' ? 'Sau: Đệ quy đuôi O(1) kết thúc ở Nil' : 'After: Tail recursion O(1) base case',
      beforeSvg: renderRecursionSvg(before, lang),
      afterSvg: renderRecursionSvg(after, lang),
      beforeCode: computeRecursionState(before).code,
      afterCode: computeRecursionState(after).code,
    };
  },
};
