/**
 * Accessible editorial 2D SVG renderers following the 6 connector rules:
 * - Orthogonal paths only (rounded elbows r=8, ZERO diagonal <line>)
 * - <title> first child, <desc>, role="img", aria-labelledby
 * - <= 9 nodes, <= 12 connectors, <= 2 focal accents
 */

import { CAPTION_WORDS, computeTelemetry, formatTimecode, getTimelineDuration } from '../model/cutlineModel.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderFrameMonitorSvg(state) {
  const tel = computeTelemetry(state);
  const isVert = state.aspect === '9:16';
  const vbW = 640;
  const vbH = isVert ? 372 : 356;
  const frameW = isVert ? 184 : 528;
  const frameH = isVert ? 324 : 304;
  const frameX = Math.round((vbW - frameW) / 2);
  const frameY = 32;

  const v2 = state.clips.find((c) => c.trackId === 'V2');
  const inBroll = v2 && state.playhead >= v2.start && state.playhead <= v2.start + v2.duration;
  const isDeadAir = state.playhead < state.deadAirStart;

  const safePadX = isVert ? 16 : 36;
  const safeTop = isVert ? 36 : 24;
  const safeBot = isVert ? 68 : 30;
  const capCenterY = Math.round(frameY + frameH * state.captionY);
  const safeOk = tel.captionInSafeZone;
  const activeWord = CAPTION_WORDS[tel.activeWordIndex] || 'Concat';
  const prevWord = tel.activeWordIndex > 0 ? CAPTION_WORDS[tel.activeWordIndex - 1] : '';
  const nextWord = tel.activeWordIndex < CAPTION_WORDS.length - 1 ? CAPTION_WORDS[tel.activeWordIndex + 1] : '';
  const scaledW = Math.round(frameW * 0.52 * tel.activeScale);
  const scaledH = Math.round(frameH * 0.44 * tel.activeScale);
  const subjX = Math.round(frameX + (frameW - scaledW) / 2);
  const subjY = Math.round(frameY + (frameH - scaledH) / 2 - 12);

  return `<svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-labelledby="mon-title mon-desc" xmlns="http://www.w3.org/2000/svg">
  <title id="mon-title">Composited Frame Monitor (${esc(state.aspect)})</title>
  <desc id="mon-desc">Live preview at ${formatTimecode(state.playhead)} showing ${inBroll ? 'V2 B-roll' : 'V1 main footage'}, scale ${tel.activeScale.toFixed(2)}x, and ${safeOk ? 'safe' : 'clipped'} word-timed caption.</desc>
  <defs>
    <clipPath id="stage-clip">
      <rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" rx="6"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${vbW}" height="${vbH}" fill="var(--paper-sunk)"/>
  <g clip-path="url(#stage-clip)">
    <rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" fill="${inBroll ? '#1c344f' : '#242b38'}"/>
    <rect x="${subjX}" y="${subjY}" width="${scaledW}" height="${scaledH}" rx="8" fill="${inBroll ? '#2d5c88' : '#3d485c'}" stroke="#eef2f7" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="${Math.round(frameX + frameW / 2)}" cy="${Math.round(subjY + scaledH * 0.38)}" r="${Math.round(Math.min(scaledW, scaledH) * 0.2)}" fill="#e5d7be" fill-opacity="0.88"/>
    <rect x="${Math.round(frameX + frameW * 0.34)}" y="${Math.round(subjY + scaledH * 0.62)}" width="${Math.round(frameW * 0.32)}" height="${Math.round(scaledH * 0.32)}" rx="8" fill="${inBroll ? '#5cd6a0' : '#f08a59'}" fill-opacity="0.78"/>
    ${isDeadAir ? `<rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" fill="#b83b1d" fill-opacity="0.32"/><text x="${Math.round(frameX + frameW / 2)}" y="${Math.round(frameY + safeTop + 18)}" text-anchor="middle" fill="#eef2f7" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">DEAD AIR</text>` : ''}
    <rect x="${frameX + safePadX}" y="${frameY + safeTop}" width="${frameW - safePadX * 2}" height="${frameH - safeTop - safeBot}" rx="4" fill="none" stroke="${safeOk ? '#5cd6a0' : '#f08a59'}" stroke-dasharray="6 4" stroke-width="1.5"/>
    <rect x="${frameX + 10}" y="${capCenterY - 14}" width="${frameW - 20}" height="28" rx="4" fill="#101624" fill-opacity="0.84"/>
    <text x="${Math.round(frameX + frameW / 2)}" y="${capCenterY + 5}" text-anchor="middle" font-family="Barlow, sans-serif" font-size="${isVert ? '11' : '14'}" font-weight="600">
      <tspan fill="#b4c0d2">${esc(prevWord)} </tspan>
      <tspan fill="#f2be5c">${esc(activeWord)}</tspan>
      <tspan fill="#b4c0d2"> ${esc(nextWord)}</tspan>
    </text>
  </g>
  <rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" rx="6" fill="none" stroke="var(--ink)" stroke-width="1.5"/>
  <text x="${frameX + 8}" y="${frameY + frameH - 8}" fill="#eef2f7" font-family="JetBrains Mono, monospace" font-size="10">${esc(state.aspect)} · ${tel.activeScale.toFixed(2)}x · ${inBroll ? 'V2' : 'V1'}</text>
  <text x="16" y="20" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="11">SAFE: ${safeOk ? 'OK' : 'CLIPPED'}</text>
  <text x="${vbW - 16}" y="20" text-anchor="end" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="11">${state.aspect === '9:16' ? '1080×1920' : '1920×1080'} · 60fps</text>
