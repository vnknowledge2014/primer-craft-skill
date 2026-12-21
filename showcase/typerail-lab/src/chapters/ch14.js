import act4 from '../content/act4.json';
import { computeContextMapState } from '../model/act4Models.js';
import { renderContextMapSvg } from '../views/diagramsAct4.js';

const meta = act4.chapters.ch14;

export default {
  id: 'ch14', act: 'IV', meta,
  getStage(state) {
    const m = state.cmap;
    const vi = state.lang === 'vi';
    const c = computeContextMapState(m);
    return {
      svg: renderContextMapSvg(m, state.lang),
      code: c.code,
      telemetry: [
        { label: vi ? 'Quan hệ' : 'Relation', val: m.relation.toUpperCase(), cls: m.relation === 'acl' ? 'ok' : 'err' },
        { label: vi ? 'File lõi gãy' : 'Core Broken', val: `${c.coreBrokenFiles}`, cls: c.coreBrokenFiles === 0 ? 'ok' : 'err' },
        { label: vi ? 'Đổi tên ngoài' : 'Upstream Edit', val: m.legacyRenamed ? 'zip_code_v2' : 'zip', cls: m.legacyRenamed ? 'warn' : 'ok' },
        { label: vi ? 'Tác động' : 'Impact', val: c.coreBrokenFiles === 0 ? 'Shielded' : 'Leaked', cls: c.coreBrokenFiles === 0 ? 'ok' : 'err' },
      ],
      controls: `
        <div class="control-row">
          <span class="ctrl-label">${vi ? 'Ranh giới:' : 'Boundary:'}</span>
          <button type="button" class="seg-btn ok" data-action="cmap-rel" data-val="acl" aria-pressed="${m.relation === 'acl'}">ACL Adapter</button>
          <button type="button" class="seg-btn" data-action="cmap-rel" data-val="supplier" aria-pressed="${m.relation === 'supplier'}">Conformist</button>
          <button type="button" class="seg-btn danger" data-action="cmap-rel" data-val="shared" aria-pressed="${m.relation === 'shared'}">Shared Kernel</button>
          <button type="button" class="seg-btn danger" data-action="cmap-rename" aria-pressed="${m.legacyRenamed}">Rename Field</button>
        </div>
      `,
    };
  },
};
