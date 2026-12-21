import act2 from '../content/act2.json';
import { computeAlgebraState } from '../model/act2to3Models.js';
import { renderMonoidFoldSvg } from '../views/diagramsAct2.js';

const meta = act2.chapters.ch08;

export default {
  id: 'ch08', act: 'II', meta,
  getStage(state) {
    const a = state.alg;
    const vi = state.lang === 'vi';
    const c = computeAlgebraState(a);
    return {
      svg: renderMonoidFoldSvg(a, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Góc nhìn' : 'View', val: a.view === 'monoid' ? 'Monoid <>' : 'Foldable', cls: 'accent' },
        { label: 'mempty', val: c.mempty, cls: 'ok' },
        { label: vi ? 'Định luật' : 'Law Holds', val: c.lawsOk ? 'TRUE' : 'FALSE', cls: c.lawsOk ? 'ok' : 'err' },
        { label: vi ? 'Hướng gập' : 'Direction', val: a.foldDir, cls: 'accent' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Chế độ:' : 'Mode:'}</span>
          <button type="button" class="seg-btn" data-action="alg-view" data-val="monoid" aria-pressed="${a.view === 'monoid'}">Semigroup / Monoid</button>
          <button type="button" class="seg-btn" data-action="alg-view" data-val="fold" aria-pressed="${a.view === 'fold'}">Foldable</button>
        </div>
        <div class="control-row">
          ${a.view === 'monoid'
            ? `<span class="ctrl-label">${vi ? 'Miền:' : 'Domain:'}</span>
               <button type="button" class="seg-btn ok" data-action="alg-domain" data-val="sum" aria-pressed="${a.domain === 'sum'}">Sum (+)</button>
               <button type="button" class="seg-btn ok" data-action="alg-domain" data-val="max" aria-pressed="${a.domain === 'max'}">Max</button>
               <button type="button" class="seg-btn ok" data-action="alg-domain" data-val="text" aria-pressed="${a.domain === 'text'}">Text (&lt;&gt;)</button>`
            : `<span class="ctrl-label">${vi ? 'Hướng gập:' : 'Fold Dir:'}</span>
               <button type="button" class="seg-btn ok" data-action="alg-fold" data-val="foldl" aria-pressed="${a.foldDir === 'foldl'}">foldl (Left)</button>
               <button type="button" class="seg-btn ok" data-action="alg-fold" data-val="foldr" aria-pressed="${a.foldDir === 'foldr'}">foldr (Right)</button>`}
        </div>
      `,
    };
  },
};
