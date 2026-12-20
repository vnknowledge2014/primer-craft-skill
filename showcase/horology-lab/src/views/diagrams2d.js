/**
 * Accessible static-first 2D SVG renderers driven purely by watchModel.js.
 * Follows primer-diagrams: 4px grid, <title> first, <desc>, role="img",
 * orthogonal connectors only, opaque label masks before later nodes.
 */
import { WATCH_CONSTANTS, computeTimegrapherTrace } from '../model/watchModel.js';

export function renderEnergyChainSVG({ activeNode = 'barrel', visited = new Set(), lang = 'en', playing = true }) {
  const nodes = [
    { id: 'barrel', x: 24, y: 64, tag: 'SOURCE', name: lang === 'vi' ? 'Ổ cót' : 'Mainspring', spec: '72T · 42 h' },
    { id: 'train', x: 172, y: 64, tag: 'GEAR', name: lang === 'vi' ? 'Bánh răng' : 'Gear Train', spec: '6× · 8× · 7.5×' },
    { id: 'escapement', x: 320, y: 64, tag: 'GATE', name: lang === 'vi' ? 'Bộ thoát' : 'Escapement', spec: '15T · 125 ms' },
    { id: 'balance', x: 468, y: 64, tag: 'TIMER', name: lang === 'vi' ? 'Cân bằng' : 'Balance', spec: '4.00 Hz' },
    { id: 'hands', x: 616, y: 64, tag: 'OUTPUT', name: lang === 'vi' ? 'Kim giờ' : 'Hands', spec: '1 rev / min' },
  ];

  const links = [
    { fromX: 144, toX: 172, y: 104, label: 'TORQUE', mx: 158 },
    { fromX: 292, toX: 320, y: 104, label: 'SPEED', mx: 306 },
    { fromX: 440, toX: 468, y: 104, label: 'PUSH', mx: 454 },
    { fromX: 588, toX: 616, y: 104, label: 'TICKS', mx: 602 },
  ];

  const title = lang === 'vi' ? 'Chuỗi năng lượng đồng hồ cơ' : 'Mechanical Watch Energy Chain';
  const desc =
    lang === 'vi'
      ? 'Năng lượng đi từ ổ cót qua hệ bánh răng, bộ thoát, bánh xe cân bằng tới kim đồng hồ.'
      : 'Energy flows from the mainspring barrel through the gear train, escapement, and balance wheel to the hands.';

  const arrowsSvg = links
    .map((l, i) => {
      const active = nodes[i + 1].id === activeNode || nodes[i].id === activeNode;
      const stroke = active ? 'var(--accent)' : 'var(--ink-muted)';
      const marker = active ? 'url(#ec-arrow-accent)' : 'url(#ec-arrow-muted)';
      return `
        <path d="M ${l.fromX} ${l.y} L ${l.toX} ${l.y}" stroke="${stroke}" stroke-width="${active ? 2.5 : 1.5}" fill="none" marker-end="${marker}" />
        ${
          active && playing
            ? `<circle class="pulse-dot is-playing" r="3" fill="var(--accent)">
                 <animateMotion dur="0.9s" repeatCount="indefinite" path="M ${l.fromX} ${l.y} L ${l.toX} ${l.y}" />
               </circle>`
            : ''
        }`;
    })
    .join('');

  // Label masks declared cleanly above arrows with clear vertical gap before nodes
  const masksSvg = links
    .map((l) => `
      <rect x="${l.mx - 20}" y="36" width="40" height="14" rx="2" fill="var(--paper)" data-mask="true" data-label="${l.label}" />
      <text x="${l.mx}" y="46" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="600" fill="var(--ink-2)">${l.label}</text>
      <path d="M ${l.mx} 52 L ${l.mx} 96" stroke="var(--rule-strong)" stroke-width="1" stroke-dasharray="2,2" fill="none" />`)
    .join('');

  // Return timing feedback loop (Balance -> Escapement) orthogonally below boxes
  const feedbackLoop = `
    <path d="M 528 144 L 528 176 L 380 176 L 380 146" stroke="var(--link)" stroke-width="1.5" stroke-dasharray="5,4" fill="none" marker-end="url(#ec-arrow-link)" />
    <rect x="408" y="168" width="92" height="16" rx="2" fill="var(--paper)" data-mask="true" data-label="FEEDBACK" />
    <text x="454" y="179" text-anchor="middle" font-family="var(--font-mono)" font-size="8.5" font-weight="600" fill="var(--link)">8 BEATS / SEC</text>
  `;

  const nodesSvg = nodes
    .map((n) => {
      const isAct = n.id === activeNode;
      const isVis = visited.has(n.id);
      const cls = `node-group${isAct ? ' is-active' : ''}${isVis ? ' is-visited' : ''}`;
      return `
        <g class="${cls}" data-node="${n.id}" style="cursor:pointer;" role="button" tabindex="0" aria-label="${n.name}: ${n.spec}">
          <rect class="node-box" x="${n.x}" y="${n.y}" width="120" height="80" rx="8" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="1.5" />
          <rect x="${n.x + 12}" y="${n.y + 12}" width="52" height="16" rx="2" fill="${isAct ? 'var(--accent)' : 'var(--paper-sunk)'}" />
          <text x="${n.x + 18}" y="${n.y + 23}" font-family="var(--font-mono)" font-size="8.5" font-weight="700" fill="${isAct ? 'var(--paper-raised)' : 'var(--ink-muted)'}">${n.tag}</text>
          <text x="${n.x + 12}" y="${n.y + 48}" font-family="var(--font-sans)" font-size="13" font-weight="700" fill="var(--ink)">${n.name}</text>
          <text x="${n.x + 12}" y="${n.y + 66}" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">${n.spec}</text>
        </g>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 760 224" width="100%" role="img" aria-labelledby="ec-title ec-desc" xmlns="http://www.w3.org/2000/svg">
      <title id="ec-title">${title}</title>
      <desc id="ec-desc">${desc}</desc>
      <defs>
        <pattern id="ec-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="1" fill="var(--grid-dot)" />
        </pattern>
        <marker id="ec-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--ink-muted)" />
        </marker>
        <marker id="ec-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent)" />
        </marker>
        <marker id="ec-arrow-link" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--link)" />
        </marker>
      </defs>
      <rect x="0" y="0" width="760" height="224" fill="url(#ec-grid)" />
      ${arrowsSvg}
      ${feedbackLoop}
      ${masksSvg}
      ${nodesSvg}
      <text x="24" y="208" font-family="var(--font-mono)" font-size="9" fill="var(--ink-muted)">RATIO 1 : 5,760  ·  4.00 HZ (28,800 VPH)  ·  SWISS LEVER</text>
    </svg>
  `;
}

export function renderGearSchematicSVG(state) {
  const bDeg = ((state.poses.barrelAngleRad * 180) / Math.PI) % 360;
  const cDeg = ((state.poses.centerAngleRad * 180) / Math.PI) % 360;
  const eDeg = ((state.poses.escapeAngleRad * 180) / Math.PI) % 360;
  const w = WATCH_CONSTANTS.teeth;

  return `
    <svg viewBox="0 0 320 132" width="100%" role="img" aria-labelledby="gs-title gs-desc" xmlns="http://www.w3.org/2000/svg">
      <title id="gs-title">Live Gear Train Schematic</title>
      <desc id="gs-desc">Synced top-down tooth ratio diagram showing barrel, center, and escape wheels.</desc>
      <rect x="0" y="0" width="320" height="132" fill="var(--paper)" rx="6" />
      <g stroke="var(--rule-strong)" stroke-width="1.5" fill="none">
        <path d="M 102 64 L 128 64" />
        <path d="M 200 64 L 228 64" />
      </g>
      <g transform="translate(64,64)">
        <circle r="38" fill="var(--paper-raised)" stroke="var(--brass)" stroke-width="2" />
        <line data-axis="dial" x1="0" y1="0" x2="${(Math.cos((bDeg * Math.PI) / 180) * 32).toFixed(1)}" y2="${(Math.sin((bDeg * Math.PI) / 180) * 32).toFixed(1)}" stroke="var(--brass)" stroke-width="2" />
        <circle r="4" fill="var(--ink)" />
      </g>
      <g transform="translate(164,64)">
        <circle r="34" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2" />
        <line data-axis="dial" x1="0" y1="0" x2="${(Math.cos((cDeg * Math.PI) / 180) * 28).toFixed(1)}" y2="${(Math.sin((cDeg * Math.PI) / 180) * 28).toFixed(1)}" stroke="var(--ink)" stroke-width="2" />
        <circle r="4" fill="var(--ink)" />
      </g>
      <g transform="translate(260,64)">
        <circle r="28" fill="var(--accent-tint)" stroke="var(--accent)" stroke-width="2" />
        <line data-axis="dial" x1="0" y1="0" x2="${(Math.cos((eDeg * Math.PI) / 180) * 22).toFixed(1)}" y2="${(Math.sin((eDeg * Math.PI) / 180) * 22).toFixed(1)}" stroke="var(--accent)" stroke-width="2" />
        <circle r="4" fill="var(--accent)" />
      </g>
      <text x="64" y="120" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink-2)">Barrel ${w.barrel}T</text>
      <text x="164" y="120" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink-2)">Center ${w.centerWheel}T</text>
      <text x="260" y="120" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--accent)">Escape ${w.escapeWheel}T</text>
    </svg>
  `;
}

export function renderEscapementCloseSVG(state, lang = 'en') {
  const escDeg = ((state.poses.escapeAngleRad * 180) / Math.PI) % 360;
  const palDeg = (state.poses.palletAngleRad * 180) / Math.PI;
  const balDeg = (state.poses.balanceAngleRad * 180) / Math.PI;
  const phaseId = state.activePhase.id;

  const teethPts = [];
  const N = 15;
  for (let i = 0; i < N; i++) {
    const a0 = (i * 2 * Math.PI) / N;
    const a1 = a0 + 0.14;
    const a2 = a0 + 0.28;
    teethPts.push(`${(Math.cos(a0) * 44).toFixed(1)},${(Math.sin(a0) * 44).toFixed(1)}`);
    teethPts.push(`${(Math.cos(a1) * 58).toFixed(1)},${(Math.sin(a1) * 58).toFixed(1)}`);
    teethPts.push(`${(Math.cos(a2) * 44).toFixed(1)},${(Math.sin(a2) * 44).toFixed(1)}`);
  }

  return `
    <svg viewBox="0 0 640 240" width="100%" role="img" aria-labelledby="esc-title esc-desc" xmlns="http://www.w3.org/2000/svg">
      <title id="esc-title">${lang === 'vi' ? 'Cơ cấu thoát ngựa Thụy Sĩ' : 'Swiss Lever Escapement Close-Up'}</title>
      <desc id="esc-desc">Synced cross-section of escape wheel, ruby pallet fork, and balance wheel.</desc>
      <rect x="0" y="0" width="640" height="240" fill="var(--paper)" />
      <!-- Escape wheel -->
      <g transform="translate(176,120) rotate(${escDeg.toFixed(1)})">
        <polygon points="${teethPts.join(' ')}" fill="var(--paper-raised)" stroke="var(--brass)" stroke-width="2" />
        <circle r="30" fill="var(--paper)" stroke="var(--brass)" stroke-width="1.5" />
        <circle r="6" fill="var(--ink)" />
      </g>
      <!-- Pallet fork -->
      <g transform="translate(320,120) rotate(${palDeg.toFixed(1)})">
        <path d="M -86 -28 L -52 -6 L 78 -6 L 78 6 L -52 6 L -86 28 L -96 20 L -62 0 L -96 -20 Z" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2" />
        <!-- Ruby pallet stones -->
        <rect x="-92" y="-32" width="12" height="16" rx="2" fill="var(--accent)" />
        <rect x="-92" y="16" width="12" height="16" rx="2" fill="var(--accent)" />
        <circle r="6" fill="var(--ink)" />
      </g>
      <!-- Balance wheel -->
      <g transform="translate(476,120) rotate(${balDeg.toFixed(1)})">
        <circle r="62" fill="none" stroke="var(--ink)" stroke-width="6" />
        <circle r="54" fill="none" stroke="var(--rule-strong)" stroke-width="1" />
        <line data-axis="dial" x1="-58" y1="0" x2="58" y2="0" stroke="var(--ink)" stroke-width="3" />
        <circle cx="-50" cy="0" r="5" fill="var(--accent)" />
        <circle r="9" fill="var(--link)" />
      </g>
      <!-- Live phase readout tag -->
      <rect x="20" y="18" width="188" height="24" rx="4" fill="var(--paper-raised)" stroke="var(--rule-strong)" />
      <text x="30" y="34" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="var(--accent)">${phaseId.toUpperCase()} · ${state.msInBeat.toFixed(0)} ms / 125 ms</text>
      <text x="176" y="218" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">Escape Wheel (15T)</text>
      <text x="320" y="218" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">Pallet Fork (Ruby)</text>
      <text x="476" y="218" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">Balance Wheel (${state.metrics.amplitudeDeg}°)</text>
    </svg>
  `;
}

export function renderHarmonicTraceSVG(state) {
  const amp = state.metrics.amplitudeDeg;
  const freq = state.metrics.freqHz || 0;
  const running = state.running;
  const pts = [];
  const W = 560;
  const H = 128;
  const midY = H / 2;
  const scaleY = (Math.min(amp, 310) / 310) * 44;

  for (let x = 0; x <= W; x += 4) {
    const t = (x / W) * 1.0; // 1 second window
    const y = running ? midY - Math.sin(2 * Math.PI * freq * t) * scaleY : midY;
    pts.push(`${x},${y.toFixed(1)}`);
  }

  const stroke = state.fault !== 'none' ? 'var(--warn)' : 'var(--accent)';
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-labelledby="hw-title hw-desc" xmlns="http://www.w3.org/2000/svg">
      <title id="hw-title">Balance Wheel Harmonic Trace</title>
      <desc id="hw-desc">One-second oscillation curve showing amplitude ${amp} degrees at ${freq.toFixed(2)} Hz.</desc>
      <rect x="0" y="0" width="${W}" height="${H}" fill="var(--paper)" />
      <line x1="0" y1="${midY}" x2="${W}" y2="${midY}" stroke="var(--rule-strong)" stroke-dasharray="4,4" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" />
      <text x="10" y="18" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">1.0 s window · ${amp}° amp · ${freq.toFixed(2)} Hz · ${state.metrics.rateSecDay >= 0 ? '+' : ''}${state.metrics.rateSecDay} s/d</text>
    </svg>
  `;
}

export function renderTimegrapherSVG(state, lang = 'en') {
  const W = 560;
  const H = 120;
  const midY = H / 2;
  const padX = 24;
  const spanX = W - padX * 2;
  const rate = state.metrics.rateSecDay || 0;
  const inBand = state.running && Math.abs(rate) <= 5 && state.fault === 'none';
  const dotColor = !state.running ? 'var(--ink-muted)' : inBand ? 'var(--ok)' : 'var(--accent)';
  const statusTxt = !state.running
    ? lang === 'vi' ? 'ĐÃ DỪNG' : 'STOPPED'
    : inBand
      ? lang === 'vi' ? 'ĐẠT CHUẨN' : 'ON TARGET'
      : rate > 5
        ? lang === 'vi' ? 'CHẠY NHANH' : 'FAST'
        : lang === 'vi' ? 'CHẠY CHẬM' : 'SLOW';

  const pts = computeTimegrapherTrace(state, 42);
  const dots = pts
    .map((p) => {
      const cx = (padX + p.u * spanX).toFixed(1);
      const cy = Math.max(24, Math.min(H - 18, midY - p.devPx)).toFixed(1);
      return `<circle cx="${cx}" cy="${cy}" r="2.2" fill="${dotColor}" />`;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-labelledby="tg-title tg-desc" xmlns="http://www.w3.org/2000/svg">
      <title id="tg-title">${lang === 'vi' ? 'Máy đo nhịp Timegrapher' : 'Watchmaker Timegrapher Trace'}</title>
      <desc id="tg-desc">Diagnostic beat trace showing ${rate >= 0 ? '+' : ''}${rate} seconds per day deviation relative to the target band.</desc>
      <rect x="0" y="0" width="${W}" height="${H}" fill="var(--paper)" />
      <!-- Green +/-5 s/d target corridor -->
      <rect x="${padX}" y="${midY - 9}" width="${spanX}" height="18" rx="2" fill="var(--ok)" fill-opacity="0.14" />
      <line x1="${padX}" y1="${midY}" x2="${W - padX}" y2="${midY}" stroke="var(--ok)" stroke-width="1" stroke-dasharray="4,3" />
      ${state.running ? dots : `<text x="${W / 2}" y="${midY + 4}" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--ink-muted)">— NO BEAT SIGNAL (0.00 Hz) —</text>`}
      <text x="${padX}" y="16" font-family="var(--font-mono)" font-size="9.5" font-weight="700" fill="${dotColor}">TIMEGRAPHER · ${rate >= 0 ? '+' : ''}${rate} s/d · ${statusTxt}</text>
      <text x="${W - padX}" y="16" text-anchor="end" font-family="var(--font-mono)" font-size="9" fill="var(--ink-muted)">TARGET ±5 s/d</text>
    </svg>
  `;
}
