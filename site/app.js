// Primer Craft v3.1 product site — live Hero chips, deterministic /primer router, motion reveals.
document.documentElement.classList.add('is-js');

const HERO_TARGETS = [
  { label: 'Web PWA', detail: 'Cloudflare Pages + SQLite WASM at $0/month' },
  { label: 'Tauri v2', detail: '5 MB desktop binary calling Ollama with no CORS' },
  { label: 'Smart TV', detail: '10-foot D-pad layout for Android TV, webOS, Tizen' },
];

const HERO_H1 = document.getElementById('hero-title');
const TARGET_BTN = document.getElementById('chip-target-btn');
const TARGET_VAL = document.getElementById('chip-target-val');
const WEIGHT_INPUT = document.getElementById('chip-weight-input');
const WEIGHT_VAL = document.getElementById('chip-weight-val');
const CLOUD_BTN = document.getElementById('chip-cloud-btn');
const CLOUD_VAL = document.getElementById('chip-cloud-val');
const HERO_READOUT = document.getElementById('hero-readout');

let targetIdx = 0;
let offlineMode = false;

function updateHeroReadout() {
  if (!HERO_READOUT || !WEIGHT_INPUT) return;
  const w = Number(WEIGHT_INPUT.value) || 360;
  const tier = w >= 460 ? 'Frontier (2 skills/step)' : 'Flash (1 skill/step)';
  const storage = offlineMode ? 'Local Ollama + offline SQLite fallback' : 'Static host $0/month + BYOK proxy';
  HERO_READOUT.textContent = `${HERO_TARGETS[targetIdx].label}: ${HERO_TARGETS[targetIdx].detail}. ${tier}. ${storage}.`;
}

if (TARGET_BTN && TARGET_VAL) {
  TARGET_BTN.addEventListener('click', () => {
    targetIdx = (targetIdx + 1) % HERO_TARGETS.length;
    TARGET_VAL.textContent = HERO_TARGETS[targetIdx].label;
    TARGET_BTN.textContent = `Next: ${HERO_TARGETS[(targetIdx + 1) % HERO_TARGETS.length].label}`;
    updateHeroReadout();
  });
}

if (WEIGHT_INPUT && WEIGHT_VAL && HERO_H1) {
  const applyWeight = () => {
    const w = Number(WEIGHT_INPUT.value) || 360;
    HERO_H1.style.setProperty('--hero-wght', String(w));
    WEIGHT_VAL.textContent = w >= 460 ? `Frontier (${w})` : `Flash (${w})`;
    updateHeroReadout();
  };
  WEIGHT_INPUT.addEventListener('input', applyWeight);
  applyWeight();
}

if (CLOUD_BTN && CLOUD_VAL) {
  CLOUD_BTN.addEventListener('click', () => {
    offlineMode = !offlineMode;
    CLOUD_BTN.setAttribute('aria-pressed', String(offlineMode));
    CLOUD_VAL.textContent = offlineMode ? 'Offline SQLite' : '$0 Tier 0';
    CLOUD_BTN.textContent = offlineMode ? 'Switch to $0 static' : 'Switch to offline';
    updateHeroReadout();
  });
}

// ---------- Deterministic /primer router (mirrors crates/primer-cli/src/cmd/plan.rs) ----------
function hasAny(hay, terms) {
  return terms.some((t) => hay.includes(t));
}

