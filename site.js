// Shared behaviour: reveals, display-type fitting, nav, rails, counters, tweaks.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf;

  /* ---- staggered scroll reveals ---- */
  function stagger() {
    document.querySelectorAll('.stagger').forEach(function (parent) {
      var kids = parent.children, i = 0;
      for (var k = 0; k < kids.length; k++) {
        if (kids[k].hasAttribute('aria-hidden')) continue;
        kids[k].style.setProperty('--d', (i * 70) + 'ms');
        i++;
      }
    });
  }
  function reveal() {
    var els = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
        if (en.target.matches('[aria-label="Results"]')) countUp(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---- count up the results band ---- */
  function countUp(scope) {
    scope.querySelectorAll('.stat-num').forEach(function (el) {
      var raw = el.textContent.trim();
      var m = raw.match(/^([\d.]+)(K|M)?(\+)?$/);
      if (!m) return;
      var target = parseFloat(m[1]), unit = m[2] || '', plus = m[3] || '';
      var dec = (m[1].split('.')[1] || '').length;
      var t0 = performance.now(), dur = 1100;
      el.style.fontVariantNumeric = 'tabular-nums';
      (function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * e).toFixed(dec) + unit + (p === 1 ? plus : '');
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  /* ---- fit the display names edge-to-edge ---- */
  function fitAll() {
    document.querySelectorAll('.hero-name, .outro-mark').forEach(function (el) {
      var span = el.querySelector('.fit-inner');
      if (!span) { span = document.createElement('span'); span.className = 'fit-inner'; while (el.firstChild) span.appendChild(el.firstChild); el.appendChild(span); }
      el.style.fontSize = '10px';
      var p = el.parentElement;
      if (!p) return;
      var cs = getComputedStyle(p);
      var box = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!(box > 0)) return;
      el.style.fontSize = '100px';
      var w = span.getBoundingClientRect().width;
      if (!w) return;
      el.style.fontSize = Math.max(28, 100 * box / w) + 'px';
    });
  }
  window.fitDisplay = fitAll;
  function scheduleFit() { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitAll); }

  /* ---- mobile nav drawer, built from the existing links ---- */
  function buildNav() {
    var nav = document.querySelector('.nav');
    var links = nav && nav.querySelector('.nav-links');
    if (!nav || !links || nav.querySelector('.nav-toggle')) return;

    var btn = document.createElement('button');
    btn.className = 'nav-toggle btn btn-icon';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="bars" aria-hidden="true"><i></i><i></i></span>';
    nav.appendChild(btn);

    var drawer = document.createElement('div');
    drawer.className = 'nav-drawer';
    drawer.hidden = true;
    var inner = document.createElement('div');
    inner.className = 'nav-drawer-inner';
    links.querySelectorAll('a').forEach(function (a) {
      var c = a.cloneNode(true);
      inner.appendChild(c);
    });
    var cta = nav.querySelector('.btn-primary');
    if (cta) { var cc = cta.cloneNode(true); cc.classList.add('btn-block'); inner.appendChild(cc); }
    drawer.appendChild(inner);
    nav.insertAdjacentElement('afterend', drawer);

    function setOpen(open) {
      document.documentElement.style.setProperty('--nav-h', nav.getBoundingClientRect().height + 'px');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      btn.classList.toggle('is-open', open);
      if (open) { drawer.hidden = false; requestAnimationFrame(function () { drawer.classList.add('in'); }); }
      else {
        drawer.classList.remove('in');
        setTimeout(function () { if (!drawer.classList.contains('in')) drawer.hidden = true; }, reduce ? 0 : 260);
      }
    }
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    matchMedia('(min-width: 821px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  /* ---- nav condense + scroll progress + active section ---- */
  function navBehaviour() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var bar = document.createElement('div');
    bar.className = 'nav-progress';
    bar.innerHTML = '<i></i>';
    nav.appendChild(bar);
    var fill = bar.firstElementChild;
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = scrollY;
        nav.classList.toggle('is-condensed', y > 24);
        var max = document.documentElement.scrollHeight - innerHeight;
        fill.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
        document.body.classList.toggle('show-top', y > innerHeight * 1.4);
        ticking = false;
      });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var targets = [];
    nav.querySelectorAll('.nav-links a[href^="#"], .nav-links a[href*="#"]').forEach(function (a) {
      var hash = a.getAttribute('href').split('#')[1];
      var el = hash && document.getElementById(hash);
      if (el) targets.push([el, a]);
    });
    if (targets.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var pair = targets.find(function (p) { return p[0] === en.target; });
          if (pair) pair[1].classList.toggle('is-active', en.isIntersecting);
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      targets.forEach(function (p) { io.observe(p[0]); });
    }
  }

  /* ---- back to top ---- */
  function backToTop() {
    if (document.querySelector('.to-top')) return;
    var b = document.createElement('button');
    b.className = 'to-top';
    b.type = 'button';
    b.setAttribute('aria-label', 'Back to top');
    b.innerHTML = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.7 141.7a8 8 0 0 1-11.4 0L136 83.3V216a8 8 0 0 1-16 0V83.3l-58.3 58.4a8.1 8.1 0 0 1-11.4-11.4l72-72a8.1 8.1 0 0 1 11.4 0l72 72a8.1 8.1 0 0 1 0 11.4Z"/></svg>';
    b.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    document.body.appendChild(b);
  }

  function clientLogos() {
    document.querySelectorAll('.client-logo').forEach(function (img) {
      var fallback = img.nextElementSibling;
      function showLogo() {
        img.classList.remove('is-pending');
        if (fallback) fallback.hidden = true;
      }
      function showFallback() {
        img.hidden = true;
        if (fallback) fallback.hidden = false;
      }
      img.addEventListener('load', showLogo);
      img.addEventListener('error', showFallback);
      if (img.complete) {
        if (img.naturalWidth) showLogo();
        else showFallback();
      }
    });
  }

  function copyEmail() {
    document.querySelectorAll('[data-copy-email]').forEach(function (button) {
      button.addEventListener('click', function () {
        var status = button.parentElement.querySelector('.copy-status');
        var email = button.getAttribute('data-copy-email');
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          status.textContent = 'Copy is unavailable here; please copy the email manually.';
          return;
        }
        navigator.clipboard.writeText(email).then(function () {
          status.textContent = 'Copied';
        }, function () {
          status.textContent = 'Could not copy. Please copy the email manually.';
        });
      });
    });
  }

  /* ---- video rail: arrows, edge fades, drag ---- */
  function rails() {
    document.querySelectorAll('.video-rail').forEach(function (rail) {
      if (rail.parentElement.classList.contains('rail-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'rail-wrap';
      rail.parentNode.insertBefore(wrap, rail);
      wrap.appendChild(rail);
      ['prev', 'next'].forEach(function (dir) {
        var b = document.createElement('button');
        b.className = 'rail-btn rail-' + dir;
        b.type = 'button';
        b.setAttribute('aria-label', dir === 'prev' ? 'Scroll left' : 'Scroll right');
        b.innerHTML = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="' + (dir === 'prev' ? 'M165.7 202.3a8.1 8.1 0 0 1-11.4 0l-72-72a8.1 8.1 0 0 1 0-11.4l72-72a8.1 8.1 0 0 1 11.4 11.4L99.3 124.6l66.4 66.3a8.1 8.1 0 0 1 0 11.4Z' : 'M181.7 133.7l-72 72a8.1 8.1 0 0 1-11.4-11.4l66.4-66.3-66.4-66.3a8.1 8.1 0 0 1 11.4-11.4l72 72a8.1 8.1 0 0 1 0 11.4Z') + '"/></svg>';
        b.addEventListener('click', function () {
          rail.scrollBy({ left: (dir === 'prev' ? -1 : 1) * Math.max(240, rail.clientWidth * 0.7), behavior: reduce ? 'auto' : 'smooth' });
        });
        wrap.appendChild(b);
      });
      function edges() {
        var max = rail.scrollWidth - rail.clientWidth - 1;
        wrap.classList.toggle('at-start', rail.scrollLeft <= 1);
        wrap.classList.toggle('at-end', rail.scrollLeft >= max);
        wrap.classList.toggle('no-scroll', max <= 1);
      }
      rail.addEventListener('scroll', edges, { passive: true });
      addEventListener('resize', edges);
      edges();
      setTimeout(edges, 400);
    });
  }

  /* ---- gentle hero parallax ---- */
  function parallax() {
    if (reduce) return;
    var photo = document.querySelector('.hero-photo');
    var ghost = document.querySelector('.hero-ghost');
    if (!photo && !ghost) return;
    if (innerWidth < 900) return;
    var ticking = false;
    addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(scrollY, innerHeight);
        if (photo) photo.style.setProperty('--py', (y * -0.05).toFixed(1) + 'px');
        if (ghost) ghost.style.setProperty('--gy', (y * 0.1).toFixed(1) + 'px');
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---- pointer-follow sheen on cards ---- */
  function sheen() {
    if (reduce) return;
    document.querySelectorAll('.case, .quote-card, .float-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  function init() {
    document.documentElement.classList.add('js');
    stagger();
    buildNav();
    navBehaviour();
    backToTop();
    rails();
    parallax();
    sheen();
    clientLogos();
    copyEmail();
    reveal();
    scheduleFit();
    requestAnimationFrame(function () { document.body.classList.add('loaded'); });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
  document.addEventListener('DOMContentLoaded', function () {
    const hv = document.getElementById('gb-hero-video');
    if (hv) {
      hv.muted = true;
      if (hv.readyState < 3) {
        hv.addEventListener('canplay', function () {
          if (hv.paused) hv.play().catch(() => {});
        }, { once: true });
      }
      hv.play().catch(() => {});
    }
  }, { once: true });
  addEventListener('resize', scheduleFit);
  addEventListener('load', scheduleFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);

})();
