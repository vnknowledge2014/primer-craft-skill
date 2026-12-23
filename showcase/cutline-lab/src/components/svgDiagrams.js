/**
 * Accessible editorial 2D SVG renderers following the 6 connector rules:
 * - Orthogonal paths only (rounded elbows r=8, ZERO diagonal <line>)
 * - <title> first child, <desc>, role="img", aria-labelledby
 * - <= 9 nodes, <= 12 connectors, <= 2 focal accents
 */

import { getTimelineDuration } from '../model/cutlineModel.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
    { id: 'V2', y: 40 },
    { id: 'V1', y: 84 },
    { id: 'A1', y: 128 },
    { id: 'A2', y: 172 },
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
    const w = Math.max(14, toX(c.start + c.duration) - x);
    const fill = c.trackId === 'A1' ? 'var(--ok-soft)' : c.trackId === 'A2' ? 'var(--warn-soft)' : c.trackId === 'V2' ? 'var(--link-soft)' : 'var(--paper-raised)';
    const stroke = c.trackId === 'A1' ? 'var(--ok)' : c.trackId === 'A2' ? 'var(--warn)' : c.trackId === 'V2' ? 'var(--link)' : 'var(--ink)';
    const label = c.kind === 'audio' ? `${c.name} (${Math.round(c.volume * 100)}%)` : c.name;
    return `<g data-clip-id="${esc(c.id)}">
      <rect x="${x}" y="${lane.y}" width="${w}" height="32" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
      <text x="${x + 8}" y="${lane.y + 20}" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="11" font-weight="600">${esc(label)}</text>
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
  return `<div class="panel"><div class="panel-head"><h2 class="panel-title">Standalone Web NLE &amp; Gemma4 Vision Architecture</h2><span class="mono-pill">0 Desktop App · $0/mo</span></div>
  <div class="svg-wrap">
  <svg viewBox="0 0 760 220" role="img" aria-labelledby="arch-title arch-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="arch-title">Standalone Web NLE Architecture</title>
    <desc id="arch-desc">Flow from OPFS Media Vault through WebGL2 Compositor, Gemma4 31B Vision, 16-Tool In-Browser Bus, Lazy Whisper/ONNX AI, and WebCodecs MP4 Export.</desc>
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--ink-2)"/>
      </marker>
    </defs>
    <rect x="0" y="0" width="760" height="220" fill="var(--paper)"/>

    <path d="M 164 68 L 220 68" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 380 68 L 436 68" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 596 68 L 620 68 Q 628 68 628 76 L 628 144 Q 628 152 620 152 L 596 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 436 152 L 380 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>
    <path d="M 220 152 L 164 152" fill="none" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr)"/>

    <rect x="172" y="48" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="192" y="59" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">frames</text>
    <rect x="388" y="48" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="408" y="59" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">PNG</text>
    <rect x="388" y="132" width="40" height="14" rx="2" fill="var(--paper)"/>
    <text x="408" y="143" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">undo</text>

    <rect x="20" y="36" width="144" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="92" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">OPFS Media Vault</text>
    <text x="92" y="82" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">MP4 / Audio / Demo</text>

    <rect x="220" y="36" width="160" height="64" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="300" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">WebGL2 Compositor</text>
    <text x="300" y="82" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="9">LUT · Trans · Chroma</text>

    <rect x="436" y="36" width="160" height="64" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="516" y="64" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Gemma4 31B Vision</text>
    <text x="516" y="82" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="9">Ollama / BYOK / Offline</text>

    <rect x="436" y="120" width="160" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="516" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">16-Tool Command Bus</text>
    <text x="516" y="166" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">edit_apply · &lt;untrusted&gt;</text>

    <rect x="220" y="120" width="160" height="64" rx="6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="300" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">Lazy Local AI Media</text>
    <text x="300" y="166" text-anchor="middle" fill="var(--ink-2)" font-family="JetBrains Mono, monospace" font-size="9">Whisper · ONNX Cutout</text>

    <rect x="20" y="120" width="144" height="64" rx="6" fill="var(--surface)" stroke="var(--ok)" stroke-width="1.5"/>
    <text x="92" y="148" text-anchor="middle" fill="var(--ink)" font-family="Barlow, sans-serif" font-size="12" font-weight="600">WebCodecs Export</text>
    <text x="92" y="166" text-anchor="middle" fill="var(--ok)" font-family="JetBrains Mono, monospace" font-size="9">MP4 / WebM Local</text>
  </svg></div></div>`;
}
