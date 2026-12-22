// Accessible editorial SVGs for Fluent Orbit.
// Every SVG includes role="img", <title> first child, <desc>, aria-labelledby,
// strictly orthogonal connectors, zero overlapping nodes, and theme tokens.
import { escapeHtml, t } from './dom.js';

let diagSeq = 0;
function ids(prefix) {
  const n = ++diagSeq;
  return { t: `${prefix}-t-${n}`, d: `${prefix}-d-${n}` };
}

// 1. 5-tier Novice -> Master orbit map across all 21 English for Everyone books
export function renderRoadmapSvg(tiers = [], activeTier = 1, counts = {}, lang = 'en') {
  const id = ids('roadmap');
  const nodes = tiers.length ? tiers : [0, 1, 2, 3, 4].map((tier) => ({ tier, name: { en: `Tier ${tier}`, vi: `Bậc ${tier}` }, cefr: '', ielts: '' }));
  const boxW = 152;
  const gap = 24;
  const startX = 32;
  const yTop = 58;
  const boxH = 92;

  const connectors = nodes.slice(0, -1).map((n, i) => {
    const x1 = startX + i * (boxW + gap) + boxW;
    const x2 = x1 + gap;
    const midY = yTop + boxH / 2;
    const done = n.tier < activeTier;
    return `<path d="M ${x1} ${midY} H ${x2}" stroke="${done ? 'var(--ok)' : 'var(--border-strong)'}" stroke-width="2.5" fill="none"/>`;
  }).join('');

  const cards = nodes.map((node, i) => {
    const x = startX + i * (boxW + gap);
    const isActive = node.tier === activeTier;
    const isPast = node.tier < activeTier;
    const stroke = isActive ? 'var(--accent)' : isPast ? 'var(--ok)' : 'var(--border-strong)';
    const fill = isActive ? 'var(--accent-soft)' : isPast ? 'var(--ok-soft)' : 'var(--surface)';
    const count = counts[node.tier] ?? 0;
    const label = t(node.name, lang).split('(')[0].trim();
    const bookText = lang === 'vi' ? `${count} sách` : `${count} ${count === 1 ? 'book' : 'books'}`;
    const tickColor = isActive ? 'var(--accent)' : isPast ? 'var(--ok)' : 'var(--muted)';

    return `
      <g class="roadmap-node" data-tier="${node.tier}">
        <path d="M ${x + boxW / 2} 34 V ${yTop}" stroke="${tickColor}" stroke-width="1.5"/>
        <rect x="${x + boxW / 2 - 38}" y="12" width="76" height="22" rx="11" fill="var(--surface-sunk)" stroke="${stroke}" stroke-width="1.2"/>
        <text x="${x + boxW / 2}" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="var(--ink)">${escapeHtml(node.cefr || `T${node.tier}`)}</text>
        <rect x="${x}" y="${yTop}" width="${boxW}" height="${boxH}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${isActive ? 2.4 : 1.5}"/>
        <text x="${x + 12}" y="${yTop + 24}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${tickColor}">TIER ${node.tier}</text>
        <text x="${x + 12}" y="${yTop + 46}" font-family="Space Grotesk, sans-serif" font-size="14" font-weight="700" fill="var(--ink)">${escapeHtml(label)}</text>
        <text x="${x + 12}" y="${yTop + 66}" font-family="JetBrains Mono, monospace" font-size="11.5" fill="var(--ink-2)">IELTS ${escapeHtml(node.ielts)}</text>
        <text x="${x + 12}" y="${yTop + 82}" font-family="Inter, sans-serif" font-size="11" fill="var(--muted)">${escapeHtml(bookText)}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 920 184" role="img" aria-labelledby="${id.t} ${id.d}">
      <title id="${id.t}">${lang === 'vi' ? 'Lộ trình 5 bậc 21 sách English for Everyone' : 'Five-tier English for Everyone 21-book roadmap'}</title>
      <desc id="${id.d}">${lang === 'vi' ? 'Sơ đồ từ Pre-A1 đến IELTS 9.0 nối trực giao qua 5 bậc.' : 'Orthogonal roadmap linking Foundation Pre-A1 through IELTS Master C1-C2 across 21 books.'}</desc>
      <rect x="1" y="1" width="918" height="182" rx="12" fill="var(--surface)" stroke="var(--border)"/>
      ${connectors}
      ${cards}
      <text x="32" y="170" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--muted)">${lang === 'vi' ? 'Tổng: 21 sách · 5.136 trang · 1.390 mục' : 'Library: 21 books · 5,136 pages · 1,390 TOC units'}</text>
    </svg>
  `;
}

// 2. Learning How to Learn — Focused vs Diffuse neural pinball pathways
export function renderNeuralModeSvg(mode = 'focused', lang = 'en') {
  const id = ids('neural');
  const isFocused = mode !== 'diffuse';

  const focusedBumpers = [
    [60, 72], [100, 72], [140, 72], [180, 72],
    [60, 108], [100, 108], [140, 108], [180, 108],
    [60, 144], [100, 144], [140, 144], [180, 144],
  ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="var(--surface-sunk)" stroke="var(--border-strong)" stroke-width="1.5"/>`).join('');

  const diffuseBumpers = [
    [336, 74], [472, 74],
    [404, 114],
    [336, 152], [496, 148],
  ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="var(--surface-sunk)" stroke="var(--border-strong)" stroke-width="1.5"/>`).join('');

  return `
    <svg viewBox="0 0 560 190" role="img" aria-labelledby="${id.t} ${id.d}">
      <title id="${id.t}">${lang === 'vi' ? 'Chế độ Tập trung và Khuếch tán' : 'Focused versus Diffuse neural mode diagram'}</title>
      <desc id="${id.d}">${lang === 'vi' ? 'So sánh đường dẫn tập trung chật hẹp và đường dẫn khuếch tán rộng mở theo Learning How to Learn.' : 'Two chambers comparing tight focused pinball pathways against wide diffuse exploration pathways.'}</desc>
      <rect x="12" y="16" width="248" height="160" rx="10" fill="${isFocused ? 'var(--accent-soft)' : 'var(--surface)'}" stroke="${isFocused ? 'var(--accent)' : 'var(--border)'}" stroke-width="${isFocused ? 2.4 : 1.4}"/>
      <rect x="300" y="16" width="248" height="160" rx="10" fill="${!isFocused ? 'var(--ok-soft)' : 'var(--surface)'}" stroke="${!isFocused ? 'var(--ok)' : 'var(--border)'}" stroke-width="${!isFocused ? 2.4 : 1.4}"/>
      <path d="M 260 96 H 300" stroke="var(--border-strong)" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="28" y="42" font-family="Space Grotesk, sans-serif" font-size="14" font-weight="700" fill="var(--ink)">${lang === 'vi' ? 'Tập trung (25p)' : 'Focused Mode (25m)'}</text>
      <text x="316" y="42" font-family="Space Grotesk, sans-serif" font-size="14" font-weight="700" fill="var(--ink)">${lang === 'vi' ? 'Khuếch tán (5p)' : 'Diffuse Mode (5m)'}</text>
      ${focusedBumpers}
      ${diffuseBumpers}
      <path d="M 42 72 H 120 V 108 H 80 V 144 H 160" stroke="${isFocused ? 'var(--accent)' : 'var(--muted)'}" stroke-width="2.6" fill="none"/>
      <circle cx="160" cy="144" r="5" fill="${isFocused ? 'var(--accent)' : 'var(--muted)'}"/>
      <path d="M 320 74 H 424 V 114 H 518 V 148 H 370" stroke="${!isFocused ? 'var(--ok)' : 'var(--muted)'}" stroke-width="2.6" fill="none"/>
      <circle cx="370" cy="148" r="5" fill="${!isFocused ? 'var(--ok)' : 'var(--muted)'}"/>
      <text x="28" y="166" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--ink-2)">${lang === 'vi' ? 'Luyện chính xác' : 'Tight precision loop'}</text>
      <text x="316" y="166" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--ink-2)">${lang === 'vi' ? 'Kết nối liên vùng' : 'Wide pattern synthesis'}</text>
    </svg>
  `;
}

// 3. SM-2 Forgetting vs Spaced Repetition Curve
export function renderForgettingCurveSvg(srsCards = [], lang = 'en') {
  const id = ids('curve');
  const cards = Array.isArray(srsCards) ? srsCards : [];
  const mastered = cards.filter((c) => (c.interval || 0) >= 6).length;
  const due = cards.filter((c) => !c.dueAt || new Date(c.dueAt).getTime() <= Date.now()).length;

  const decayPts = 'M 56 42 H 92 V 78 H 134 V 108 H 190 V 134 H 280 V 150 H 420 V 160 H 524';
  const sm2Pts = 'M 56 42 H 100 V 64 V 44 H 178 V 68 V 44 H 302 V 66 V 44 H 452 V 60 H 524';

  return `
    <svg viewBox="0 0 560 206" role="img" aria-labelledby="${id.t} ${id.d}">
      <title id="${id.t}">${lang === 'vi' ? 'Đường cong quên và lặp lại ngắt quãng SM-2' : 'SM-2 forgetting curve versus spaced repetition'}</title>
      <desc id="${id.d}">${lang === 'vi' ? 'So sánh mức ghi nhớ giảm nhanh khi không ôn và duy trì trên 80% khi ôn đúng hạn.' : 'Stepped comparison showing rapid unreviewed memory decay versus active SM-2 review retention.'}</desc>
      <rect x="1" y="1" width="558" height="204" rx="10" fill="var(--surface)" stroke="var(--border)"/>
      <path d="M 56 36 H 524 M 56 80 H 524 M 56 124 H 524 M 56 168 H 524" stroke="var(--border)" stroke-width="1"/>
      <path d="M 56 30 V 168 H 530" stroke="var(--ink-2)" stroke-width="1.5" fill="none"/>
      <text x="48" y="42" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">100%</text>
      <text x="48" y="84" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">70%</text>
      <text x="48" y="128" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">40%</text>
      <text x="48" y="170" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">10%</text>
      <text x="56" y="185" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">D0</text>
      <text x="178" y="185" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">D3</text>
      <text x="302" y="185" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">D7</text>
      <text x="452" y="185" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">D14</text>
      <text x="524" y="185" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">D30</text>
      <path d="${decayPts}" fill="none" stroke="var(--err)" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="${sm2Pts}" fill="none" stroke="var(--ok)" stroke-width="2.6"/>
      <rect x="330" y="12" width="212" height="22" rx="6" fill="var(--surface-sunk)" stroke="var(--border)"/>
      <text x="340" y="27" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--ink)">${lang === 'vi' ? `Thuộc: ${mastered} · Đến hạn: ${due}` : `Strong: ${mastered} · Due: ${due}`}</text>
      <text x="64" y="24" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="var(--ok)">— ${lang === 'vi' ? 'Ôn SM-2' : 'SM-2 reviews'}</text>
      <text x="172" y="24" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="var(--err)">-- ${lang === 'vi' ? 'Không ôn' : 'No review'}</text>
    </svg>
  `;
}

// 4. IELTS Writing Task 1 editorial bar chart
export function renderTask1ChartSvg(chartData = [], title = 'Task 1 Data', lang = 'en') {
  const id = ids('task1');
  const data = Array.isArray(chartData) && chartData.length
    ? chartData
    : [{ label: '2021', value: 42 }, { label: '2022', value: 58 }, { label: '2023', value: 74 }, { label: '2024', value: 86 }];
  const maxVal = Math.max(10, ...data.map((d) => Number(d.value) || 0));
  const ceilVal = Math.ceil(maxVal / 10) * 10;
  const plotL = 56;
  const plotR = 528;
  const plotT = 46;
  const plotB = 176;
  const plotW = plotR - plotL;
  const plotH = plotB - plotT;
  const slotW = plotW / data.length;
  const barW = Math.min(56, Math.max(20, slotW * 0.54));

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
    const y = Math.round(plotB - frac * plotH);
    const val = Math.round(frac * ceilVal);
    return `
      <path d="M ${plotL} ${y} H ${plotR}" stroke="var(--border)" stroke-width="1"/>
      <text x="${plotL - 8}" y="${y + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--muted)">${val}</text>
    `;
  }).join('');

  const bars = data.map((d, i) => {
    const v = Math.max(0, Number(d.value) || 0);
    const h = Math.max(2, Math.round((v / ceilVal) * plotH));
    const x = Math.round(plotL + i * slotW + (slotW - barW) / 2);
    const y = plotB - h;
    const isPeak = v === Math.max(...data.map((item) => Number(item.value) || 0));
    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${isPeak ? 'var(--ok)' : 'var(--accent)'}"/>
      <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="var(--ink)">${escapeHtml(v)}</text>
      <text x="${x + barW / 2}" y="${plotB + 18}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="var(--ink-2)">${escapeHtml(String(d.label).slice(0, 12))}</text>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 560 212" role="img" aria-labelledby="${id.t} ${id.d}">
      <title id="${id.t}">${escapeHtml(title)}</title>
      <desc id="${id.d}">${lang === 'vi' ? 'Biểu đồ cột cho bài viết IELTS Task 1.' : 'Editorial bar chart presenting IELTS Writing Task 1 figures.'}</desc>
      <rect x="1" y="1" width="558" height="210" rx="10" fill="var(--surface)" stroke="var(--border)"/>
      <text x="20" y="26" font-family="Space Grotesk, sans-serif" font-size="13.5" font-weight="700" fill="var(--ink)">${escapeHtml(title)}</text>
      ${gridLines}
      <path d="M ${plotL} ${plotT} V ${plotB} H ${plotR}" stroke="var(--ink-2)" stroke-width="1.4" fill="none"/>
      ${bars}
    </svg>
  `;
}

// 5. 4-skill IELTS Band 0-9 Radar Chart (strictly orthogonal axes)
export function renderSkillRadarSvg(radar = {}, lang = 'en') {
  const id = ids('radar');
  const clampBand = (n) => Math.max(0, Math.min(9, Number(n) || 0));
  const L = clampBand(radar.listening);
  const R = clampBand(radar.reading);
  const W = clampBand(radar.writing);
  const S = clampBand(radar.speaking);
  const overall = clampBand(radar.overall ?? (L + R + W + S) / 4);

  const cx = 170;
  const cy = 128;
  const maxR = 76;
  const ring = (band) => {
    const d = (band / 9) * maxR;
    return `<polygon points="${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}" fill="none" stroke="var(--border)" stroke-width="1"/>`;
  };
  const ptN = [cx, cy - (L / 9) * maxR];
  const ptE = [cx + (R / 9) * maxR, cy];
  const ptS = [cx, cy + (W / 9) * maxR];
  const ptW = [cx - (S / 9) * maxR, cy];
  const dataPts = `${ptN[0]},${ptN[1]} ${ptE[0]},${ptE[1]} ${ptS[0]},${ptS[1]} ${ptW[0]},${ptW[1]}`;

  return `
    <svg viewBox="0 0 340 256" role="img" aria-labelledby="${id.t} ${id.d}">
      <title id="${id.t}">${lang === 'vi' ? 'Biểu đồ radar 4 kỹ năng IELTS' : 'Four-skill IELTS Band 0-9 radar'}</title>
      <desc id="${id.d}">${lang === 'vi' ? 'So sánh điểm Band nghe, đọc, viết, nói trên thang 0 đến 9.' : 'Diamond radar plotting Listening, Reading, Writing, and Speaking estimated IELTS bands.'}</desc>
      <rect x="1" y="1" width="338" height="254" rx="10" fill="var(--surface)" stroke="var(--border)"/>
      ${ring(3)}${ring(6)}${ring(9)}
      <path d="M ${cx} ${cy - maxR} V ${cy + maxR} M ${cx - maxR} ${cy} H ${cx + maxR}" stroke="var(--border-strong)" stroke-width="1.2"/>
      <polygon points="${dataPts}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.4"/>
      <circle cx="${ptN[0]}" cy="${ptN[1]}" r="4.5" fill="var(--accent)"/>
      <circle cx="${ptE[0]}" cy="${ptE[1]}" r="4.5" fill="var(--accent)"/>
      <circle cx="${ptS[0]}" cy="${ptS[1]}" r="4.5" fill="var(--accent)"/>
      <circle cx="${ptW[0]}" cy="${ptW[1]}" r="4.5" fill="var(--accent)"/>
      <text x="${cx}" y="24" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="var(--ink)">${lang === 'vi' ? 'Nghe' : 'Listening'}</text>
      <text x="${cx}" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="var(--accent)">${L.toFixed(1)}</text>
      <text x="${cx + maxR + 14}" y="${cy - 4}" text-anchor="start" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="var(--ink)">${lang === 'vi' ? 'Đọc' : 'Reading'}</text>
      <text x="${cx + maxR + 14}" y="${cy + 12}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="var(--accent)">${R.toFixed(1)}</text>
      <text x="${cx}" y="${cy + maxR + 22}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="var(--ink)">${lang === 'vi' ? 'Viết' : 'Writing'}</text>
      <text x="${cx}" y="${cy + maxR + 38}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="var(--accent)">${W.toFixed(1)}</text>
      <text x="${cx - maxR - 14}" y="${cy - 4}" text-anchor="end" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="var(--ink)">${lang === 'vi' ? 'Nói' : 'Speaking'}</text>
      <text x="${cx - maxR - 14}" y="${cy + 12}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="var(--accent)">${S.toFixed(1)}</text>
      <text x="16" y="24" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="var(--ok)">AVG ${overall.toFixed(1)}</text>
    </svg>
  `;
}
