/* Primer Craft v3.1 — Launch Film Controls, Feature Demo Chapters, GSAP/Lenis Stage & Live /primer Router */
(() => {
  const announce = (msg) => {
    const live = document.getElementById('live-status');
    if (live) {
      live.textContent = '';
      window.setTimeout(() => { live.textContent = msg; }, 30);
    }
  };

  /* 1. Initialize Taste Skill Stage (GSAP 3.15 + ScrollTrigger + Lenis 1.3.26) */
  if (window.Stage) {
    try {
      window.Stage.smooth({ lerp: 0.12 });
      window.Stage.init();
    } catch (err) {
      console.warn('Stage initialization fell back to static layout:', err);
    }
  }

  /* 2. Launch Film theater controls (Play/Pause, Restart, Fullscreen) */
  const launchVideo = document.getElementById('launch-video');
  const launchToggle = document.getElementById('launch-toggle');
  const launchRestart = document.getElementById('launch-restart');
  const launchFs = document.getElementById('launch-fs');

  if (launchVideo && launchToggle) {
    const syncBtn = () => {
      const paused = launchVideo.paused;
      launchToggle.textContent = paused ? 'Play' : 'Pause';
      launchToggle.setAttribute('aria-label', paused ? 'Play launch film' : 'Pause launch film');
    };
    launchToggle.addEventListener('click', () => {
      if (launchVideo.paused) { launchVideo.play().catch(() => {}); }
      else { launchVideo.pause(); }
      syncBtn();
    });
    launchVideo.addEventListener('play', syncBtn);
    launchVideo.addEventListener('pause', syncBtn);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      launchVideo.pause();
      syncBtn();
    }
  }
  if (launchVideo && launchRestart) {
    launchRestart.addEventListener('click', () => {
      launchVideo.currentTime = 0;
      launchVideo.play().catch(() => {});
      announce('Launch film restarted');
    });
  }
  if (launchVideo && launchFs) {
    launchFs.addEventListener('click', () => {
      if (launchVideo.requestFullscreen) launchVideo.requestFullscreen().catch(() => {});
      else if (launchVideo.webkitEnterFullscreen) launchVideo.webkitEnterFullscreen();
    });
  }

  /* 3. Feature Demo 4-chapter synced video scrubber */
  const demoVideo = document.getElementById('demo-video');
  const chapterBtns = [...document.querySelectorAll('.chapter-btn[data-seek]')];

  if (demoVideo && chapterBtns.length) {
    const setActiveChapter = (activeBtn) => {
      chapterBtns.forEach((btn) => {
        const active = btn === activeBtn;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    };

    chapterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = Number(btn.dataset.seek || 0);
        demoVideo.currentTime = t;
        demoVideo.play().catch(() => {});
        setActiveChapter(btn);
        const title = btn.querySelector('.chapter-title')?.textContent || 'chapter';
        announce(`Jumped to ${title}`);
      });
    });

    demoVideo.addEventListener('timeupdate', () => {
      const t = demoVideo.currentTime;
      let match = chapterBtns[0];
      for (const btn of chapterBtns) {
        if (t >= Number(btn.dataset.seek || 0) - 0.1) match = btn;
      }
      setActiveChapter(match);
    });
  }

  /* 4. Ink-fill editorial statement (CSS scroll timeline enhancement) */
  if (CSS.supports('animation-timeline: view()') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-fill]').forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach((word, i) => {
        const span = document.createElement('span');
        span.textContent = word;
        el.append(span, i < words.length - 1 ? ' ' : '');
      });
      el.classList.add('is-filling');
    });
  }

  /* 5. Spec figures count-up (single clean text node, once on reveal) */
  const rollEls = [...document.querySelectorAll('[data-roll]')];
  if (rollEls.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rollIo = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        rollIo.unobserve(el);
        const raw = el.dataset.target || el.textContent.trim();
        const target = Number(raw.replace(/,/g, ''));
        if (!Number.isFinite(target) || target <= 0) continue;
        const hasComma = raw.includes(',');
        const dur = 750;
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = Math.round(target * eased);
          el.textContent = hasComma ? val.toLocaleString('en-US') : String(val);
          if (t < 1) window.requestAnimationFrame(tick);
          else el.textContent = raw;
        };
        window.requestAnimationFrame(tick);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
    rollEls.forEach((el) => {
      el.dataset.target = el.textContent.trim();
      rollIo.observe(el);
    });
  }

  /* 6. Live /primer Router (mirrors crates/primer-cli/src/cmd/plan.rs deterministically) */
  const routerInput = document.getElementById('router-input');
  const rLineage = document.getElementById('r-lineage');
  const rSizing = document.getElementById('r-sizing');
  const rTea = document.getElementById('r-tea');
  const rGrill = document.getElementById('r-grill');
  const rSkills = document.getElementById('r-skills');
  const rCmd = document.getElementById('r-cmd');
  const presetBtns = [...document.querySelectorAll('.preset-btn')];

  const routePrompt = (raw) => {
    const text = (raw || '').trim() || 'Interactive primer';
    const q = text.toLowerCase();
    const is3d = /\b(watch|escapement|engine|circuit|anatomy|gear|motor|3d|cutaway|turbine|robot|hardware)\b/.test(q);
    const isTv = /\b(tv|television|d-pad|tizen|webos|tvos|apple tv)\b/.test(q);
    const isAi = /\b(ai|ollama|tutor|pdf|english|ielts|books?|llm|chat|rag|local)\b/.test(q);
    const isBook = /\b(book|purescript|ddd|functional|chapter|course|bilingual|vietnamese|fp|types)\b/.test(q);

    const lineage = is3d
      ? 'Lineage C (Hybrid 2D + lazy Three.js)'
      : isTv
        ? 'Lineage A (10-ft D-pad SVG · Flutter if tvOS)'
        : isBook
          ? 'Lineage B (Editorial 2D SVG + Book compiler)'
          : 'Lineage B (Interactive 2D SVG + Web/PWA)';
    const sizing = text.split(/\s+/).length >= 3 ? 'Full-Depth (OpenSpec delta)' : 'Fast-Lane (skip_specs: true)';
    const tea = is3d || isAi ? 'P1 high' : isTv ? 'P1 high (D-pad nav)' : 'P2 medium';
    const skills = ['primer-spec', 'primer-architect'];
    if (is3d) skills.push('primer-sim-3d');
    if (isBook) skills.push('primer-diagrams', 'primer-copy-ste');
    if (isAi) skills.push('primer-local-ai', 'primer-zero-cost');
    if (isTv) skills.push('primer-platforms', 'primer-taste');
    skills.push('primer-play', 'primer-verify');

    const grill = is3d
      ? '1 question only if low-power fallback preference is unclear.'
      : isAi
        ? '1 question: local Ollama only, or add BYOK edge proxy?'
        : isTv
          ? '1 question: Android TV / webOS / Tizen, or Apple TV (tvOS)?'
          : 'No interview needed — context is sufficient to scaffold.';

    return { text, lineage, sizing, tea, grill, skills };
  };

  const renderRoute = (raw) => {
    const out = routePrompt(raw);
    if (rLineage) rLineage.textContent = out.lineage;
    if (rSizing) rSizing.textContent = out.sizing;
    if (rTea) rTea.textContent = out.tea;
    if (rGrill) rGrill.textContent = out.grill;
    if (rSkills) {
      rSkills.replaceChildren(
        ...out.skills.map((name) => {
          const span = document.createElement('span');
          span.className = 'skill-chip';
          span.textContent = name;
          return span;
        })
      );
    }
    if (rCmd) {
      const safe = out.text.replace(/"/g, "'");
      rCmd.textContent = `primer plan "${safe}" --dir ./my-primer`;
    }
    presetBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.preset === raw.trim()));
    });
  };

  if (routerInput) {
    routerInput.addEventListener('input', () => renderRoute(routerInput.value));
    renderRoute(routerInput.value);
  }
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (routerInput) routerInput.value = btn.dataset.preset || '';
      renderRoute(btn.dataset.preset || '');
      announce(`Loaded brief: ${btn.textContent.trim()}`);
    });
  });

  /* 7. Copy buttons */
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (!el) return;
      const value = el.textContent.trim();
      const orig = btn.textContent;
      const done = () => {
        btn.textContent = 'Copied';
        announce('Command copied to clipboard');
        window.setTimeout(() => { btn.textContent = orig; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(done);
      } else {
        done();
      }
    });
  });

  /* 8. Exclusive <details name> fallback */
  if (!('name' in HTMLDetailsElement.prototype)) {
    document.querySelectorAll('details[name="primer-faq"]').forEach((d) => {
      d.addEventListener('toggle', () => {
        if (d.open) {
          document.querySelectorAll('details[name="primer-faq"]').forEach((other) => {
            if (other !== d) other.open = false;
          });
        }
      });
    });
  }

  /* 9. Staggered reveal on scroll (once) */
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  if (reveals.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveals.forEach((el, idx) => {
      el.style.setProperty('--d', `${Math.min(idx % 3, 2) * 70}ms`);
    });
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }
})();
