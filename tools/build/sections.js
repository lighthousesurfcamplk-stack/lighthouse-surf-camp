'use strict';
/* One function per section type listed in admin/schema.js.
   `c` is the page context: c.t() translates and expands plain text into
   safe HTML, c.link() resolves any destination the admin allows. */
const icon = require('../../admin/icons.js');
const img = require('./images.js'), frame = require('./frame.js');

/* The emblem and the optional 3D slot in the home banner. */
const logo = require('./logo.js');

const arr = a => Array.isArray(a) ? a.filter(x => x != null && x !== '') : [];
const btn = (b, c, cls) => b && b.label && b.href ? `<a class="btn ${cls || { accent: 'btn-gold', outline: 'btn-ghost' }[b.style] || 'btn-primary'}" ${c.link(b.href)}>${c.t(b.label)}</a>` : '';
const btns = (l, c) => { const h = arr(l).map(b => btn(b, c)).join(''); return h ? `<div class="btns">${h}</div>` : ''; };
const list = (l, c, cls) => arr(l).length ? `<ul class="${cls || 'ticks'}">${arr(l).map(x => `<li>${c.t(x)}</li>`).join('')}</ul>` : '';
const head = (s, c, tag) => s.title || s.intro ? `<header class="head">${s.title ? `<${tag || 'h2'}>${c.t(s.title)}</${tag || 'h2'}>` : ''}${s.intro ? `<p>${c.t(s.intro)}</p>` : ''}</header>` : '';
const open = (s, extra) => `<section class="sec sec-${s.type} t-${s.theme || 'paper'}${extra ? ' ' + extra : ''}" id="${s.anchor || s.id}"><div class="wrap">`;
const shut = '</div></section>\n';
const rail = 'data-rail';

const R = {};

/* Phones show only the first sentence of a banner's text, so the photo stays
   in view. The rest is wrapped in .more, which the stylesheet hides under
   760px: it is still in the page for Google and for larger screens, and the
   owner's wording and its translations are stored whole, untouched. A long
   first sentence (often one with a dash) ends at the dash instead. */
const brief = (html, more) => {
  const whole = p => ['a', 'b', 'strong', 'em', 'i'].every(t => (p.match(new RegExp('<' + t + '[ >]', 'g')) || []).length === p.split('</' + t + '>').length - 1);
  const rest = more ? ' ' + more : '', wrap = x => x ? `<span class="more">${x}</span>` : '';
  const m = /^([\s\S]{20,}?(?:[.!?](?=\s+[^\s\d])|[。！？]))(\s*\S[\s\S]*)$/.exec(html);
  const one = m && whole(m[1]) ? m[1] : html, two = one === html ? '' : m[2];
  const long = /[\u3040-\u30ff]/.test(html) ? 55 : 115;
  if (one.length > long) {
    const d = one.search(/\s*(?:[—–]{1,2}|:(?=\s))\s*(?=\S)/);
    if (d > long / 4 && whole(one.slice(0, d))) return `<span class="cut">${one.slice(0, d)}</span>${wrap(one.slice(d) + two + rest)}`;
  }
  return one + wrap(two + rest);
};

