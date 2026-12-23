/* Light House Surf Camp: the catalogue, in the browser
   ---------------------------------------------------------------------
   Used only by book.html and thank-you.html, the two pages that compute
   money live. tools/i18n-build.js prints the catalogue and this page's
   translations into the page itself, so there is nothing to fetch and the
   prices here can never differ from the prices on the rest of the site.
   The server checks every amount again before a card is charged. */
(function (w) {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || '';
  var msg = w.__LHSC_MSG || {}, tr = w.__LHSC_I18N || { t: {} };
  var data = w.__LHSC_DATA || null;

  if (data) {
    data.byId = {};
    data.packages.items.forEach(function (i) { i.kind = 'package'; data.byId[i.id] = i; });
    data.experiences.items.forEach(function (i) { i.kind = 'experience'; data.byId[i.id] = i; });
  }

  /* English source, then the owner's own wording of it, then the language. */
  function t(s) { if (!s) return s; var e = msg[s] || s; return tr.t[e] || e; }
  function tf(s, v) {
    return t(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; });
  }
  function money(n) {
    var sym = (data && data.settings.booking.currencySymbol) || '$';
    var v = Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
    return tr.postfix ? v + ' ' + sym : sym + v;
  }
  function asset(p) { return !p || /^(https?:)?\/\//.test(p) ? p : root + p; }

  w.LHSC = {
    load: function () { return data ? Promise.resolve(data) : Promise.reject(new Error('catalogue missing from page')); },
    money: money, asset: asset, t: t, tf: tf, get data() { return data; }
  };
})(window);
