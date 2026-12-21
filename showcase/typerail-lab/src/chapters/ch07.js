import act2 from '../content/act2.json';
import { computeStateMachineState } from '../model/act2to3Models.js';
import { renderStateMachineSvg } from '../views/diagramsAct2.js';

const meta = act2.chapters.ch07;

export default {
  id: 'ch07', act: 'II', meta,
  getStage(state) {
    const f = state.fsm;
    const vi = state.lang === 'vi';
    const c = computeStateMachineState(f);
    return {
      svg: renderStateMachineSvg(f, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Trạng thái' : 'State', val: c.cartState, cls: 'accent' },
        { label: vi ? 'Số món' : 'Items', val: `${c.itemsCount}`, cls: 'ok' },
        { label: vi ? 'Bước bị chặn' : 'Blocked Moves', val: `${c.illegalTransitionsPrevented}`, cls: c.typedMode ? 'ok' : 'err' },
        { label: vi ? 'Chế độ' : 'Safety', val: c.typedMode ? 'Typed FSM' : 'Bool Flags', cls: c.typedMode ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Chuyển trạng thái:' : 'Actions:'}</span>
          <button type="button" class="seg-btn" data-action="fsm-cmd" data-cmd="addItem">addItem</button>
          <button type="button" class="seg-btn ok" data-action="fsm-cmd" data-cmd="payCart">payCart</button>
          <button type="button" class="seg-btn" data-action="fsm-cmd" data-cmd="reset">${vi ? 'Đặt lại' : 'Reset Cart'}</button>
          <button type="button" class="seg-btn ok" data-action="fsm-toggle" aria-pressed="${f.typedMode}">Typed Sum Type</button>
        </div>
      `,
    };
  },
};