R.hero = (s, c) => {
  const home = c.page === 'index', slides = arr(s.slides);
  /* A phone gets the film's first frame as its opening picture; a computer
     gets the first photograph. Only one of the two is ever downloaded. */
  const film = home && s.video, still = film && s.poster && s.poster.src ? s.poster : null;
  const first = slides[0] ? img.tag(slides[0], { eager: true, sizes: '100vw', cls: still ? '' : 'slide on', phone: still }, c) : '';
  const lead = still
    ? `<picture class="slide on"><source media="(max-width:760px)" srcset="${c.root}${still.src}">${first.replace(/^<picture>|<\/picture>$/g, '')}</picture>` : first;
  const rest = slides.slice(1).map(x => img.tag(x, { sizes: '100vw', cls: 'slide' }, c).replace(/ srcset=/g, ' data-srcset=').replace(/ src=/g, ' data-src=')).join('');
  /* The film has no src here: main.js adds the right one, so guests who asked
     for less motion or less data never download it. autoplay, muted and
     playsinline must all be in the HTML for an iPhone to start it by itself. */
  const video = film || (home && s.videoDesktop)
    ? `<video${frame.attrs(s.poster, 'hero-video')} autoplay muted loop playsinline webkit-playsinline preload="none" aria-hidden="true" tabindex="-1"${still ? ` data-poster="${c.root}${still.src}"` : ''} data-phone="${s.video ? c.root + s.video : ''}" data-wide="${s.videoDesktop ? c.root + s.videoDesktop : ''}"></video>` : '';
  const stats = arr(s.stats);
  return `<section class="hero${home ? ' hero-home' : ''}" id="top"><div class="hero-media"${slides.length > 1 ? ' data-slides' : ''}>${lead}${rest}${video}</div>${home ? logo.slot(c.data.settings.emblem, c.root, c.raw) : ''}
<div class="wrap hero-in"><div class="hero-copy"><h1>${c.t(s.title)}</h1>${s.lead ? `<p class="lead">${brief(c.t(s.lead), s.leadMore ? c.t(s.leadMore) : '')}</p>` : ''}${btns(s.buttons, c)}</div>
${stats.length ? `<dl class="hero-stats">${stats.map(x => `<div><dt>${c.t(x.label)}</dt><dd>${c.raw(x.value)}</dd></div>`).join('')}</dl>` : ''}</div>
${video || slides.length > 1 ? `<button class="hero-pause" type="button" data-play="${c.u('general.play')}" data-pause="${c.u('general.pause')}" aria-label="${c.u('general.pause')}" hidden>${icon('pause', 'i-pause')}${icon('play', 'i-play')}</button>` : ''}</section>
${arr(s.trust).length ? `<div class="trust"><ul class="wrap">${arr(s.trust).map(x => `<li>${c.t(x)}</li>`).join('')}</ul></div>\n` : ''}`;
};

R.marquee = (s, c) => { const x = `<span>${c.t(s.text)}</span>`; return `<div class="marquee"><div class="marquee-in">${x}<span aria-hidden="true">${c.t(s.text)}</span><span aria-hidden="true">${c.t(s.text)}</span><span aria-hidden="true">${c.t(s.text)}</span></div></div>\n`; };

R.split = (s, c) => `<section class="sec sec-split t-${s.theme || 'paper'}${s.flip ? ' flip' : ''}${s.wide ? ' wide' : ''}" id="${s.anchor || s.id}"><div class="wrap"><div class="split-pic reveal">${img.tag(s.image, { sizes: '(max-width:900px) 92vw, 50vw' }, c)}</div><div class="split-copy"><h2>${c.t(s.title)}</h2>${arr(s.paragraphs).map(p => `<p>${c.t(p)}</p>`).join('')}${s.numbered ? `<ol class="steps-list">${arr(s.list).map(x => `<li><div>${c.t(x)}</div></li>`).join('')}</ol>` : list(s.list, c)}${btns(s.buttons, c)}</div></div></section>\n`;

/* Highlights read as a ruled index beside their heading, not as a wall of
   identical boxes. */
R.cards = (s, c) => open(s, arr(s.items).length > 4 ? 'many' : '') + `<div class="index"><div class="index-head">${head(s, c)}${btns(s.buttons, c)}</div><ul class="index-list">${arr(s.items).map(i => `<li>${icon(i.icon)}<div><h3>${c.t(i.title)}</h3><p>${c.t(i.text)}</p>${list(i.list, c, 'dots')}${i.link && i.link.label ? `<a class="more-link" ${c.link(i.link.href)}>${c.t(i.link.label)}</a>` : ''}</div></li>`).join('')}</ul></div>` + shut;

