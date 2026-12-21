import act4 from '../content/act4.json';
import { computeCqrsState } from '../model/act4Models.js';
import { renderCqrsSvg } from '../views/diagramsAct4.js';

const meta = act4.chapters.ch16;

export default {
  id: 'ch16', act: 'IV', meta,
  getStage(state) {
    const q = state.cqrs;
    const vi = state.lang === 'vi';
    const c = computeCqrsState(q);
    return {
      svg: renderCqrsSvg(q, state.lang),
      code: c.code,
      telemetry: [
        { label: 'Runtime', val: q.runtime.toUpperCase(), cls: c.isAff ? 'ok' : 'warn' },
        { label: vi ? 'Mô hình' : 'Pattern', val: q.model.toUpperCase(), cls: c.isCqrs ? 'ok' : 'err' },
        { label: vi ? 'Độ trễ I/O' : 'IO Latency', val: `${c.latencyMs} ms`, cls: c.isAff ? 'ok' : 'warn' },
        { label: vi ? 'Khóa bảng đọc' : 'Read Lock', val: `${c.readLockMs} ms`, cls: c.readLockMs === 0 ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">Runtime:</span>
          <button type="button" class="seg-btn ok" data-action="cqrs-rt" data-val="aff" aria-pressed="${q.runtime === 'aff'}">Aff (Parallel)</button>
          <button type="button" class="seg-btn" data-action="cqrs-rt" data-val="effect" aria-pressed="${q.runtime === 'effect'}">Effect (Sync)</button>
          <span class="ctrl-label">Data:</span>
          <button type="button" class="seg-btn ok" data-action="cqrs-model" data-val="cqrs" aria-pressed="${q.model === 'cqrs'}">CQRS Events</button>
          <button type="button" class="seg-btn danger" data-action="cqrs-model" data-val="crud" aria-pressed="${q.model === 'crud'}">CRUD Table</button>
          <button type="button" class="seg-btn" data-action="cqrs-count" aria-pressed="${q.orderCount === 4}">${q.orderCount === 4 ? '4x Orders' : '1x Order'}</button>
        </div>
      `,
    };
  },
};
