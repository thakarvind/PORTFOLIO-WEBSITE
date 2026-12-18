/* EXPERIMENT (animated copy): additive animation layer.
   - Scroll progress hairline (transform-only, rAF-gated)
   - Smoothed magnetic hover (replaces site.js .magnetic handler; see pre script)
   - Anime.js entrances: hero reference cards + social dock, staggered card reveals
   All loops are on-demand / IntersectionObserver-gated and use
   delta-time-normalized lerping. Prefers-reduced-motion disables everything.
   No-JS / library-load failure leaves the page exactly as the original. */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer: fine)').matches;

if (!REDUCED) {
  /* ---- scroll progress hairline ---- */
  try {
    const bar = document.createElement('div');
    bar.id = 'animProgress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    update();
  } catch (e) { /* decorative */ }

  /* ---- smoothed magnetic hover ---- */
  if (FINE) {
    document.querySelectorAll('[data-mag]').forEach((el) => {
      let tx = 0, ty = 0, cx = 0, cy = 0, rect = null, raf = 0, last = 0, active = false;
      const loop = (now) => {
        const DS = Math.min((now - (last || now)) / 16.667, 3) || 1;
        last = now;
        const k = 1 - Math.pow(0.78, DS);
        cx += (tx - cx) * k;
        cy += (ty - cy) * k;
        if (!active && Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05) {
          el.style.transform = '';
          el.style.willChange = '';
          raf = 0;
          return;
        }
        el.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
        raf = requestAnimationFrame(loop);
      };
      const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
      const move = (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        tx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        ty = (e.clientY - (rect.top + rect.height / 2)) * 0.25;
        wake();
      };
      el.addEventListener('pointerenter', (e) => { active = true; el.style.willChange = 'transform'; rect = el.getBoundingClientRect(); move(e); });
      el.addEventListener('pointermove', move, { passive: true });
      el.addEventListener('pointerleave', () => { active = false; tx = 0; ty = 0; rect = null; wake(); });
    });
  }

  /* ---- Anime.js entrances (loaded lazily; failure = no-op) ---- */
  (async () => {
    let lib;
    try { lib = await import('./vendor/anime.esm.min.js'); } catch (e) { return; }
    const { animate, stagger, cubicBezier } = lib;
    const EASE = cubicBezier(0.16, 1, 0.3, 1);
    const clear = (el) => { el.style.transform = ''; el.style.opacity = ''; };

    /* hero extras: reference cards + social dock (no CSS entrance today) */
    let heroDone = false;
    const heroExtras = () => {
      if (heroDone) return; heroDone = true;
      const cards = document.querySelectorAll('.hero-reference-cards > div');
      if (cards.length) {
        animate(cards, {
          opacity: [0, 1], y: [18, 0], duration: 900, ease: EASE,
          delay: stagger(140, { start: 200 }),
          onComplete: () => cards.forEach(clear),
        });
      }
      const dock = document.querySelector('.hero-social-dock');
      if (dock) {
        animate(dock, {
          opacity: [0, 1], x: [-16, 0], duration: 800, ease: EASE, delay: 350,
          onComplete: () => clear(dock),
        });
      }
    };
    if (document.body.classList.contains('ready')) heroExtras();
    else {
      const mo = new MutationObserver(() => {
        if (document.body.classList.contains('ready')) { mo.disconnect(); heroExtras(); }
      });
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      setTimeout(heroExtras, 2200); /* loader-watchdog fallback */
    }

    /* staggered reveals for card grids that have no .reveal handling */
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        const batch = entries.filter((en) => en.isIntersecting).map((en) => en.target);
        batch.forEach((el) => io.unobserve(el));
        if (!batch.length) return;
        animate(batch, {
          opacity: [0, 1], y: [26, 0], duration: 850, ease: EASE,
          delay: stagger(70),
          onComplete: () => batch.forEach(clear),
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
      document.querySelectorAll('.a-box, .m-box').forEach((el) => io.observe(el));
    }
  })();
}

/* bugfix 2026-12-15: keyboard access + modal logo alt */
try{document.querySelectorAll('[data-modal][tabindex="0"]').forEach(function(el){el.addEventListener('keydown',function(e){if(e.target!==el)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});});var lg=document.getElementById('pmLogo'),tt=document.getElementById('pmTitle');if(lg&&tt){new MutationObserver(function(){lg.alt=tt.textContent||'';}).observe(lg,{attributes:true,attributeFilter:['src']});}}catch(e){}