</svg>`;
}

export function renderTimelineSvg(state) {
  const dur = getTimelineDuration(state);
  const vbW = 760;
  const vbH = 228;
  const leftPad = 60;
  const rightPad = 20;
  const innerW = vbW - leftPad - rightPad;
  const toX = (t) => Math.round(leftPad + (Math.max(0, Math.min(dur, t)) / dur) * innerW);

  const laneMeta = [
    { id: 'V2', label: 'V2 B-roll', y: 40, fill: 'var(--link)', textFill: '#fbf8f0' },
    { id: 'V1', label: 'V1 Main', y: 84, fill: '#2c3c54', textFill: '#fbf8f0' },
    { id: 'A1', label: 'A1 Voice', y: 128, fill: 'var(--ok)', textFill: '#101624' },
    { id: 'A2', label: 'A2 Music', y: 172, fill: 'var(--warn)', textFill: '#101624' },
  ];

  const ticks = [];
  const stepSec = dur <= 10 ? 1 : 2;
  for (let s = 0; s <= Math.ceil(dur); s += stepSec) {
    const x = toX(s);
    ticks.push(`<line x1="${x}" y1="24" x2="${x}" y2="210" stroke="var(--border)" stroke-width="1"/>`);
    ticks.push(`<text x="${x}" y="18" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="10">${s}s</text>`);
  }

  const clipRects = state.clips.map((c) => {
    const lane = laneMeta.find((l) => l.id === c.trackId) || laneMeta[1];
    const x = toX(c.start);
    const w = Math.max(12, toX(c.start + c.duration) - x);
    const fill = c.trackId === 'A1' ? 'var(--ok-soft)' : c.trackId === 'A2' ? 'var(--warn-soft)' : c.trackId === 'V2' ? 'var(--link-soft)' : 'var(--paper-raised)';
    const stroke = c.trackId === 'A1' ? 'var(--ok)' : c.trackId === 'A2' ? 'var(--warn)' : c.trackId === 'V2' ? 'var(--link)' : 'var(--ink)';
    const volLabel = c.kind === 'audio' ? ` (${Math.round(c.volume * 100)}%)` : '';
    return `<g data-clip-id="${esc(c.id)}">
      <rect x="${x}" y="${lane.y}" width="${w}" height="32" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
      <text x="${x + 8}" y="${lane.y + 20}" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="11" font-weight="600">${esc(c.name)}${esc(volLabel)}</text>
    </g>`;
  }).join('\n');

  const deadW = state.deadAirStart > 0.05 ? Math.max(4, toX(state.deadAirStart) - leftPad) : 0;
  const v2Clip = state.clips.find((c) => c.trackId === 'V2');
  const a1Clip = state.clips.find((c) => c.trackId === 'A1');
  const jCutBracket =
    state.jCutLead >= 0.05 && v2Clip && a1Clip && a1Clip.start < v2Clip.start
      ? `<path d="M ${toX(a1Clip.start)} 124 L ${toX(a1Clip.start)} 118 L ${toX(v2Clip.start)} 118 L ${toX(v2Clip.start)} 124" fill="none" stroke="var(--ok)" stroke-width="2"/>
         <text x="${Math.round((toX(a1Clip.start) + toX(v2Clip.start)) / 2)}" y="114" text-anchor="middle" fill="var(--ok)" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600">J-Cut ${state.jCutLead.toFixed(2)}s</text>`
      : '';

  const px = toX(state.playhead);

  return `<svg id="timeline-svg" viewBox="0 0 ${vbW} ${vbH}" role="img" aria-labelledby="tl-title tl-desc" xmlns="http://www.w3.org/2000/svg" style="cursor:pointer;">
  <title id="tl-title">Multi-Track Editing Timeline</title>
  <desc id="tl-desc">Four lanes V2 B-roll, V1 Main, A1 Voice, and A2 Music spanning ${dur} seconds with playhead at ${state.playhead.toFixed(2)} seconds. Click anywhere to seek.</desc>
  <rect x="0" y="0" width="${vbW}" height="${vbH}" fill="var(--paper-sunk)"/>
  <rect x="${leftPad}" y="28" width="${innerW}" height="184" rx="4" fill="var(--paper)"/>
  ${ticks.join('\n')}
  ${laneMeta.map((l) => `<text x="8" y="${l.y + 20}" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600">${esc(l.id)}</text>`).join('\n')}
  ${clipRects}
  ${deadW > 0 ? `<rect x="${leftPad}" y="84" width="${deadW}" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="4 2" stroke-width="1.5"/>` : ''}
  ${jCutBracket}
  <line x1="${px}" y1="20" x2="${px}" y2="216" stroke="var(--accent)" stroke-width="2.5"/>
  <rect x="${px - 8}" y="14" width="16" height="10" rx="2" fill="var(--accent)"/>
  <circle cx="${toX(dur)}" cy="100" r="4" fill="var(--accent)"/>
