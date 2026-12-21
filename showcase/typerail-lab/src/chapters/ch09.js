import act3 from '../content/act3.json';
import { computeWorkflowDiState } from '../model/act2to3Models.js';
import { renderWorkflowDiSvg } from '../views/diagramsAct3.js';

const meta = act3.chapters.ch09;

export default {
  id: 'ch09', act: 'III', meta,
  getStage(state) {
    const d = state.di;
    const vi = state.lang === 'vi';
    const c = computeWorkflowDiState(d);
    return {
      svg: renderWorkflowDiSvg(d, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Kiểu DI' : 'DI Style', val: c.isPartial ? 'Partial App' : 'OOP Container', cls: c.isPartial ? 'ok' : 'err' },
        { label: vi ? 'Dịch vụ gắn' : 'Baked', val: `${c.bakedCount} / 3`, cls: c.bakedCount === 3 ? 'ok' : 'warn' },
        { label: vi ? 'Mock cần' : 'Mocks Needed', val: `${c.mocksNeeded}`, cls: c.mocksNeeded === 0 ? 'ok' : 'err' },
        { label: vi ? 'Dây chuyền' : 'Pipeline', val: c.readyPipe ? 'Ready' : 'Incomplete', cls: c.readyPipe ? 'ok' : 'warn' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Cách tiêm:' : 'DI Style:'}</span>
          <button type="button" class="seg-btn ok" data-action="di-style" data-val="partialApp" aria-pressed="${d.style === 'partialApp'}">Partial App DI</button>
          <button type="button" class="seg-btn danger" data-action="di-style" data-val="container" aria-pressed="${d.style === 'container'}">OOP Container</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Gắn dịch vụ:' : 'Bake Services:'}</span>
          <button type="button" class="seg-btn ok" data-action="di-bake" data-key="bakedCode" aria-pressed="${d.bakedCode}">checkCode</button>
          <button type="button" class="seg-btn ok" data-action="di-bake" data-key="bakedAddr" aria-pressed="${d.bakedAddr}">checkAddr</button>
          <button type="button" class="seg-btn ok" data-action="di-bake" data-key="bakedPrice" aria-pressed="${d.bakedPrice}">getPrice</button>
        </div>
      `,
    };
  },
};
