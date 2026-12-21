import act1 from '../content/act1.json';
import { computePipeState } from '../model/fpDddModel.js';
import { renderPipeSvg } from '../views/diagrams2d.js';

const meta = act1.chapters.ch02;

export default {
  id: 'ch02',
  act: 'I',
  meta,
  getStage(state) {
    const p = state.pipe;
    const vi = state.lang === 'vi';
    const c = computePipeState(p);
    return {
      svg: renderPipeSvg(p, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Đầu ra' : 'Output', val: c.outputLabel, cls: c.status },
        { label: vi ? 'Tác dụng phụ' : 'Side Effects', val: `${c.sideEffects}`, cls: c.sideEffects === 0 ? 'ok' : 'warn' },
        { label: vi ? 'Nguy cơ Crash' : 'Crash Risk', val: c.crashRisk ? (vi ? 'CÓ' : 'YES') : '0%', cls: c.crashRisk ? 'err' : 'ok' },
        { label: 'Memoization', val: c.memoStatus, cls: c.memoSafe ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Đầu vào:' : 'Input:'}</span>
          ${['120', '0', '-50', 'abc'].map((v) => `
            <button type="button" class="seg-btn" data-action="pipe-input" data-val="${v}" aria-pressed="${p.input === v}">"${v}"</button>
          `).join('')}
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Kiểu hàm:' : 'Style:'}</span>
          <button type="button" class="seg-btn ok" data-action="pipe-style" data-val="pure" aria-pressed="${p.style === 'pure'}">${vi ? 'Thuần (Maybe)' : 'Pure (Maybe)'}</button>
          <button type="button" class="seg-btn danger" data-action="pipe-style" data-val="impure" aria-pressed="${p.style === 'impure'}">${vi ? 'Impure (Dễ crash)' : 'Impure (Partial)'}</button>
          <button type="button" class="seg-btn" data-action="pipe-calls" aria-pressed="${p.callCount >= 2}">${vi ? 'Gọi lặp 2x (Memo)' : '2x Call (Memo)'}</button>
          <button type="button" class="seg-btn" data-action="pipe-curry" aria-pressed="${p.curried}">Curried</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { input: '0', style: 'impure', taxRate: 0.1, curried: false, callCount: 2 };
    const after = { input: '120', style: 'pure', taxRate: 0.1, curried: true, callCount: 2 };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Hàm Impure crash khi đầu vào 0' : 'Before: Impure partial crash on 0',
      afterLabel: lang === 'vi' ? 'Sau: Hàm thuần Maybe + Cache an toàn' : 'After: Pure Maybe + Memo hit',
      beforeSvg: renderPipeSvg(before, lang),
      afterSvg: renderPipeSvg(after, lang),
      beforeCode: computePipeState(before).code,
      afterCode: computePipeState(after).code,
    };
  },
};
