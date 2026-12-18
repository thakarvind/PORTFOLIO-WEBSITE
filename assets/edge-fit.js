/* Right-edge section labels (.edge-word): keep the DEFAULT size for every word.
   Long words (CERTIFICATIONS, ACHIEVEMENTS) are taller than their sections, so
   instead of shrinking the type we give each section enough min-height to hold
   its own word (the word is centred on the section). Every edge word then stays
   the same size as PROJECTS / ABOUT / EXPERIENCE, with no word ever overlapping
   a neighbouring section's word.

   The section's natural height is always re-measured (min-height cleared first),
   so repeated runs are stable: no grow/shrink oscillation.
   Re-runs on load, resize, font load and section resize. */
(function () {
  try {
    var FILL = 0.9;          /* the word occupies at most 90% of the section height */
    var secs = [].slice.call(document.querySelectorAll('section.blk'));

    function fit() {
      for (var i = 0; i < secs.length; i++) {
        var s = secs[i];
        var w = s.querySelector(':scope > .edge-word');
        if (!w) continue;

        /* always measure at the default size */
        w.style.fontSize = '';
        w.style.visibility = '';
        s.style.minHeight = '';

        if (getComputedStyle(w).display === 'none') continue;   /* hidden below 1100px */

        var wh = w.getBoundingClientRect().height;
        if (!wh) continue;

        var need = Math.ceil(wh / FILL) + 2;
        if (s.clientHeight + 1 < need) s.style.minHeight = need + 'px';
      }
    }

    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fit(); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
    else schedule();

    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('load', schedule);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule); } catch (e) {}
    if ('ResizeObserver' in window && secs.length) {
      var ro = new ResizeObserver(schedule);
      for (var k = 0; k < secs.length; k++) ro.observe(secs[k]);
    }
    setTimeout(schedule, 900);
    setTimeout(schedule, 2400);
  } catch (e) { /* decorative — never block the page */ }
})();
