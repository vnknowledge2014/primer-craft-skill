import act3 from '../content/act3.json';
import { computeBoss3Diagnostics } from '../model/act2to3Models.js';
import { renderBoss3Svg, renderBoss3AnalyzerSvg } from '../views/diagramsAct3.js';

const meta = act3.chapters.ch13;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default {
  id: 'ch13', act: 'III', meta,
  getStage(state) {
    const b = state.boss3;
    const vi = state.lang === 'vi';
    const d = computeBoss3Diagnostics(b);
    const activeCase = meta.cases[b.caseIndex];
    const l = b.levers;
    const starsOf = (idx) => {
      const s = b.solvedCases[idx]?.stars || 0;
      return s > 0 ? `${'★'.repeat(s)}${'☆'.repeat(3 - s)}` : '☆☆☆';
    };

    let leversHtml = '';
    if (b.caseIndex === 0) {
      leversHtml = `
        <span class="ctrl-label">DI Mode:</span>
        <button type="button" class="seg-btn danger" data-action="b3-lever" data-key="diMode" data-val="container" aria-pressed="${l.diMode === 'container'}">OOP Container</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="diMode" data-val="partial" aria-pressed="${l.diMode === 'partial'}">Partial App</button>
      `;
    } else if (b.caseIndex === 1) {
      leversHtml = `
        <span class="ctrl-label">Error Rail:</span>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="lmapUnified" data-val="${!l.lmapUnified}" aria-pressed="${l.lmapUnified}">lmap Unified</button>
      `;
    } else if (b.caseIndex === 2) {
      leversHtml = `
        <span class="ctrl-label">Validation:</span>
        <button type="button" class="seg-btn danger" data-action="b3-lever" data-key="valMode" data-val="either" aria-pressed="${l.valMode === 'either'}">Either</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="valMode" data-val="applicative" aria-pressed="${l.valMode === 'applicative'}">Applicative V</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="traverseLines" data-val="${!l.traverseLines}" aria-pressed="${l.traverseLines}">traverseLines</button>
      `;
    } else {
      leversHtml = `
        <span class="ctrl-label">Act III Rail:</span>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="diMode" data-val="${l.diMode === 'partial' ? 'container' : 'partial'}" aria-pressed="${l.diMode === 'partial'}">Partial DI</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="lmapUnified" data-val="${!l.lmapUnified}" aria-pressed="${l.lmapUnified}">lmap</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="valMode" data-val="${l.valMode === 'applicative' ? 'raw' : 'applicative'}" aria-pressed="${l.valMode === 'applicative'}">Applicative V</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="traverseLines" data-val="${!l.traverseLines}" aria-pressed="${l.traverseLines}">traverseLines</button>
        <button type="button" class="seg-btn ok" data-action="b3-lever" data-key="stackMode" data-val="${l.stackMode === 'transformer' ? 'pyramid' : 'transformer'}" aria-pressed="${l.stackMode === 'transformer'}">AppM Stack</button>
      `;
    }

    const hintHtml = b.hintLevel > 0 ? `<div class="hint-box"><strong>${vi ? 'Gợi ý' : 'Hint'} ${b.hintLevel}/3:</strong> ${esc(activeCase.hints[b.hintLevel - 1][state.lang])}</div>` : '';
    const solveHtml = d.passed
      ? `<div class="solve-banner">
          <span>${vi ? 'Đã qua màn!' : 'Case cleared!'} ${starsOf(b.caseIndex)} (${vi ? 'Bước' : 'Moves'}: ${b.moves})</span>
          ${b.caseIndex < 3 ? `<button type="button" class="seg-btn ok" data-action="b3-case" data-val="${b.caseIndex + 1}">${vi ? 'Ca tiếp' : 'Next Case'} →</button>` : `<button type="button" class="seg-btn ok" data-action="select-chapter" data-id="ch14">${vi ? 'Sang Phần IV (Ch 14)' : 'Start Act IV (Ch 14)'} →</button>`}
        </div>` : '';

    return {
      svg: `${renderBoss3Svg(b, state.lang)}<div style="margin-top:8px">${renderBoss3AnalyzerSvg(b, state.lang)}</div>`,
      code: [
        `-- Act III Boss · ${activeCase.stage[state.lang]}: ${activeCase.title[state.lang]}`,
        `diMode = "${l.diMode}" | lmapUnified = ${l.lmapUnified}`,
        `valMode = "${l.valMode}" | traverseLines = ${l.traverseLines}`,
        `stackMode = "${l.stackMode}"`,
        `-- ${vi ? d.msgVi : d.msgEn}`,
      ].join('\n'),
      telemetry: [
        { label: 'Partial DI', val: `${d.diPct}%`, cls: d.diPct === 100 ? 'ok' : 'err' },
        { label: 'lmap Rail', val: `${d.mapPct}%`, cls: d.mapPct === 100 ? 'ok' : 'err' },
        { label: 'V+traverse', val: `${d.valPct}%`, cls: d.valPct === 100 ? 'ok' : (d.valPct >= 50 ? 'warn' : 'err') },
        { label: 'AppM Stack', val: `${d.stackPct}%`, cls: d.stackPct === 100 ? 'ok' : 'err' },
      ],
      controls: `
        <div class="case-strip">
          ${meta.cases.map((cs, i) => `<button type="button" class="case-btn" data-action="b3-case" data-val="${i}" aria-pressed="${b.caseIndex === i}"><span class="case-stage">${esc(cs.stage[state.lang])}</span><span class="case-stars">${starsOf(i)}</span></button>`).join('')}
        </div>
        <p style="font-size:13px;color:var(--ink-2)"><strong>${vi ? 'Mục tiêu:' : 'Goal:'}</strong> ${esc(activeCase.goal[state.lang])}</p>
        <div class="control-row">${leversHtml}</div>
        <div class="bench-actions">
          <div class="control-row">
            <button type="button" class="icon-btn" data-action="b3-undo" ${b.undoStack.length === 0 ? 'disabled' : ''}>${vi ? 'Hoàn tác' : 'Undo'} (Ctrl+Z)</button>
            <button type="button" class="icon-btn" data-action="b3-reset">${vi ? 'Đặt lại' : 'Reset'}</button>
            <button type="button" class="icon-btn" data-action="b3-hint" ${b.hintLevel >= 3 ? 'disabled' : ''}>${vi ? 'Gợi ý' : 'Hint'} (${b.hintLevel}/3)</button>
          </div>
          <span class="pill">${vi ? 'Bước' : 'Moves'}: ${b.moves}</span>
        </div>
        ${hintHtml}
        ${solveHtml}
      `,
    };
  },
};