const tile = (i, c, sizes) => `<article class="tile"><div class="pic">${img.tag(i.image, { sizes }, c)}${i.tag ? `<span class="tag">${c.t(i.tag)}</span>` : ''}</div><h3>${c.t(i.title)}</h3><p>${c.t(i.text)}</p></article>`;
const TILE = '(max-width:700px) 78vw, (max-width:1100px) 46vw, 400px';
R.tiles = (s, c) => open(s) + head(s, c) + `<div class="tiles" ${rail}>${arr(s.items).map(i => tile(i, c, TILE)).join('')}</div>${btns(s.buttons, c)}` + shut;

R.rooms = (s, c) => {
  if (!s.detailed) return open(s) + head(s, c) + `<div class="tiles rooms-short" ${rail}>${arr(s.items).map(i => tile(i, c, '(max-width:700px) 78vw, 46vw')).join('')}</div>${btns(s.buttons, c)}` + shut;
  const rooms = c.data.experiences.items.filter(i => i.category === 'stay' && i.active !== false);
  return open(s) + head(s, c) + `<div class="rooms">${rooms.map(r => `<article class="room" id="${r.id}"><div class="pic reveal">${img.tag(r.image, { sizes: '(max-width:900px) 92vw, 56vw' }, c)}</div><div class="room-copy">${r.tag ? `<span class="tag">${c.t(r.tag)}</span>` : ''}<h3>${c.t(r.name)}</h3><p>${c.t(r.description || r.meta)}</p>${list(r.features, c)}<div class="room-foot"><p class="rate">${r.priceLabel ? `<b>${c.t(r.priceLabel)}</b>` : `<b>${c.money(r.price)}</b> <span>${c.t(r.unit)}</span>`}</p><a class="btn btn-primary" href="book.html?add=${r.id}">${c.u('general.book')}</a></div></div></article>`).join('')}</div>${btns(s.buttons, c)}` + shut;
};

R.packages = (s, c) => open(s) + head(s, c) + `<div class="packs" ${rail}>${c.data.packages.items.filter(p => p.active !== false).map(p => `<article class="pack${p.featured ? ' featured' : ''}" id="${p.id}"><div class="pic">${img.tag(p.image, { sizes: TILE }, c)}${p.badge ? `<span class="tag">${c.t(p.badge)}</span>` : ''}</div><div class="pack-in"><h3>${c.t(p.name)}</h3><p class="pack-len">${c.t(p.tagline)}</p>${s.detailed ? `<p class="pack-blurb">${c.t(p.blurb)}</p>` : ''}<p class="rate">${p.priceLabel ? `<b>${c.t(p.priceLabel)}</b>` : `<b>${c.money(p.price)}</b> <span>${c.t(p.unit)}</span>`}</p>${list(p.includes, c)}<a class="btn ${p.featured ? 'btn-gold' : 'btn-primary'}" href="book.html?add=${p.id}">${c.t(p.cta || c.ui.general.book)}</a></div></article>`).join('')}</div>${s.footnote ? `<p class="footnote">${c.t(s.footnote)}</p>` : ''}` + shut;

/* Prices are set like a printed menu: what, what is in it, how much. */
R.prices = (s, c) => open(s) + head(s, c) + `<ul class="menu">${arr(s.items).map(i => { const it = i.product && c.data.byId[i.product]; const price = i.price ? c.price(i.price) : it ? c.money(it.price) : ''; return `<li class="${i.featured ? 'featured' : ''}"><div class="menu-what"><h3>${c.t(i.title)}</h3>${i.note ? `<p>${c.t(i.note)}</p>` : ''}${i.featured && i.badge ? `<span class="tag">${c.t(i.badge)}</span>` : ''}</div>${list(i.list, c, 'dots')}<div class="menu-price"><p class="rate"><b>${price}</b> <span>${c.t(i.unit)}</span></p>${btn(i.button, c, i.featured ? 'btn-gold' : 'btn-ghost')}</div></li>`; }).join('')}</ul>${s.footnote ? `<p class="footnote">${c.t(s.footnote)}</p>` : ''}` + shut;

