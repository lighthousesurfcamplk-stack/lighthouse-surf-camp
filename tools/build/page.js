'use strict';
/* One finished page from the content files.

   Used twice, so the two can never disagree:
     tools/i18n-build.js   writes the real pages with it
     /admin/               draws the live preview with it, in the browser
   That is why nothing here touches the disk: fingerprints and dictionaries
   are handed in, and the admin swaps images.js for a browser version. */
const schema = require('../../admin/schema.js');
const { R, icon, arr } = require('./sections.js');
const logo = require('./logo.js');
const img = require('./images.js'), frame = require('./frame.js');
const structured = require('./structured.js');

const SITE = 'https://lighthousesurfcamp.com';
const PAGES = schema.PAGES.map(p => p[0]);

/* `postfix`: these languages write the currency after the amount (15 $). */
const LANGS = [
  { code: 'en', dir: '', short: 'EN', name: 'English', menu: 'Language', og: 'en_US' },
  { code: 'de', dir: 'de', short: 'DE', name: 'Deutsch', menu: 'Sprache', og: 'de_DE' },
  { code: 'de-CH', dir: 'ch', short: 'CH', name: 'Deutsch (Schweiz)', menu: 'Sprache', og: 'de_CH' },
  { code: 'fr', dir: 'fr', short: 'FR', name: 'Français', menu: 'Langue', og: 'fr_FR' },
  { code: 'it', dir: 'it', short: 'IT', name: 'Italiano', menu: 'Lingua', og: 'it_IT', postfix: true },
  { code: 'es', dir: 'es', short: 'ES', name: 'Español', menu: 'Idioma', og: 'es_ES', postfix: true },
  { code: 'ru', dir: 'ru', short: 'RU', name: 'Русский', menu: 'Язык', og: 'ru_RU' },
  { code: 'ja', dir: 'ja', short: 'JA', name: '日本語', menu: '言語', og: 'ja_JP' },
  { code: 'he', dir: 'he', short: 'HE', name: 'עברית', menu: 'שפה', og: 'he_IL', rtl: true }
];

