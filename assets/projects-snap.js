/* Projects panel snap: after wheel / touch scrolling settles with the projects
   section dominating the viewport, ease it so the section starts just below the
   top edge (same feel as the welcome snap). New input cancels at once. */
(function () {
  try {
    var sec = document.getElementById('work');
    if (!sec) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null, raf = null, lock = false;

    function settle() {
      if (lock || document.hidden) return;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight || 1;
      var vis = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
      var frac = vis / Math.max(1, Math.min(r.height, vh));
      var mid = (r.top + r.bottom) / 2, off = Math.abs(mid - vh / 2);
      if (frac < 0.45 || off > vh * 0.42) return;      /* projects not the main view */
      /* center the panel in the viewport (both axes of the panel stay in view
         as evenly as possible) instead of pinning it to the top edge */
      var want = Math.max(0, r.top + window.scrollY - (vh - r.height) / 2);
      var diff = want - window.scrollY;
      if (Math.abs(diff) < 2 || Math.abs(diff) > vh * 0.65) return;
      if (reduce) { window.scrollTo(0, want); return; }
      lock = true;
      var start = window.scrollY, t0 = performance.now();
      var dur = Math.min(620, 260 + Math.abs(diff) * 0.7);
      function step(now) {
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        window.scrollTo(0, start + diff * e);
        if (p < 1) { raf = requestAnimationFrame(step); }
        else { raf = null; lock = false; }
      }
      raf = requestAnimationFrame(step);
    }

    window.addEventListener('scroll', function () {
      if (lock) return;
      clearTimeout(timer);
      timer = setTimeout(settle, 170);
    }, { passive: true });
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        lock = false;
      }, { passive: true });
    });
  } catch (e) { /* decorative - never block the page */ }
})();