R.photoband = (s, c) => `<section class="band" id="${s.id}"><div class="band-in" ${rail}>${arr(s.items).map(i => `<figure><div class="pic">${img.tag(i.image, { sizes: '(max-width:700px) 70vw, 25vw' }, c)}</div>${i.caption ? `<figcaption>${c.t(i.caption)}</figcaption>` : ''}</figure>`).join('')}</div></section>\n`;

R.quotes = (s, c) => {
  let q = c.data.reviews.items.slice().sort((a, b) => !!b.featured - !!a.featured);
  if (s.limit) q = q.slice(0, s.limit);
  return open(s, s.limit ? 'few' : 'all') + head(s, c) + `<div class="quotes">${q.map(r => `<figure><div class="stars" role="img" aria-label="${r.stars}/5">${(icon('star')).repeat(r.stars || 5)}</div><blockquote>${c.t(r.text)}</blockquote><figcaption><b>${c.raw(r.name)}</b>${r.origin ? `<span>${c.t(r.origin)}</span>` : ''}</figcaption></figure>`).join('')}</div>${btns(s.buttons, c)}` + shut;
};

R.faq = (s, c) => open(s) + `<div class="index"><div class="index-head">${head(s, c)}</div><div class="faq">${arr(s.items).map(i => `<details name="${s.id}"><summary><h3>${c.t(i.question)}</h3>${icon('down')}</summary><div><p>${c.t(i.answer)}</p></div></details>`).join('')}</div></div>` + shut;

R.cta = (s, c) => `<section class="cta" id="${s.id}">${img.tag(s.image, { sizes: '100vw' }, c)}<div class="wrap"><h2>${c.t(s.title)}</h2><p>${c.t(s.text)}</p>${btns(s.buttons, c)}${s.fine ? `<p class="fine">${c.t(s.fine)}</p>` : ''}</div></section>\n`;

R.gallery = (s, c) => open(s) + head(s, c) + `<div class="gallery" data-gallery>${arr(s.photos).map((p, n) => { const z = img.sources(p.src); return `<a href="${c.root}${encodeURI(p.src)}" data-w="${z.w}" data-h="${z.h}"${n > 23 ? ' data-later' : ''}>${img.tag(p, { sizes: '(max-width:700px) 46vw, (max-width:1100px) 31vw, 320px' }, c)}</a>`; }).join('')}</div>${s.photos.length > 24 ? `<div class="btns center"><button class="btn btn-ghost" type="button" data-more>${c.u('general.showAll')}</button></div>` : ''}` + shut;

R.instagram = (s, c) => open(s) + head(s, c) + `<div class="insta" ${rail}>${arr(s.items).map(i => `<a ${c.link(i.href)}>${img.tag(i.image, { sizes: '(max-width:700px) 60vw, 200px' }, c)}${i.video ? icon('play') : ''}</a>`).join('')}</div>${btns(s.buttons, c)}` + shut;

R.scores = (s, c) => open(s) + head(s, c) + `<dl class="scores">${arr(s.items).map(i => `<div><dt>${c.raw(i.label)}${i.note ? `<span>${c.t(i.note)}</span>` : ''}</dt><dd>${c.raw(i.value)}</dd></div>`).join('')}</dl>` + shut;

const U = c => k => c.u(k);
const field = (id, label, input, o) => `<div class="field"><label for="${id}">${label}${o && o.req ? ' <i aria-hidden="true">*</i>' : ''}${o && o.hint ? ` <span class="lab-hint">${o.hint}</span>` : ''}</label>${input}</div>`;

