/* Light House Surf Camp — booking engine
   ==================================================================
   Replaces the inline <script> that used to live in book.html.

   The old flow kept one module-level `sel` variable holding "the
   currently highlighted option", and Add-to-Cart read it. Switching
   between "Our Packages" and "Build Your Own" hid the highlighted
   element but left `sel` pointing at it, so a guest who picked the
   $590 camp, changed their mind, switched tabs and pressed Add got
   $590 in the cart with nothing visibly selected. That is the class
   of bug this rewrite removes rather than patches: there is no
   ambient selection any more. Every card owns its own quantity, and
   pressing + on a card is the only way anything enters the cart.

   Also fixed here:
     · quantities were `+value` — "2.5" bought two and a half lessons
     · contact validation was presence-only — "abc" passed as a phone
     · nothing persisted, so a reload emptied the cart
     · adding an item gave no feedback on mobile (the cart sits ~1300px
       further down the page)
     · alert() for every error; now inline, per-field, non-blocking
     · scrolled to `offsetTop - 70` against a nav that is 80–100px tall
   ================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('book');
  if (!root || !window.LHSC) return;

  var MAX_QTY = 30;
  var STORE_KEY = 'lhsc.cart.v1';
  // Which order this browser last handed to PayHere. thank-you.html reads it
  // if the gateway comes back without ?order= in the URL.
  var ORDER_KEY = 'lhsc.order.v1';
  var STORE_TTL = 7 * 24 * 60 * 60 * 1000; // a stale cart from last month helps nobody

  var $ = function (id) { return document.getElementById(id); };

  /* Every visible string below arrives from one of two English sources: the
     shared /content/*.json catalogue (all nine languages read the same file,
     by design — the owner edits prices once) or this file's own UI copy. The
     dictionary that translates both is defined in content.js and stamped onto
     the page by tools/i18n-build.js; borrow it rather than keep a second one.

     On the English site both are the identity function, so nothing below
     needs to know which language it is rendering.

       t('Nights')                        -> 'Naechte'
       tf('Remove one {x}', {x: 'Dorm'})  -> 'Ein Dorm entfernen'

     Word order is why the templated strings carry {x} instead of being
     concatenated: Hebrew and Japanese put the item name where English puts
     the verb, and string addition cannot express that. */
  var t = window.LHSC.t || function (v) { return v; };
  var tf = window.LHSC.tf || function (v) { return v; };

  var state = {
    data: null,
    mode: 'packages',
    category: 'stay',
    cart: [],            // [{id, qty}] — price/name always rehydrated from CMS data
    step: 1,
    touched: false       // has the guest attempted step 2 yet? gates live re-validation
  };

  /* ---------------------------------------------------------------
     Money
     --------------------------------------------------------------- */
  function money(n) { return window.LHSC.money(n, state.data.settings); }
  function depositRate() {
    var r = Number(state.data.settings.booking.depositRate);
    return (r > 0 && r < 1) ? r : 0.25;
  }
  function lines() {
    return state.cart.map(function (c) {
      var item = state.data.byId[c.id];
      return item ? { id: c.id, qty: c.qty, item: item, total: item.price * c.qty } : null;
    }).filter(Boolean);
  }
  function subtotal() { return lines().reduce(function (s, l) { return s + l.total; }, 0); }
  function deposit() { return Math.round(subtotal() * depositRate()); }
  function count() { return state.cart.reduce(function (s, c) { return s + c.qty; }, 0); }

  /* ---------------------------------------------------------------
     Persistence — only {id, qty}. Prices are re-read from the CMS on
     load, so a cart saved before a price change is never stale, and
     no personal detail is ever written to the device.
     --------------------------------------------------------------- */
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ at: Date.now(), items: state.cart }));
    } catch (e) { /* private mode / quota — the cart just won't survive a reload */ }
  }
  function restore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.items) || Date.now() - saved.at > STORE_TTL) {
        localStorage.removeItem(STORE_KEY);
        return;
      }
      state.cart = saved.items
        .filter(function (c) { return state.data.byId[c.id] && state.data.byId[c.id].active !== false; })
        .map(function (c) { return { id: c.id, qty: clampQty(c.qty) }; });
    } catch (e) { /* corrupt payload — start empty */ }
  }

  function clampQty(n) {
    n = Math.floor(Number(n));                      // "2.5" → 2, "abc" → NaN
    if (!isFinite(n) || n < 0) n = 0;
    return Math.min(n, MAX_QTY);
  }

  /* ---------------------------------------------------------------
     Cart mutation — the single entry point
     --------------------------------------------------------------- */
  function setQty(id, qty, announce) {
    if (!state.data.byId[id]) return;
    qty = clampQty(qty);
    var i = state.cart.findIndex(function (c) { return c.id === id; });

    if (qty === 0) {
      if (i > -1) state.cart.splice(i, 1);
    } else if (i > -1) {
      state.cart[i].qty = qty;
    } else {
      state.cart.push({ id: id, qty: qty });
    }

    save();
    render();
    if (announce) toast(announce);
  }
  function qtyOf(id) {
    var c = state.cart.find(function (x) { return x.id === id; });
    return c ? c.qty : 0;
  }

  /* ---------------------------------------------------------------
     Toast — replaces alert(). Non-blocking, announced to screen
     readers, and it is the feedback the mobile layout was missing.
     --------------------------------------------------------------- */
  var toastTimer = null;
  function toast(msg, tone) {
    var el = $('bkToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'bk-toast show' + (tone ? ' ' + tone : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'bk-toast'; }, 2600);
  }

  /* ---------------------------------------------------------------
     Rendering — options
     --------------------------------------------------------------- */
  function optionCard(item, big) {
    var qty = qtyOf(item.id);
    var card = document.createElement('article');
    card.className = 'opt' + (big ? ' opt-lg' : '') + (qty ? ' in-cart' : '');
    card.dataset.id = item.id;

    if (item.image) {
      var img = document.createElement('img');
      img.className = 'opt-img';
      /* Same /it/, /de/ subdirectory problem as content.js — resolve
         through the shared helper so a localized build shows real photos. */
      img.src = (window.LHSC && window.LHSC.asset) ? window.LHSC.asset(item.image) : item.image;
      img.alt = item.alt || item.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      /* Framing chosen in the admin (tools/build/frame.js). The box around
         the photo keeps a zoomed one from spilling over the words. */
      if (item.frame) { img.className += ' fr'; img.style.cssText = item.frame; }
      var box = document.createElement('div');
      box.className = 'opt-pic';
      box.appendChild(img);
      card.appendChild(box);
    }

    var body = document.createElement('div');
    body.className = 'opt-body';

    var h = document.createElement('h4');
    h.textContent = t(item.name);
    body.appendChild(h);

    var meta = item.meta || item.tagline;
    if (meta) {
      var p = document.createElement('p');
      p.className = 'opt-meta';
      p.textContent = t(meta);
      body.appendChild(p);
    }

    if (big && item.blurb) {
      var b = document.createElement('p');
      b.className = 'opt-blurb';
      b.textContent = t(item.blurb);
      body.appendChild(b);
    }

    if (big && Array.isArray(item.includes) && item.includes.length) {
      var ul = document.createElement('ul');
      ul.className = 'opt-inc';
      item.includes.forEach(function (line) {
        var li = document.createElement('li');
        li.textContent = t(line);
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }

    var price = document.createElement('div');
    price.className = 'opt-price';
    var strong = document.createElement('b');
    strong.textContent = money(item.price);
    var em = document.createElement('em');
    em.textContent = t(item.unit || '');
    price.appendChild(strong);
    price.appendChild(em);
    body.appendChild(price);

    card.appendChild(body);
    card.appendChild(stepper(item, qty));
    return card;
  }

  function stepper(item, qty) {
    var wrap = document.createElement('div');
    wrap.className = 'opt-add';

    if (!qty) {
      var add = document.createElement('button');
      add.type = 'button';
      add.className = 'btn btn-gold opt-btn';
      add.dataset.act = 'add';
      add.dataset.id = item.id;
      add.textContent = t('Add');
      add.setAttribute('aria-label', tf('Add {x} to your booking', { x: t(item.name) }));
      wrap.appendChild(add);
      return wrap;
    }

    var st = document.createElement('div');
    st.className = 'stepper';
    st.appendChild(stepBtn('dec', '−', item, tf('Remove one {x}', { x: t(item.name) })));
    var n = document.createElement('span');
    n.className = 'stepper-n';
    n.textContent = String(qty);
    n.setAttribute('aria-live', 'polite');
    n.setAttribute('aria-label', qty + ' × ' + t(item.name));
    st.appendChild(n);
    st.appendChild(stepBtn('inc', '+', item, tf('Add another {x}', { x: t(item.name) })));
    wrap.appendChild(st);

    var unit = document.createElement('span');
    unit.className = 'opt-unitword';
    unit.textContent = unitWord(item);
    wrap.appendChild(unit);
    return wrap;
  }

  function stepBtn(act, glyph, item, label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.act = act;
    b.dataset.id = item.id;
    b.textContent = glyph;
    b.setAttribute('aria-label', label);
    return b;
  }

  /* "3 Nights" reads better than "3 People" against a cabana. */
  function unitWord(item) {
    var cats = (state.data.experiences.categories || []);
    var c = cats.find(function (x) { return x.id === item.category; });
    if (c && c.unitWord) return t(c.unitWord);
    return t(item.kind === 'package' ? 'People' : 'Qty');
  }

  function renderOptions() {
    var host = $('bkOptions');
    if (!host) return;
    host.textContent = '';

    if (state.mode === 'packages') {
      var grid = document.createElement('div');
      grid.className = 'opt-grid opt-grid-lg';
      (state.data.packages.items || [])
        .filter(function (p) { return p.active !== false; })
        .forEach(function (p) { grid.appendChild(optionCard(p, true)); });
      host.appendChild(grid);
      return;
    }

    // Build Your Own: 18 items used to render as one 1,826px wall on a
    // phone — 2.2 screens of scrolling. Category chips cut it to one.
    var cats = state.data.experiences.categories || [];
    var chips = document.createElement('div');
    chips.className = 'cat-chips';
    chips.setAttribute('role', 'tablist');
    chips.setAttribute('aria-label', t('Experience category'));
    cats.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (c.id === state.category ? ' on' : '');
      b.dataset.cat = c.id;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', c.id === state.category ? 'true' : 'false');
      b.textContent = t(c.label);
      var n = itemsIn(c.id).reduce(function (s, it) { return s + qtyOf(it.id); }, 0);
      if (n) {
        var dot = document.createElement('span');
        dot.className = 'chip-n';
        dot.textContent = String(n);
        b.appendChild(dot);
      }
      chips.appendChild(b);
    });
    host.appendChild(chips);

    var active = cats.find(function (c) { return c.id === state.category; });
    if (active && active.note) {
      var note = document.createElement('p');
      note.className = 'cat-note';
      note.textContent = t(active.note);
      host.appendChild(note);
    }

    var list = document.createElement('div');
    list.className = 'opt-grid';
    itemsIn(state.category).forEach(function (it) { list.appendChild(optionCard(it, false)); });
    host.appendChild(list);
  }

  function itemsIn(cat) {
    return (state.data.experiences.items || []).filter(function (i) {
      return i.category === cat && i.active !== false;
    });
  }

  /* ---------------------------------------------------------------
     Rendering — cart, totals, sticky bar
     --------------------------------------------------------------- */
  function renderCart() {
    var host = $('cartList');
    if (!host) return;
    host.textContent = '';
    var ls = lines();

    if (!ls.length) {
      var empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.textContent = t('Nothing reserved yet — pick a camp package or build your own trip above.');
      host.appendChild(empty);
    } else {
      ls.forEach(function (l) {
        var row = document.createElement('div');
        row.className = 'cart-item';

        var main = document.createElement('div');
        main.className = 'ci-main';
        var b = document.createElement('b');
        b.textContent = t(l.item.name);
        var em = document.createElement('em');
        em.textContent = money(l.item.price) + ' ' + t(l.item.unit || '');
        main.appendChild(b);
        main.appendChild(em);
        row.appendChild(main);

        var q = document.createElement('div');
        q.className = 'ci-qty';
        q.appendChild(stepBtn('dec', '−', l.item, tf('Remove one {x}', { x: t(l.item.name) })));
        var n = document.createElement('span');
        n.textContent = String(l.qty);
        q.appendChild(n);
        q.appendChild(stepBtn('inc', '+', l.item, tf('Add another {x}', { x: t(l.item.name) })));
        row.appendChild(q);

        var price = document.createElement('span');
        price.className = 'ci-price';
        price.textContent = money(l.total);
        row.appendChild(price);

        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'ci-x';
        x.dataset.act = 'del';
        x.dataset.id = l.id;
        x.textContent = '×';
        x.setAttribute('aria-label', tf('Remove {x} from your booking', { x: t(l.item.name) }));
        row.appendChild(x);

        host.appendChild(row);
      });
    }

    var sub = subtotal(), dep = deposit();
    setText('sumSubtotal', money(sub));
    setText('sumDeposit', money(dep));
    setText('sumBalance', money(sub - dep));

    var badge = $('cartCount');
    if (badge) {
      badge.textContent = String(count());
      badge.hidden = count() === 0;
    }
  }

  function renderBar() {
    var bar = $('bkBar');
    if (!bar) return;
    var n = count();
    bar.classList.toggle('on', n > 0 && state.step === 1);
    /* Plural as a whole sentence, not " item" + "s": Russian needs a third
       form and Japanese needs none, and neither survives concatenation. */
    setText('barCount', tf(n === 1 ? '{n} item' : '{n} items', { n: n }));
    setText('barTotal', money(subtotal()));
  }

  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }

  function render() {
    renderOptions();
    renderCart();
    renderBar();
  }

  /* ---------------------------------------------------------------
     Steps
     --------------------------------------------------------------- */
  function goStep(n) {
    if (n >= 2 && !state.cart.length) {
      toast(t('Add at least one item before continuing.'), 'warn');
      var opts = $('bkOptions');
      if (opts) opts.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (n === 3) {
      if (!validateDetails(true)) return;
      buildReview();
    }

    state.step = n;
    document.querySelectorAll('.step').forEach(function (s) {
      var on = Number(s.dataset.step) === n;
      s.classList.toggle('hidden', !on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    document.querySelectorAll('#bkSteps li').forEach(function (li) {
      var i = Number(li.dataset.s);
      li.classList.toggle('on', i <= n);
      li.classList.toggle('current', i === n);
      li.setAttribute('aria-current', i === n ? 'step' : 'false');
    });

    renderBar();

    // The old code scrolled to `offsetTop - 70` against a nav that is
    // 80px on phones and 100px on desktop, tucking the heading under it.
    var navH = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--nav-h'), 10) || 80;
    var top = root.getBoundingClientRect().top + window.scrollY - navH - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });

    var head = document.querySelector('.step[data-step="' + n + '"] .step-h');
    if (head) head.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------
     Validation — inline and per-field. The old check was
     `if(!value)`, which let "abc" through as a phone number and
     "not-an-email" through as an email; those bookings then went to
     WhatsApp with no way to reply.
     --------------------------------------------------------------- */
  var RULES = {
    fname: {
      test: function (v) { return v.trim().length >= 2; },
      msg: 'Please tell us your first name.'
    },
    email: {
      test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
      msg: 'Please enter a valid email — this is where your confirmation goes.'
    },
    phone: {
      test: function (v) { return v.replace(/[^\d]/g, '').length >= 7; },
      msg: 'Please enter a reachable phone or WhatsApp number.'
    },
    date: {
      optional: true,
      test: function (v) {
        if (!v) return true;
        var today = new Date(); today.setHours(0, 0, 0, 0);
        return new Date(v + 'T00:00:00') >= today;
      },
      msg: 'Please choose a date from today onwards.'
    },
    guests: {
      optional: true,
      test: function (v) { return !v || (/^\d+$/.test(v) && +v >= 1 && +v <= 40); },
      msg: 'Group size should be a whole number between 1 and 40.'
    }
  };

  function fieldError(id, msg) {
    var input = $(id);
    if (!input) return;
    var holder = input.closest('.field') || input.parentNode;
    var err = holder.querySelector('.field-err');

    if (msg) {
      if (!err) {
        err = document.createElement('span');
        err.className = 'field-err';
        err.id = id + '-err';
        holder.appendChild(err);
      }
      err.textContent = msg;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', err.id);
      holder.classList.add('has-err');
    } else {
      if (err) err.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      holder.classList.remove('has-err');
    }
  }

  function validateDetails(focusFirst) {
    state.touched = true;
    var firstBad = null;
    Object.keys(RULES).forEach(function (id) {
      var input = $(id);
      if (!input) return;
      var v = input.value || '';
      var ok = RULES[id].optional && !v.trim() ? true : RULES[id].test(v);
      fieldError(id, ok ? null : t(RULES[id].msg));
      if (!ok && !firstBad) firstBad = input;
    });

    if (firstBad) {
      if (focusFirst) {
        firstBad.focus();
        firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      toast(t('Please check the highlighted fields.'), 'warn');
      return false;
    }
    return true;
  }

  /* ---------------------------------------------------------------
     Review
     --------------------------------------------------------------- */
  function buildReview() {
    var box = $('reviewBox');
    if (!box) return;
    box.textContent = '';
    var sub = subtotal(), dep = deposit();

    lines().forEach(function (l) {
      var row = document.createElement('div');
      row.className = 'rv-line';
      var name = document.createElement('span');
      name.textContent = t(l.item.name) + ' × ' + l.qty;
      var amt = document.createElement('b');
      amt.textContent = money(l.total);
      row.appendChild(name);
      row.appendChild(amt);
      box.appendChild(row);
    });

    box.appendChild(rvTotal(t('Subtotal'), money(sub), false));
    /* Card payment off: nothing is due now, so the row must not say it is. */
    box.appendChild(rvTotal(tf(cardsOn() ? 'Deposit due now ({p}%)' : 'Deposit after we confirm ({p}%)', { p: Math.round(depositRate() * 100) }), money(dep), true));
    box.appendChild(rvTotal(t('Balance on arrival'), money(sub - dep), false));

    var who = document.createElement('p');
    who.className = 'rv-who';
    who.textContent = [
      ($('fname').value + ' ' + $('lname').value).trim(),
      $('email').value.trim(),
      $('phone').value.trim()
    ].filter(Boolean).join(' · ');
    box.appendChild(who);
    showSent();
  }

  function rvTotal(label, value, strong) {
    var row = document.createElement('div');
    row.className = 'rv-total' + (strong ? ' rv-strong' : '');
    var l = document.createElement('span'); l.textContent = label;
    var v = document.createElement('b'); v.textContent = value;
    row.appendChild(l); row.appendChild(v);
    return row;
  }

  /* ---------------------------------------------------------------
     Submission
     --------------------------------------------------------------- */
  function val(id) { var el = $(id); return el ? el.value.trim() : ''; }

  function bookingText(reference) {
    var sub = subtotal(), dep = deposit();
    var out = ['🏄 BOOKING REQUEST — Light House Surf Camp',
      'Reference: ' + reference,
      'Status: Awaiting WhatsApp confirmation', ''];
    lines().forEach(function (l) {
      out.push('• ' + l.item.name + ' × ' + l.qty +
        ' (' + money(l.item.price) + ' ' + (l.item.unit || '') + ') = ' + money(l.total));
    });
    out.push('',
      'Total: ' + money(sub),
      'Deposit once confirmed (' + Math.round(depositRate() * 100) + '%): ' + money(dep),
      'Balance on arrival: ' + money(sub - dep),
      '—',
      'Name: ' + (val('fname') + ' ' + val('lname')).trim(),
      'Email: ' + val('email'),
      'Phone: ' + val('phone'),
      'Surf level: ' + val('level'),
      'Guests: ' + (val('guests') || '-'),
      'Start date: ' + (val('date') || 'flexible'),
      'Country: ' + (val('country') || '-'),
      'Notes: ' + (val('notes') || '-'));
    return out.join('\n');
  }

  function cardsOn() {
    var ph = state.data.settings.payhere || {};
    return !!(ph.enabled && ph.endpoint);
  }

  // Ids and quantities only: the server prices them, never this page.
  function trip() {
    return {
      cart: state.cart.map(function (c) { return { id: c.id, qty: c.qty }; }),
      // '' on the English pages, 'de' / 'ch' / 'ja' … on the generated ones.
      locale: document.documentElement.getAttribute('data-lang-dir') || '',
      guest: {
        first: val('fname'), last: val('lname'),
        email: val('email'), phone: val('phone'),
        level: val('level'), guests: val('guests'),
        date: val('date'), country: val('country'), notes: val('notes')
      }
    };
  }

  /* THE WHATSAPP REQUEST.

     Three things happen inside one tap: a reference is minted, WhatsApp opens
     with it already in the message, and the same request goes to
     /api/booking-request to be filed as PENDING_WHATSAPP. The page does not
     wait for that answer. iOS only lets a tap open WhatsApp directly, and a
     guest must never be stuck because our own record keeping is slow.
     `keepalive` lets the save finish after the phone has switched apps.

     The same trip keeps the same reference, however often it is tapped and
     even after a reload; changing anything makes a new one. */
  var SENT_KEY = 'lhsc.request.v1';
  var opened = Date.now();

  function newReference() {
    var tail = '', b = new Uint8Array(5);
    window.crypto.getRandomValues(b);
    b.forEach(function (n) { tail += ('0' + n.toString(16)).slice(-2); });
    return ('LHSC-' + Date.now().toString(36) + '-' + tail).toUpperCase();
  }

  function sent() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SENT_KEY));
      return s && s.trip === JSON.stringify(trip()) ? s : null;
    } catch (e) { return null; }
  }

  function waLink(reference) {
    return 'https://wa.me/' + state.data.settings.contact.whatsapp +
      '?text=' + encodeURIComponent(bookingText(reference));
  }

  /* Swap the button for the reference and its status. The words say "press
     send", because this page cannot know whether they did. */
  function showSent(focus) {
    var s = sent() || state.sent, panel = $('bkSent');
    if (!panel) return;
    if (s && s.trip !== JSON.stringify(trip())) s = null;
    $('bkAsk').classList.toggle('hidden', !!s);
    panel.classList.toggle('hidden', !s);
    if (!s) return;
    $('bkRef').textContent = s.reference;
    $('bkAgain').href = waLink(s.reference);
    if (focus) {
      $('bkSentTitle').focus({ preventScroll: true });
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function requestBooking() {
    if (!state.cart.length) { goStep(1); return; }
    if (!validateDetails(false)) {
      goStep(2);
      validateDetails(true);
      toast(t('Just one detail to fix before we can send your booking.'), 'warn');
      return;
    }

    var now = trip(), before = sent();
    var reference = before ? before.reference : newReference();
    window.open(waLink(reference), '_blank', 'noopener');

    state.sent = { reference: reference, trip: JSON.stringify(now) };
    try { sessionStorage.setItem(SENT_KEY, JSON.stringify(state.sent)); } catch (e) {}
    showSent(true);
    if (before) return;

    now.reference = reference;
    now.shown = subtotal();
    now.elapsed = Date.now() - opened;
    fetch('/api/booking-request', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(now)
    }).then(function (r) {
      if (!r.ok) console.warn('[LHSC] request not filed — HTTP ' + r.status);
    }).catch(function (e) {
      // The WhatsApp message carries everything, so the guest loses nothing.
      console.warn('[LHSC] request not filed —', e.message);
    });
  }

  function busy(btn, on) {
    if (!btn) return;
    btn.disabled = on;
    btn.classList.toggle('is-loading', on);
    btn.setAttribute('aria-busy', on ? 'true' : 'false');
  }

  /* THE HANDOFF TO PAYHERE.

     This browser sends what the guest chose. It does not send what it
     costs. The old flow computed the deposit here, asked the server to
     sign that number, and posted the pair to the gateway -- so anyone who
     could open a console could have a $1 deposit signed against an $890
     trip, and PayHere would accept it, because the signature really was
     the camp's. /api/payhere-checkout now reprices the cart from the same
     content/packages.json and content/experiences.json this page rendered
     from, and returns the signed fields. The amount, the order id, the
     merchant id and all three callback URLs are decided there.

     Everything is still a fallback away from the WhatsApp request: card
     payment switched off, an endpoint that is not deployed yet, a server
     with no PayHere credentials -- each ends with the booking in the
     camp's WhatsApp instead of nowhere. */
  function payHere() {
    var ph = state.data.settings.payhere || {};
    var btn = $('payBtn');

    if (!cardsOn()) { requestBooking(); return; }

    /* Step 3 is only reachable through a validated step 2, but the fields
       behind it stay editable, so a guest who goes back, clears their email
       and returns would otherwise be handed to a gateway that has no way to
       reach them. */
    if (!validateDetails(false)) {
      goStep(2);
      validateDetails(true);
      toast(t('Just one detail to fix before we can take your deposit.'), 'warn');
      return;
    }
    if (!state.cart.length) {
      goStep(1);
      return;
    }

    busy(btn, true);

    fetch(ph.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(trip())
    })
      .then(function (r) {
        // Read the body either way: a 400 carries a reason worth acting on,
        // and an HTML error page from a misconfigured host carries none.
        return r.text().then(function (raw) {
          var body = {};
          try { body = JSON.parse(raw); } catch (e) {}
          return { ok: r.ok, status: r.status, body: body };
        });
      })
      .then(function (res) {
        /* The server read the cart differently than this page did: a price
           edited in /admin since the tab was opened, or an option the owner
           has just retired. Diverting to WhatsApp would send the camp a
           total nobody can honour, so say so and let them reload -- the
           WhatsApp button is the next control on the page either way. */
        if (res.status === 400) {
          console.warn('[LHSC] checkout rejected —', res.body.error || res.status);
          busy(btn, false);
          toast(t('Those prices have changed since you opened this page — please reload and try again.'), 'warn');
          return;
        }
        if (!res.ok || !res.body.action || !res.body.fields) {
          throw new Error(res.body.error || ('checkout HTTP ' + res.status));
        }
        handoff(res.body);
      })
      .catch(function (err) {
        console.warn('[LHSC] PayHere unavailable —', err.message);
        busy(btn, false);
        toast(t('Card payment is unavailable right now — sending via WhatsApp instead.'), 'warn');
        requestBooking();
      });
  }

  /* Stamp out the signed fields and go. book.html carries an empty form on
     purpose: it used to hold fifteen fixed <input id="ph_*"> elements, which
     made "PayHere wants one more field" a two-file change with a silent
     half-working state in between. Whatever the server sends is what gets
     posted, and this function never needs to know what any of it means. */
  function handoff(res) {
    var form = $('payhereForm');
    if (!form) throw new Error('no PayHere form on this page');

    form.action = res.action;
    form.innerHTML = '';
    Object.keys(res.fields).forEach(function (k) {
      var input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      input.value = res.fields[k] == null ? '' : String(res.fields[k]);
      form.appendChild(input);
    });

    /* The cart stays put until the money actually arrives. Clearing it here
       -- which is what the old code did -- emptied the basket of every guest
       who pressed cancel at the gateway and landed back on an empty
       book.html with no idea what they had picked. thank-you.html clears it
       once /api/payhere-status confirms the deposit. */
    try { sessionStorage.setItem(ORDER_KEY, res.order_id || ''); } catch (e) {}

    toast(t('Taking you to our secure payment page…'));
    form.submit();
  }

  /* ---------------------------------------------------------------
     Wiring
     --------------------------------------------------------------- */
  function bind() {
    // One delegated handler covers every add / +/− / remove control,
    // in the option grid and in the cart, now and after any re-render.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn || !root.contains(btn) && !btn.closest('.summary')) return;
      var id = btn.dataset.id;
      if (!id) return;
      var item = state.data.byId[id];
      if (!item) return;

      switch (btn.dataset.act) {
        case 'add': setQty(id, 1, tf('{x} added — nice choice.', { x: t(item.name) })); break;
        case 'inc': setQty(id, qtyOf(id) + 1); break;
        case 'dec': setQty(id, qtyOf(id) - 1); break;
        case 'del': setQty(id, 0, tf('{x} removed.', { x: t(item.name) })); break;
      }
    });

    // Mode tabs — switching wipes nothing from the cart, and because
    // there is no ambient selection there is nothing to leak across.
    document.querySelectorAll('.bk-mode').forEach(function (b) {
      b.addEventListener('click', function () {
        state.mode = b.dataset.mode;
        document.querySelectorAll('.bk-mode').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderOptions();
      });
    });

    // Category chips are rendered by us, so delegate.
    var host = $('bkOptions');
    if (host) {
      host.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip) return;
        state.category = chip.dataset.cat;
        renderOptions();
      });
    }

    document.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { goStep(Number(b.dataset.goto)); });
    });

    // Let a guest jump back to a step they have already completed.
    document.querySelectorAll('#bkSteps li').forEach(function (li) {
      li.addEventListener('click', function () {
        var i = Number(li.dataset.s);
        if (i < state.step) goStep(i);
      });
    });

    // Re-validate on blur, but only once they have tried to continue —
    // scolding someone for an incomplete email while they type it is rude.
    Object.keys(RULES).forEach(function (id) {
      var input = $(id);
      if (!input) return;
      input.addEventListener('blur', function () {
        if (!state.touched) return;
        var v = input.value || '';
        var ok = RULES[id].optional && !v.trim() ? true : RULES[id].test(v);
        fieldError(id, ok ? null : t(RULES[id].msg));
      });
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') !== 'true') return;
        var v = input.value || '';
        var ok = RULES[id].optional && !v.trim() ? true : RULES[id].test(v);
        if (ok) fieldError(id, null);   // clear the moment it becomes valid
      });
    });

    var wa = $('waBtn');
    if (wa) wa.addEventListener('click', requestBooking);
    var pay = $('payBtn');
    if (pay) pay.addEventListener('click', payHere);

    var barBtn = $('barBtn');
    if (barBtn) barBtn.addEventListener('click', function () { goStep(2); });

    // Can't book yesterday.
    var date = $('date');
    if (date && !date.min) date.min = new Date().toISOString().slice(0, 10);
  }

  /* ---------------------------------------------------------------
     Boot
     --------------------------------------------------------------- */
  window.LHSC.load().then(function (data) {
    state.data = data;

    var cats = data.experiences.categories || [];
    if (cats.length) state.category = cats[0].id;

    restore();
    bind();
    render();

    var shell = $('bkLoading');
    if (shell) shell.remove();
    root.classList.add('bk-ready');

    if (state.cart.length) toast(t('We saved your last selection.'));
  }).catch(function (err) {
    console.error('[LHSC] booking content failed to load —', err);
    var host = $('bkOptions');
    if (host) {
      host.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'bk-fallback';
      var h = document.createElement('h4');
      h.textContent = t('Our live booking form is having a moment.');
      var p = document.createElement('p');
      p.textContent = t('Message us on WhatsApp and we will set the whole trip up for you personally — usually within the hour.');
      var a = document.createElement('a');
      a.className = 'btn btn-gold';
      /* Hardcoded on purpose. This branch only runs because the content load
         failed — settings.json among it — so contact.whatsapp is precisely
         the thing we do not have. Keep it in step with
         content/settings.json → contact.whatsapp by hand. */
      a.href = (document.querySelector('a[href*="wa.me/"]') || {}).href || 'https://wa.me/94771066677';
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = t('Book on WhatsApp');
      box.appendChild(h); box.appendChild(p); box.appendChild(a);
      host.appendChild(box);
    }
    var shell = $('bkLoading');
    if (shell) shell.remove();
  });
})();
