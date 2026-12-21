import act4 from '../content/act4.json';
import { computeFullStackState } from '../model/act4Models.js';
import { renderFullStackSvg } from '../views/diagramsAct4.js';

const meta = act4.chapters.ch17;

export default {
  id: 'ch17', act: 'IV', meta,
  getStage(state) {
    const f = state.stackFull;
    const vi = state.lang === 'vi';
    const c = computeFullStackState(f);
    return {
      svg: renderFullStackSvg(f, state.lang),
      code: c.code,
      telemetry: [
        { label: 'FFI Risk', val: c.ffiCrashRisk, cls: c.guardedFfi ? 'ok' : 'err' },
        { label: vi ? 'Điểm compiler báo' : 'Compiler Flags', val: `${c.apiDriftErrors}`, cls: 'accent' },
        { label: vi ? 'Lệch API ngầm' : 'Silent Drift', val: `${c.silentMismatch}`, cls: 'ok' },
        { label: vi ? 'Nguồn kiểu' : 'Source', val: 'Shared.Order', cls: 'accent' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">Safety:</span>
          <button type="button" class="seg-btn ok" data-action="fs-ffi" aria-pressed="${f.guardedFfi}">Guarded FFI</button>
          <button type="button" class="seg-btn" data-action="fs-rename" aria-pressed="${f.renamedField}">Rename Field</button>
        </div>
      `,
    };
  },
};