R.reviewForm = (s, c) => { const u = k => c.u('review.' + k); return open(s) + `<div class="index"><div class="index-head">${head(s, c)}</div><form class="panel" id="reviewForm" novalidate data-err="${u('errText')}"><fieldset class="stars-in"><legend>${u('rating')}</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="rv${n}" value="${n}"${n === 5 ? ' checked' : ''}><label for="rv${n}" aria-label="${n}/5">${icon('star')}</label>`).join('')}</fieldset><div class="field-row">${field('rvName', u('name'), '<input id="rvName" name="name" autocomplete="name" maxlength="80">')}${field('rvCountry', u('country'), '<input id="rvCountry" name="country" autocomplete="country-name" maxlength="80">')}</div>${field('rvText', u('text'), `<textarea id="rvText" name="review" rows="5" maxlength="1500" placeholder="${u('textExample')}"></textarea>`)}<div class="btns"><button class="btn btn-primary" type="submit">${u('submit')}</button><button class="btn btn-ghost" type="button" data-mail>${u('email')}</button></div><p class="fine">${u('note')}</p></form></div>` + shut; };

/* Card payments off (Settings -> Card payments in /admin): step 3 is one
   button that asks for the booking on WhatsApp, and nothing on the page says
   money is due now. Switched on, the PayHere button and its words come back. */
R.booking = (s, c) => { const u = k => c.u('booking.' + k), ph = c.data.settings.payhere || {}, cards = ph.enabled && ph.endpoint; return `<section class="sec sec-booking t-sand" id="book"><div class="wrap"><div class="book-grid"><div class="form-card">
<ol class="steps" id="bkSteps" aria-label="${u('stepsLabel')}">${[1, 2, 3].map(n => `<li class="s${n === 1 ? ' on current' : ''}" data-s="${n}" aria-current="${n === 1 ? 'step' : 'false'}"><span class="s-num">${n}</span><span class="s-lab">${u('step' + n)}</span></li>`).join('')}</ol>
<div class="step" data-step="1" aria-hidden="false"><h2 class="step-h" tabindex="-1">${u('buildTitle')}</h2><p class="step-sub">${u('buildText')}</p>
<div class="bk-toggle" role="tablist" aria-label="${u('typeLabel')}"><button type="button" class="bk-mode on" data-mode="packages" role="tab" aria-selected="true">${u('tabPackages')}</button><button type="button" class="bk-mode" data-mode="custom" role="tab" aria-selected="false">${u('tabCustom')}</button></div>
<div id="bkOptions" class="bk-options"><div id="bkLoading" class="bk-loading"><span class="spin" aria-hidden="true"></span><p>${u('loading')}</p></div></div>
<noscript><div class="bk-fallback"><h4>${u('noScriptTitle')}</h4><p>${u('noScriptText')}</p><a class="btn btn-gold" ${c.link('whatsapp:booking')}>${u('noScriptButton')}</a></div></noscript>
<div class="step-nav step-nav-end"><button class="btn btn-primary" type="button" data-goto="2">${u('toDetails')}</button></div></div>
<div class="step hidden" data-step="2" aria-hidden="true"><h2 class="step-h" tabindex="-1">${u('step2')}</h2><p class="step-sub">${u('detailsText')}</p>
<div class="field-row">${field('fname', u('firstName'), '<input id="fname" name="fname" type="text" autocomplete="given-name">', { req: 1 })}${field('lname', u('lastName'), '<input id="lname" name="lname" type="text" autocomplete="family-name">')}</div>
<div class="field-row">${field('email', u('email'), '<input id="email" name="email" type="email" autocomplete="email" inputmode="email">', { req: 1 })}${field('phone', u('phone'), '<input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel">', { req: 1 })}</div>
<div class="field-row">${field('level', u('level'), `<select id="level" name="level">${[1, 2, 3, 4, 5].map(n => `<option value="${c.ui.booking['level' + n].replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${u('level' + n)}</option>`).join('')}</select>`)}${field('guests', u('guests'), '<input id="guests" name="guests" type="number" min="1" max="40" step="1" inputmode="numeric" value="1">')}</div>
<div class="field-row">${field('date', u('arrival'), '<input id="date" name="date" type="date">')}${field('country', u('country'), '<input id="country" name="country" type="text" autocomplete="country-name">')}</div>
${field('notes', u('notes'), `<textarea id="notes" name="notes" rows="3" placeholder="${u('notesExample')}"></textarea>`, { hint: u('notesHint') })}
<div class="step-nav"><button class="btn btn-ghost" type="button" data-goto="1">${u('back')}</button><button class="btn btn-primary" type="button" data-goto="3">${u('review')}</button></div></div>
<div class="step hidden" data-step="3" aria-hidden="true"><h2 class="step-h" tabindex="-1">${u(cards ? 'confirmTitle' : 'requestTitle')}</h2><div id="reviewBox" class="review-box"></div>
<div id="bkAsk"><p class="pay-copy">${c.t(c.ui.booking[cards ? 'confirmText' : 'requestText'])}</p>
${cards ? `<button class="btn btn-gold btn-block" type="button" id="payBtn">${u('pay')}</button><div class="or-rule">${u('or')}</div><button class="btn btn-primary btn-block" type="button" id="waBtn">${u('whatsapp')}</button>` : `<button class="btn btn-gold btn-block" type="button" id="waBtn">${icon('whatsapp')}${u('request')}</button>`}</div>
<div id="bkSent" class="bk-sent hidden"><h3 id="bkSentTitle" tabindex="-1">${u('sentTitle')}</h3><p>${u('sentText')}</p><dl><div><dt>${u('reference')}</dt><dd id="bkRef" dir="ltr"></dd></div><div><dt>${u('status')}</dt><dd>${u('statusWaiting')}</dd></div></dl><a class="btn btn-gold btn-block" id="bkAgain" href="#" target="_blank" rel="noopener">${icon('whatsapp')}${u('openAgain')}</a></div>
<p class="pay-alt"><a href="#inquiry">${u('emailInstead')}</a></p><p class="fine">${u('fine')}</p><div class="step-nav step-nav-center"><button class="link-back" type="button" data-goto="2">${u('edit')}</button></div></div></div>
<aside class="summary" aria-label="${u('summary')}"><h3>${u('summary')} <span class="cart-count" id="cartCount" hidden>0</span></h3><div id="cartList"><p class="cart-empty">${u('empty')}</p></div><div class="sum-row"><span>${u('subtotal')}</span><span id="sumSubtotal">${c.money(0)}</span></div><div class="sum-row total"><span>${u(cards ? 'deposit' : 'depositLater')}</span><span id="sumDeposit">${c.money(0)}</span></div><p class="pay-note">${icon('lock')}<span>${u('balance').replace('{balance}', `<b id="sumBalance">${c.money(0)}</b>`)}</span></p></aside></div></div></section>
<div class="bk-bar" id="bkBar" aria-live="polite"><div class="bk-bar-in"><div class="bk-bar-sum"><b id="barTotal">${c.money(0)}</b><span id="barCount"></span></div><button class="btn btn-gold" type="button" id="barBtn">${u('continue')}</button></div></div>
<div class="bk-toast" id="bkToast" role="status" aria-live="polite"></div><form id="payhereForm" method="post" action="" class="hidden" aria-hidden="true"></form>\n`; };

R.inquiry = (s, c) => { const u = k => c.u('inquiry.' + k), opt = { hint: c.u('inquiry.optional') }, req = { req: 1 };
  const kinds = ['', 'wooden-cabanas', 'mountain-bungalow', 'dormitory', 'packages', 'lessons', 'wellness', 'other'];
  const msg = { sending: 'sending', sent: 'sent', failed: 'failed', offline: 'offline', 'err-fix': 'errFix', 'err-name': 'errName', 'err-email': 'errEmail', 'err-message': 'errMessage' };
  return `<section class="sec sec-inquiry t-paper"><div class="wrap"><div class="index" id="inquiry"><div class="index-head"><header class="head"><h2>${u('title')}</h2><p>${u('text')} ${u('textMore')}</p></header></div><div>
<form class="panel inq-form" id="inqForm" novalidate><div class="field-row">${field('inqName', u('name'), '<input id="inqName" name="name" type="text" autocomplete="name" maxlength="80" required>', req)}${field('inqEmail', u('email'), '<input id="inqEmail" name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>', req)}</div>
<div class="field-row">${field('inqCheckin', u('checkin'), '<input id="inqCheckin" name="checkin" type="date">', opt)}${field('inqCheckout', u('checkout'), '<input id="inqCheckout" name="checkout" type="date">', opt)}</div>
<div class="field-row">${field('inqInterest', u('interest'), `<select id="inqInterest" name="interest">${kinds.map((k, n) => `<option value="${k}">${u('interest' + n)}</option>`).join('')}</select>`, opt)}${field('inqPhone', u('phone'), `<input id="inqPhone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="40" placeholder="${u('phoneExample')}">`, opt)}</div>
${field('inqMessage', u('message'), `<textarea id="inqMessage" name="message" rows="5" maxlength="4000" required placeholder="${u('messageExample')}"></textarea>`, req)}
<div class="inq-hp" aria-hidden="true"><label for="inqWebsite">Website</label><input id="inqWebsite" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<div class="btns"><button class="btn btn-primary" type="submit" id="inqSend">${u('send')}</button></div><p class="fine">${u('fine')} ${u('privacy')}</p><p class="inq-status" id="inqStatus" role="status" aria-live="polite" hidden></p></form>
<div class="panel inq-done" id="inqDone" tabindex="-1" hidden>${icon('check')}<h3>${u('doneTitle')}</h3><p>${u('doneText')}</p></div>
<noscript><div class="bk-fallback"><h4>${u('noScriptTitle')}</h4><p>${u('noScriptText')}</p><a class="btn btn-gold" ${c.link('email:')}>${c.raw(c.data.settings.contact.email)}</a></div></noscript>
<div id="inqStrings" hidden aria-hidden="true">${Object.keys(msg).map(k => `<span data-inq-msg="${k}">${u(msg[k])}</span>`).join('')}</div></div></div></div></section>\n`; };

R.contact = (s, c) => { const k = c.data.settings.contact; const row = (i, l, v, h) => `<a ${c.link(h)}>${icon(i)}<span><b>${l}</b><span>${c.raw(v)}</span></span></a>`;
  return `<section class="sec sec-contact t-deep" id="contact"><div class="wrap"><div class="contact-strip">${row('chat', 'WhatsApp', k.whatsappDisplay, 'whatsapp:availability')}${row('mail', c.u('general.email'), k.email, 'email:')}${k.instagram ? row('camera', 'Instagram', '@' + k.instagram, 'instagram:') : ''}${k.map ? `<a ${c.link(k.map)}>${icon('pin')}<span><b>${c.u('general.map')}</b><span>${c.t(k.address)}</span></span></a>` : ''}</div></div></section>\n`; };

R.thankyou = (s, c) => { const u = k => c.u('thankyou.' + k); const g = { idle: 'wave', checking: '', paid: 'check', pending: 'moon', failed: 'wave' };
  return `<section class="hero hero-thanks" id="top"><div class="hero-media">${img.tag(s.image, { eager: true, cls: 'slide on' }, c)}</div><div class="wrap ty-wrap">${Object.keys(g).map(k => `<div class="ty-state${k === 'idle' ? '' : ' hidden'}" data-ty="${k}"${k === 'idle' ? '' : ' aria-hidden="true"'}>${g[k] ? icon(g[k]) : '<span class="spin" aria-hidden="true"></span>'}<h1>${u(k + 'Title')}</h1><p class="lead">${u(k + 'Text')}</p></div>`).join('')}
<div class="ty-receipt hidden" id="tyReceipt" aria-hidden="true"><div class="ty-ref"><span>${u('reference')}</span><b id="tyOrder">—</b></div><div id="tyLines"></div><div class="sum-row"><span>${u('balance')}</span><span id="tyBalance">—</span></div><div class="sum-row total"><span>${u('deposit')}</span><span id="tyDeposit">—</span></div></div>
<div class="btns"><a class="btn btn-gold" ${c.link('whatsapp:booking')}>${u('whatsapp')}</a><a class="btn btn-ghost hidden" href="book.html" id="tyRetry">${u('retry')}</a><a class="btn btn-ghost" href="index.html" id="tyHome">${u('home')}</a></div></div></section>\n`; };

module.exports = { R, icon, arr };
