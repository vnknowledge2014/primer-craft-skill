import act1 from '../content/act1.json';
import { computeBoss1Diagnostics } from '../model/fpDddModel.js';
import { renderBoss1Svg, renderBoss1AnalyzerSvg } from '../views/diagramsAct1.js';

const meta = act1.chapters.ch04;

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export default {
  id: 'ch04',
  act: 'I',
  meta,
  getStage(state) {
    const b = state.boss1;
    const vi = state.lang === 'vi';
    const d = computeBoss1Diagnostics(b);
    const activeCase = meta.cases[b.caseIndex];
    const l = b.levers;
    const starsOf = (idx) => {
      const s = b.solvedCases[idx]?.stars || 0;
      return s > 0 ? `${'★'.repeat(s)}${'☆'.repeat(3 - s)}` : '☆☆☆';
    };

    let leversHtml = '';
    if (b.caseIndex === 0) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Mô hình miền:' : 'Domain Model:'}</span>
        <button type="button" class="seg-btn danger" data-action="b1-lever" data-key="designMode" data-val="dbFirst" aria-pressed="${l.designMode === 'dbFirst'}">DB-First</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="designMode" data-val="eventStorm" aria-pressed="${l.designMode === 'eventStorm'}">Event Storming</button>
      `;
    } else if (b.caseIndex === 1) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Độ thuần:' : 'Purity:'}</span>
        <button type="button" class="seg-btn danger" data-action="b1-lever" data-key="purity" data-val="impure" aria-pressed="${l.purity === 'impure'}">Impure</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="purity" data-val="pure" aria-pressed="${l.purity === 'pure'}">Pure</button>
      `;
    } else if (b.caseIndex === 2) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Sửa hàm:' : 'Fixes:'}</span>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="totality" data-val="${l.totality === 'total' ? 'partial' : 'total'}" aria-pressed="${l.totality === 'total'}">Total (Maybe)</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="curried" data-val="${!l.curried}" aria-pressed="${l.curried}">Curried Rate</button>
      `;
    } else {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Tổng hợp:' : 'Act I Walls:'}</span>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="designMode" data-val="${l.designMode === 'eventStorm' ? 'dbFirst' : 'eventStorm'}" aria-pressed="${l.designMode === 'eventStorm'}">Event Storming</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="purity" data-val="${l.purity === 'pure' ? 'impure' : 'pure'}" aria-pressed="${l.purity === 'pure'}">Pure</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="totality" data-val="${l.totality === 'total' ? 'partial' : 'total'}" aria-pressed="${l.totality === 'total'}">Total</button>
        <button type="button" class="seg-btn ok" data-action="b1-lever" data-key="iteration" data-val="${l.iteration === 'tailRec' ? 'forLoop' : 'tailRec'}" aria-pressed="${l.iteration === 'tailRec'}">TailRec</button>
      `;
    }

    const hintHtml = b.hintLevel > 0
      ? `<div class="hint-box"><strong>${vi ? 'Gợi ý' : 'Hint'} ${b.hintLevel}/3:</strong> ${esc(activeCase.hints[b.hintLevel - 1][state.lang])}</div>`
      : '';
    const solveHtml = d.passed
      ? `<div class="solve-banner">
          <span>${vi ? 'Đã qua màn!' : 'Case cleared!'} ${starsOf(b.caseIndex)} (${vi ? 'Bước' : 'Moves'}: ${b.moves})</span>
          ${b.caseIndex < 3 ? `<button type="button" class="seg-btn ok" data-action="b1-case" data-val="${b.caseIndex + 1}">${vi ? 'Ca tiếp' : 'Next Case'} →</button>` : `<button type="button" class="seg-btn ok" data-action="select-chapter" data-id="ch05">${vi ? 'Sang Phần II (Ch 05)' : 'Start Act II (Ch 05)'} →</button>`}
        </div>`
      : '';

    return {
      svg: `${renderBoss1Svg(b, state.lang)}<div style="margin-top:8px">${renderBoss1AnalyzerSvg(b, state.lang)}</div>`,
      code: [
        `-- Act I Boss · ${activeCase.stage[state.lang]}: ${activeCase.title[state.lang]}`,
        `designMode = "${l.designMode}"`,
        `purity     = "${l.purity}"`,
        `totality   = "${l.totality}"   -- curried: ${l.curried}`,
        `iteration  = "${l.iteration}"`,
        `-- ${vi ? d.msgVi : d.msgEn}`,
      ].join('\n'),
      telemetry: [
        { label: vi ? 'Sự kiện' : 'Events', val: `${d.eventPct}%`, cls: d.eventPct === 100 ? 'ok' : 'err' },
        { label: vi ? 'Thuần khiết' : 'Purity', val: `${d.purityPct}%`, cls: d.purityPct === 100 ? 'ok' : 'err' },
        { label: vi ? 'Toàn phần' : 'Totality', val: `${d.totalityPct}%`, cls: d.totalityPct === 100 ? 'ok' : (d.totalityPct >= 75 ? 'warn' : 'err') },
        { label: vi ? 'Bất biến' : 'Immutability', val: `${d.immutabilityPct}%`, cls: d.immutabilityPct === 100 ? 'ok' : 'err' },
      ],
      controls: `
        <div class="case-strip">
          ${meta.cases.map((cs, i) => `
            <button type="button" class="case-btn" data-action="b1-case" data-val="${i}" aria-pressed="${b.caseIndex === i}">
              <span class="case-stage">${esc(cs.stage[state.lang])}</span>
              <span class="case-stars">${starsOf(i)}</span>
            </button>
          `).join('')}
        </div>
        <p style="font-size:13px;color:var(--ink-2)"><strong>${vi ? 'Mục tiêu:' : 'Goal:'}</strong> ${esc(activeCase.goal[state.lang])}</p>
        <div class="control-row">${leversHtml}</div>
        <div class="bench-actions">
          <div class="control-row">
            <button type="button" class="icon-btn" data-action="b1-undo" ${b.undoStack.length === 0 ? 'disabled' : ''}>${vi ? 'Hoàn tác' : 'Undo'} (Ctrl+Z)</button>
            <button type="button" class="icon-btn" data-action="b1-reset">${vi ? 'Đặt lại' : 'Reset'}</button>
            <button type="button" class="icon-btn" data-action="b1-hint" ${b.hintLevel >= 3 ? 'disabled' : ''}>${vi ? 'Gợi ý' : 'Hint'} (${b.hintLevel}/3)</button>
          </div>
          <span class="pill">${vi ? 'Bước' : 'Moves'}: ${b.moves}</span>
        </div>
        ${hintHtml}
        ${solveHtml}
      `,
    };
  },
  beforeAfter(lang) {
    const before = { caseIndex: 3, levers: { designMode: 'dbFirst', purity: 'impure', totality: 'partial', curried: true, iteration: 'forLoop' }, moves: 0, hintLevel: 0 };
    const after = { caseIndex: 3, levers: { designMode: 'eventStorm', purity: 'pure', totality: 'total', curried: true, iteration: 'tailRec' }, moves: 4, hintLevel: 0 };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Ca 4 chưa sửa' : 'Before: Case 4 failing',
      afterLabel: lang === 'vi' ? 'Sau: Vượt màn Phần I 100%' : 'After: Act I 100% pass',
      beforeSvg: renderBoss1Svg(before, lang),
      afterSvg: renderBoss1Svg(after, lang),
      beforeCode: '-- dbFirst, impure, partial, forLoop',
      afterCode: '-- eventStorm, pure, total, tailRec',
    };
  },
};
