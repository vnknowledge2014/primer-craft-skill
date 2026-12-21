import act3 from '../content/act3.json';
import { computeFunctorState } from '../model/act2to3Models.js';
import { renderFunctorSvg } from '../views/diagramsAct3.js';

const meta = act3.chapters.ch10;

export default {
  id: 'ch10', act: 'III', meta,
  getStage(state) {
    const f = state.func;
    const vi = state.lang === 'vi';
    const c = computeFunctorState(f);
    return {
      svg: renderFunctorSvg(f, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Hộp kiểu' : 'Context', val: c.boxName, cls: 'accent' },
        { label: vi ? 'Phép toán' : 'Operator', val: f.op, cls: 'accent' },
        { label: vi ? 'Đầu vào' : 'Input', val: c.inputStr, cls: f.valueOk ? 'ok' : 'err' },
        { label: vi ? 'Kênh tác động' : 'Channel', val: f.op === 'lmap' ? 'Left / Error' : 'Right / Value', cls: 'ok' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Hộp kiểu:' : 'Box:'}</span>
          <button type="button" class="seg-btn" data-action="func-box" data-val="maybe" aria-pressed="${f.box === 'maybe'}">Maybe</button>
          <button type="button" class="seg-btn ok" data-action="func-box" data-val="either" aria-pressed="${f.box === 'either'}">Either</button>
          <button type="button" class="seg-btn" data-action="func-box" data-val="array" aria-pressed="${f.box === 'array'}">Array</button>
          <button type="button" class="seg-btn ${f.valueOk ? 'ok' : 'danger'}" data-action="func-ok" aria-pressed="${f.valueOk}">${f.valueOk ? 'Valid' : 'Faulty'}</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Phép ánh xạ:' : 'Operation:'}</span>
          <button type="button" class="seg-btn" data-action="func-op" data-val="map" aria-pressed="${f.op === 'map'}">map (&lt;$&gt;)</button>
          <button type="button" class="seg-btn ok" data-action="func-op" data-val="lmap" aria-pressed="${f.op === 'lmap'}">lmap (Bifunctor)</button>
          <button type="button" class="seg-btn" data-action="func-op" data-val="law" aria-pressed="${f.op === 'law'}">Identity Law</button>
        </div>
      `,
    };
  },
};
