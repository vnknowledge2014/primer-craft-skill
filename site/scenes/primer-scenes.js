// Primer Craft v3.1 — Bespoke scroll scenes built on Taste Skill Stage.js (GSAP 3.15 + ScrollTrigger).
(() => {
  if (!window.Scenes || !window.Stage) return;

  // Scene 1: Apple-style opening theater — readable at progress 0, expands launch film smoothly on scroll.
  window.Scenes['launch-opening'] = (root, opts = {}) =>
    window.Stage.scene(root, {
      hold: opts.hold ?? 0.9,
      scrub: opts.scrub ?? 0.5,
      phone: 'rest',
      build(tl, { q }) {
        const header = q('.hero-copy-block')[0];
        const film = q('.launch-theater')[0];
        const bar = q('.launch-caption-bar')[0];
        if (header) {
          tl.fromTo(
            header,
            { y: 0, opacity: 1 },
            { y: -56, opacity: 0.25, duration: 0.72, ease: 'power2.inOut' },
            0.05
          );
        }
        if (film) {
          tl.fromTo(
            film,
            { scale: 0.92, y: 0 },
            { scale: 1.0, y: -36, duration: 0.85, ease: 'power2.out' },
            0.05
          );
        }
        if (bar) {
          tl.fromTo(
            bar,
            { opacity: 1, y: 0 },
            { opacity: 0.92, y: -12, duration: 0.6, ease: 'power2.out' },
            0.2
          );
        }
      },
    });

  // Scene 2: Held product showcase — right frame holds while 4 proof beats step cleanly on scroll.
  window.Scenes['showcase-reel'] = (root, opts = {}) =>
    window.Stage.scene(root, {
      hold: opts.hold ?? 2.2,
      scrub: opts.scrub ?? true,
      phone: 'rest',
      beats: 4,
      build(tl, { q }) {
        const steps = q('.reel-step');
        const frames = q('.reel-frame-img');
        const count = q('.reel-count')[0];
        const total = steps.length;
        if (!total || frames.length < total) return;

        // Track active beat cleanly from timeline progress
        const setBeat = (idx) => {
          steps.forEach((el, k) => el.classList.toggle('is-active', k === idx));
          frames.forEach((el, k) => el.classList.toggle('is-on', k === idx));
          if (count) count.textContent = `${idx + 1} of ${total}`;
        };
        setBeat(0);

        tl.eventCallback('onUpdate', () => {
          const p = tl.progress();
          const idx = Math.min(total - 1, Math.floor(p * total * 0.9999));
          setBeat(idx);
        });

        // Subtle continuous scale settle on the active image across each beat window
        frames.forEach((img, i) => {
          const start = i / total;
          const dur = 1 / total;
          tl.fromTo(
            img,
            { scale: 1.06 },
            { scale: 1.0, duration: dur, ease: 'none' },
            start
          );
        });
      },
    });
})();
