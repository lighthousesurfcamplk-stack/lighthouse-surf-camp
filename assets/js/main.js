/* Light House Surf Camp: behaviour shared by every page
   ---------------------------------------------------------------------
   Everything here is an improvement on a page that already works without
   it: menus are links, questions are <details>, the gallery opens the
   photograph itself, and all text is in the HTML for Google. */
(function () {
  'use strict';
  var html = document.documentElement, body = document.body;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = matchMedia('(max-width: 760px)');

  /* ---------- Header ---------- */
  var nav = $('.nav');
  if (nav) {
    var paint = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
    paint(); window.addEventListener('scroll', paint, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      html.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    }).observe(nav, { box: 'border-box' });
  }

  /* ---------- Phone menu ---------- */
  var burger = $('.burger'), links = $('.nav-links');
  function drawer(on) {
    body.classList.toggle('nav-open', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', burger.getAttribute(on ? 'data-close' : 'data-open'));
    if (on) { var f = $('a', links); if (f) f.focus({ preventScroll: true }); }
  }
  if (burger && links) {
    burger.addEventListener('click', function () { drawer(!body.classList.contains('nav-open')); });
    $('.nav-scrim').addEventListener('click', function () { drawer(false); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) drawer(false); });
    matchMedia('(min-width: 1181px)').addEventListener('change', function () { drawer(false); });
    document.addEventListener('keydown', function (e) {
      if (!body.classList.contains('nav-open')) return;
      if (e.key === 'Escape') { drawer(false); burger.focus(); }
      if (e.key === 'Tab') {                      /* keep focus in the menu */
        var all = $$('a, button', links).filter(function (x) { return x.offsetParent; }).concat(burger);
        var i = all.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); all[all.length - 1].focus(); }
        else if (!e.shiftKey && i === all.length - 1) { e.preventDefault(); all[0].focus(); }
      }
    });
  }

  /* ---------- Language menu ---------- */
  $$('[data-lang]').forEach(function (box) {
    var b = $('.lang-toggle', box);
    var set = function (on) { box.classList.toggle('open', on); b.setAttribute('aria-expanded', on); };
    b.addEventListener('click', function () { set(!box.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) set(false); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); b.focus(); } });
  });

  /* Remember the chosen language. SEO: nobody is ever redirected, so every
     address keeps showing Google exactly the language it promises. Only the
     links on English pages are pointed at the guest's own language. */
  (function () {
    var KEY = 'lhsc:lang';
    var dirs = (html.getAttribute('data-i18n-dirs') || '').split(' ');
    var pages = (html.getAttribute('data-i18n-pages') || '').split(' ');
    var here = html.getAttribute('data-lang-dir') || '';
    var store = {
      get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
      set: function (v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} }
    };
    $$('.lang-menu a[hreflang]').forEach(function (a) {
      a.addEventListener('click', function () {
        var dir = a.getAttribute('href').split('/').filter(function (x) { return dirs.indexOf(x) > -1; })[0];
        store.set(a.getAttribute('hreflang') === 'en' ? '' : dir);
      });
    });
    if (here) { store.set(here); return; }
    var want = store.get();
    if (!want || dirs.indexOf(want) < 0) return;
    $$('a[href]').forEach(function (a) {
      if (a.closest('.lang')) return;
      var m = /^([\w-]+)\.html([?#].*)?$/.exec(a.getAttribute('href'));
      if (m && pages.indexOf(m[1]) > -1) a.setAttribute('href', want + '/' + a.getAttribute('href'));
    });
  })();

  /* ---------- Opening banner: photographs, or film where there is one ---------- */
  (function () {
    var hero = $('.hero'), media = $('.hero-media'); if (!media) return;
    var slides = $$('.slide', media), film = $('.hero-video', media), pause = $('.hero-pause');
    var saver = navigator.connection && navigator.connection.saveData;
    if (calm || saver) return;
    var src = film && film.getAttribute(phone.matches ? 'data-phone' : 'data-wide');
    var stopped = false, start, stop;

    if (src) {
      /* iPhones may refuse the first play() (Low Power Mode always does) or
         pause the film later (another app, a call, the tab in the background).
         Neither is final: `want` remembers that the film should be running, and
         every touch, scroll or return to the page tries again. Until it runs,
         its first frame stays on show with a play button. */
      var want = false, held = function (on) {
        if (!pause || stopped) return;
        pause.hidden = false; pause.classList.toggle('stopped', on);
        pause.setAttribute('aria-label', pause.getAttribute(on ? 'data-play' : 'data-pause'));
      };
      start = function () {
        want = true;
        var p = film.play();
        /* AbortError only means our own pause() came first: not a refusal */
        if (p) p.catch(function (e) { if (want && e.name === 'NotAllowedError') held(true); });
      };
      stop = function () { want = false; film.pause(); };
      var again = function (e) {
        if (!want || !film.paused || document.hidden) return;
        if (e && e.target && e.target.closest && e.target.closest('.hero-pause')) return;  /* its own click does it */
        start();
      };
      ['touchend', 'click', 'keydown'].forEach(function (t) { document.addEventListener(t, again, { passive: true }); });
      var last = 0;
      window.addEventListener('scroll', function () { var n = Date.now(); if (n - last > 500) { last = n; again(); } }, { passive: true });
      document.addEventListener('visibilitychange', function () { again(); });
      window.addEventListener('pageshow', function () { again(); });
      film.addEventListener('pause', function () { setTimeout(again, 400); });
      film.addEventListener('playing', function () { film.classList.add('on'); held(false); });
      film.addEventListener('error', function () { want = false; film.classList.remove('on'); if (pause) pause.hidden = true; });
      /* Safari reads these as properties, not only as attributes */
      film.muted = film.defaultMuted = true; film.playsInline = true;
      if (phone.matches && film.getAttribute('data-poster')) film.poster = film.getAttribute('data-poster');
      film.src = src;
    } else if (slides.length > 1) {
      var at = 0, timer;
      var fill = function (pic) {                   /* fetched just in time */
        $$('[data-src],[data-srcset]', pic.parentNode.tagName === 'PICTURE' ? pic.parentNode : pic).concat(pic).forEach(function (n) {
          ['srcset', 'src'].forEach(function (k) { var v = n.getAttribute('data-' + k); if (v) { n.removeAttribute('data-' + k); n.setAttribute(k, v); } });
        });
      };
      var step = function () {
        var next = slides[(at + 1) % slides.length], img = next.tagName === 'IMG' ? next : $('img', next);
        img.loading = 'eager'; fill(img);
        (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () {
          if (stopped) return;
          slides[at].classList.remove('on'); at = (at + 1) % slides.length; next.classList.add('on');
        });
      };
      start = function () { clearInterval(timer); timer = setInterval(step, 6500); };
      stop = function () { clearInterval(timer); };
      if (pause) pause.hidden = false;
    } else return;

    if (pause) pause.addEventListener('click', function () {
      /* Showing "play" because the phone held the film back, not the guest */
      if (!stopped && pause.classList.contains('stopped')) { start(); return; }
      stopped = !stopped; pause.classList.toggle('stopped', stopped);
      html.classList.toggle('still', stopped);      /* the logo rests too */
      document.dispatchEvent(new Event('lhsc:still'));
      pause.setAttribute('aria-label', pause.getAttribute(stopped ? 'data-play' : 'data-pause'));
      if (stopped) stop(); else start();
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      if (e[0].isIntersecting && !stopped) start(); else stop();
    }).observe(hero); else start();
  })();

  /* ---------- Finished 3D logo in the banner, if there is one ----------
     The painted logo is already on the page (tools/build/logo.js). A film
     or Spline scene is fetched only once everything else has loaded, and
     replaces it only when it is truly showing; any failure leaves the painting. */
  (function () {
    var box = $('[data-motion]'); if (!box || calm || (navigator.connection && navigator.connection.saveData)) return;
    var file = box.getAttribute('data-file') || '', scene = box.getAttribute('data-spline'), round = false;
    /* Safari, and every browser on an iPhone, plays .webm without its
       transparency: a black square. It gets its own copy or the drawing. */
    if (/Apple/.test(navigator.vendor) && !/\.mp4$/i.test(file)) file = box.getAttribute('data-apple') || '';
    else if (/Apple/.test(navigator.vendor) && box.getAttribute('data-apple')) file = box.getAttribute('data-apple');
    else round = /\.mp4$/i.test(file);              /* a plain MP4 has a background */
    var any = box.hasAttribute('data-file') || box.hasAttribute('data-apple');
    if (any ? !file : !scene || phone.matches) return;

    function load() {
      if (!any) {
        var f = document.createElement('iframe');
        f.title = ''; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
        f.onload = function () { setTimeout(function () { box.classList.add('on', 'film-3d'); }, 1200); };
        /* A frame cannot say that it failed, so ask first: a mistyped or
           deleted scene answers 403 and the drawing stays. */
        fetch(scene, { method: 'HEAD' }).then(function (r) { return r.ok; }, function () { return navigator.onLine; })
          .then(function (ok) { if (ok) { f.src = scene; box.appendChild(f); } });
        return;
      }
      var v = document.createElement('video'), seen = true;
      v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      v.addEventListener('playing', function () { box.classList.toggle('round', round); box.classList.add('on'); }, { once: true });
      v.addEventListener('error', function () { box.classList.remove('on'); v.remove(); });
      var set = function () {
        if (!seen || html.classList.contains('still')) v.pause();
        else { var p = v.play(); if (p) p.catch(function () {}); }
      };
      box.appendChild(v); v.src = file; set();
      document.addEventListener('lhsc:still', set);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; set(); }).observe(box);
    }
    var soon = function () { if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 3000 }); else setTimeout(load, 600); };
    if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
  })();

  /* ---------- The painted logo rests while it is out of sight ---------- */
  if (!calm && 'IntersectionObserver' in window) {
    var away = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('rest', !e.isIntersecting); }); });
    $$('.lg-art').forEach(function (n) { away.observe(n); });
  }

  /* ---------- Photographs settle as they arrive ---------- */
  if (!calm && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    $$('.reveal').forEach(function (n) { if (n.getBoundingClientRect().top > innerHeight) { n.classList.add('wait'); seen.observe(n); } });
  }

  /* ---------- Booking bar on phones: after the banner, until the last one ---------- */
  var bar = $('[data-mobile-cta]');
  if (bar && 'IntersectionObserver' in window) {
    var hide = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) hide.add(e.target); else hide.delete(e.target); });
      bar.classList.toggle('on', !hide.size);
    });
    $$('.hero, .cta, .foot').forEach(function (n) { io.observe(n); });
  }

  /* ---------- Side rail ----------
     Two jobs: open and close the social icons, and step aside whenever the
     rail would lie on a headline, a button, a form or a row of cards that
     runs to the edge of the screen. For headlines the lines
     of text are measured, not the box, which is always full width. */
  var side = $('[data-side]');
  if (side) {
    var more1 = $('.side-more', side);
    var fold = function (on) {
      side.classList.toggle('open', on); more1.setAttribute('aria-expanded', on);
      more1.setAttribute('aria-label', more1.getAttribute(on ? 'data-close' : 'data-open'));
    };
    if (more1) {
      more1.addEventListener('click', function () { fold(!side.classList.contains('open')); });
      /* pointerdown, not click: iPhone Safari sends no click for a tap on plain
         page. Taps on the rail itself are left alone so its links still open. */
      document.addEventListener('pointerdown', function (e) { if (side.classList.contains('open') && !side.contains(e.target)) fold(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && side.classList.contains('open')) { fold(false); more1.focus(); } });
    }
    var words = $$('main h1, main h2, .hero-copy p'), blocks = $$('main .btn, main form, .form-card, .summary, .bk-bar, [data-rail]');
    var hits = function (r, s) { return r.width && r.bottom > s.top - 6 && r.top < s.bottom + 6 && r.right > s.left - 4 && r.left < s.right + 4; };
    var due, look = function () {
      due = 0; var s = side.getBoundingClientRect(), range = document.createRange();
      var covers = blocks.some(function (n) { return hits(n.getBoundingClientRect(), s); }) || words.some(function (n) {
        if (!hits(n.getBoundingClientRect(), s)) return false;
        range.selectNodeContents(n);
        return Array.prototype.some.call(range.getClientRects(), function (r) { return hits(r, s); });
      });
      if (covers && side.classList.contains('open')) fold(false);
      side.classList.toggle('away', covers); side.classList.add('ready');
    };
    var ask = function () { if (!due) due = requestAnimationFrame(look); };
    /* capture: also hears the swipe rows, whose scroll events do not bubble */
    document.addEventListener('scroll', ask, { passive: true, capture: true });
    window.addEventListener('resize', ask); window.addEventListener('load', ask); look();
  }

  /* ---------- One question open at a time (older browsers) ---------- */
  $$('.faq').forEach(function (f) {
    f.addEventListener('toggle', function (e) {
      if (e.target.open) $$('details[open]', f).forEach(function (d) { if (d !== e.target) d.open = false; });
    }, true);
  });

  /* ---------- Gallery ---------- */
  var grid = $('[data-gallery]');
  if (grid) {
    var more = $('[data-more]');
    if (more) { grid.classList.add('short'); more.addEventListener('click', function () { grid.classList.remove('short'); more.parentNode.remove(); }); }
    if (window.HTMLDialogElement) grid.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return; e.preventDefault(); light($$('a', grid), a);
    });
  }
  function light(all, first) {
    var i = all.indexOf(first), d = document.createElement('dialog');
    var chev = function (p) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>'; };
    d.className = 'light';
    d.innerHTML = '<img alt=""><p></p><button class="light-x" aria-label="Close">' + chev('M6 6l12 12M18 6 6 18') + '</button><button class="light-p" aria-label="Previous">' + chev('M15 5l-7 7 7 7') + '</button><button class="light-n" aria-label="Next">' + chev('m9 5 7 7-7 7') + '</button>';
    var pic = $('img', d), cap = $('p', d);
    var show = function (n) {
      i = (n + all.length) % all.length; var a = all[i];
      pic.src = a.href; pic.alt = $('img', a).alt; cap.textContent = pic.alt;
      new Image().src = all[(i + 1) % all.length].href;
    };
    $('.light-x', d).onclick = function () { d.close(); };
    $('.light-p', d).onclick = function () { show(i - 1); };
    $('.light-n', d).onclick = function () { show(i + 1); };
    d.onclick = function (e) { if (e.target === d) d.close(); };
    d.onkeydown = function (e) { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
    var x0; d.ontouchstart = function (e) { x0 = e.touches[0].clientX; };
    d.ontouchend = function (e) { var m = e.changedTouches[0].clientX - x0; if (Math.abs(m) > 50) show(i + (m < 0 ? 1 : -1)); };
    d.onclose = function () { d.remove(); all[i].focus({ preventScroll: true }); };
    body.appendChild(d); show(i); d.showModal();
  }

  /* ---------- Leave a review: opens WhatsApp or email, already written ---------- */
  var rf = $('#reviewForm');
  if (rf) {
    var wa = $('.foot a[href*="wa.me/"]'), mail = $('.foot a[href^="mailto:"]');
    var compose = function () {
      var f = new FormData(rf), box = $('#rvText'), field = box.closest('.field'), old = $('.field-err', field);
      if (old) old.remove(); field.classList.remove('has-err');
      if (!String(f.get('review')).trim()) {
        var p = document.createElement('p'); p.className = 'field-err'; p.textContent = rf.getAttribute('data-err');
        field.appendChild(p); field.classList.add('has-err'); box.focus(); return null;
      }
      var who = [f.get('name'), f.get('country')].filter(Boolean).join(', ');
      return 'Review for Light House Surf Camp\nRating: ' + f.get('rating') + '/5\n' + (who ? 'From: ' + who + '\n' : '') + '\n' + f.get('review');
    };
    rf.addEventListener('submit', function (e) {
      e.preventDefault(); var m = compose();
      if (m && wa) window.open(wa.href.split('?')[0] + '?text=' + encodeURIComponent(m), '_blank', 'noopener');
    });
    $('[data-mail]', rf).addEventListener('click', function () {
      var m = compose(); if (m && mail) location.href = mail.href + '?subject=' + encodeURIComponent('Guest review') + '&body=' + encodeURIComponent(m);
    });
  }
})();
