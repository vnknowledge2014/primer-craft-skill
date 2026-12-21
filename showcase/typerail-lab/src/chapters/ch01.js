import act1 from '../content/act1.json';
import { computeStormState } from '../model/fpDddModel.js';
import { renderEventStormSvg } from '../views/diagramsAct1.js';

const meta = act1.chapters.ch01;

export default {
  id: 'ch01',
  act: 'I',
  meta,
  getStage(state) {
    const s = state.storm;
    const vi = state.lang === 'vi';
    const c = computeStormState(s);
    return {
      svg: renderEventStormSvg(s, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Chế độ' : 'Approach', val: c.isDdd ? 'DDD Events' : 'DB-First', cls: c.isDdd ? 'ok' : 'err' },
        { label: vi ? 'Sự kiện' : 'Domain Events', val: `${c.eventsCount}`, cls: c.eventsCount > 0 ? 'ok' : 'err' },
        { label: vi ? 'Xung đột từ' : 'Jargon Clashes', val: `${c.jargonCollisions}`, cls: c.jargonCollisions === 0 ? 'ok' : 'err' },
        { label: vi ? 'Cột dính chùm' : 'Coupled Cols', val: `${c.coupledColumns}`, cls: c.coupledColumns === 0 ? 'ok' : 'warn' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Cách tiếp cận:' : 'Modeling:'}</span>
          <button type="button" class="seg-btn ok" data-action="storm-approach" data-val="ddd" aria-pressed="${s.approach === 'ddd'}">Event Storming (DDD)</button>
          <button type="button" class="seg-btn danger" data-action="storm-approach" data-val="dbFirst" aria-pressed="${s.approach === 'dbFirst'}">${vi ? 'DB-Driven (Anti-pattern)' : 'DB-Driven (Table)'}</button>
        </div>
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Ngữ cảnh:' : 'Dialect Lens:'}</span>
          <button type="button" class="seg-btn" data-action="storm-ctx" data-val="orderTaking" aria-pressed="${s.contextLens === 'orderTaking'}">${vi ? 'Nhận đơn' : 'Order-Taking'}</button>
          <button type="button" class="seg-btn" data-action="storm-ctx" data-val="shipping" aria-pressed="${s.contextLens === 'shipping'}">Shipping</button>
          <button type="button" class="seg-btn" data-action="storm-ctx" data-val="billing" aria-pressed="${s.contextLens === 'billing'}">Billing</button>
        </div>
      `,
    };
  },
  beforeAfter(lang) {
    const before = { approach: 'dbFirst', contextLens: 'orderTaking' };
    const after = { approach: 'ddd', contextLens: 'orderTaking' };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Bảng SQL trộn 3 ngữ cảnh' : 'Before: Coupled SQL table',
      afterLabel: lang === 'vi' ? 'Sau: Event Storming + Ngữ cảnh riêng' : 'After: Event Storming + Contexts',
      beforeSvg: renderEventStormSvg(before, lang),
      afterSvg: renderEventStormSvg(after, lang),
      beforeCode: computeStormState(before).code,
      afterCode: computeStormState(after).code,
    };
  },
};