</svg>`;
}

export function renderEasingSvg(state) {
  const vbW = 560;
  const vbH = 160;
  const x0 = 60;
  const y0 = 128;
  const x1 = 500;
  const y1 = 28;
  const isEase = state.easing === 'ease-out';
  const curve = isEase
    ? `M ${x0} ${y0} C ${x0 + 140} ${y1}, ${x1 - 160} ${y1}, ${x1} ${y1}`
    : `M ${x0} ${y0} L ${x1} ${y1}`;

  return `<div class="panel"><div class="panel-head"><h2 class="panel-title">Normalized Keyframe Curve (0.0 → 1.0)</h2><span class="mono-pill">${esc(state.easing)} · ${state.endScale.toFixed(2)}x</span></div>
  <div class="svg-wrap">
  <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-labelledby="ease-title ease-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="ease-title">Keyframe easing curve</title>
    <desc id="ease-desc">${esc(state.easing)} interpolation from scale 1.00x at 0.0 to ${state.endScale.toFixed(2)}x at 1.0.</desc>
    <rect x="0" y="0" width="${vbW}" height="${vbH}" fill="var(--paper)"/>
    <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="var(--border-strong)" stroke-width="1.5"/>
    <line x1="${x0}" y1="${y1}" x2="${x0}" y2="${y0}" stroke="var(--border-strong)" stroke-width="1.5"/>
    <path d="${curve}" fill="none" stroke="var(--accent)" stroke-width="3"/>
    <circle cx="${x0}" cy="${y0}" r="5" fill="var(--ink)"/>
    <circle cx="${x1}" cy="${y1}" r="5" fill="var(--accent)"/>
    <text x="${x0}" y="${y0 + 18}" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="10">0.0 (1.00x)</text>
    <text x="${x1}" y="${y0 + 18}" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="10">1.0 (${state.endScale.toFixed(2)}x)</text>
    <text x="16" y="${y1 + 4}" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="10">max</text>
  </svg></div></div>`;
}

export function renderArchitectureSvg() {
  // Strictly 6 nodes, orthogonal rounded elbows (r=8), 2 focal accents max
  return `<div class="panel"><div class="panel-head"><h2 class="panel-title">Concat MCP &amp; Ollama gemma4:31b-cloud Architecture</h2><span class="mono-pill">127.0.0.1 · $0/mo</span></div>
  <div class="svg-wrap">
  <svg viewBox="0 0 760 220" role="img" aria-labelledby="arch-title arch-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="arch-title">Cutline to Concat MCP Architecture</title>
    <desc id="arch-desc">Flow from Cutline Browser through Ollama gemma4:31b-cloud, untrusted firewall, JSON-RPC bridge or MCP, Concat API hub, and local 4K hardware export.</desc>
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--ink-2)"/>
      </marker>
    </defs>
    <rect x="0" y="0" width="760" height="220" fill="var(--paper)"/>

    <!-- Orthogonal connectors first -->
    <path d="M 164 68 L 220 68" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 380 68 L 436 68" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 596 68 L 620 68 Q 628 68 628 76 L 628 144 Q 628 152 620 152 L 596 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 436 152 L 380 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 220 152 L 164 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>

    <!-- Opaque label masks declared before nodes -->
    <rect x="172" y="48" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="192" y="59" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">prompt</text>
    <rect x="388" y="48" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="408" y="59" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">safe</text>
    <rect x="388" y="132" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="408" y="143" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">auth</text>

    <!-- Top row nodes -->
    <rect x="20" y="36" width="144" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="92" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Cutline Browser</text>
    <text x="92" y="82" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">Vite + sql.js</text>

    <rect x="220" y="36" width="160" height="64" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="300" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Ollama Local/Cloud</text>
    <text x="300" y="82" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="9">gemma4:31b-cloud</text>

    <rect x="436" y="36" width="160" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="516" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Untrusted Firewall</text>
    <text x="516" y="82" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">&lt;untrusted&gt; + max 5</text>

    <!-- Bottom row nodes -->
    <rect x="436" y="120" width="160" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="516" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">MCP / Rust Bridge</text>
    <text x="516" y="166" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">concat --mcp · :7421</text>

    <rect x="220" y="120" width="160" height="64" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="300" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">concat-api Hub</text>
    <text x="300" y="166" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="9">edit_apply · :7420</text>

    <rect x="20" y="120" width="144" height="64" rx="6" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/>
    <text x="92" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Local 4K Export</text>
    <text x="92" y="166" text-anchor="middle" fill="var(--ok)" font-family="JetBrains Mono, monospace" font-size="9">H.264 / HEVC / AV1</text>
  </svg></div></div>`;
}