const escText = s => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/gi, '&amp;');
const attr = s => String(s == null ? '' : s).replace(/&(?!(?:[a-z]+|#\d+);)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = s => String(s).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();


/* env: { data, ui, pages, langs, stamp(file), dict(lang), missing(lang, text) } */
function engine(env) {
  const { data, ui, pages, stamp } = env, LANGS = env.langs;
  data.byId = {};
  data.packages.items.concat(data.experiences.items).forEach(i => { data.byId[i.id] = i; });

function context(lang, page) {
  const dict = lang.dir ? env.dict(lang) : null;
  const root = lang.dir ? '../' : '';
  const S = data.settings, sym = S.booking.currencySymbol || '$';
  const money = n => { const v = Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); return lang.postfix ? `${v} ${sym}` : sym + v; };
  const tr = s => {
    if (!dict || !s) return s;
    if (typeof dict[s] === 'string' && dict[s]) return dict[s];
    if (/[a-z]{2}/i.test(strip(s))) env.missing(lang, s);
    return s;
  };
  const fill = s => String(s)
    .replace(/\{price:([\w-]+)\}/g, (m, id) => data.byId[id] ? money(data.byId[id].price) : '')
    .replace(/\{deposit\}/g, String(Math.round(S.booking.depositRate * 1000) / 10))
    .replace(/\{rating\}/g, S.rating.value).replace(/\{reviews\}/g, S.rating.count)
    .replace(/\{year\}/g, String(new Date().getFullYear()));
  const waText = a => S.messages[a] || a || S.messages.availability;
  const href = h => {
    h = String(h || '').trim();
    if (/^whatsapp:/.test(h)) return `https://wa.me/${S.contact.whatsapp}?text=${encodeURIComponent(waText(h.slice(9).trim()))}`;
    if (/^whatsapp2:/.test(h)) return `https://wa.me/${S.contact.whatsappAlt}`;
    if (/^instagram:/.test(h)) return `https://instagram.com/${S.contact.instagram}`;
    if (/^email:/.test(h)) return `mailto:${S.contact.email}`;
    /* No javascript: or data: address can reach the page from the admin. */
    if (/^[a-z][a-z0-9+.-]*:/i.test(h) && !/^(https?|mailto|tel):/i.test(h)) return '#';
    return h;
  };
  const link = h => { const u = href(h); return `href="${attr(u)}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}`; };
  /* Text from the admin is escaped; only these tags are let through. */
  const rich = s => escText(s).replace(/<(?!\/?(?:em|b|strong|i|br|a)\b)/gi, '&lt;')
    .replace(/<(em|b|strong|i|br)\b[^>]*>/gi, '<$1>')
    .replace(/<a\b[^>]*?href="([^"]*)"[^>]*>/gi, (m, h) => `<a ${link(h.replace(/&amp;/g, '&'))}>`);
  const t = s => s == null || s === '' ? '' : rich(fill(tr(s)));
  const urlOf = (p, l) => `${SITE}/${(l || lang).dir ? (l || lang).dir + '/' : ''}${p === 'index' ? '' : p + '.html'}`;
  const plain = s => s ? strip(fill(tr(s))) : s;
  const dig = k => k.split('.').reduce((o, x) => o && o[x], ui);
  return {
    lang, page, pages, data, ui, root, site: SITE, dict, money, t, link, href, plain, urlOf, tr, fill, url: urlOf(page),
    raw: s => attr(fill(s)), attr: s => attr(plain(s)), u: k => t(dig(k)).replace(/"/g, '&quot;'),
    price: s => /^[^\d\s]?\d[\d.,]*\+?$/.test(s) && lang.postfix && s[0] === sym ? attr(s.slice(1) + ' ' + sym) : attr(tr(s)),
    abs: p => /^https?:/.test(p) ? p : SITE + '/' + encodeURI(p)
  };
}

/* Google Fonts per language. Josefin Sans is on every page because the
   wordmark is always in Latin letters; Russian, Japanese and Hebrew add
   companions for the letters Josefin and Plus Jakarta do not have. The CSS
   that picks between them is at the top of assets/css/style.css. */
const LATIN = 'Josefin+Sans:wght@500..700&family=Plus+Jakarta+Sans:wght@400..700';
const FONTS = { ru: LATIN + '&family=Jost:wght@600&family=Manrope:wght@400..700', ja: LATIN + '&family=Zen+Maru+Gothic:wght@500', he: LATIN + '&family=Rubik:wght@500&family=Assistant:wght@400..700' };

function head(c) {
  const p = pages[c.page], seo = p.seo, share = seo.image && seo.image.src ? seo.image : data.settings.brand.shareImage;
  const noindex = c.page === 'thank-you', S = data.settings, L = c.lang;
  const ogT = c.attr(seo.ogTitle || seo.title), ogD = c.attr(seo.ogDescription || seo.description);
  return `<!DOCTYPE html>
<html lang="${L.code}"${L.rtl ? ' dir="rtl"' : ''} data-root="${c.root}" data-lang-dir="${L.dir}" data-i18n-dirs="${LANGS.filter(l => l.dir).map(l => l.dir).join(' ')}" data-i18n-pages="${PAGES.join(' ')}">
<!-- GENERATED by tools/i18n-build.js from content/ and i18n/. Edit those, or use /admin/; changes made here are overwritten. -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${c.attr(seo.title)}</title>
<meta name="description" content="${c.attr(seo.description)}">
${seo.keywords ? `<meta name="keywords" content="${c.attr(seo.keywords)}">\n` : ''}<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
${noindex ? '' : `<link rel="canonical" href="${c.url}">
${LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${c.urlOf(c.page, l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${c.urlOf(c.page, LANGS[0])}">
`}<meta property="og:site_name" content="${attr(S.brand.name)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${ogT}">
<meta property="og:description" content="${ogD}">
<meta property="og:url" content="${c.url}">
<meta property="og:image" content="${c.abs(share.src)}">
<meta property="og:image:alt" content="${c.attr(share.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${ogT}">
<meta name="twitter:description" content="${ogD}">
<meta name="twitter:image" content="${c.abs(share.src)}">
<meta name="theme-color" content="#0B2D36">
<link rel="icon" href="${c.root}${attr(S.brand.favicon === 'assets/img/favicon.svg' ? stamp(S.brand.favicon) : S.brand.favicon)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${(FONTS[L.code] || LATIN).replace(/&/g, '&amp;')}&amp;display=swap">
<link rel="stylesheet" href="${c.root}${stamp('assets/css/style.css')}">
<script>document.documentElement.className+=' js'</script>
<script type="application/ld+json">${structured(c)}</script>
</head>`;
}

/* Emblem and name. The header has the small drawing; the footer (full) has the
   painted logo with the name set underneath as real text, so it stays sharp
   and Google can read it. An uploaded logo from Settings > Brand takes the
   picture's place in both. Settings > Moving logo can hold both still. */
const brand = (c, full) => {
  const b = data.settings.brand, move = (data.settings.emblem || {}).animate !== false;
  const pic = b.logo ? `<img src="${c.root}${attr(b.logo)}" alt="" class="logo-img" decoding="async">` : full ? logo.art(move, c.root) : logo.emblem(move);
  return `<a class="brand${full && !b.logo ? ' brand-full' : ''}" href="index.html" aria-label="${attr(b.name)}">${pic}<span class="brand-t"><b>${attr(b.wordmark)}</b><small>${attr(b.tagline)}</small></span></a>`;
};

const switcher = (c, where) => `<div class="lang lang-${where}" data-lang><button class="lang-toggle" type="button" aria-haspopup="true" aria-expanded="false" aria-label="${c.lang.menu}: ${c.lang.name}">${icon('globe')}<span>${where === 'bar' ? c.lang.short : c.lang.name}</span>${icon('down', 'chev')}</button><ul class="lang-menu">${LANGS.map(l => `<li><a href="${c.root}${l.dir ? l.dir + '/' : ''}${c.page}.html" hreflang="${l.code}" lang="${l.code}"${l === c.lang ? ' aria-current="true"' : ''}>${l.name}</a></li>`).join('')}</ul></div>`;

/* The same links serve the desktop bar and the phone drawer. .nav-foot is
   the drawer's pinned foot: tagline, Book Now, language, WhatsApp, Instagram. */
function header(c) {
  const n = data.navigation, here = c.page + '.html';
  return `<a class="skip" href="#${c.page === 'book' ? 'book' : 'main'}">${c.u(c.page === 'book' ? 'general.skipBooking' : 'general.skip')}</a>
<header class="nav"><div class="nav-in">${brand(c)}
<nav class="nav-links" id="primary-nav" aria-label="${attr(data.settings.brand.name)}"><div class="nav-list">${arr(n.header).map(l => `<a ${c.link(l.href)}${l.href === here ? ' aria-current="page"' : ''}>${c.t(l.label)}</a>`).join('')}</div><div class="nav-foot"><p class="nav-coast">${c.u('general.coast')}</p><div class="nav-go"><a class="btn btn-gold" ${c.link(n.headerButton.href)}>${c.t(n.headerButton.label)}</a>${switcher(c, 'drawer')}</div><div class="nav-soc"><a ${c.link('whatsapp:availability')}>${icon('chat')}WhatsApp</a>${data.settings.contact.instagram ? `<a ${c.link('instagram:')}>${icon('camera')}Instagram</a>` : ''}</div></div></nav>
<div class="nav-side">${switcher(c, 'bar')}<a class="btn btn-cta" ${c.link(n.headerButton.href)}>${c.t(n.headerButton.label)}</a><button class="burger" type="button" aria-controls="primary-nav" aria-expanded="false" aria-label="${c.u('general.openMenu')}" data-open="${c.u('general.openMenu')}" data-close="${c.u('general.closeMenu')}"><span></span><span></span></button></div></div></header><div class="nav-scrim"></div>`;
}

/* Every social profile filled in under Settings > Contact: name, address,
   icon. Empty ones drop out, here and therefore everywhere. */
const social = k => [['Instagram', k.instagram && 'instagram:', 'instagram'], ['Facebook', k.facebook, 'facebook'], ['TikTok', k.tiktok, 'tiktok'], ['YouTube', k.youtube, 'youtube'], ['Tripadvisor', k.tripadvisor, 'tripadvisor']].filter(s => s[1]);

/* The floating rail: Book, WhatsApp, social media. Part of the shared shell,
   so every page, language and the admin preview has the same one, and plain
   links, so it works before any script loads.
   - No addresses are written here; they come from Settings > Contact.
   - Book is left out where the guest is booking already, or just has.
   - The words inside each link are its name for screen readers: a visible
     label for Book, a tooltip for the rest, hidden from sight on phones.
   - On phones .side-more opens the social icons (main.js). */
const railOn = () => !!(data.settings.sideRail && data.settings.sideRail.enabled);
function rail(c) {
  if (!railOn()) return '';
  const n = data.navigation, k = data.settings.contact, soc = social(k);
  const out = (href, ico, name, cls) => `<a class="side-a${cls || ''}" href="${attr(c.href(href))}" target="_blank" rel="noopener noreferrer">${icon(ico)}<span class="side-tip">${name}</span></a>`;
  return `<aside class="side" data-side aria-label="${c.u('general.sideLabel')}">${/^(book|thank-you)$/.test(c.page) ? '' : `<a class="side-a side-book" ${c.link(n.mobilePrimary.href)}>${icon('calendar')}<span>${c.t(n.mobilePrimary.label)}</span></a>`}${k.whatsapp ? out('whatsapp:availability', 'whatsapp', 'WhatsApp', ' side-wa') : ''}${soc.length ? `<button class="side-a side-more" type="button" aria-expanded="false" aria-controls="side-soc" aria-label="${c.u('general.socialShow')}" data-open="${c.u('general.socialShow')}" data-close="${c.u('general.socialHide')}">${icon('share')}${icon('x')}</button><div class="side-soc" id="side-soc">${soc.map(s => out(s[1], s[2], s[0])).join('')}</div>` : ''}</aside>`;
}

function footer(c) {
  const n = data.navigation, k = data.settings.contact, soc = social(k);
  return `<footer class="foot"><div class="wrap"><div class="foot-grid"><div class="foot-brand">${brand(c, true)}<p>${c.t(n.footerBlurb)}</p></div>${arr(n.footerColumns).map(x => `<div><h2>${c.t(x.title)}</h2><ul>${arr(x.links).map(l => `<li><a ${c.link(l.href)}>${c.t(l.label)}</a></li>`).join('')}</ul></div>`).join('')}<div><h2>${c.t(n.footerContactTitle)}</h2><ul><li><a ${c.link('whatsapp:availability')}><bdi>${attr(k.whatsappDisplay)}</bdi></a></li>${k.whatsappAlt ? `<li><a ${c.link('whatsapp2:')}><bdi>${attr(k.whatsappAltDisplay)}</bdi></a></li>` : ''}<li><a ${c.link('email:')}>${attr(k.email)}</a></li>${soc.map(s => `<li><a ${c.link(s[1])}>${s[0]}</a></li>`).join('')}<li>${k.map ? `<a ${c.link(k.map)}>${c.t(k.address)}</a>` : c.t(k.address)}</li></ul></div></div><div class="foot-bottom"><span>${c.t(n.copyright)}</span>${pages[c.page].seo.footerLine ? `<span>${c.t(pages[c.page].seo.footerLine)}</span>` : ''}</div></div></footer>
${rail(c)}${railOn() || /^(book|thank-you)$/.test(c.page) ? '' : `<div class="mobile-cta" data-mobile-cta><a class="btn btn-ghost" ${c.link(n.mobileSecondary.href)}>${c.t(n.mobileSecondary.label)}</a><a class="btn btn-gold" ${c.link(n.mobilePrimary.href)}>${c.t(n.mobilePrimary.label)}</a></div>`}`;
}

/* The booking and thank-you pages compute totals in the browser, so they
   carry the catalogue with them: English names (the team's WhatsApp message
   is always English) plus the translations needed to show it. */
function appData(c) {
  const small = i => Object.assign({}, i, { image: i.image && i.image.src ? img.near(i.image.src, 400) : '', frame: frame.vars(i.image) || undefined, alt: (i.image && i.image.alt) || '', description: undefined, features: undefined });
  const S = data.settings;
  const D = { settings: { brand: { name: S.brand.name }, contact: S.contact, booking: S.booking, payhere: S.payhere }, packages: { items: data.packages.items.map(small) }, experiences: { categories: data.experiences.categories, items: data.experiences.items.map(small) }, reviews: { items: [] } };
  let tr = null;
  if (c.dict) {
    tr = {};
    const add = s => { const v = c.tr(s); if (v !== s) tr[s] = v; };
    D.packages.items.forEach(i => { schema.walk(schema.PACKAGE, i, add); add(i.alt); });
    D.experiences.items.forEach(i => { schema.walk(schema.ITEM, i, add); add(i.alt); });
    D.experiences.categories.forEach(i => schema.walk(schema.CATEGORY, i, add));
    Object.values(ui.bookingMessages).forEach(add);
    [1, 2, 3, 4, 5].forEach(n => add(ui.booking['level' + n]));
  }
  const js = o => JSON.stringify(o).replace(/</g, '\\u003c');
  return `<script>window.__LHSC_DATA=${js(D)};${tr ? `window.__LHSC_I18N=${js({ postfix: !!c.lang.postfix, t: tr })};` : ''}window.__LHSC_MSG=${js(ui.bookingMessages)};</script>\n`;
}

const SCRIPTS = { book: ['content', 'booking', 'inquiry'], 'thank-you': ['content', 'thanks'] };

/* mark: leaves a comment before each section so the admin can tell which
   part of the preview belongs to which part of the form. */
function html(lang, page, mark) {
  const c = context(lang, page), app = SCRIPTS[page];
  const main = pages[page].sections.filter(s => !s.hidden && R[s.type]).map(s => (mark ? `<!--sec:${pages[page].sections.indexOf(s)}-->` : '') + R[s.type](s, c)).join('');
  return `${head(c)}
<body class="p-${page}">
${header(c)}
<main id="main">
${main}</main>
${footer(c)}
${app ? appData(c) : ''}${['main'].concat(app || []).map(f => `<script src="${c.root}${stamp(`assets/js/${f}.js`)}" defer></script>`).join('\n')}
</body>
</html>
`;
}

  return { context, html };
}

module.exports = { engine, LANGS, PAGES, SITE };
