import lessonsData from '../content/lessons.json';
import bookExtras from '../content/act2to4Book.json';
import { computeBenchDiagnostics } from '../model/fpDddModel.js';
import { renderBenchSvg, renderAnalyzerSvg } from '../views/diagrams2d.js';

const base = lessonsData.lessons[5];
const meta = { ...base, ...bookExtras.ch19, id: 'ch19', num: '19' };

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export default {
  id: 'ch19',
  act: 'IV',
  meta,
  getStage(state) {
    const b = state.bench;
    const vi = state.lang === 'vi';
    const d = computeBenchDiagnostics(b);
    const activeCase = lessonsData.benchCases[b.caseIndex];
    const l = b.levers;
    const starsOf = (idx) => {
      const s = b.solvedCases[idx]?.stars || 0;
      return s > 0 ? `${'★'.repeat(s)}${'☆'.repeat(3 - s)}` : '☆☆☆';
    };

    let leversHtml = '';
    if (b.caseIndex === 0) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Hợp đồng đầu ra:' : 'Output Contract:'}</span>
        <button type="button" class="seg-btn danger" data-action="bench-lever" data-key="totalOutput" data-val="partial" aria-pressed="${l.totalOutput === 'partial'}">Partial (Crash)</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="totalOutput" data-val="total" aria-pressed="${l.totalOutput === 'total'}">Total (Maybe)</button>
      `;
    } else if (b.caseIndex === 1) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Sửa kiểu:' : 'Type Fixes:'}</span>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="sumTypes" data-val="${!l.sumTypes}" aria-pressed="${l.sumTypes}">Sum Types</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="nonEmptyGuard" data-val="${!l.nonEmptyGuard}" aria-pressed="${l.nonEmptyGuard}">NonEmptyArray</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="smartCtor" data-val="${!l.smartCtor}" aria-pressed="${l.smartCtor}">Smart Constructor</button>
      `;
    } else if (b.caseIndex === 2) {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Đường ray:' : 'Rail Mode:'}</span>
        <button type="button" class="seg-btn danger" data-action="bench-lever" data-key="railMode" data-val="raw" aria-pressed="${l.railMode === 'raw'}">Raw Throw</button>
        <button type="button" class="seg-btn" data-action="bench-lever" data-key="railMode" data-val="either" aria-pressed="${l.railMode === 'either'}">Either (1 err)</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="railMode" data-val="validation" aria-pressed="${l.railMode === 'validation'}">Applicative V</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="errorUnifier" data-val="${!l.errorUnifier}" aria-pressed="${l.errorUnifier}">lmap Unifier</button>
      `;
    } else {
      leversHtml = `
        <span class="ctrl-label">${vi ? 'Ranh giới:' : 'Walls:'}</span>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="dtoGate" data-val="${!l.dtoGate}" aria-pressed="${l.dtoGate}">Argonaut DTO</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="ioSandwich" data-val="${!l.ioSandwich}" aria-pressed="${l.ioSandwich}">Pure Aff Sandwich</button>
        <button type="button" class="seg-btn ok" data-action="bench-lever" data-key="vipType" data-val="${!l.vipType}" aria-pressed="${l.vipType}">VIP Sum Type</button>
      `;
    }

    const hintHtml = b.hintLevel > 0
      ? `<div class="hint-box"><strong>${vi ? 'Gợi ý' : 'Hint'} ${b.hintLevel}/3:</strong> ${esc(activeCase.hints[b.hintLevel - 1][state.lang])}</div>`
      : '';
    const solveHtml = d.passed
      ? `<div class="solve-banner">
          <span>${vi ? 'Đã qua màn!' : 'Case cleared!'} ${starsOf(b.caseIndex)} (${vi ? 'Bước' : 'Moves'}: ${b.moves})</span>
          ${b.caseIndex < 3 ? `<button type="button" class="seg-btn ok" data-action="bench-case" data-val="${b.caseIndex + 1}">${vi ? 'Ca tiếp theo' : 'Next Case'} →</button>` : `<span>${vi ? 'Hoàn tất Capstone!' : 'Capstone cleared!'}</span>`}
        </div>`
      : '';

    return {
      svg: `${renderBenchSvg(b, state.lang)}<div style="margin-top:8px">${renderAnalyzerSvg(b, state.lang)}</div>`,
      code: [
        `-- Capstone ${activeCase.stage[state.lang]}: ${activeCase.title[state.lang]}`,
        `totalOutput   = ${l.totalOutput}`,
        `adtGuards     = { sumTypes: ${l.sumTypes}, nonEmpty: ${l.nonEmptyGuard}, smartCtor: ${l.smartCtor} }`,
        `errorRail     = { mode: "${l.railMode}", lmap: ${l.errorUnifier} }`,
        `edgeBoundary  = { argonautDto: ${l.dtoGate}, pureSandwich: ${l.ioSandwich}, vipSumType: ${l.vipType} }`,
        `-- ${vi ? d.compilerMsgVi : d.compilerMsgEn}`,
      ].join('\n'),
      telemetry: [
        { label: vi ? 'Thuần khiết' : 'Purity', val: `${d.purityPct}%`, cls: d.purityPct === 100 ? 'ok' : (d.purityPct < 50 ? 'err' : 'warn') },
        { label: vi ? 'Phi pháp' : 'Illegal', val: `${d.illegalStates}`, cls: d.illegalStates === 0 ? 'ok' : 'err' },
        { label: vi ? 'Ray lỗi' : 'Error Rail', val: `${d.errorCoveragePct}%`, cls: d.errorCoveragePct === 100 ? 'ok' : (d.errorCoveragePct < 50 ? 'err' : 'warn') },
        { label: vi ? 'Ranh giới' : 'Boundary', val: `${d.boundaryPct}%`, cls: d.boundaryPct === 100 ? 'ok' : (d.boundaryPct < 50 ? 'err' : 'warn') },
      ],
      controls: `
        <div class="case-strip">
          ${lessonsData.benchCases.map((cs, i) => `
            <button type="button" class="case-btn" data-action="bench-case" data-val="${i}" aria-pressed="${b.caseIndex === i}">
              <span class="case-stage">${esc(cs.stage[state.lang])}</span>
              <span class="case-stars">${starsOf(i)}</span>
            </button>
          `).join('')}
        </div>
        <p style="font-size:13px;color:var(--ink-2)"><strong>${vi ? 'Mục tiêu:' : 'Goal:'}</strong> ${esc(activeCase.goal[state.lang])}</p>
        <div class="control-row">${leversHtml}</div>
        <div class="bench-actions">
          <div class="control-row">
            <button type="button" class="icon-btn" data-action="bench-undo" ${b.undoStack.length === 0 ? 'disabled' : ''}>${vi ? 'Hoàn tác' : 'Undo'} (Ctrl+Z)</button>
            <button type="button" class="icon-btn" data-action="bench-reset">${vi ? 'Đặt lại' : 'Reset'}</button>
            <button type="button" class="icon-btn" data-action="bench-hint" ${b.hintLevel >= 3 ? 'disabled' : ''}>${vi ? 'Gợi ý' : 'Hint'} (${b.hintLevel}/3)</button>
          </div>
          <span class="pill">${vi ? 'Bước' : 'Moves'}: ${b.moves}</span>
        </div>
        ${hintHtml}
        ${solveHtml}
      `,
    };
  },
  beforeAfter(lang) {
    const before = { caseIndex: 3, levers: { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: false, ioSandwich: false, vipType: false }, moves: 0, hintLevel: 0 };
    const after = { caseIndex: 3, levers: { totalOutput: 'total', sumTypes: true, nonEmptyGuard: true, smartCtor: true, railMode: 'validation', errorUnifier: true, dtoGate: true, ioSandwich: true, vipType: true }, moves: 3, hintLevel: 0 };
    return {
      beforeLabel: lang === 'vi' ? 'Trước: Ca 4 chưa khóa ranh giới' : 'Before: Case 4 boundary open',
      afterLabel: lang === 'vi' ? 'Sau: 100% kín trên cả 4 đồng hồ' : 'After: 100% sealed on all 4 gauges',
      beforeSvg: renderBenchSvg(before, lang),
      afterSvg: renderBenchSvg(after, lang),
      beforeCode: '-- dtoGate: false, ioSandwich: false, vipType: false',
      afterCode: '-- dtoGate: true, ioSandwich: true, vipType: true',
    };
  },
};
