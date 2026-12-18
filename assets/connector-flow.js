/* Connector flow.
   Geometry
   - Each thread is stretched to bridge the two panels it sits between: top on
     the previous panel's bottom edge, bottom on the next panel's top edge.
     The document flow footprint is kept constant.
   Light
   - While scrolling: the bulb is SCRUBBED by the scroll position (connector
     progress through the viewport) - it always matches the scroll, both ways.
   - When scrolling stops: both connectors touching the panel that stopped in
     view glide their bulbs TOWARDS that panel (the one above travels down,
     the one below travels up) and the panel gets a soft glow. No cursor
     control.
   Reduced motion: disabled. Everything is transform/opacity + a static SVG. */
(function () {
  try {
    var links = [].slice.call(document.querySelectorAll('.gold-link'));
    if (!links.length) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function mk(cls) {
      var e = document.createElement('i');
      e.className = cls;
      e.setAttribute('aria-hidden', 'true');
      return e;
    }

    links.forEach(function (link) {
      var na = mk('gl-node gl-node-a'), nb = mk('gl-node gl-node-b'), bulb = mk('gl-bulb');
      link.appendChild(na);
      link.appendChild(nb);
      link.appendChild(bulb);
      link.__gl = { na: na, nb: nb, bulb: bulb, p: 0, target: 0, end: 0, endT: 0, soft: false };
      var svg = link.querySelector('svg');
      if (svg) svg.setAttribute('preserveAspectRatio', 'none');
    });

    function prevPanel(link) {
      var el = link.previousElementSibling;
      while (el) {
        if (el.matches && el.matches('section, header.hero')) return el;
        el = el.previousElementSibling;
      }
      return null;
    }
    function nextPanel(link) {
      var el = link.nextElementSibling;
      while (el) {
        if (el.matches && el.matches('section, header.hero')) return el;
        el = el.nextElementSibling;
      }
      return null;
    }
    function panelBox(el) {
      try { return el.querySelector(':scope > .wrap') || el; } catch (e) { return el; }
    }

    /* ---- geometry ---- */
    function layout(link) {
      var prev = prevPanel(link), next = nextPanel(link);
      if (!prev || !next) return;
      var pr = panelBox(prev).getBoundingClientRect();
      var nr = panelBox(next).getBoundingClientRect();
      var P = pr.bottom + window.scrollY, N = nr.top + window.scrollY;
      if (N - P < 30) return;

      var cs = getComputedStyle(link);
      var mTop = parseFloat(cs.marginTop) || 0, mBot = parseFloat(cs.marginBottom) || 0;
      var h0 = link.offsetHeight || 240;
      var flow = h0 + mTop + mBot;
      var naturalTop = link.getBoundingClientRect().top + window.scrollY;
      var layoutPos = naturalTop - mTop;

      var top = P + 1, bottom = N - 1;
      var H = Math.max(60, bottom - top);
      var mt = top - layoutPos;
      link.style.setProperty('height', H + 'px', 'important');
      link.style.setProperty('margin-top', mt + 'px', 'important');
      link.style.setProperty('margin-bottom', (flow - H - mt) + 'px', 'important');
    }
    function layoutAll() { links.forEach(layout); }
    layoutAll();
    window.addEventListener('resize', function () { setTimeout(layoutAll, 160); }, { passive: true });
    window.addEventListener('load', function () { setTimeout(layoutAll, 320); });
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(layoutAll, 60); }); } catch (e) {}
    setTimeout(layoutAll, 1200);
    setTimeout(layoutAll, 2600);

    if (reduce || !window.requestAnimationFrame) return;

    /* ---- effects ---- */
    function bubble(sec, where) {
      if (!sec) return;
      var b = document.createElement('span');
      b.className = 'sec-bubble ' + (where === 'top' ? 'at-top' : 'at-bottom');
      b.setAttribute('aria-hidden', 'true');
      sec.appendChild(b);
      requestAnimationFrame(function () { b.classList.add('go'); });
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 1700);
    }

    function cornerGlow(sec) {
      if (!sec) return;
      var wrap = panelBox(sec);
      var wr = wrap.getBoundingClientRect(), sr = sec.getBoundingClientRect();
      var g = document.createElement('span');
      g.className = 'panel-glow';
      g.setAttribute('aria-hidden', 'true');
      g.style.cssText = 'position:absolute;pointer-events:none;z-index:3;' +
        'left:' + (wr.left - sr.left) + 'px;top:' + (wr.top - sr.top) + 'px;' +
        'width:' + wr.width + 'px;height:' + wr.height + 'px;border-radius:14px;';
      sec.appendChild(g);
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 1700);
    }

    function ping(node) {
      node.classList.remove('ping');
      void node.offsetWidth;
      node.classList.add('ping');
      clearTimeout(node.__pt);
      node.__pt = setTimeout(function () { node.classList.remove('ping'); }, 1150);
    }

    function arrive(link, d, soft) {
      var g = link.__gl;
      if (!g) return;
      var now = performance.now();
      if (now - g.endT < 750) return;
      g.endT = now;
      ping(d > 0 ? g.nb : g.na);
      var sec = d > 0 ? nextPanel(link) : prevPanel(link);
      if (!soft) bubble(sec, d > 0 ? 'top' : 'bottom');
      cornerGlow(sec);
    }

    function inView(r) { return !(r.bottom < -140 || r.top > window.innerHeight + 140); }

    function scrollProgress(r) {
      var vh = window.innerHeight || 1;
      return Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
    }

    /* ---- shared loop ---- */
    var rafId = 0;
    function kick() { if (!rafId) rafId = requestAnimationFrame(loop); }

    function loop() {
      rafId = 0;
      var busy = false;
      for (var i = 0; i < links.length; i++) {
        var link = links[i], g = link.__gl;
        if (!g) continue;
        var r = link.getBoundingClientRect();
        if (!inView(r)) continue;

        var dp = g.target - g.p;
        if (Math.abs(dp) > .0015) {
          g.p += dp * (g.soft ? .14 : .3);
          busy = true;
        } else {
          g.p = g.target;
        }

        g.bulb.style.transform = 'translateY(' + (8 + g.p * (r.height - 16)).toFixed(1) + 'px) scale(1)';
        g.bulb.style.opacity = '1';

        if (g.p > .985) { if (g.end !== 1) { g.end = 1; arrive(link, 1, g.soft); } }
        else if (g.p < .015) { if (g.end !== -1) { g.end = -1; arrive(link, -1, g.soft); } }
        else if (g.p > .06 && g.p < .94) { g.end = 0; }
      }
      if (busy) kick();
    }

    /* initial state: bulb where the scroll position puts it */
    links.forEach(function (link) {
      var r = link.getBoundingClientRect();
      if (!inView(r)) return;
      var g = link.__gl;
      g.p = g.target = scrollProgress(r);
      g.bulb.style.transform = 'translateY(' + (8 + g.p * (r.height - 16)).toFixed(1) + 'px) scale(1)';
      g.bulb.style.opacity = '1';
    });

    /* ---- scroll: scrub the bulb, then attach on rest ---- */
    var restT = null;

    function attachOnRest() {
      /* the panel that stopped in view: the one with the largest visible area */
      var panels = [].slice.call(document.querySelectorAll('header.hero, section'));
      var best = null, bestVis = 0;
      panels.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var vis = Math.max(0, Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top));
        if (vis > bestVis) { bestVis = vis; best = el; }
      });
      if (!best || bestVis < 80) return;

      links.forEach(function (link) {
        var g = link.__gl;
        if (!g) return;
        var r = link.getBoundingClientRect();
        if (!inView(r)) return;
        if (nextPanel(link) === best) { g.soft = true; g.target = 1; }
        else if (prevPanel(link) === best) { g.soft = true; g.target = 0; }
      });
      kick();
    }

    window.addEventListener('scroll', function () {
      for (var i = 0; i < links.length; i++) {
        var link = links[i], g = link.__gl;
        if (!g) continue;
        var r = link.getBoundingClientRect();
        if (!inView(r)) continue;
        g.soft = false;
        g.target = scrollProgress(r);
      }
      kick();
      clearTimeout(restT);
      restT = setTimeout(attachOnRest, 200);
    }, { passive: true });
  } catch (e) { /* decorative - never block the page */ }
})();
