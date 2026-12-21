import act3 from '../content/act3.json';
import { computeTransformerState } from '../model/act2to3Models.js';
import { renderTransformerSvg } from '../views/diagramsAct3.js';

const meta = act3.chapters.ch12;

export default {
  id: 'ch12', act: 'III', meta,
  getStage(state) {
    const s = state.stack;
    const vi = state.lang === 'vi';
    const c = computeTransformerState(s);
    return {
      svg: renderTransformerSvg(s, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Kiểu viết' : 'Style', val: c.isStack ? 'AppM Stack' : 'Pyramid', cls: c.isStack ? 'ok' : 'err' },
        { label: vi ? 'Độ sâu thụt' : 'Indent Depth', val: `${c.depth}`, cls: c.depth === 1 ? 'ok' : 'err' },
        { label: vi ? 'Số tầng bật' : 'Active Layers', val: `${c.layers.length}`, cls: 'accent' },
        { label: 'liftAff', val: `${c.lifts}`, cls: 'ok' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Cấu trúc:' : 'Structure:'}</span>
          <button type="button" class="seg-btn ok" data-action="stk-style" data-val="transformer" aria-pressed="${s.style === 'transformer'}">Transformer Stack</button>
          <button type="button" class="seg-btn danger" data-action="stk-style" data-val="pyramid" aria-pressed="${s.style === 'pyramid'}">Nested Pyramid</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Tầng hiệu ứng:' : 'Layers:'}</span>
          <button type="button" class="seg-btn ok" data-action="stk-layer" data-key="needConfig" aria-pressed="${s.needConfig}">ReaderT Config</button>
          <button type="button" class="seg-btn ok" data-action="stk-layer" data-key="needError" aria-pressed="${s.needError}">ExceptT Err</button>
          <button type="button" class="seg-btn ok" data-action="stk-layer" data-key="needDb" aria-pressed="${s.needDb}">Aff (DB)</button>
        </div>
      `,
    };
  },
};
