/* Light House Surf Camp admin: everything that is not a screen
   ---------------------------------------------------------------------
   Holds the content files in memory, keeps an automatic draft in this
   browser, carries translations along when English changes, shrinks
   photographs, and publishes the lot to GitHub as ONE commit. Vercel then
   rebuilds all nine languages from it.

   The GitHub token lives in sessionStorage only: closing the tab signs out.
   No password, key or secret of any kind belongs in this file. */
window.LHSC_STORE = (function () {
  'use strict';
  const REPO = 'lighthousesurfcamplk-stack/lighthouse-surf-camp';
  const API = 'https://api.github.com/repos/' + REPO;
  const X = window.LHSC_SCHEMA;
  const TONGUES = [['de', 'German'], ['de-CH', 'Swiss German'], ['fr', 'French'], ['it', 'Italian'], ['es', 'Spanish'], ['ru', 'Russian'], ['ja', 'Japanese'], ['he', 'Hebrew']];
  const C = n => 'content/' + n + '.json', P = p => C('pages/' + p), I = l => 'i18n/' + l + '.json';
  const FILES = ['settings', 'packages', 'experiences', 'reviews', 'navigation', 'ui'].map(C)
    .concat(X.PAGES.map(p => P(p[0])), TONGUES.map(l => I(l[0])));
  const copy = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
  /* The order of names inside an object means nothing: undoing an edit must
     leave nothing to publish even if a key moved to the end on the way. */
  const sorted = (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, n) => { o[n] = v[n]; return o; }, {}) : v;
  const same = (a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); return x === y || (!!x && !!y && x.length === y.length && JSON.stringify(a, sorted) === JSON.stringify(b, sorted)); };

  const S = {
    REPO, FILES, TONGUES, docs: {}, base: {}, uploads: [], removed: [], library: [], build: {}, branch: 'main',
    clash: new Set(), user: null, token: sessionStorage.getItem('lhsc.token') || '', published: {}, onchange: () => {}
  };

  /* ---------- Loading ---------- */
  const getJSON = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u + ' answered ' + r.status); return r.json(); };

  /* Say what actually happened. GitHub answers a rate limit with 403 or 429 and
     says in its headers or message when to come back; a plain 403 or 404 means
     the account cannot reach the website. The draft is untouched either way. */
  async function refusal(r) {
    const said = ((await r.json().catch(() => ({}))) || {}).message || '';
    const wait = Number(r.headers.get('retry-after')), reset = Number(r.headers.get('x-ratelimit-reset'));
    const spent = r.headers.get('x-ratelimit-remaining') === '0';
    if (r.status === 429 || (r.status === 403 && (wait || spent || /rate limit/i.test(said)))) {
      const secs = wait || (spent && reset ? reset - Date.now() / 1000 : 60), m = Math.max(1, Math.ceil(secs / 60));
      return 'GitHub has asked us to slow down. Try again in about ' + m + (m === 1 ? ' minute' : ' minutes') + '; your draft is safe.';
    }
    if (r.status === 403 || r.status === 404) return 'GitHub refused. This account may not have permission to change the website. Your draft is safe.';
    return 'GitHub answered with an error (' + r.status + '). Please try again; your draft is safe.';
  }

  async function gh(path, o) {
    o = o || {};
    const r = await fetch(/^https/.test(path) ? path : API + path, {
      method: o.method || 'GET', cache: 'no-store', body: o.body ? JSON.stringify(o.body) : undefined,
      headers: { Authorization: 'Bearer ' + S.token, Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    });
    if (r.status === 401) { signOut(); throw new Error('Your sign-in has expired. Sign in again; your draft is safe.'); }
    if (!r.ok) {
      const e = new Error(await refusal(r));
      e.status = r.status; throw e;
    }
    return r.json();
  }
  const refPath = () => '/git/ref/heads/' + S.branch.split('/').map(encodeURIComponent).join('/');
  const headSha = async () => (await gh(refPath())).object.sha;
  const fileAt = (f, sha) => gh('/contents/' + f + '?ref=' + sha, { raw: true });

  /* Take fresh copies of the files and lay unpublished edits over them.
     S.clash remembers files where both sides changed the same thing, until
     the owner has been told and chosen, whenever it was noticed. */
  function rebase(fresh) {
    Object.keys(fresh).forEach(f => {
      const theirs = fresh[f];
      if (S.base[f] === undefined) { S.docs[f] = copy(theirs); S.base[f] = theirs; return; }
      const hit = { n: 0 };
      S.docs[f] = merge(S.base[f], S.docs[f], theirs, hit);
      S.base[f] = theirs;
      if (hit.n) S.clash.add(f);
    });
  }
  const plain = o => o && typeof o === 'object' && !Array.isArray(o);
  function merge(b, m, t, hit) {
    if (same(m, t) || same(t, b)) return m;
    if (same(m, b)) return copy(t);
    if (plain(m) && plain(t) && plain(b)) {
      const out = {};
      new Set(Object.keys(t).concat(Object.keys(m))).forEach(k => { const v = merge(b[k], m[k], t[k], hit); if (v !== undefined) out[k] = v; });
      return out;
    }
    if ([b, m, t].every(Array.isArray) && b.length === m.length && b.length === t.length) return m.map((x, i) => merge(b[i], x, t[i], hit));
    hit.n++; return m;
  }

  async function start() {
    S.build = await getJSON('build.json').catch(() => ({}));
    S.branch = S.build.branch || 'main';
    S.library = await getJSON('images.json').catch(() => []);
    const fresh = {};
    await Promise.all(FILES.map(async f => { fresh[f] = await getJSON('../' + f); }));
    FILES.forEach(f => { S.base[f] = fresh[f]; S.docs[f] = copy(fresh[f]); });
    const d = await db('get').catch(() => null);
    if (d && d.branch === S.branch) {
      Object.keys(d.files).forEach(f => { if (S.base[f] === undefined) return; const hit = { n: 0 }; S.docs[f] = merge(d.files[f].base, d.files[f].doc, S.base[f], hit); if (hit.n) S.clash.add(f); });
      S.uploads = d.uploads.map(u => Object.assign(u, { url: URL.createObjectURL(u.files[0].blob) }));
      S.removed = d.removed;
      /* A draft can outlive the publish that contained it. */
      const live = new Set(S.library.map(x => x.src));
      S.uploads = S.uploads.filter(u => !live.has(u.src));
    }
    if (S.token) await enter().catch(() => {});
  }

  /* ---------- Draft, kept in this browser ---------- */
  function db(op, value) {
    return new Promise((ok, no) => {
      const q = indexedDB.open('lhsc-admin', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onerror = () => no(q.error);
      q.onsuccess = () => {
        const t = q.result.transaction('kv', op === 'get' ? 'readonly' : 'readwrite'), s = t.objectStore('kv');
        const r = op === 'get' ? s.get('draft') : op === 'put' ? s.put(value, 'draft') : s.delete('draft');
        t.oncomplete = () => { ok(r.result); q.result.close(); };
        t.onerror = t.onabort = () => no(t.error);
      };
    });
  }
  let timer;
  function touch() {
    clearTimeout(timer); timer = setTimeout(save, 500);
    S.onchange();
  }
  function save() {
    clearTimeout(timer);
    const files = {}; dirty().forEach(f => { files[f] = { base: S.base[f], doc: S.docs[f] }; });
    if (!Object.keys(files).length && !S.uploads.length && !S.removed.length) return db('del').catch(() => {});
    return db('put', copyDraft(files)).then(() => { S.draftError = false; }, () => { S.draftError = true; S.onchange(); });
  }
  const copyDraft = files => ({ branch: S.branch, files, removed: S.removed, uploads: S.uploads.map(u => ({ src: u.src, w: u.w, h: u.h, files: u.files })) });
  const dirty = () => FILES.filter(f => S.docs[f] !== undefined && !same(S.docs[f], S.base[f]));
  const changes = () => dirty().length + S.uploads.length + S.removed.length;
  function discard(files) {
    (files || FILES).forEach(f => { S.docs[f] = copy(S.base[f]); S.clash.delete(f); });
    if (!files) { S.uploads.forEach(u => URL.revokeObjectURL(u.url)); S.uploads = []; S.removed = []; }
    touch();
  }

  /* ---------- Translations ----------
     The dictionaries are keyed by the English sentence. When the owner
     rewrites one, the old translation moves to the new sentence and is
     marked for checking, so no language ever falls back to English just
     because a comma moved. */
  function visitAll(fn) {
    const D = S.docs, w = (fields, obj, where) => X.walk(fields, obj, v => fn(v, where));
    X.PAGES.forEach(([p, label]) => {
      const d = D[P(p)]; w(X.SEO, d.seo, label + ', Google');
      d.sections.forEach(s => { const T = X.SECTIONS[s.type]; if (T) w(T.fields, s, label + ', ' + T.label); });
    });
    D[C('packages')].items.forEach(i => w(X.PACKAGE, i, 'Packages, ' + i.name));
    D[C('experiences')].categories.forEach(i => w(X.CATEGORY, i, 'Rooms & prices, ' + i.label));
    D[C('experiences')].items.forEach(i => w(i.category === 'stay' ? X.ROOM : X.ITEM, i, 'Rooms & prices, ' + i.name));
    D[C('reviews')].items.forEach(i => w(X.REVIEW, i, 'Review, ' + i.name));
    w(X.NAVIGATION, D[C('navigation')], 'Menu & footer');
    Object.keys(X.SETTINGS).forEach(g => w(X.SETTINGS[g].fields, D[C('settings')][g], 'Settings, ' + X.SETTINGS[g].label));
    const ui = D[C('ui')];
    Object.keys(ui).forEach(g => Object.keys(ui[g]).forEach(k => { if (ui[g][k]) fn(ui[g][k], 'Forms & messages'); }));
  }
  const worded = s => /[a-z]{2}/i.test(String(s).replace(/<[^>]+>|\{[^}]+\}/g, ''));
  function sentences() { const m = new Map(); visitAll((v, where) => { if (worded(v) && !m.has(v)) m.set(v, where); }); return m; }
  const staleOf = l => S.docs[I(l)].$stale || [];
  function setStale(l, key, on) {
    const d = S.docs[I(l)], a = staleOf(l).filter(x => x !== key);
    if (on) a.push(key);
    if (a.length) d.$stale = a; else delete d.$stale;
  }
  function carry(from, to) {
    from = from || ''; to = to || '';
    if (from === to) return;
    const used = sentences();
    TONGUES.forEach(([l]) => {
      const d = S.docs[I(l)], b = S.base[I(l)];
      if (to && worded(to) && d[to] === undefined) {
        if (b[to] !== undefined) { d[to] = b[to]; setStale(l, to, (b.$stale || []).includes(to)); }
        else if (from && d[from] !== undefined) { d[to] = d[from]; setStale(l, to, true); }
      }
      if (from && !used.has(from)) { delete d[from]; setStale(l, from, false); }
    });
    touch();
  }
  function translate(l, key, value) {
    const d = S.docs[I(l)];
    if (value.trim()) d[key] = value; else delete d[key];
    setStale(l, key, false); touch();
  }
  function progress(l) {
    const d = S.docs[I(l)], all = sentences(), stale = new Set(staleOf(l));
    const missing = [...all.keys()].filter(k => !d[k]), check = [...all.keys()].filter(k => stale.has(k));
    return { total: all.size, missing, check };
  }

  /* ---------- Photographs ----------
     A phone photo is 5 MB; a page needs 150 KB. Every upload is resized in
     the browser into the ladder tools/build/images.js looks for, in JPEG
     and WebP, before it goes anywhere. */
  const STEPS = [400, 640, 800, 960, 1280], MAX = 2000;
  const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'photo';
  const blobOf = (cv, type, q) => new Promise(ok => cv.toBlob(ok, type, q));
  const tail = () => Math.random().toString(36).slice(2, 6);

  async function addImage(file) {
    const base = 'assets/img/' + slug(file.name.replace(/\.\w+$/, '')) + '-' + tail() + 'x';
    if (/svg/.test(file.type)) {
      const t = await file.text();
      if (/<script|<foreignObject|\son\w+\s*=|javascript:/i.test(t)) throw new Error(file.name + ' contains code, so it was not added. Export it again as a plain SVG or PNG.');
      return keep({ src: base + '.svg', w: 0, h: 0, files: [{ path: base + '.svg', blob: file }] });
    }
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { throw new Error(file.name + ' could not be opened. Save it as a JPG or PNG and try again' + (/hei[cf]/i.test(file.type + file.name) ? ' (iPhone: Settings, Camera, Formats, Most Compatible).' : '.')); }
    const draw = w => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = Math.max(1, Math.round(bmp.height * w / bmp.width));
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, cv.width, cv.height); return cv;
    };
    const w = Math.min(bmp.width, Math.round(bmp.width * Math.min(1, MAX / Math.max(bmp.width, bmp.height)))), full = draw(w);
    /* Only a picture that really has see-through parts stays a PNG. */
    let clear = false;
    if (/png|webp/.test(file.type)) {
      const t = draw(Math.min(w, 200)), px = t.getContext('2d').getImageData(0, 0, t.width, t.height).data;
      for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { clear = true; break; }
    }
    const type = clear ? 'image/png' : 'image/jpeg', ext = clear ? '.png' : '.jpg', files = [];
    const put = async (cv, name) => {
      files.push({ path: base + name + ext, blob: await blobOf(cv, type, .82) });
      const wp = await blobOf(cv, 'image/webp', .78);
      if (wp && wp.type === 'image/webp') files.push({ path: base + name + '.webp', blob: wp });
    };
    await put(full, '');
    for (const s of STEPS) if (s < w) await put(draw(s), '-' + s);
    bmp.close();
    return keep({ src: base + ext, w, h: full.height, files });
  }
  /* kinds: the endings a field accepts, 'mp4' unless admin/schema.js says so.
     The ending is checked, not file.type: Windows has no type for .mov. */
  async function addVideo(file, kinds, max) {
    const ok = (kinds || 'mp4').split(' '), ext = (/\.(\w+)$/.exec(file.name) || [])[1] || '', end = ext.toLowerCase(); max = max || 20;
    if (!ok.includes(end)) throw new Error('Please choose a video ending in .' + ok.join(' or .') + '.');
    if (file.size > max * 1e6) throw new Error('That video is ' + (file.size / 1e6).toFixed(1) + ' MB. Keep it under ' + max + ' MB, or phones will wait for it.');
    const p = 'assets/video/' + slug(file.name.replace(/\.\w+$/, '')) + '-' + tail() + 'x.' + end;
    return keep({ src: p, w: 0, h: 0, files: [{ path: p, blob: file }] });
  }
  const FILM = /\.(mp4|webm|mov)$/;
  function keep(u) { u.url = URL.createObjectURL(u.files[0].blob); S.uploads.unshift(u); touch(); return u; }

  const all = () => S.uploads.filter(u => !FILM.test(u.src)).map(u => ({ src: u.src, w: u.w, h: u.h, fresh: true }))
    .concat(S.library.filter(x => !S.removed.includes(x.src)));
  const blobUrl = src => { const u = S.uploads.find(x => x.src === src); return u ? u.url : S.published[src]; };
  function thumb(src) {
    if (!src) return '';
    if (/^https?:/.test(src)) return src;
    const x = S.library.find(i => i.src === src);
    return blobUrl(src) || '../' + encodeURI(x ? x.thumb : src);
  }
  /* Where a photograph appears, so nobody deletes one that is in use. */
  function usage() {
    const m = {}, add = (v, where) => { (m[v] = m[v] || new Set()).add(where); };
    const dig = (o, where) => { if (typeof o === 'string') { if (/^assets\//.test(o)) add(o, where); } else if (o && typeof o === 'object') Object.keys(o).forEach(k => dig(o[k], where)); };
    X.PAGES.forEach(([p, label]) => { const d = S.docs[P(p)]; dig(d.seo, label + ', when shared'); d.sections.forEach(s => dig(s, label + ', ' + (X.SECTIONS[s.type] || {}).label)); });
    S.docs[C('packages')].items.forEach(i => dig(i, 'Packages, ' + i.name));
    S.docs[C('experiences')].items.forEach(i => dig(i, 'Rooms & prices, ' + i.name));
    dig(S.docs[C('settings')], 'Settings');
    return m;
  }
  /* Every frame a photograph sits in: { where, img, fd }. `img` is the draft
     itself, so changing it changes that place. */
  function slots(src) {
    const out = [], strip = s => String(s).replace(/<[^>]*>/g, ' ').trim();
    const into = where => (img, fd, name) => { if (img.src === src) out.push({ where: where + (name ? ': ' + strip(name) : ''), img, fd }); };
    X.PAGES.forEach(([p, label]) => S.docs[P(p)].sections.forEach(s => { const T = X.SECTIONS[s.type]; if (T) X.photos(T.fields, s, into(label + ', ' + T.label.toLowerCase())); }));
    S.docs[C('packages')].items.forEach(i => X.photos(X.PACKAGE, i, into('Packages'), i.name));
    S.docs[C('experiences')].items.forEach(i => X.photos(i.category === 'stay' ? X.ROOM : X.ITEM, i, into('Rooms & prices'), i.name));
    return out;
  }
  function removeImage(src) {
    const u = S.uploads.findIndex(x => x.src === src);
    if (u >= 0) S.uploads.splice(u, 1); else if (!S.removed.includes(src)) S.removed.push(src);
    touch();
  }

  /* ---------- Signing in ---------- */
  function signIn() {
    return new Promise((ok, no) => {
      const w = window.open('/api/auth?provider=github&scope=repo', 'lhsc-signin', 'width=680,height=760');
      if (!w) return no(new Error('The browser blocked the sign-in window. Allow pop-ups for this site and try again.'));
      const done = (fn, v) => { removeEventListener('message', hear); clearInterval(poll); fn(v); };
      const poll = setInterval(() => { if (w.closed) done(no, new Error('The sign-in window was closed before it finished.')); }, 700);
      const hear = e => {
        if (e.origin !== location.origin || e.source !== w || typeof e.data !== 'string') return;
        if (e.data === 'authorizing:github') return w.postMessage(e.data, location.origin);
        const m = e.data.match(/^authorization:github:(success|error):([\s\S]*)$/); if (!m) return;
        let d = {}; try { d = JSON.parse(m[2]); } catch (x) {}
        w.close();
        if (m[1] === 'error' || !d.token) return done(no, new Error(d.message || 'Sign-in did not work. Please try again.'));
        S.token = d.token; sessionStorage.setItem('lhsc.token', d.token);
        done(() => enter().then(ok, no));
      };
      addEventListener('message', hear);
    });
  }
  function signOut() { S.token = ''; S.user = null; sessionStorage.removeItem('lhsc.token'); S.onchange(); }

  /* Signed in: work from what is in GitHub now, not from what was live. */
  async function enter() {
    try {
      const [user, repo] = await Promise.all([gh('https://api.github.com/user'), gh('')]);
      if (!repo.permissions || !repo.permissions.push) throw new Error('This GitHub account (' + user.login + ') is not allowed to change the website.');
      const sha = await headSha(), fresh = {};
      await Promise.all(FILES.map(async f => { fresh[f] = await fileAt(f, sha); }));
      S.user = { login: user.login }; rebase(fresh); S.onchange();
    } catch (e) { if (!S.user) signOut(); throw e; }
  }
  const history = () => gh('/commits?per_page=6&sha=' + encodeURIComponent(S.branch));

  /* ---------- Publishing ---------- */
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  /* Names keep the order they had, so GitHub shows only what changed. */
  function text(f) {
    const d = S.docs[f], o = {};
    Object.keys(S.base[f]).concat(Object.keys(d)).forEach(k => { if (d[k] !== undefined) o[k] = d[k]; });
    return JSON.stringify(o, null, 2) + '\n';
  }

  async function publish(message, step, keepMine, again) {
    step('Checking for newer changes');
    const parent = await headSha(), mine = dirty();
    const fresh = {}; await Promise.all(mine.map(async f => { fresh[f] = await fileAt(f, parent); }));
    rebase(fresh);
    if (S.clash.size && !keepMine) { const e = new Error('clash'); e.clash = [...S.clash]; throw e; }
    const files = dirty(), tree = files.map(f => ({ path: f, mode: '100644', type: 'blob', content: text(f) }));
    const parts = S.uploads.flatMap(u => u.files); let n = 0;
    const work = parts.slice(), hand = async () => {
      for (let p; (p = work.shift());) {
        if (!p.sha) p.sha = (await gh('/git/blobs', { method: 'POST', body: { content: await b64(p.blob), encoding: 'base64' } })).sha;
        tree.push({ path: p.path, mode: '100644', type: 'blob', sha: p.sha });
        step('Sending photos, ' + (++n) + ' of ' + parts.length);
      }
    };
    await Promise.all([hand(), hand(), hand()]);
    if (S.removed.length) {
      const have = (await gh('/git/trees/' + parent + '?recursive=1')).tree.map(x => x.path);
      S.removed.forEach(src => {
        const stem = src.replace(/\.\w+$/, '');
        have.filter(p => p.startsWith(stem) && /^(-(400|640|800|960|1280))?\.(jpe?g|png|webp|svg)$/i.test(p.slice(stem.length)))
          .forEach(p => tree.push({ path: p, mode: '100644', type: 'blob', sha: null }));
      });
    }
    if (!tree.length) throw new Error('There is nothing new to publish.');
    step('Saving');
    const root = (await gh('/git/commits/' + parent)).tree.sha;
    const t = await gh('/git/trees', { method: 'POST', body: { base_tree: root, tree } });
    const c = await gh('/git/commits', { method: 'POST', body: { message, tree: t.sha, parents: [parent] } });
    try { await gh(refPath().replace('/ref/', '/refs/'), { method: 'PATCH', body: { sha: c.sha, force: false } }); }
    catch (e) {
      /* Somebody published in the last second: start over once on top of it. */
      if (e.status === 422 && !again) return publish(message, step, keepMine, true);
      throw e;
    }
    files.forEach(f => { S.base[f] = copy(S.docs[f]); });
    S.uploads.forEach(u => { S.published[u.src] = u.url; if (!FILM.test(u.src)) S.library.unshift({ src: u.src, thumb: u.src, w: u.w, h: u.h }); });
    S.library = S.library.filter(x => !S.removed.includes(x.src));
    S.uploads = []; S.removed = []; S.clash.clear();
    await save(); S.onchange();
    return c.sha;
  }

  /* Wait for the website itself to say it was built from this commit. */
  async function watch(sha, still) {
    for (let i = 0; i < 90 && still(); i++) {
      await new Promise(r => setTimeout(r, 5000));
      const b = await getJSON('build.json').catch(() => ({}));
      if (b.sha === sha) { S.build = b; return 'live'; }
      if (i % 3 === 2) {
        const s = await gh('/commits/' + sha + '/status').catch(() => ({}));
        if (s.state === 'failure' || s.state === 'error') return 'failed';
      }
    }
    return 'slow';
  }

  /* ---------- Preview ----------
     The real page renderer, with a browser version of its picture helper. */
  const find = src => S.library.concat(S.uploads).find(x => x.src === src) || { w: 0, h: 0 };
  const remote = p => /^(https?:)?\/\//.test(p);
  let site;
  const images = {
    has: () => true, missing: new Set(), size: find, near: src => src,
    sources: src => { const z = find(src); return { set: '', webp: '', w: z.w, h: z.h }; },
    tag: (i, o, c) => { if (!i || !i.src) return ''; o = o || {}; const z = find(i.src);
      return `<img src="${remote(i.src) ? c.attr(i.src) : c.root + encodeURI(i.src)}"${z.w ? ` width="${z.w}" height="${z.h}"` : ''} alt="${c.attr(i.alt || '')}"${o.eager ? '' : ' loading="lazy"'}${window.LHSC_FRAME.attrs(i, o.cls, o.phone)}>`; }
  };
  function render(lang, page) {
    site = site || window.LHSC_RENDER(images);
    const D = copy(S.docs), pages = {}; X.PAGES.forEach(p => { pages[p[0]] = D[P(p[0])]; });
    const l = site.LANGS.find(x => x.code === lang);
    let h = site.engine({
      data: { settings: D[C('settings')], packages: D[C('packages')], experiences: D[C('experiences')], reviews: D[C('reviews')], navigation: D[C('navigation')] },
      ui: D[C('ui')], pages, langs: site.LANGS, stamp: f => f, dict: x => D[I(x.code)], missing: () => {}
    }).html(l, page, true);
    S.uploads.forEach(u => { h = h.split('../' + u.src).join(u.url).split(u.src).join(u.url); });
    Object.keys(S.published).forEach(s => { h = h.split('../' + s).join(S.published[s]).split(s).join(S.published[s]); });
    return h.replace('<head>', '<head><base href="/' + (l.dir ? l.dir + '/' : '') + '">');
  }

  return Object.assign(S, { C, P, I, copy, same, start, touch, save, dirty, changes, discard, sentences, visitAll, carry, translate, setStale, staleOf, progress, worded,
    addImage, addVideo, all, thumb, usage, slots, removeImage, signIn, signOut, history, publish, watch, render, merge, slug });
})();
