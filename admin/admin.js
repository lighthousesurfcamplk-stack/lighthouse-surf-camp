/* Light House Surf Camp admin: the screens
   ---------------------------------------------------------------------
   Every form here is drawn from schema.js. To make something new editable,
   describe it there; this file does not need to change. */
(function () {
  'use strict';
  const S = window.LHSC_STORE, X = window.LHSC_SCHEMA, icon = window.LHSC_ICONS, { C, P, I } = S;
  const $ = (q, r) => (r || document).querySelector(q);
  const state = { lang: 'en', open: {}, device: 'desktop', tab: 'edit', publishing: null };
  let uid = 0;

  /* h('p.small', {onclick}, 'text', child…): builds elements, never HTML
     strings, so nothing typed into a field can run as code. */
  function h(tag, at, ...kids) {
    const [name, ...cls] = tag.split('.'), el = document.createElement(name);
    if (cls.length) el.className = cls.join(' ');
    if (name === 'button') el.type = 'button';
    for (const k in at || {}) {
      const v = at[k]; if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(3).forEach(k => { if (k != null && k !== false) el.append(k); });
    return el;
  }
  const ic = n => { const t = document.createElement('template'); t.innerHTML = icon(n); const e = t.content.firstChild; e.setAttribute('aria-hidden', 'true'); return e; };
  const strip = s => { const t = new DOMParser().parseFromString(String(s || ''), 'text/html'); return t.body.textContent.trim(); };
  const btn = (label, onclick, cls, i) => h('button.b' + (cls ? '.' + cls : ''), { onclick }, i && ic(i), label);
  const ibtn = (i, label, onclick, disabled) => h('button.ib', { onclick, 'aria-label': label, title: label, disabled }, ic(i));
  const page = id => (X.PAGES.find(p => p[0] === id) || [])[1];
  const fileLabel = f => {
    const m = f.match(/pages\/(.+)\.json/); if (m) return page(m[1]);
    const t = f.match(/^i18n\/(.+)\.json/); if (t) return S.TONGUES.find(x => x[0] === t[1])[1] + ' translation';
    return { settings: 'Settings', packages: 'Packages', experiences: 'Rooms & prices', reviews: 'Reviews', navigation: 'Menu & footer', ui: 'Forms & messages' }[f.slice(8, -5)];
  };

  function toast(msg, action, fn, bad) {
    const t = h('div.toast' + (bad ? '.bad' : ''), null, h('span', null, msg), action && h('button', { onclick: () => { t.remove(); fn(); } }, action), ibtn('x', 'Dismiss', () => t.remove()));
    $('#toasts').append(t); setTimeout(() => t.remove(), bad ? 12000 : 7000);
  }
  function dialog(title, cls) {
    const id = 'd' + ++uid, body = h('div.dlg-body'), d = h('dialog.dlg' + (cls ? '.' + cls : ''), { 'aria-labelledby': id },
      h('header', null, h('h2', { id }, title), ibtn('x', 'Close', () => d.close())), body);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('mousedown', e => { if (e.target === d) d.close(); });
    document.body.append(d); d.showModal();
    return { d, body, close: () => d.close() };
  }
  function ask(title, text, yes, fn) {
    const { body, close } = dialog(title, 'small');
    body.append(h('p', null, text), h('div.row.end', null, btn('Cancel', close, 'quiet'), btn(yes, () => { close(); fn(); }, 'danger')));
  }

  /* ================= Fields ================= */
  const wrap = (label, id, control, help, extra) => h('div.f', null, h('div.f-top', null, h('label', { for: id }, label), extra), control, help && h('p.help', { id: id + 'h' }, help));

  function input(long, id, value, on, more) {
    return h(long ? 'textarea' : 'input', Object.assign({ id, value: value == null ? '' : value, rows: long ? 3 : null, type: long ? null : 'text', autocomplete: 'off', oninput: e => on(e.target.value) }, more));
  }
  /* English text: every keystroke updates the draft; leaving the field moves
     the translations along to the new sentence. */
  function english(long, id, get, set, fixed, more) {
    let before = get() || '';
    return input(long, id, before, v => { set(v); S.touch(); }, Object.assign({ onchange: e => { if (!fixed) S.carry(before, e.target.value); before = e.target.value; } }, more));
  }
  /* The same sentence in another language, with the English above it. */
  function translated(label, key, long) {
    if (!key || !S.worded(key)) return null;
    const l = state.lang, id = 'f' + ++uid, box = h('div.f.tr');
    const draw = () => {
      const d = S.docs[I(l)], stale = S.staleOf(l).includes(key), missing = !d[key];
      const el = input(long || key.length > 70, id, d[key] || '', v => { S.translate(l, key, v); note.replaceChildren(...status()); }, { lang: l, dir: l === 'he' ? 'rtl' : null });
      const status = () => {
        if (!S.docs[I(l)][key]) return [h('span.flag', null, 'Not translated: guests see English')];
        if (S.staleOf(l).includes(key)) return [h('span.flag', null, 'English changed since this was written'), btn('It is still right', () => { S.setStale(l, key, false); S.touch(); note.replaceChildren(); }, 'link')];
        return [];
      };
      const note = h('div.note', null, stale || missing ? status() : null);
      box.replaceChildren(h('label', { for: id }, label), h('p.src', { lang: 'en' }, key), el, note);
    };
    draw(); return box;
  }

  function textField(fd, obj, k) {
    const v = obj[k], long = fd.type === 'area' || fd.long || String(v || '').length > 90;
    if (state.lang !== 'en') return fd.fixed ? null : translated(fd.label, v, long);
    const id = 'f' + ++uid, accent = /<em>/.test(fd.help || '');
    const count = fd.max && h('span.count'), tally = s => { if (count) { count.textContent = strip(s).length + ' of ' + fd.max; count.classList.toggle('over', strip(s).length > fd.max); } };
    const el = english(long, id, () => obj[k], x => { obj[k] = x; tally(x); }, fd.fixed, { 'aria-describedby': fd.help && !accent ? id + 'h' : null });
    tally(v);
    const mark = accent && h('button.mini', { title: 'Select words in the heading first', onclick: () => {
      const a = el.selectionStart, b = el.selectionEnd, t = el.value;
      if (a === b) { toast('Select the words you want in the accent colour, then press Accent.'); return; }
      const was = t, sel = t.slice(a, b);
      el.value = /<\/?em>/.test(sel) ? t.slice(0, a) + sel.replace(/<\/?em>/g, '') + t.slice(b) : t.slice(0, a) + '<em>' + sel + '</em>' + t.slice(b);
      if (el.value !== was) { el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); }
    } }, 'Accent');
    return wrap(fd.label, id, el, accent ? null : fd.help, count || mark);
  }

  function linkChoices() {
    const out = X.PAGES.filter(p => p[0] !== 'thank-you').map(p => [p[0] + '.html', page(p[0]) + ' page']);
    X.PAGES.forEach(p => S.docs[P(p[0])].sections.forEach(s => { if (s.anchor) out.push([p[0] + '.html#' + s.anchor, page(p[0]) + ', ' + (strip(s.title) || s.anchor)]); }));
    S.docs[C('experiences')].items.filter(i => i.category === 'stay').forEach(i => out.push(['stay.html#' + i.id, 'Stay, ' + i.name]));
    return out.concat([['whatsapp:availability', 'WhatsApp, availability question'], ['whatsapp:booking', 'WhatsApp, booking question'], ['whatsapp2:', 'Second WhatsApp number'], ['email:', 'Email'], ['instagram:', 'Instagram']]);
  }
  function linkField(fd, obj, k, reveal) {
    if (state.lang !== 'en') return null;
    const id = 'f' + ++uid, list = linkChoices(), v = obj[k] || '', known = !v || list.some(x => x[0] === v);
    const own = h('input', { value: known ? '' : v, type: 'text', placeholder: 'https://… or #section', 'aria-label': fd.label + ': address', hidden: known, oninput: e => { obj[k] = e.target.value.trim(); S.touch(); } });
    const sel = h('select', { id, onchange: e => { const o = e.target.value === '*'; own.hidden = !o; obj[k] = o ? own.value : e.target.value; if (o) own.focus(); S.touch(); } },
      h('option', { value: '' }, 'Nothing'), list.map(x => h('option', { value: x[0] }, x[1])), h('option', { value: '*' }, 'Another address…'));
    sel.value = known ? v : '*';
    return wrap(fd.label, id, h('div.stack', null, sel, own), fd.help);
  }

  /* One photograph: thumbnail, replace (click or drop), description. */
  function picture(get, set, label, optional) {
    const box = h('div.pic');
    const swap = src => { set(src); S.touch(); draw(); };
    const draw = () => {
      const src = get(), im = src && h('img', { src: S.thumb(src), alt: '', loading: 'lazy' });
      if (im) im.onerror = () => { im.replaceWith(h('span.gone', null, 'Shows here once the site has updated')); };
      box.replaceChildren(h('button.pic-img', { 'aria-label': (src ? 'Replace ' : 'Choose ') + label.toLowerCase(), onclick: () => picker(swap) }, im || h('span.none', null, ic('camera'), 'Choose a photo')),
        h('div.pic-side', null, h('div.row', null, btn(src ? 'Replace' : 'Choose', () => picker(swap), '', 'upload'), src && optional && btn('Remove', () => swap(''), 'quiet')),
          h('p.help', null, 'Or drop a photo from your computer here.')));
    };
    drop(box, async f => { const u = await upload(f.slice(0, 1)); if (u[0]) swap(u[0].src); });
    draw(); return box;
  }
  /* ---------- Framing ----------
     Which part of a photo stays in view. Writes the five fields in KEYS onto the photo `get()` returns, and removes whichever is at its
     ordinary value, so a photo put back as it was counts as unchanged. */
  const FRAME = window.LHSC_FRAME, KEYS = ['position', 'mobilePosition', 'fit', 'zoom', 'mobileZoom'];
  const kept = {};   // framing of a photo that was swapped out, in case it returns
  /* A new photo starts centred; the point chosen for the old one means nothing. */
  function swapPhoto(img, src) {
    if (img.src === src) return img;
    if (img.src) { kept[img.src] = {}; KEYS.forEach(k => { if (img[k] != null) kept[img.src][k] = img[k]; }); }
    KEYS.forEach(k => { delete img[k]; }); img.src = src;
    return Object.assign(img, kept[src]);
  }
  const PRESETS = ['Top left', 'Top', 'Top right', 'Left', 'Centre', 'Right', 'Bottom left', 'Bottom', 'Bottom right'];

  function framing(get, fd, open) {
    const natural = !!fd.natural, [wide, tall] = fd.shape || [0, 0], only = !natural && !wide;   // only: seen on phones alone
    const parts = [], note = h('span.count'), sync = () => parts.forEach(p => p());
    const put = (k, v) => { const i = get(); if (v == null) delete i[k]; else i[k] = v; };
    const done = () => { sync(); S.touch(); patchSoon(); };
    const split = () => !!(FRAME.point(get().mobilePosition) || get().mobileZoom);
    let apart = split();

    /* The whole photo with a marker on it, the nine presets, two sliders. */
    function pointer(phone) {
      const at = () => { const p = FRAME.place(get(), phone); return [p.x, p.y]; };
      const set = (x, y) => {
        const c = n => Math.round(Math.min(100, Math.max(0, n))), v = c(x) + '% ' + c(y) + '%';
        if (phone) put('mobilePosition', v === (get().position || '50% 50%') ? null : v); else put('position', v === '50% 50%' ? null : v);
        if (apart && !only) pv.device && pv.device(phone ? 'phone' : 'desktop');
        done();
      };
      const mark = h('button.mark', { 'aria-label': 'Point to keep in view' + (phone ? ' on phones' : '') + '. Move it with the arrow keys.', onkeydown: e => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
        e.preventDefault(); const [x, y] = at(), n = e.shiftKey ? 10 : 1; set(x + d[0] * n, y + d[1] * n);
      } });
      const im = h('img', { alt: '', draggable: 'false' });
      const stage = h('div.aimer', null, im, mark), from = e => { const r = im.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); };
      stage.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); stage.setPointerCapture(e.pointerId); mark.focus({ preventScroll: true }); from(e); });
      stage.addEventListener('pointermove', e => { if (stage.hasPointerCapture(e.pointerId)) from(e); });
      const nine = PRESETS.map((n, i) => { const x = i % 3 * 50, y = Math.floor(i / 3) * 50; return [h('button', { 'aria-label': n, title: n, onclick: () => set(x, y) }, h('i')), x, y]; });
      const slide = (axis, name) => {
        const id = 'f' + ++uid, r = h('input', { id, type: 'range', min: 0, max: 100, step: 1, oninput: e => { const p = at(); p[axis] = +e.target.value; set(p[0], p[1]); } }), out = h('output', { for: id });
        parts.push(() => { const v = at()[axis]; r.value = v; out.textContent = Math.round(v) + '%'; });
        return h('div.slide', null, h('label', { for: id }, name), r, out);
      };
      parts.push(() => {
        const [x, y] = at(), src = S.thumb(get().src); if (im.getAttribute('src') !== src) im.src = src;
        mark.style.left = x + '%'; mark.style.top = y + '%';
        nine.forEach(([b, px, py]) => b.setAttribute('aria-pressed', String(px === x && py === y)));
      });
      return h('div.point', null, stage, h('div.aim', null, h('div.nine', { role: 'group', 'aria-label': 'Quick positions' }, nine.map(n => n[0])), h('div.slides', null, slide(0, 'Across'), slide(1, 'Down'))));
    }

    /* What a guest will see, in the real shape of the frame. */
    function sample(phone) {
      const ratio = phone ? tall : wide, H = phone ? 132 : Math.min(120, 250 / ratio), im = h('img', { alt: '' });
      const box = h('div.sample' + (fd.banner ? '.banner' : ''), { style: `height:${H}px;width:${H * ratio}px` }, im), nav = 84 * H * ratio / (phone ? 390 : 1280);
      if (fd.banner) box.style.setProperty('--nav', nav + 'px');
      parts.push(() => {
        const p = FRAME.place(get(), phone), src = S.thumb(get().src); if (im.getAttribute('src') !== src) im.src = src;
        const down = fd.banner && !p.whole ? `min(0px, calc(${p.y}% + ${nav * Math.max(0, 1 - p.y / 50)}px))` : p.y + '%';   // same sum as .hero-media .fr in style.css
        im.style.cssText = `object-fit:${p.whole ? 'contain' : 'cover'};object-position:${p.x}% ${down};transform-origin:${p.x}% ${p.y}%;scale:${p.zoom}`;
      });
      return h('figure', null, box, h('figcaption', null, phone ? 'Phone' : 'Computer'));
    }

    /* A phone zoom equal to the ordinary one is not worth storing. */
    function zoomer(phone) {
      const id = 'f' + ++uid, out = h('output', { for: id }), r = h('input', { id, type: 'range', min: 1, max: 1.5, step: .05, oninput: e => {
        const v = Math.round(e.target.value * 100) / 100;
        if (phone) put('mobileZoom', v === (get().zoom || 1) ? null : v); else put('zoom', v > 1 ? v : null);
        if (apart && !only) pv.device && pv.device(phone ? 'phone' : 'desktop');
        done();
      } });
      parts.push(() => { const z = FRAME.place(get(), phone).zoom; r.value = z; out.textContent = Math.round(z * 100) + '%'; });
      return h('div.slide', null, h('label', { for: id }, 'Zoom'), r, out);
    }

    const sep = h('div.point'), sepId = 'f' + ++uid, sw = h('input', { id: sepId, type: 'checkbox', checked: apart, onchange: e => { apart = e.target.checked; if (!apart) ['mobilePosition', 'mobileZoom'].forEach(k => put(k, null)); drawPhone(); done(); } });
    let base = -1;   // where the phone part's updaters start in `parts`
    const drawPhone = () => { sw.checked = apart; if (base >= 0) parts.length = base; const n = base = parts.length; sep.replaceChildren(...(apart ? [pointer(true), zoomer(true)] : [])); parts.slice(n).forEach(p => p()); };
    const fits = [['', 'Fill the frame', 'Cover: the edges may be cropped'], ['contain', 'Show it all', 'Contain: may leave bars at the sides']].map(([v, l, t]) => { const b = h('button', { title: t, onclick: () => { put('fit', v || null); done(); } }, l); parts.push(() => b.setAttribute('aria-pressed', String((get().fit === 'contain') === !!v))); return b; });
    const reset = btn('Reset to default', () => { KEYS.forEach(k => put(k, null)); apart = false; drawPhone(); done(); }, 'quiet');
    parts.push(() => { const on = FRAME.framed(get()); note.textContent = on ? 'Adjusted' : 'Centred'; reset.disabled = !on; });

    const el = h('details.framing', { open: !!open }, h('summary', null, 'Framing ', note),
      h('div.framing-in', null,
        h('p.help', null, natural ? 'Gallery photos are always shown whole. Zoom in to crop one; the marker is the point it closes in on.' : 'Click the part of the photo that must stay in view, or drag the marker.' + (fd.banner ? ' Room is left for the menu at the top.' : '')),
        pointer(false), zoomer(false),
        !natural && h('div.samples', null, !only && sample(false), sample(true)),
        !only && !natural && h('div.check', null, sw, h('label', { for: sepId }, 'Use separate framing on phones')), sep,
        !natural && h('div.seg', { role: 'group', 'aria-label': 'How the photo fills its frame' }, fits), h('div', null, reset)));
    drawPhone(); sync(); return el;
  }
  /* The panel under a picker; it comes and goes with the photo itself. */
  function framed(get, fd, open) {
    const box = h('div'); let was;
    const draw = () => { const src = (get() || {}).src; if (src === was) return; const o = box.firstChild ? box.firstChild.open : open; was = src; box.replaceChildren(...(src ? [framing(get, fd, o)] : [])); };
    draw(); return [box, draw];
  }
  function imageField(fd, obj, k) {
    const val = () => obj[k] || {};
    if (state.lang !== 'en') return val().alt ? translated(fd.label + ': description', val().alt) : null;
    const id = 'f' + ++uid;
    const set = (key, v) => { obj[k] = Object.assign({ src: '', alt: '' }, obj[k], { [key]: v }); };
    const [frame, reframe] = fd.frame === false ? [] : framed(() => obj[k], fd);
    const swap = v => { obj[k] = swapPhoto(Object.assign({ src: '', alt: '' }, obj[k]), v); if (reframe) reframe(); };
    return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label)), picture(() => val().src, swap, fd.label, true), frame,
      h('label.sub', { for: id }, 'What the photo shows'), english(false, id, () => val().alt, v => set('alt', v), false, { placeholder: 'Read aloud to blind guests, and by Google' }), fd.help && h('p.help', null, fd.help));
  }
  function fileField(fd, obj, k) {
    if (state.lang !== 'en') return null;
    if (fd.image) return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label)), picture(() => obj[k], v => { obj[k] = v; }, fd.label, k !== 'favicon'), fd.help && h('p.help', null, fd.help));
    const name = h('span.path'), draw = () => { name.textContent = obj[k] ? obj[k].split('/').pop() : 'No video'; clear.hidden = !obj[k]; };
    const inp = h('input', { type: 'file', accept: (fd.video || 'mp4').split(' ').map(x => '.' + x).join(','), hidden: true, onchange: async e => { if (!e.target.files[0]) return; try { obj[k] = (await S.addVideo(e.target.files[0], fd.video, fd.max)).src; S.touch(); draw(); } catch (x) { toast(x.message, 0, 0, 1); } e.target.value = ''; } });
    const clear = btn('Remove', () => { obj[k] = ''; S.touch(); draw(); }, 'quiet'); draw();
    return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label)), h('div.row', null, name, btn('Choose video', () => inp.click(), '', 'upload'), clear, inp), fd.help && h('p.help', null, fd.help));
  }

  /* Shared list behaviour: move, remove with undo, drag by the handle. */
  function mover(list, i, redraw, what) {
    const shift = d => { const [x] = list.splice(i, 1); list.splice(i + d, 0, x); S.touch(); redraw(); };
    return [ibtn('up', 'Move ' + what + ' up', () => shift(-1), i === 0), ibtn('down', 'Move ' + what + ' down', () => shift(1), i === list.length - 1),
      ibtn('trash', 'Remove ' + what, () => { const [x] = list.splice(i, 1); S.touch(); redraw(); toast('Removed ' + what + '.', 'Undo', () => { list.splice(i, 0, x); S.touch(); redraw(); }); })];
  }
  let dragged = null;
  function draggable(el, list, i, redraw, handle) {
    (handle || el).addEventListener('pointerdown', () => { el.draggable = true; });
    el.addEventListener('dragstart', e => { dragged = { list, i }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); e.stopPropagation(); });
    el.addEventListener('dragend', () => { dragged = null; el.draggable = false; });
    el.addEventListener('dragover', e => { if (dragged && dragged.list === list) { e.preventDefault(); e.stopPropagation(); el.classList.add('over'); } });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', e => { if (!dragged || dragged.list !== list) return; e.preventDefault(); e.stopPropagation(); const [x] = list.splice(dragged.i, 1); list.splice(i, 0, x); dragged = null; S.touch(); redraw(); });
  }

  function stringsField(fd, obj, k) {
    const get = () => obj[k] || [];
    if (state.lang !== 'en') { const l = get().map((s, i) => translated(fd.label + ' ' + (i + 1), s, fd.long)).filter(Boolean); return l.length ? h('div.set', null, l) : null; }
    const box = h('div.lines');
    const draw = focus => {
      const l = get();
      box.replaceChildren(...l.map((s, i) => h('div.line', null, english(fd.long, 'f' + ++uid, () => l[i], v => { l[i] = v; }, false, { 'aria-label': fd.label + ' ' + (i + 1) }), h('div.tools', null, mover(l, i, draw, 'line')))),
        btn('Add a line', () => { obj[k] = get(); obj[k].push(''); S.touch(); draw(true); }, 'quiet', 'plus'));
      if (focus === true) { const a = box.querySelectorAll('input,textarea'); a[a.length - 1].focus(); }
    };
    draw();
    return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label)), box, fd.help && h('p.help', null, fd.help));
  }

  function photosField(fd, obj, k) {
    /* A list the page never had joins the content only once it holds something. */
    const own = obj[k] || [], get = () => obj[k] || own;
    const keep = () => { obj[k] = get(); };
    if (state.lang !== 'en') { const l = get().map((x, i) => translated('Photo ' + (i + 1), x.alt)).filter(Boolean); return l.length ? h('div.set', null, l) : null; }
    const grid = h('div.shots');
    const add = srcs => { keep(); srcs.forEach(src => get().push({ src, alt: '' })); S.touch(); draw(); };
    const draw = () => {
      const l = get();
      grid.replaceChildren(...l.map((x, i) => {
        const b = h('button.shot', { 'aria-label': 'Photo ' + (i + 1) + ': ' + (x.alt || 'no description yet') + '. Edit', onclick: () => edit(i) }, h('img', { src: S.thumb(x.src), alt: '', loading: 'lazy', draggable: 'false' }), !x.alt && h('span.tagline', null, 'Needs a description'));
        draggable(b, l, i, draw); return b;
      }), h('button.shot.add', { onclick: () => picker(add, true) }, ic('plus'), 'Add photos'));
    };
    const edit = i => {
      const l = get(), x = l[i], { body, close } = dialog('Photo ' + (i + 1) + ' of ' + l.length, 'small beside'), id = 'f' + ++uid;
      const go = to => { l.splice(i, 1); l.splice(to, 0, x); S.touch(); draw(); close(); edit(to); };
      const [frame, reframe] = framed(() => x, fd, true);
      body.append(picture(() => x.src, v => { swapPhoto(x, v); reframe(); draw(); }, 'Photo'), frame, h('div.f', null, h('label', { for: id }, 'What the photo shows'), english(true, id, () => x.alt, v => { x.alt = v; }, false, { onblur: draw })),
        h('div.row', null, ibtn('left', 'Move earlier', () => go(i - 1), i === 0), ibtn('right', 'Move later', () => go(i + 1), i === l.length - 1),
          btn('Remove', () => { l.splice(i, 1); S.touch(); draw(); close(); toast('Photo removed from this page.', 'Undo', () => { l.splice(i, 0, x); S.touch(); draw(); }); }, 'quiet', 'trash'), h('span.grow'), btn('Done', close, 'main')));
    };
    drop(grid, async f => add((await upload(f)).map(u => u.src)));
    draw();
    return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label), h('span.count', null, 'Drag to reorder')), grid, fd.help && h('p.help', null, fd.help));
  }

  function itemsField(fd, obj, k, ctx) {
    if (fd.image) return photosField(fd, obj, k);
    const own = obj[k] || [], get = () => obj[k] || own, open = new Set();
    const nameOf = (x, i) => strip(x[fd.titleKey]) || fd.label.replace(/s$/, '') + ' ' + (i + 1);
    if (state.lang !== 'en') { const l = (obj[k] || []).map((x, i) => { const f = fields(fd.fields, x, ctx); return f.length ? h('fieldset.set', null, h('legend', null, nameOf(x, i)), f) : null; }).filter(Boolean); return l.length ? h('div', null, l) : null; }
    const box = h('div.rows');
    const draw = () => {
      const l = get();
      box.replaceChildren(...l.map((x, i) => foldRow({ title: () => nameOf(x, i), img: x.image && x.image.src, open, key: x, body: () => fields(fd.fields, x, ctx), tools: mover(l, i, draw, nameOf(x, i)), list: l, i, redraw: draw })),
        btn('Add to ' + fd.label.toLowerCase(), () => { const x = {}; obj[k] = get(); obj[k].push(x); open.add(x); S.touch(); draw(); }, 'quiet', 'plus'));
    };
    draw();
    return h('div.f', { role: 'group', 'aria-label': fd.label }, h('div.f-top', null, h('span.lab', null, fd.label)), fd.help && h('p.help', null, fd.help), box);
  }
  /* A row that opens to its form. The form is only built when opened. */
  function foldRow(o) {
    const id = 'r' + ++uid, body = h('div.fold-body', { id }), title = h('span.t', null, o.title());
    const head = h('button.fold-head', { 'aria-controls': id, onclick: () => set(!o.open.has(o.key)) }, ic('right'), o.img && h('img', { src: S.thumb(o.img), alt: '', loading: 'lazy' }), title, o.meta && h('span.m', null, o.meta()));
    const grip = o.list && h('span.grip', { 'aria-hidden': 'true' }, ic('grip'));
    const el = h('div.fold' + (o.off ? '.off' : ''), null, h('div.fold-top', null, grip, head, h('div.tools', null, o.tools)), body);
    const set = on => {
      if (on) o.open.add(o.key); else o.open.delete(o.key);
      el.classList.toggle('open', on); head.setAttribute('aria-expanded', on); body.hidden = !on;
      if (on && !body.firstChild) body.append(...o.body()); if (on && o.onopen) o.onopen();
    };
    body.addEventListener('input', () => { title.textContent = o.title(); if (o.meta) $('.m', head).textContent = o.meta(); });
    if (o.list) draggable(el, o.list, o.i, o.redraw, grip);
    const on = o.open.has(o.key); el.classList.toggle('open', on); head.setAttribute('aria-expanded', on); body.hidden = !on; if (on) body.append(...o.body());
    el.openRow = () => set(true);
    return el;
  }

  function toggle(label, on, set, help) {
    const id = 'f' + ++uid;
    return h('div.f.check', null, h('input', { id, type: 'checkbox', checked: on, onchange: e => { set(e.target.checked); S.touch(); } }), h('label', { for: id }, label), help && h('p.help', null, help));
  }

  function field(fd, obj, ctx) {
    ctx = ctx || {}; const k = fd.k, en = state.lang === 'en';
    if (fd.only && ctx.page !== fd.only) return null;
    if (fd.type === 'text' || fd.type === 'area') return textField(fd, obj, k);
    if (fd.type === 'strings') return stringsField(fd, obj, k);
    if (fd.type === 'image') return imageField(fd, obj, k);
    if (fd.type === 'items') return itemsField(fd, obj, k, ctx);
    if (fd.type === 'group') {
      const g = obj[k] || {}, l = fields(fd.fields, g, ctx); if (!l.length) return null;
      const el = h('fieldset.set', null, h('legend', null, fd.label), l);
      if (en) { const keep = () => { if (Object.values(g).some(Boolean)) obj[k] = g; else delete obj[k]; S.touch(); }; el.addEventListener('input', keep); el.addEventListener('change', keep); }
      return el;
    }
    if (!en) return null;
    if (fd.type === 'link') return linkField(fd, obj, k);
    if (fd.type === 'file') return fileField(fd, obj, k);
    if (fd.type === 'toggle') return toggle(fd.label, obj[k] == null ? !!fd.def : !!obj[k], v => { obj[k] = v; if (ctx.redraw) ctx.redraw(); }, fd.help);
    const id = 'f' + ++uid;
    if (fd.type === 'number') {
      const pc = fd.percent, sym = S.docs[C('settings')].booking.currencySymbol, max = pc ? 100 : fd.max;
      const el = h('input', { id, type: 'number', inputmode: 'decimal', step: 'any', min: fd.min || 0, max, value: obj[k] == null ? '' : pc ? Math.round(obj[k] * 1000) / 10 : obj[k],
        oninput: e => { const v = parseFloat(e.target.value), ok = v >= (fd.min || 0) && (max == null || v <= max); el.toggleAttribute('aria-invalid', !ok); bad.hidden = ok; if (ok) { obj[k] = pc ? Math.round(v * 10) / 1000 : v; S.touch(); } } });
      const bad = h('p.err', { hidden: true }, max == null ? 'Type a number, 0 or more. The last good value is kept.' : 'Type a number from ' + (fd.min || 0) + ' to ' + max + '. The last good value is kept.');
      return wrap(fd.label, id, h('div.stack', null, h('div.num', null, fd.money && h('span', null, sym), el, pc && h('span', null, '%')), bad), fd.help);
    }
    if (fd.type === 'icon') {
      const b = h('button.iconpick', { id, onclick: () => {
        const { body, close } = dialog('Choose an icon', 'small');
        body.append(h('div.icons', null, X.ICONS.map(n => h('button.ib', { 'aria-label': n, title: n, 'aria-pressed': String(obj[k] === n), onclick: () => { obj[k] = n; S.touch(); draw(); close(); } }, ic(n)))));
      } });
      const draw = () => b.replaceChildren(obj[k] ? ic(obj[k]) : '', 'Change'); draw();
      return wrap(fd.label, id, b);
    }
    const opts = fd.type === 'product' ? [['', 'No, I will type it']].concat(S.docs[C('experiences')].items.concat(S.docs[C('packages')].items).map(i => [i.id, i.name + ', ' + S.docs[C('settings')].booking.currencySymbol + i.price])) : fd.options;
    const sel = h('select', { id, onchange: e => { obj[k] = e.target.value; S.touch(); } }, opts.map(o => h('option', { value: o[0] }, o[1])));
    sel.value = obj[k] || opts[0][0];
    return wrap(fd.label, id, sel, fd.help);
  }
  function fields(list, obj, ctx) {
    const show = fd => !fd.when || !obj[fd.when.slice(1)];
    const main = list.filter(f => !f.advanced && show(f)).map(f => field(f, obj, ctx)).filter(Boolean);
    const more = list.filter(f => f.advanced).map(f => field(f, obj, ctx)).filter(Boolean);
    if (more.length) main.push(h('details.more', null, h('summary', null, 'More options'), more));
    return main;
  }

  /* ================= Photos ================= */
  function drop(el, fn) {
    const has = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    el.addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); e.stopPropagation(); el.classList.add('dropping'); } });
    el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('dropping'); });
    el.addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); e.stopPropagation(); el.classList.remove('dropping'); fn([...e.dataTransfer.files]); });
  }
  async function upload(files) {
    const out = [], t = h('div.toast', null, h('span', null, 'Preparing photos…')); $('#toasts').append(t);
    for (const f of files) {
      t.firstChild.textContent = 'Preparing ' + (out.length + 1) + ' of ' + files.length + '…';
      try { out.push(await S.addImage(f)); } catch (e) { toast(e.message, 0, 0, 1); }
    }
    t.remove(); return out;
  }
  function library(onpick, many) {
    const chosen = [], q = h('input', { type: 'search', placeholder: 'Search by file name', 'aria-label': 'Search photos', oninput: () => { shown = 60; draw(); } });
    const only = h('select', { 'aria-label': 'Filter photos', onchange: () => { shown = 60; draw(); } }, [['', 'All photos'], ['used', 'On the website'], ['unused', 'Not used'], ['new', 'Waiting to be published']].map(o => h('option', { value: o[0] }, o[1])));
    const inp = h('input', { type: 'file', accept: 'image/*', multiple: many || !onpick, hidden: true, onchange: async e => { const f = [...e.target.files]; e.target.value = ''; await take(f); } });
    const grid = h('div.lib'), foot = h('div.lib-foot'), count = h('p.help'); let shown = 60;
    const take = async f => { const u = await upload(onpick && !many ? f.slice(0, 1) : f); if (onpick && u.length) onpick(many ? u.map(x => x.src) : u[0].src); else draw(); };
    const draw = () => {
      const use = S.usage(), s = q.value.trim().toLowerCase();
      const l = S.all().filter(x => x.src.toLowerCase().includes(s)).filter(x => ({ used: use[x.src], unused: !use[x.src], new: x.fresh }[only.value] || !only.value));
      count.textContent = l.length + (l.length === 1 ? ' photo' : ' photos');
      grid.replaceChildren(...l.slice(0, shown).map(x => h('button.lib-i', { 'aria-pressed': many ? String(chosen.includes(x.src)) : null, 'aria-label': x.src.split('/').pop(), onclick: () => {
        if (!onpick) return detail(x, draw);
        if (!many) return onpick(x.src);
        const at = chosen.indexOf(x.src); if (at < 0) chosen.push(x.src); else chosen.splice(at, 1); draw();
      } }, h('img', { src: S.thumb(x.src), alt: '', loading: 'lazy' }), h('span', null, x.fresh ? 'New' : use[x.src] ? '' : 'Not used'))));
      if (!l.length) grid.append(h('p.empty', null, s ? 'No photo has “' + q.value + '” in its name.' : 'No photos here yet. Drop some in, or press Upload.'));
      foot.replaceChildren(...[l.length > shown && btn('Show more', () => { shown += 90; draw(); }, 'quiet'), many && h('span.grow'), many && btn(chosen.length ? 'Add ' + chosen.length : 'Add', () => onpick(chosen), 'main')].filter(Boolean));
      if (many) foot.lastChild.disabled = !chosen.length;
    };
    const el = h('div.library', null, h('div.row.lib-bar', null, q, only, btn('Upload', () => inp.click(), 'main', 'upload'), inp), count, grid, foot);
    drop(el, take); draw(); return el;
  }
  function picker(fn, many) { const { body, close } = dialog(many ? 'Add photos' : 'Choose a photo', 'wide'); body.append(library(v => { fn(v); close(); }, many)); }
  function detail(x, redraw) {
    const { body, close } = dialog(x.src.split('/').pop(), 'small'), use = [...(S.usage()[x.src] || [])];
    /* One photo can sit in several frames, each with its own best crop. */
    const slots = S.slots(x.src), id = 'f' + ++uid, hold = h('div'); let now = slots[0];
    const pick = () => hold.replaceChildren(framing(() => now.img, now.fd, true)); if (now) pick();
    const place = h('select', { id, onchange: e => { now = slots[+e.target.value]; pick(); } }, slots.map((s, i) => h('option', { value: i }, s.where)));
    body.append(...[!slots.length && h('img.big', { src: S.thumb(x.src), alt: '' }), h('p.help', null, x.w ? x.w + ' × ' + x.h + ' pixels' : 'Drawing'),
      slots.length && h('div', null, slots.length > 1 && [h('label.lab', { for: id }, 'Framing for'), place], hold, slots.length > 1 && btn('Use this framing everywhere', () => {
        slots.forEach(s => { if (s !== now) KEYS.forEach(k => { if (now.img[k] == null) delete s.img[k]; else s.img[k] = now.img[k]; }); });
        S.touch(); toast('Same framing in all ' + slots.length + ' places.');
      }, 'quiet')),
      use.length ? h('div', null, h('p', null, 'Used on:'), h('ul.plain', null, use.map(u => h('li', null, u)))) : h('p', null, 'Not used anywhere on the website.'),
      h('div.row.end', null, use.length ? h('p.help', null, 'To delete it, replace it in those places first.') : btn('Delete photo', () => { close(); ask('Delete this photo?', 'It leaves the library when you next publish. Until then you can bring it back with Discard all.', 'Delete', () => { S.removeImage(x.src); redraw(); }); }, 'danger', 'trash'))].filter(Boolean));
  }

  /* ================= Preview ================= */
  const pv = { page: null, lang: null, timer: 0 };
  function preview() {
    const frame = h('iframe', { title: 'Preview of your draft', sandbox: 'allow-same-origin' }), hold = h('div.pv-hold', null, frame);
    const device = d => { state.device = d; tabs.forEach((t, i) => t.setAttribute('aria-pressed', String((i ? 'phone' : 'desktop') === d))); fit(); };
    const tabs = ['desktop', 'phone'].map(d => h('button.ib', { 'aria-label': d === 'desktop' ? 'Computer' : 'Phone', title: d === 'desktop' ? 'Computer' : 'Phone', 'aria-pressed': String(state.device === d), onclick: () => device(d) }, ic(d === 'desktop' ? 'screen' : 'phone')));
    const live = h('a.b.quiet', { target: '_blank', rel: 'noopener' }, ic('external'), 'Live page');
    const name = h('span.pv-name');
    const el = h('aside.pv', { 'aria-label': 'Preview' }, h('div.pv-bar', null, name, h('span.grow'), tabs, live), hold);
    const fit = () => { const w = state.device === 'phone' ? 390 : 1280, z = Math.min(1, hold.clientWidth / w) || 1; frame.style.cssText = `width:${w}px;height:${hold.clientHeight / z}px;transform:scale(${z});margin-inline:${state.device === 'phone' ? Math.max(0, (hold.clientWidth - w * z) / 2) : 0}px`; };
    new ResizeObserver(fit).observe(hold);
    frame.addEventListener('load', () => {
      const d = frame.contentDocument; if (!d || !d.body) return; tagSections(d);
      d.addEventListener('click', e => { e.preventDefault(); const s = e.target.closest('[data-sec]'); if (s && pv.onpick) pv.onpick(+s.dataset.sec); });
      if (pv.want != null) show(pv.want);
    });
    Object.assign(pv, { frame, name, live, page: null, html: null, device: d => { if (state.device !== d) device(d); } });
    return el;
  }
  function tagSections(d) {
    const w = d.createTreeWalker(d.body, NodeFilter.SHOW_COMMENT); let n;
    while ((n = w.nextNode())) { const m = n.data.match(/^sec:(\d+)$/); let e = n.nextSibling; if (m) while (e && e.nodeType !== 8) { if (e.nodeType === 1) e.dataset.sec = m[1]; e = e.nextSibling; } }
    if (!d.getElementById('adm')) { const s = d.createElement('style'); s.id = 'adm'; s.textContent = '[data-sec]{cursor:pointer}[data-sec].adm-on{outline:4px solid #C86843;outline-offset:-4px}.mobile-cta{position:static!important}'; d.head.append(s); }
  }
  function show(i) {
    pv.want = i; const d = pv.frame && pv.frame.contentDocument; if (!d) return;
    d.querySelectorAll('.adm-on').forEach(e => e.classList.remove('adm-on'));
    const e = i != null && d.querySelector(`[data-sec="${i}"]`); if (e) { e.classList.add('adm-on'); d.defaultView.scrollTo({ top: e.getBoundingClientRect().top + d.defaultView.scrollY - 60, behavior: 'smooth' }); }
  }
  function drawPreview(p) {
    if (!pv.frame || !pv.frame.isConnected) return;
    p = p || pv.next || 'index'; pv.next = p;
    let html; try { html = S.render(state.lang, p); } catch (e) { console.error(e); return; }
    pv.name.textContent = page(p) + (state.lang === 'en' ? '' : ', ' + S.TONGUES.find(t => t[0] === state.lang)[1]);
    const dir = { en: '', 'de-CH': 'ch/' }[state.lang]; pv.live.href = '/' + (dir == null ? state.lang + '/' : dir) + p + '.html';
    const d = pv.frame.contentDocument;
    if (pv.page === p && pv.lang === state.lang && pv.html === html) return;   // patchPreview got there first
    pv.html = html;
    if (pv.page === p && pv.lang === state.lang && d && d.body && d.body.firstElementChild) {
      d.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML; tagSections(d);
      const e = pv.want != null && d.querySelector(`[data-sec="${pv.want}"]`); if (e) e.classList.add('adm-on');
    } else pv.frame.srcdoc = html;
    pv.page = p; pv.lang = state.lang;
  }

  /* While a marker is dragged: move the photos in the preview without drawing
     the page again, once a frame at most. */
  let patching = false;
  function patchSoon() { if (!patching) { patching = true; requestAnimationFrame(() => { patching = false; patchPreview(); }); } }
  function patchPreview() {
    const d = pv.frame && pv.frame.isConnected && pv.frame.contentDocument; if (!d || !d.body || pv.html == null) return;
    let html; try { html = S.render(state.lang, pv.next); } catch (e) { console.error(e); return; }
    const all = r => [...r.querySelectorAll('img,video')], a = all(d), b = all(new DOMParser().parseFromString(html, 'text/html'));
    if (a.length !== b.length || a.some((x, i) => x.getAttribute('src') !== b[i].getAttribute('src'))) return;   // more has changed; the full redraw follows
    a.forEach((x, i) => ['class', 'style'].forEach(k => { const v = b[i].getAttribute(k); if (v === x.getAttribute(k)) return; if (v == null) x.removeAttribute(k); else x.setAttribute(k, v); }));
    /* Only claim the page is up to date if nothing but framing differs. */
    const bare = s => s.replace(/<(img|video)[^>]*>/g, ''); if (bare(html) === bare(pv.html)) pv.html = html;
  }

  /* ================= Screens ================= */
  const head = (title, sub, ...right) => h('header.top', null, h('div', null, h('h1', null, title), sub && h('p', null, sub)), h('div.row', null, right));
  function langPick() {
    const s = h('select.lang', { 'aria-label': 'Language you are editing', onchange: e => { state.lang = e.target.value; route(); } }, h('option', { value: 'en' }, 'English'), S.TONGUES.map(t => h('option', { value: t[0] }, t[1])));
    s.value = state.lang; return s;
  }
  const undo = files => { const b = btn('Undo changes here', () => ask('Undo your changes here?', 'This screen goes back to the last published version. Other screens keep their changes.', 'Undo changes', () => { S.discard(files); route(); }), 'quiet'); b.dataset.undo = files.join(); b.hidden = true; return b; };

  function split(title, sub, form, previewPage, files, right) {
    const t = state.lang === 'en' ? null : h('p.lang-note', null, 'You are editing the ' + S.TONGUES.find(x => x[0] === state.lang)[1] + ' words. Photos, prices and layout are shared by every language, so change those in English.');
    const tab = (k, l) => h('button', { 'aria-pressed': String(state.tab === k), onclick: () => { state.tab = k; route(); } }, l);
    view.replaceChildren(head(title, sub, right, undo(files), langPick()), h('div.tabs', null, tab('edit', 'Edit'), tab('see', 'Preview')), h('div.split', { 'data-tab': state.tab }, h('div.form', null, t, form), preview()));
    pv.want = null; pv.onpick = null; drawPreview(previewPage); flags();
  }

  function sectionTitle(s) { const T = X.SECTIONS[s.type]; return T ? T.label : s.type; }
  function pageScreen(id) {
    const file = P(id), d = S.docs[file]; if (!d) return home();
    const open = state.open[id] = state.open[id] || new Set(), box = h('div.sections');
    const draw = () => {
      const en = state.lang === 'en', rows = d.sections.map((s, i) => {
        const T = X.SECTIONS[s.type]; if (!T) return null;
        const ctx = { page: id }; let row;
        const body = () => { const w = h('div'); ctx.redraw = () => w.replaceChildren(...inside()); const inside = () => { const f = fields(T.fields, s, ctx); return [T.note && h('p.help', null, T.note), ...(f.length ? f : [!en && h('p.help', null, 'Nothing to translate here.')])].filter(Boolean); }; w.append(...inside()); return [w]; };
        const tools = en ? [ibtn(s.hidden ? 'eyeoff' : 'eye', s.hidden ? 'Hidden. Show on the website' : 'Shown. Hide from the website', () => { if (s.hidden) delete s.hidden; else s.hidden = true; S.touch(); draw(); })].concat(mover(d.sections, i, draw, sectionTitle(s).toLowerCase()).slice(0, T.single ? 2 : 3)) : null;
        row = foldRow({ title: () => sectionTitle(s), meta: () => s.hidden ? 'Hidden' : strip(s.title || s.text).slice(0, 60), open, key: s.id, off: s.hidden, body, tools, onopen: () => show(i), list: en ? d.sections : null, i, redraw: draw });
        return row;
      });
      const seo = foldRow({ title: () => 'Google and sharing', open, key: '$seo', body: () => fields(X.SEO, d.seo, { page: id }), meta: () => strip(d.seo.title) });
      box.replaceChildren(...rows.filter(Boolean), ...(en ? [btn('Add a section', () => addSection(d, open, draw), 'quiet', 'plus')] : []), seo);
      pv.onpick = i => { const r = rows[i]; if (!r) return; if (state.tab === 'see') { open.add(d.sections[i].id); state.tab = 'edit'; route(); return; } r.openRow(); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    };
    split(page(id), 'Open a section to edit it, or click it in the preview.', box, id, [file]); draw();
  }
  function addSection(d, open, draw) {
    const { body, close } = dialog('Add a section', 'small');
    body.append(h('div.choices', null, Object.keys(X.SECTIONS).filter(t => !X.SECTIONS[t].single).map(t => h('button', { onclick: () => {
      let n = 1; while (d.sections.some(s => s.id === t + '-' + n)) n++;
      const s = { id: t + '-' + n, type: t }; if (X.SECTIONS[t].fields.some(f => f.k === 'theme')) s.theme = 'paper';
      /* Closing banners stay last. */
      const last = d.sections.length && d.sections[d.sections.length - 1].type === 'cta' ? d.sections.length - 1 : d.sections.length;
      d.sections.splice(last, 0, s); open.add(s.id); S.touch(); close(); draw();
    } }, X.SECTIONS[t].label))));
  }

  const freshId = name => { const all = S.docs[C('experiences')].items.concat(S.docs[C('packages')].items).map(i => i.id), b = S.slug(name); let id = b, n = 2; while (all.includes(id)) id = b + '-' + n++; return id; };
  const money = n => S.docs[C('settings')].booking.currencySymbol + n;
  const mentions = id => { const out = []; X.PAGES.forEach(p => { const t = JSON.stringify(S.docs[P(p[0])]); if (t.includes('{price:' + id + '}') || t.includes('"product":"' + id + '"') || t.includes('#' + id + '"')) out.push(page(p[0])); }); return out; };
  /* Rooms, lessons, treatments and packages: the same list with a different form. */
  function products(items, form, make, word) {
    const box = h('div.rows'), open = new Set();
    const draw = () => {
      const l = items.get(), en = state.lang === 'en';
      box.replaceChildren(...l.map((x, i) => foldRow({ title: () => x.name, meta: () => (x.active === false ? 'Hidden, ' : '') + (x.priceLabel || money(x.price)), img: x.image && x.image.src, off: x.active === false, open, key: x.id, body: () => fields(form, x),
        tools: en ? [ibtn('up', 'Move ' + x.name + ' up', () => { items.move(x, -1); S.touch(); draw(); }, !i), ibtn('down', 'Move ' + x.name + ' down', () => { items.move(x, 1); S.touch(); draw(); }, i === l.length - 1),
          ibtn('trash', 'Delete ' + x.name, () => { const at = mentions(x.id); ask('Delete ' + x.name + '?', at.length ? 'Its price or link is also used on: ' + at.join(', ') + '. Those places would lose it. Switching off “Show on the website” is safer.' : 'It disappears from the website and the booking form when you publish.', 'Delete', () => { items.cut(x); S.touch(); draw(); }); })] : null })),
        en ? btn('Add ' + word, () => { const x = make(); items.add(x); open.add(x.id); S.touch(); draw(); }, 'quiet', 'plus') : '');
    };
    draw(); return box;
  }
  function pricesScreen() {
    const D = S.docs[C('experiences')], out = [];
    D.categories.forEach(c => {
      const ops = { get: () => D.items.filter(i => i.category === c.id), cut: x => D.items.splice(D.items.indexOf(x), 1),
        add: x => { const l = ops.get(), at = l.length ? D.items.indexOf(l[l.length - 1]) + 1 : D.items.length; D.items.splice(at, 0, x); },
        move: (x, d) => { const l = ops.get(), y = l[l.indexOf(x) + d], a = D.items.indexOf(x), b = D.items.indexOf(y); D.items[a] = y; D.items[b] = x; } };
      const room = c.id === 'stay', word = room ? 'a room' : c.id === 'surf' ? 'a lesson or rental' : 'a treatment';
      const make = () => { const name = { stay: 'New room', surf: 'New lesson' }[c.id] || 'New treatment'; return Object.assign({ id: freshId(name), category: c.id, name, meta: '', price: 0, unit: room ? 'night' : '', image: { src: '', alt: '' }, active: false }, room ? { tag: '', description: '', features: [] } : {}); };
      out.push(h('section.block', null, h('h2', null, { stay: 'Rooms', surf: 'Surf lessons and rentals', wellness: 'Wellness' }[c.id] || c.label), products(ops, room ? X.ROOM : X.ITEM, make, word), h('details.more', null, h('summary', null, 'How this group appears in the booking form'), fields(X.CATEGORY, c))));
    });
    split('Rooms & prices', 'A price changed here changes everywhere, including the booking form. New entries start hidden.', h('div', null, out), 'stay', [C('experiences')]);
  }
  function packagesScreen() {
    const D = S.docs[C('packages')], ops = { get: () => D.items, cut: x => D.items.splice(D.items.indexOf(x), 1), add: x => D.items.push(x), move: (x, d) => { const i = D.items.indexOf(x); D.items.splice(i, 1); D.items.splice(i + d, 0, x); } };
    const make = () => ({ id: freshId('new-package'), name: 'New package', tagline: '', price: 0, unit: 'person', image: { src: '', alt: '' }, blurb: '', includes: [], featured: false, active: false });
    split('Packages', 'Shown on the home and packages pages and in the booking form.', products(ops, X.PACKAGE, make, 'a package'), 'packages', [C('packages')]);
  }
  function reviewsScreen() {
    const D = S.docs[C('reviews')], fd = { k: 'items', label: 'Reviews', titleKey: 'name', fields: X.REVIEW };
    split('Reviews', 'Only add words a guest really wrote. The average score is under Settings.', itemsField(fd, D, 'items', {}), 'reviews', [C('reviews')]);
  }
  function menuScreen() { split('Menu & footer', 'The same on every page.', h('div', null, fields(X.NAVIGATION, S.docs[C('navigation')])), 'index', [C('navigation')]); }
  function settingsScreen() {
    const D = S.docs[C('settings')];
    split('Settings', 'Brand, contact details, deposit and rating.', h('div', null, Object.keys(X.SETTINGS).map(k => { const f = fields(X.SETTINGS[k].fields, D[k]); return f.length ? h('section.block', null, h('h2', null, X.SETTINGS[k].label), X.SETTINGS[k].note && h('p.help', null, X.SETTINGS[k].note), f) : null; })), 'index', [C('settings')]);
  }
  function formsScreen() {
    const D = S.docs[C('ui')], names = { general: 'Around the site', booking: 'Booking form', bookingMessages: 'Booking form: messages', inquiry: 'Message form', review: 'Review form', thankyou: 'Thank-you page' };
    const say = k => { const t = k.replace(/([A-Z\d]+)/g, ' $1').toLowerCase().trim(); return t[0].toUpperCase() + t.slice(1); };
    const open = state.open.$forms = state.open.$forms || new Set();
    split('Forms & messages', 'Labels, buttons and messages. Keep anything in curly brackets, like {x}: a name or number goes there.', h('div.sections', null, Object.keys(D).map(g => foldRow({ title: () => names[g] || say(g), meta: () => Object.keys(D[g]).length + ' texts', open, key: g, body: () => Object.keys(D[g]).map(k => textField({ type: 'text', label: g === 'bookingMessages' ? k : say(k) }, D[g], k)).filter(Boolean) }))), 'book', [C('ui')]);
  }
  function photosScreen() { view.replaceChildren(head('Photos', 'Every photo on the website. New ones are made smaller automatically.'), library()); }

  function translationsScreen(l) {
    if (!S.TONGUES.some(t => t[0] === l)) {
      view.replaceChildren(head('Translations', 'When you change English text, the old translation stays in place and is listed here to check.'),
        h('table', null, h('thead', null, h('tr', null, ['Language', 'To check', 'Missing', ''].map(x => h('th', null, x)))), h('tbody', null, S.TONGUES.map(t => { const p = S.progress(t[0]); return h('tr', null, h('td', null, t[1]), h('td', null, String(p.check.length)), h('td', null, String(p.missing.length)), h('td', null, h('a.b.quiet', { href: '#/translations/' + t[0] }, 'Open'))); }))));
      return;
    }
    state.lang = l; const all = S.sentences(), box = h('div.set'), q = h('input', { type: 'search', placeholder: 'Search English or translation', 'aria-label': 'Search', oninput: () => { n = 40; draw(); } }); let n = 40;
    const pick = h('select', { 'aria-label': 'Show', onchange: () => { n = 40; draw(); } }, h('option', { value: 'todo' }, 'Needs attention'), h('option', { value: 'all' }, 'Everything'));
    const draw = () => {
      const p = S.progress(l), d = S.docs[I(l)], s = q.value.toLowerCase(), keys = (pick.value === 'all' ? [...all.keys()] : p.missing.concat(p.check)).filter(k => (k + ' ' + (d[k] || '')).toLowerCase().includes(s));
      box.replaceChildren(...keys.slice(0, n).map(k => translated(all.get(k), k)), keys.length > n ? btn('Show more', () => { n += 60; draw(); }, 'quiet') : '', keys.length ? '' : h('p.empty', null, s ? 'Nothing matches that search.' : 'Nothing to do. Every sentence has a translation.'));
    };
    draw(); view.replaceChildren(head(S.TONGUES.find(t => t[0] === l)[1], null, h('a.b.quiet', { href: '#/translations' }, 'All languages')), h('div.row.lib-bar', null, q, pick), h('div.narrow', null, box));
  }

  /* ------------------------------------------------------------- bookings --
     Unlike every other screen this is not website content: it is read live
     from /api/bookings, never drafted, never published, and never written to
     the repository, because it is guests' names and phone numbers. The server
     asks GitHub who is signed in before it answers. */
  const BOOKING = {
    PENDING_WHATSAPP: ['Awaiting WhatsApp', 'wait'], confirmed: ['Confirmed', 'good'], paid: ['Deposit paid', 'good'],
    pending: ['Card payment not finished', 'wait'], failed: ['Card payment failed', 'off'], cancelled: ['Cancelled', 'off'], chargedback: ['Charged back', 'off'] };

  async function bookingsApi(o) {
    let r;
    try { r = await fetch('/api/bookings', Object.assign({ cache: 'no-store' }, o, { headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/json' } })); }
    catch (e) { throw new Error('Could not reach the bookings. Check your connection and try again.'); }
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    throw new Error({ 401: 'Your sign-in has run out. Sign out, then sign in again.', 403: 'This GitHub account is not allowed to see bookings.', 404: 'That booking can no longer be changed. Refresh the list.' }[r.status] || 'The bookings could not be loaded. Try again in a minute.');
  }

  function bookingCard(b, redraw) {
    const g = b.guest || {}, name = [g.first, g.last].filter(Boolean).join(' ') || 'Guest', money = n => '$' + Number(n || 0).toFixed(2).replace(/\.00$/, '');
    const st = BOOKING[b.status] || [b.status, 'off'], digits = String(g.phone || '').replace(/^\s*00/, '+').replace(/[^\d+]/g, '');
    const set = (status, label) => btn(label, async e => {
      const x = e.currentTarget; x.disabled = true;
      try { await bookingsApi({ method: 'PATCH', body: JSON.stringify({ reference: b.order_id, status }) }); b.status = status; toast(b.order_id + ': ' + BOOKING[status][0] + '.'); redraw(); }
      catch (er) { x.disabled = false; toast(er.message, null, null, true); }
    }, status === 'confirmed' ? 'main' : 'quiet');
    const fact = (k, v) => v ? h('div', null, h('dt', null, k), h('dd', null, v)) : null;
    const wa = /^\+\d{7,15}$/.test(digits) ? h('a.b', { href: 'https://wa.me/' + digits.slice(1) + '?text=' + encodeURIComponent('Hello ' + (g.first || '') + ', this is Light House Surf Camp about your booking request ' + b.order_id + '.'), target: '_blank', rel: 'noopener' }, ic('whatsapp'), 'Message guest') : null;
    return h('article.bk', null,
      h('div.bk-top', null, h('strong.bk-ref', null, b.order_id), h('span.bk-st.' + st[1], null, st[0])),
      h('h3', null, name),
      h('ul', null, (b.items || []).map(l => h('li', null, h('span', null, l.name + (l.qty > 1 ? ' × ' + l.qty : '')), h('span', null, money(l.total))))),
      h('dl', null, fact('Total', money(b.subtotal)), fact('Deposit', money(b.deposit)), fact('Balance on arrival', money(b.balance)), fact('Arrival', g.date || 'Flexible'), fact('Guests', g.guests), fact('Surf level', g.level),
        fact('Phone', g.phone), fact('Email', g.email), fact('Country', g.country), fact('Notes', g.notes), fact('Received', new Date(b.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }))),
      h('div.row', null, wa, b.status === 'PENDING_WHATSAPP' ? set('confirmed', 'Mark confirmed') : null,
        /^(PENDING_WHATSAPP|confirmed)$/.test(b.status) ? set('cancelled', 'Cancel booking') : null,
        b.status === 'confirmed' || (b.status === 'cancelled' && !b.card) ? set('PENDING_WHATSAPP', 'Back to awaiting') : null));
  }

  function bookingsScreen() {
    const box = h('div', { 'aria-live': 'polite' }), top = head('Bookings', 'Requests sent from the booking page. Nothing here is on the public website.', S.user ? btn('Refresh', () => load()) : null);
    view.replaceChildren(top, box);
    const say = (title, ...rest) => box.replaceChildren(h('div.empty', null, h('h3', null, title), ...rest));
    if (!S.user) { say('Sign in to see bookings', h('p', null, 'They contain guests’ names and phone numbers.'), btn('Sign in with GitHub', signIn, 'main')); return; }
    let rows = [], only = 'all';
    const draw = () => {
      const waiting = rows.filter(b => b.status === 'PENDING_WHATSAPP').length, list = only === 'wait' ? rows.filter(b => b.status === 'PENDING_WHATSAPP') : rows;
      if (!rows.length) { say('No bookings yet', h('p', null, 'A request appears here as soon as a guest sends one.')); return; }
      const tab = (k, label) => h('button.b', { type: 'button', 'aria-pressed': String(only === k), onclick: () => { only = k; draw(); } }, label);
      box.replaceChildren(h('div.row', null, tab('all', 'All (' + rows.length + ')'), tab('wait', 'Awaiting WhatsApp (' + waiting + ')')),
        list.length ? h('div.bks', null, list.map(b => bookingCard(b, draw))) : h('p.help', null, 'Nothing is waiting for an answer.'));
    };
    const load = async () => {
      box.replaceChildren(h('p.help', null, 'Loading bookings…'));
      try {
        const d = await bookingsApi();
        if (!box.isConnected) return;
        if (d.connected) { rows = d.bookings; draw(); return; }
        say('Booking storage is not connected yet',
          h('p', null, 'Guests can already send requests, and each one reaches you on WhatsApp with its reference. To keep a list here too:'),
          h('ol', null, h('li', null, 'Create a free project at supabase.com.'), h('li', null, 'In its SQL Editor, run the file supabase/schema.sql from this website’s repository.'),
            h('li', null, 'In Vercel → Settings → Environment Variables, add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'), h('li', null, 'Redeploy the website, then press Refresh.')));
      } catch (e) { if (box.isConnected) say('Bookings did not load', h('p', null, e.message), btn('Try again', load, 'main')); }
    };
    load();
  }

  function home() {
    const hot = [['page/index', 'Home page'], ['prices', 'Rooms & prices'], ['packages', 'Packages'], ['page/gallery', 'Gallery'], ['photos', 'Photos'], ['settings', 'Contact details']];
    const e = S.docs[C('experiences')].items, on = l => l.filter(x => x.active !== false).length, rev = S.docs[C('reviews')].items.length;
    const todo = S.TONGUES.map(t => [t, S.progress(t[0])]).filter(x => x[1].missing.length + x[1].check.length);
    const noalt = []; const count = Object.keys(S.usage()).length;
    X.PAGES.forEach(p => { const dig = o => { if (o && typeof o === 'object') { if (o.src && o.alt === '') noalt.push(p); Object.values(o).forEach(dig); } }; dig(S.docs[P(p[0])]); });
    const hist = h('div', null, S.user ? h('p.help', { role: 'status' }, 'Loading…') : h('p.help', null, 'Sign in to see what was published and when.'));
    if (S.user) S.history().then(l => hist.replaceChildren(h('ul.log', null, l.map(c => h('li', null, h('span', null, c.commit.message.split('\n')[0]), h('time', { datetime: c.commit.author.date }, new Date(c.commit.author.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))))))).catch(x => hist.replaceChildren(h('p.err', null, x.message)));
    const when = S.build.builtAt ? 'The website was last updated ' + new Date(S.build.builtAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + '.' : 'Edit anything, check it in the preview, then publish.';
    view.replaceChildren(head('Overview', when, h('a.b', { href: '/', target: '_blank', rel: 'noopener' }, ic('external'), 'Open the website')),
      h('div.cols', null,
        h('section', null, h('h2', null, 'Edit'), h('ul.links', null, hot.map(x => h('li', null, h('a', { href: '#/' + x[0] }, x[1], ic('right')))))),
        h('section', null, h('h2', null, 'On the website'), h('dl.facts', null, [['Rooms', on(e.filter(x => x.category === 'stay'))], ['Lessons and treatments', on(e.filter(x => x.category !== 'stay'))], ['Packages', on(S.docs[C('packages')].items)], ['Reviews', rev], ['Photos in use', count]].map(x => [h('dt', null, x[0]), h('dd', null, String(x[1]))])),
          h('h2', null, 'Needs attention'), todo.length || noalt.length ? h('ul.links', null, noalt.length ? h('li', null, h('a', { href: '#/page/' + noalt[0][0] }, noalt.length + (noalt.length === 1 ? ' photo has' : ' photos have') + ' no description', ic('right'))) : null,
            todo.map(([t, p]) => h('li', null, h('a', { href: '#/translations/' + t[0] }, t[1] + ': ' + (p.missing.length + p.check.length) + ' to look at', ic('right'))))) : h('p.help', null, 'Nothing. Every photo is described and every language is complete.')),
        h('section', null, h('h2', null, 'Recently published'), hist)));
  }

  /* ================= Publish ================= */
  async function signIn(e) {
    const b = e && e.currentTarget; if (b) b.disabled = true;
    try { await S.signIn(); toast('Signed in as ' + S.user.login + '.'); route(); return true; }
    catch (x) { toast(x.message, 0, 0, 1); return false; } finally { if (b) b.disabled = false; }
  }
  function problems() {
    const out = []; S.docs[C('packages')].items.concat(S.docs[C('experiences')].items).forEach(i => { if (!strip(i.name)) out.push('A room, lesson or package has no name.'); if (i.active !== false && !(i.price > 0)) out.push(i.name + ' has no price.'); });
    /* A review added and left blank would show as an empty card with stars. */
    S.docs[C('reviews')].items.forEach(r => { if (!strip(r.name || '') || !strip(r.text || '')) out.push('A review needs both a name and the guest’s words.'); });
    const k = S.docs[C('settings')].contact; if (!/^\d{8,15}$/.test(k.whatsapp)) out.push('The WhatsApp number must be digits only, with the country code: 94771066677.');
    if (!/^\S+@\S+\.\S+$/.test(k.email)) out.push('The email address in Settings does not look right.');
    return out;
  }
  function publishDialog() {
    const { d, body, close } = dialog('Publish', 'small');
    const draw = () => {
      if (!S.user) {
        body.replaceChildren(h('p', null, 'Sign in with the GitHub account that looks after this website. Your draft stays as it is.'), h('div.row.end', null, btn('Sign in with GitHub', async e => { if (await signIn(e)) draw(); }, 'main')));
        return;
      }
      let mine = false; const bad = problems(), files = S.dirty(), id = 'f' + ++uid, note = h('input', { id, type: 'text', maxlength: '120', placeholder: 'For example: new season prices' });
      const tr = files.filter(f => /^i18n/.test(f)).length, list = files.filter(f => !/^i18n/.test(f)).map(fileLabel);
      if (tr) list.push(tr + (tr === 1 ? ' language' : ' languages')); if (S.uploads.length) list.push(S.uploads.length + (S.uploads.length === 1 ? ' new photo' : ' new photos')); if (S.removed.length) list.push(S.removed.length + ' deleted from the library');
      const msg = h('p', { role: 'status' }), go = btn('Publish', () => run(mine), 'main'), cancel = btn('Not yet', close, 'quiet');
      go.disabled = !!bad.length || !S.changes();
      const run = async keep => {
        go.disabled = cancel.disabled = true; msg.className = ''; state.publishing = 'busy'; flags();
        d.oncancel = e => e.preventDefault();
        try {
          const sha = await S.publish(note.value.trim() || 'Update from admin: ' + list.join(', '), t => { msg.textContent = t + '…'; }, keep);
          close(); state.publishing = 'building'; flags(); follow(sha);
        } catch (x) {
          state.publishing = null; flags(); d.oncancel = null; go.disabled = cancel.disabled = false; msg.className = 'err';
          if (x.clash) { msg.textContent = 'Somebody else changed the same thing on: ' + x.clash.map(fileLabel).join(', ') + '. Publishing now replaces their version of those words with yours.'; go.lastChild.textContent = 'Publish mine'; mine = true; }
          else msg.textContent = x.message;
        }
      };
      body.replaceChildren(...(bad.length ? [h('p', null, 'Please fix this first:'), h('ul.plain.err', null, bad.map(x => h('li', null, x)))] : [h('p', null, 'These go live together:'), h('ul.plain', null, list.map(x => h('li', null, x)))]),
        S.branch !== 'main' ? h('p.help', null, 'This is a preview copy (' + S.branch + '). The real website does not change.') : '', h('div.f', null, h('label', { for: id }, 'Note (optional)'), note), msg,
        h('div.row.end', null, btn('Discard all', () => ask('Discard every change?', 'Everything goes back to the last published version, and new photos are dropped. This cannot be undone.', 'Discard all', () => { S.discard(); close(); route(); }), 'quiet'), h('span.grow'), cancel, go));
    };
    draw();
  }
  let watching = 0;
  async function follow(sha) {
    const me = ++watching, r = await S.watch(sha, () => me === watching); if (me !== watching) return;
    state.publishing = null; flags();
    if (r === 'live') toast('Your changes are live in all nine languages.', 'Open the website', () => window.open('/', '_blank', 'noopener'));
    else if (r === 'failed') toast('Saved, but the website could not be rebuilt. It still shows the previous version. Vercel’s dashboard has the reason.', 0, 0, 1);
    else toast('Saved. The website is taking longer than usual to update; check it again in a few minutes.');
  }

  /* ================= Frame ================= */
  let view, bar;
  function shell() {
    const link = (to, label, i) => h('a', { href: '#/' + to, 'data-to': to }, i && ic(i), label);
    const nav = h('nav.side', { 'aria-label': 'Admin' }, h('div.brand', null, h('b', null, S.docs[C('settings')].brand.wordmark), h('small', null, 'Admin')),
      link('', 'Overview', 'home'), link('bookings', 'Bookings', 'calendar'), h('h2', null, 'Pages'), X.PAGES.map(p => link('page/' + p[0], p[1])), h('h2', null, 'Everywhere'), link('prices', 'Rooms & prices', 'bed'), link('packages', 'Packages', 'tag'), link('reviews', 'Reviews', 'star'), link('photos', 'Photos', 'camera'), link('menu', 'Menu & footer', 'menu'), link('forms', 'Forms & messages', 'chat'), link('translations', 'Translations', 'globe'), link('settings', 'Settings', 'gear'));
    bar = h('div.bar', null, h('button.ib.burger', { 'aria-label': 'Menu', 'aria-expanded': 'false', onclick: e => { const on = document.body.classList.toggle('nav-open'); e.currentTarget.setAttribute('aria-expanded', on); } }, ic('menu')), h('p.state', { role: 'status' }), h('span.grow'), h('span.who'), btn('Publish', publishDialog, 'main.pub'));
    view = h('main.view', { tabindex: '-1' });
    $('#app').replaceChildren(nav, h('div.stage', null, bar, view), h('div.shade', { onclick: () => document.body.classList.remove('nav-open') }));
  }
  function flags() {
    const n = S.changes(), p = $('.state', bar), P2 = state.publishing;
    p.textContent = P2 === 'busy' ? 'Publishing…' : P2 === 'building' ? 'Saved. Updating the website, usually a minute or two…' : S.draftError ? 'This browser cannot keep a draft. Publish before closing the tab.' : n ? 'Draft saved in this browser' : 'Everything is published';
    p.dataset.s = P2 ? 'busy' : S.draftError ? 'bad' : n ? 'draft' : 'ok';
    $('.pub', bar).disabled = P2 === 'busy' || !n;
    $('.who', bar).replaceChildren(S.user ? h('span', null, S.user.login) : '', S.user ? btn('Sign out', () => { S.signOut(); route(); }, 'link') : btn('Sign in', signIn, 'link'));
    const d = S.dirty(); document.querySelectorAll('[data-undo]').forEach(b => { b.hidden = !b.dataset.undo.split(',').some(f => d.includes(f)); });
  }
  let last;
  function route() {
    const h0 = location.hash.replace(/^#\/?/, ''), [a, b] = h0.split('/');
    if (a !== 'page' && last === undefined) state.tab = 'edit';
    ({ page: () => pageScreen(b), prices: pricesScreen, packages: packagesScreen, reviews: reviewsScreen, photos: photosScreen, bookings: bookingsScreen, menu: menuScreen, forms: formsScreen, settings: settingsScreen, translations: () => translationsScreen(b) }[a] || home)();
    document.querySelectorAll('.side a').forEach(x => { if (x.dataset.to === (a === 'page' ? h0 : a)) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    document.body.classList.remove('nav-open'); flags();
    if (last !== undefined && last !== h0) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
    last = h0;
  }

  /* A file dropped beside a target must not make the browser leave the page. */
  ['dragover', 'drop'].forEach(t => addEventListener(t, e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); }));
  addEventListener('beforeunload', e => { if (state.publishing === 'busy' || (S.draftError && S.changes())) e.preventDefault(); });
  addEventListener('pagehide', S.save);
  S.onchange = () => { if (!bar) return; flags(); clearTimeout(pv.timer); pv.timer = setTimeout(drawPreview, 350); };

  S.start().then(() => { shell(); addEventListener('hashchange', route); route(); })
    .catch(e => { console.error(e); $('#app').replaceChildren(h('div.boot', null, h('p', null, 'The admin could not load the website’s content. Check your connection and try again.'), btn('Try again', () => location.reload(), 'main'))); });
})();
