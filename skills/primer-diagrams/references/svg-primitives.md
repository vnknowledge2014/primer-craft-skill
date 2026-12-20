# Accessible Static-First SVG Primitives

## 1. Base Wrapper & Arrow Markers
```html
<div class="svg-frame" style="overflow-x:auto;">
  <svg viewBox="0 0 760 220" width="100%" role="img"
       aria-labelledby="energy-chain-title energy-chain-desc"
       xmlns="http://www.w3.org/2000/svg">
    <title id="energy-chain-title">Mechanical Watch Energy Chain</title>
    <desc id="energy-chain-desc">Energy flows from the mainspring barrel through the gear train to the escapement, balance wheel, and hands.</desc>
    <defs>
      <pattern id="dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="10" cy="10" r="1" fill="var(--grid-dot)" />
      </pattern>
      <marker id="arrow-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--ink-muted)" />
      </marker>
      <marker id="arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="0" y="0" width="760" height="220" fill="url(#dot-grid)" />
    <!-- 1. Arrows FIRST (behind nodes) -->
    <!-- 2. Opaque label masks SECOND -->
    <!-- 3. Node boxes LAST -->
  </svg>
</div>
```

## 2. Node Box With Type Tag (4px Grid)
```xml
<g data-node="barrel" class="node">
  <rect x="24" y="64" width="120" height="80" rx="8" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="1.5" />
  <rect x="36" y="76" width="52" height="16" rx="2" fill="var(--paper-sunk)" />
  <text x="42" y="88" font-family="var(--font-mono)" font-size="9" font-weight="600" fill="var(--ink-muted)">SOURCE</text>
  <text x="36" y="112" font-family="var(--font-sans)" font-size="13" font-weight="700" fill="var(--ink)">Mainspring</text>
  <text x="36" y="130" font-family="var(--font-mono)" font-size="10" fill="var(--ink-2)">72 teeth</text>
</g>
```

## 3. Orthogonal Connector With Opaque Label Mask
```xml
<path d="M 144 104 L 192 104" stroke="var(--accent)" stroke-width="2" fill="none" marker-end="url(#arrow-accent)" />
<rect x="148" y="82" width="40" height="14" rx="2" fill="var(--paper)" />
<text x="168" y="92" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink-2)">TORQUE</text>
```

## 4. Stacked Timing / Packet Header Bar (HTML + CSS)
Use proportional flexbox columns (with `min-width` + scroll wrapper on narrow phones) to inspect bytes or millisecond phases like Protocol Explorer:
```html
<div class="phase-bar" role="tablist" aria-label="Escapement phases">
  <button role="tab" style="flex:18"><strong>Unlock</strong><span>18 ms</span></button>
  <button role="tab" style="flex:34"><strong>Impulse</strong><span>34 ms</span></button>
  <button role="tab" style="flex:10"><strong>Drop</strong><span>10 ms</span></button>
  <button role="tab" style="flex:63"><strong>Lock</strong><span>63 ms</span></button>
</div>
```
