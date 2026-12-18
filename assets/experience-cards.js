/* Experience vertical-card accordion behaviour (reference-matched).
   - One card expanded at a time; widths cross-animate together.
   - Uniform card height: measured from the tallest card so switching never
     resizes the section.
   - Hover switching is intent-based: only a real pointer move over another
     card starts a short dwell timer, so the layout shift of an expanding card
     can never cascade into the next card under the cursor (the chain-reaction
     bug). Passing across cards does nothing; resting on one expands it.
   - Click/tap a collapsed card to expand it; clicking the open card opens the
     existing detail modal ([data-modal] handler in site.js).
   - Keyboard: Enter/Space on a focused collapsed card expands it. */
(function () {
  try {
    var list = document.querySelector('#experience .xp-list');
    if (!list) return;
    var rows = [].slice.call(list.querySelectorAll(':scope > .xp-row'));
    if (!rows.length) return;

    var canHover = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DWELL = 120;          /* ms a card must be under a resting cursor */
    var SCROLL_GRACE = 180;   /* ignore hover right after scrolling */

    function setOpen(row) {
      for (var i = 0; i < rows.length; i++) {
        var on = rows[i] === row;
        rows[i].classList.toggle('is-open', on);
        rows[i].setAttribute('aria-expanded', on ? 'true' : 'false');
      }
    }

    var initial = rows.filter(function (r) { return r.classList.contains('is-open'); })[0] || rows[0];
    setOpen(initial);

    /* ---- uniform height (measured on an offscreen clone: the live cards are
       never toggled, so a hover during a resize can't be reset) ---- */
    function equalize() {
      if (window.innerWidth <= 860) { list.style.height = ''; return; }
      var w = list.getBoundingClientRect().width;
      if (!w) return;
      var clone = list.cloneNode(true);
      clone.classList.add('xp-measuring');
      clone.style.cssText = 'position:absolute;left:-9999px;top:0;height:auto;width:' + w + 'px;pointer-events:none;visibility:hidden;';
      list.parentNode.appendChild(clone);
      var crows = [].slice.call(clone.children);
      var max = 0, openW = 0;
      crows.forEach(function (r, i) {
        crows.forEach(function (x, j) { x.classList.toggle('is-open', i === j); });
        var b = r.getBoundingClientRect();
        if (b.height > max) max = b.height;
        if (b.width > openW) openW = b.width;
      });
      if (clone.parentNode) clone.parentNode.removeChild(clone);
      if (max) list.style.height = Math.ceil(max) + 'px';
      /* fixed content width: the body text never re-wraps while a card's width
         animates (the card clips it instead) -> no per-frame text reflow */
      if (openW > 44) list.style.setProperty('--xp-body-w', Math.floor(openW - 44) + 'px');
    }

    var eqT = null;
    function queueEqualize(delay) {
      clearTimeout(eqT);
      eqT = setTimeout(equalize, delay || 60);
    }
    equalize();
    window.addEventListener('resize', function () { queueEqualize(150); }, { passive: true });
    window.addEventListener('load', function () { queueEqualize(300); });
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { queueEqualize(50); }); } catch (e) {}
    setTimeout(equalize, 1200);

    /* ---- hover intent (no chain reaction) ---- */
    var hoverT = null, hoverRow = null, lastScroll = 0;
    window.addEventListener('scroll', function () { lastScroll = performance.now(); clearHover(); }, { passive: true });

    function clearHover() { clearTimeout(hoverT); hoverT = null; hoverRow = null; }

    function armHover(row) {
      hoverRow = row;
      var since = performance.now() - lastScroll;
      var wait = DWELL;
      if (since < SCROLL_GRACE) wait = DWELL + (SCROLL_GRACE - since);
      hoverT = setTimeout(function fire() {
        if (hoverRow !== row) return;
        /* still scrolling? wait for it to settle instead of dropping the hover */
        if (document.documentElement.classList.contains('is-scrolling')) {
          hoverT = setTimeout(fire, 140);
          return;
        }
        hoverT = null;
        setOpen(row);
      }, wait);
    }

    list.addEventListener('pointermove', function (e) {
      if (!canHover || (e.pointerType && e.pointerType !== 'mouse')) return;
      var row = e.target && e.target.closest ? e.target.closest('#experience .xp-row') : null;
      if (!row || !list.contains(row) || row.classList.contains('is-open')) { clearHover(); return; }
      if (row === hoverRow && hoverT) return;
      clearHover();
      armHover(row);
    }, { passive: true });

    list.addEventListener('pointerleave', clearHover);
    window.addEventListener('wheel', clearHover, { passive: true });

    /* ---- click / tap / keyboard ---- */
    list.addEventListener('click', function (e) {
      var row = e.target && e.target.closest ? e.target.closest('#experience .xp-row') : null;
      if (!row || !list.contains(row)) return;
      if (!row.classList.contains('is-open')) {
        e.preventDefault();
        e.stopPropagation();
        clearHover();
        setOpen(row);
      }
      /* open card: fall through to site.js's [data-modal] handler */
    }, true);

    /* modal open/close keeps the accordion state stable */
    var modal = document.getElementById('pmodal');
    if (modal && window.MutationObserver) {
      new MutationObserver(function () { if (modal.classList.contains('open')) clearHover(); })
        .observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (e) { /* decorative — never block the page */ }
})();
