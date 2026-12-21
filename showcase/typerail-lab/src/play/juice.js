// Tiered Game-Feel Juice (deterministic layered sines, zero Math.random())
// Strictly respects user Juice toggle AND prefers-reduced-motion

function motionAllowed(juiceEnabled) {
  if (!juiceEnabled) return false;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
}

export function triggerJuice(tier, targetEl, { juiceEnabled = true, burst = false } = {}) {
  if (!targetEl || !motionAllowed(juiceEnabled)) return;

  if (tier === 'light') {
    targetEl.classList.remove('juice-pop');
    void targetEl.offsetWidth;
    targetEl.classList.add('juice-pop');
    return;
  }

  if (tier === 'medium') {
    targetEl.classList.remove('juice-detent');
    void targetEl.offsetWidth;
    targetEl.classList.add('juice-detent');
    return;
  }

  if (tier === 'major') {
    if (burst) {
      spawnRadialBurst(targetEl);
      return;
    }
    runTraumaKick(targetEl);
  }
}

function runTraumaKick(el) {
  let trauma = 1.0;
  const start = performance.now();
  const duration = 260;

  function step(now) {
    const t = (now - start) / 1000;
    const elapsed = now - start;
    if (elapsed >= duration || trauma <= 0.02) {
      el.style.transform = '';
      return;
    }
    trauma = Math.max(0, 1 - elapsed / duration);
    const amp = trauma * trauma * 5.5;
    const dx = amp * (0.6 * Math.sin(11 * t * 6.28) + 0.4 * Math.sin(23 * t * 6.28));
    const dy = amp * 0.45 * Math.cos(17 * t * 6.28);
    el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function spawnRadialBurst(containerEl) {
  const existing = containerEl.querySelector('.juice-burst');
  if (existing) existing.remove();
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'juice-burst');
  svg.setAttribute('viewBox', '0 0 80 80');
  svg.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', '40');
    dot.setAttribute('cy', '40');
    dot.setAttribute('r', '3.5');
    dot.setAttribute('fill', i % 2 === 0 ? 'var(--ok)' : 'var(--accent)');
    dot.style.setProperty('--bx', `${(Math.cos(angle) * 32).toFixed(1)}px`);
    dot.style.setProperty('--by', `${(Math.sin(angle) * 32).toFixed(1)}px`);
    svg.appendChild(dot);
  }
  containerEl.appendChild(svg);
  setTimeout(() => svg.remove(), 520);
}
