/**
 * Tiered game-feel ("juice") controller adapted from awesome-gamedev-agent-skills.
 * Zero Math.random(): deterministic layered-sine trauma-squared kick.
 * Honors BOTH prefers-reduced-motion AND the explicit user Juice toggle.
 */

let juiceEnabled = true;
let activeKickRaf = 0;

export function setJuiceEnabled(on) {
  juiceEnabled = Boolean(on);
}

export function isJuiceEnabled() {
  return juiceEnabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function shakeAxis(seed, t) {
  return 0.6 * Math.sin(t * 11.0 + seed) + 0.4 * Math.sin(t * 23.0 + seed * 2.0);
}

/**
 * Trigger a proportional feedback bundle on a target element.
 * tier: 'light' | 'medium' | 'fault' | 'win'
 */
export function triggerJuice(tier, el) {
  if (!el || !isJuiceEnabled()) return;

  if (tier === 'light') {
    el.animate?.(
      [
        { transform: 'scale(0.96)' },
        { transform: 'scale(1.03)' },
        { transform: 'scale(1)' },
      ],
      { duration: 160, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
    );
    return;
  }

  if (tier === 'medium') {
    el.animate?.(
      [
        { transform: 'translateY(1px) scale(0.985)' },
        { transform: 'translateY(-1px) scale(1.01)' },
        { transform: 'translateY(0) scale(1)' },
      ],
      { duration: 210, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    return;
  }

  if (tier === 'fault') {
    if (activeKickRaf) cancelAnimationFrame(activeKickRaf);
    let trauma = 0.72;
    const decay = 2.4; // decays to 0 in ~0.3s
    let prev = performance.now();
    let elapsed = 0;
    const step = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      elapsed += dt;
      trauma = Math.max(0, trauma - decay * dt);
      const amt = trauma * trauma;
      const ox = 7 * amt * shakeAxis(1.1, elapsed * 4.5);
      const oy = 3 * amt * shakeAxis(2.7, elapsed * 4.5);
      el.style.transform = amt > 0.002 ? `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)` : '';
      if (trauma > 0) {
        activeKickRaf = requestAnimationFrame(step);
      } else {
        el.style.transform = '';
        activeKickRaf = 0;
      }
    };
    activeKickRaf = requestAnimationFrame(step);
    return;
  }

  if (tier === 'win') {
    el.animate?.(
      [
        { transform: 'scale(0.985)' },
        { transform: 'scale(1.018)' },
        { transform: 'scale(1)' },
      ],
      { duration: 360, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
    );
    spawnWinSparks(el);
  }
}

function spawnWinSparks(el) {
  const rect = el.getBoundingClientRect();
  if (!rect.width) return;
  const host = document.createElement('div');
  host.className = 'juice-burst';
  host.setAttribute('aria-hidden', 'true');
  host.style.left = `${rect.left + rect.width / 2}px`;
  host.style.top = `${rect.top + rect.height / 2}px`;
  document.body.appendChild(host);

  const count = 8;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'juice-dot';
    const angle = (i / count) * Math.PI * 2;
    const dist = 34 + (i % 2) * 14;
    dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    host.appendChild(dot);
  }
  setTimeout(() => host.remove(), 520);
}
