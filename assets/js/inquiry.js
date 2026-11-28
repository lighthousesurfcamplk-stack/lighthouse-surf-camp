/* ===========================================================================
   inquiry.js — the direct-message form on book.html
   ---------------------------------------------------------------------------
   Posts to /api/inquiry, which fans the message out to email and Telegram.

   WHY THE STRINGS COME OUT OF THE DOM

   Nothing in here holds English copy. Every message this script can show is
   already on the page, inside a hidden block of <span data-i18n> elements, so
   tools/i18n-build.js translates them exactly the way it translates the rest
   of the page — statically, at build time. A /de/book.html visitor who hits a
   validation error reads it in German from a German file, with no runtime
   dictionary to ship and no client-side language switching, which is the rule
   the whole site is built on.

   (booking.js takes the other route, window.LHSC.t, because it renders the
   catalogue from one shared English content/*.json. Nothing here is CMS copy,
   so it does not need that machinery -- and $cms is empty in every dictionary
   today, which would make it a no-op anyway.)
   =========================================================================== */
(function (global) {
  'use strict';

  var form = document.getElementById('inqForm');
  if (!form) return;

  /* Root-absolute on purpose: /de/book.html must reach the same function as
     the English page, not /de/api/inquiry, which is a 404. */
  var ENDPOINT = '/api/inquiry';

  var status = document.getElementById('inqStatus');
  var btn = document.getElementById('inqSend');
  var panel = document.getElementById('inquiry');

  /* When the form appeared on screen. The server rejects anything posted in
     under two seconds as automated, so this is half of that check -- and it
     is the half that cannot be faked by replaying a stale page. */
  var shown = Date.now();

  /* ------------------------------------------------------------ strings -- */

  /* Translated by the build; read back here. Falls through to the key itself
     if a span is ever missing, which is visible in testing and harmless in
     production. */
  var STRINGS = {};
  var box = document.getElementById('inqStrings');
  if (box) {
    var spans = box.querySelectorAll('[data-inq-msg]');
    for (var i = 0; i < spans.length; i++) {
      STRINGS[spans[i].getAttribute('data-inq-msg')] = (spans[i].textContent || '').trim();
    }
  }
  function msg(k) { return STRINGS[k] || k; }

  /* ------------------------------------------------------------- fields -- */

  function f(name) { return form.elements[name] || null; }
  function val(name) {
    var el = f(name);
    return el ? String(el.value || '').trim() : '';
  }

  /* -------------------------------------------------------- field errors -- */

  /* Same markup the booking form uses: .has-err on the wrapper, a .field-err
     span underneath, aria-invalid on the control. One visual language for both
     forms on the page, and screen readers are told as well as shown. */
  function wrapOf(el) {
    var n = el;
    while (n && n !== form && !(n.classList && n.classList.contains('field'))) n = n.parentNode;
    return n === form ? null : n;
  }

  function clearErrors() {
    var marked = form.querySelectorAll('.field.has-err');
    for (var i = 0; i < marked.length; i++) marked[i].classList.remove('has-err');
    var errs = form.querySelectorAll('.field-err');
    for (var j = 0; j < errs.length; j++) errs[j].remove();
    var inv = form.querySelectorAll('[aria-invalid="true"]');
    for (var k = 0; k < inv.length; k++) inv[k].removeAttribute('aria-invalid');
  }

  function markError(name, text) {
    var el = f(name);
    if (!el) return;
    var wrap = wrapOf(el);
    el.setAttribute('aria-invalid', 'true');
    if (!wrap) return;
    wrap.classList.add('has-err');
    var note = document.createElement('span');
    note.className = 'field-err';
    note.textContent = text;
    wrap.appendChild(note);
  }

  /* --------------------------------------------------------- status line -- */

  /* aria-live on the element itself (set in the HTML), so a change here is
     announced without moving focus away from whatever the guest is doing. */
  function say(tone, text) {
    if (!status) return;
    status.className = 'inq-status' + (tone ? ' is-' + tone : '');
    status.textContent = text || '';
    status.hidden = !text;
  }

  function busy(on) {
    if (!btn) return;
    btn.disabled = on;
    btn.classList.toggle('is-loading', on);
    btn.setAttribute('aria-busy', on ? 'true' : 'false');
  }

  /* ----------------------------------------------------------- validate -- */

  /* Mirrors api/inquiry.js deliberately, and is not trusted by it. This exists
     so a guest finds out about a typo before a round trip, not so the server
     can skip checking -- the server validates the same three fields again
     because a hand-rolled POST never runs this file at all. */
  var EMAIL_RE = /^[^\s@,;:<>"']+@[^\s@,;:<>"'.]+(?:\.[^\s@,;:<>"'.]+)+$/;

  function validate() {
    clearErrors();
    var bad = [];

    if (val('name').length < 2) bad.push(['name', msg('err-name')]);
    if (!EMAIL_RE.test(val('email'))) bad.push(['email', msg('err-email')]);
    if (val('message').length < 8) bad.push(['message', msg('err-message')]);

    for (var i = 0; i < bad.length; i++) markError(bad[i][0], bad[i][1]);

    if (bad.length) {
      say('err', msg('err-fix'));
      var first = f(bad[0][0]);
      if (first && first.focus) first.focus();
      return false;
    }
    return true;
  }

  /* --------------------------------------------------------------- send -- */

  function payload() {
    return {
      name: val('name'),
      email: val('email'),
      phone: val('phone'),
      interest: val('interest'),
      checkin: val('checkin'),
      checkout: val('checkout'),
      message: val('message'),
      /* The honeypot. Posted as the guest left it: empty for a person,
         filled in by anything that walks the DOM looking for inputs. */
      website: val('website'),
      elapsed: Date.now() - shown,
      /* Context for the alert, so the camp knows which language's page the
         guest was reading before it answers them in English. '' at the root,
         'de' / 'ja' / 'ch' … on a generated page. */
      locale: document.documentElement.getAttribute('data-lang-dir') || '',
      page: (location.pathname || '').slice(-60)
    };
  }

  function succeeded() {
    say('ok', msg('sent'));
    /* The form is replaced by its own confirmation rather than cleared: a
       blank form under a success line reads as "did that send?", and a second
       identical message is the commonest thing a guest does next. */
    form.hidden = true;
    var done = document.getElementById('inqDone');
    if (done) {
      done.hidden = false;
      /* tabindex="-1" in the markup. Focus moves here so a keyboard or screen
         reader user lands on the confirmation instead of the top of the page. */
      if (done.focus) done.focus();
    }
    if (panel) panel.classList.add('is-sent');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn && btn.disabled) return;
    if (!validate()) return;

    busy(true);
    say('wait', msg('sending'));

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload())
    })
      .then(function (r) {
        /* Read the body either way. A 400 names the field that is wrong and a
           503 says no channel is configured; an HTML error page from a
           misconfigured host says nothing, and JSON.parse on it must not
           become the error the guest sees. */
        return r.text().then(function (raw) {
          var body = {};
          try { body = JSON.parse(raw); } catch (err) {}
          return { ok: r.ok, status: r.status, body: body };
        });
      })
      .then(function (res) {
        busy(false);

        if (res.ok && res.body.ok) { succeeded(); return; }

        /* The server found something this file's looser check let through. */
        if (res.status === 400 && res.body.fields && res.body.fields.length) {
          var keys = { name: 'err-name', email: 'err-email', message: 'err-message' };
          for (var i = 0; i < res.body.fields.length; i++) {
            var fld = res.body.fields[i];
            if (keys[fld]) markError(fld, msg(keys[fld]));
          }
          say('err', msg('err-fix'));
          return;
        }

        /* 503 = neither email nor Telegram is configured on the server; 502 =
           both were configured and both failed. Either way the message
           reached nobody, so the guest is told that and handed the channel
           that always works, instead of a tick over nothing. */
        say('err', msg('failed'));
      })
      .catch(function () {
        /* Offline, DNS, a blocked request — the post never left the device. */
        busy(false);
        say('err', msg('offline'));
      });
  });

  /* A deep link straight to the form (#inquiry from step 3, or a link we hand
     a guest in a reply) should land on the first field, not just scroll the
     panel into view. */
  function focusIfTargeted() {
    if (location.hash !== '#inquiry') return;
    var first = f('name');
    if (first && first.focus) setTimeout(function () { first.focus(); }, 320);
  }
  focusIfTargeted();
  global.addEventListener('hashchange', focusIfTargeted);
})(window);