function routeIdea(rawPrompt) {
  const clean = (rawPrompt || '').trim() || 'Mechanical watch escapement';
  const lower = clean.toLowerCase();

  let intent = 'interactive_primer';
  let lineage = 'Lineage A (Editorial 2D SVG)';
  let sizing = 'Fast-Lane (skip specs)';
  let tea = 'P2 standard';
  let skills = ['primer-architect', 'primer-design-md', 'primer-diagrams', 'primer-play', 'primer-verify'];
  let grill = 'Clear brief. Skips interview and builds directly.';

  if (hasAny(lower, ['book', 'pdf', 'chapter', 'purescript', 'ddd', 'english', 'dictionary', 'sach'])) {
    intent = 'book_primer';
    lineage = 'Lineage A (Bilingual Book + SVG)';
    sizing = 'Full-Depth (OpenSpec delta)';
    tea = 'P1 high';
    skills = ['primer-spec', 'primer-architect', 'primer-copy-ste', 'primer-diagrams', 'primer-zero-cost', 'primer-verify'];
    grill = '1 question if target language or book source path is missing.';
  } else if (hasAny(lower, ['watch', 'engine', 'gear', 'circuit', 'robot', '3d', 'cutaway', 'motor', 'anatomy', 'escapement'])) {
    intent = 'physical_sim_3d';
    lineage = 'Lineage C (Hybrid 2D + lazy Three.js)';
    sizing = 'Full-Depth (OpenSpec delta)';
    tea = 'P1 high';
    skills = ['primer-spec', 'primer-architect', 'primer-sim-3d', 'primer-play', 'primer-verify'];
    grill = '1 question only if low-power fallback preference is unclear.';
  } else if (hasAny(lower, ['ollama', 'local ai', 'ai tutor', 'ielts', 'diagnostic', 'interview', 'byok'])) {
    intent = 'local_ai_tutor';
    lineage = 'Lineage A (2D + Local AI Workbench)';
    sizing = 'Full-Depth (OpenSpec delta)';
    tea = 'P0 critical';
    skills = ['primer-spec', 'primer-architect', 'primer-local-ai', 'primer-zero-cost', 'primer-play', 'primer-verify'];
    grill = 'Asks offline fallback + preferred local model before scaffolding.';
  } else if (hasAny(lower, ['tv', 'tvos', 'webos', 'tizen', 'd-pad', '10-foot', 'desktop', 'tauri', 'mobile'])) {
    intent = 'multi_platform';
    lineage = 'Lineage B (ActionIntent pure core)';
    sizing = 'Full-Depth (OpenSpec delta)';
    tea = 'P1 high';
    skills = ['primer-spec', 'primer-architect', 'primer-platforms', 'primer-taste', 'primer-verify'];
    grill = 'Confirms Apple TV tvOS (Flutter branch) vs Android TV/webOS/Tizen.';
  } else if (clean.split(/\s+/).length <= 3) {
    sizing = 'Full-Depth (needs scope check)';
    grill = 'Brief is short. Runs 1-question /grill-me gap check first.';
  }

  const targetFlag = hasAny(lower, ['tv', 'tvos', 'webos', 'tizen'])
    ? ' --target tv'
    : hasAny(lower, ['tauri', 'desktop'])
      ? ' --target desktop'
      : '';

  const safePrompt = clean.replaceAll('"', "'");
  return {
    intent,
    lineage,
    sizing,
    tea,
    skills,
    grill,
    cmd: `primer plan "${safePrompt}"${targetFlag} --dir ./my-primer`,
  };
}

const ROUTER_INPUT = document.getElementById('router-input');
const R_LINEAGE = document.getElementById('r-lineage');
const R_SIZING = document.getElementById('r-sizing');
const R_TEA = document.getElementById('r-tea');
const R_GRILL = document.getElementById('r-grill');
const R_SKILLS = document.getElementById('r-skills');
const R_CMD = document.getElementById('r-cmd');
const PRESET_BTNS = [...document.querySelectorAll('.preset-btn')];

function renderRouter() {
  if (!ROUTER_INPUT) return;
  const out = routeIdea(ROUTER_INPUT.value);
  R_LINEAGE.textContent = out.lineage;
  R_SIZING.textContent = out.sizing;
  R_TEA.textContent = out.tea;
  R_GRILL.textContent = out.grill;
  R_CMD.textContent = out.cmd;
  R_SKILLS.replaceChildren(
    ...out.skills.map((sk) => {
      const span = document.createElement('span');
      span.className = 'skill-chip';
      span.textContent = sk;
      return span;
    }),
  );
  PRESET_BTNS.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset.toLowerCase() === ROUTER_INPUT.value.trim().toLowerCase()));
  });
}

if (ROUTER_INPUT) {
  ROUTER_INPUT.addEventListener('input', renderRouter);
  PRESET_BTNS.forEach((btn) => {
    btn.addEventListener('click', () => {
      ROUTER_INPUT.value = btn.dataset.preset;
      renderRouter();
      ROUTER_INPUT.focus();
    });
  });
  renderRouter();
}

// ---------- Clipboard copy helper ----------
const LIVE_STATUS = document.getElementById('live-status');
document.querySelectorAll('[data-copy-target]').forEach((btn) => {
  const defaultLabel = btn.textContent;
  btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copyTarget);
    if (!el) return;
    const text = el.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
      if (LIVE_STATUS) LIVE_STATUS.textContent = `Copied command: ${text}`;
    } catch {
      btn.textContent = 'Select text';
      if (LIVE_STATUS) LIVE_STATUS.textContent = 'Clipboard unavailable. Select the command text to copy.';
    }
    setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
  });
});

// ---------- Modern Web Guidance fallback for exclusive <details name> ----------
if (!Object.hasOwn(HTMLDetailsElement.prototype, 'name')) {
  document.addEventListener('toggle', (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open || !details.hasAttribute('name')) return;
    const name = CSS.escape(details.getAttribute('name'));
    document.querySelectorAll(`details[name="${name}"]`).forEach((other) => {
      if (other !== details) other.open = false;
    });
  }, { capture: true });
}

// ---------- Staggered IntersectionObserver reveals ----------
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealEls = document.querySelectorAll('[data-reveal]');
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-in'));
}
