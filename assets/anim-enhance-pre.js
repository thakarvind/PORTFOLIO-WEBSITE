/* EXPERIMENT (animated copy): runs BEFORE the minified site.js.
   site.js binds .magnetic with a direct mousemove handler that reads
   getBoundingClientRect() on every move -- including its own transform,
   which feeds back as jitter. Strip the hook class here so site.js
   skips those elements; anim-enhance.js rebinds a smoothed version.
   .magnetic has no CSS rules in this site, so stripping is invisible.
   Reduced-motion / coarse pointers: leave .magnetic for site.js. */
(function () {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!matchMedia('(pointer: fine)').matches) return;
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.classList.remove('magnetic');
      el.dataset.mag = '1';
    });
  } catch (e) { /* decorative — never block the page */ }
})();
