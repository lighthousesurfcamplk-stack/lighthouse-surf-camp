#!/usr/bin/env node
/* =========================================================================
   Checks the live booking flow, end to end.   No packages to install.
   =========================================================================
     node scripts/verify-booking-flow.mjs              read-only, safe any time
     node scripts/verify-booking-flow.mjs --write      also files ONE test booking
     node scripts/verify-booking-flow.mjs --no-layout  skips the browser part

   --write posts to /api/booking-request as the booking page does, minus the
   WhatsApp step: only a browser opens WhatsApp, and this never does, so no
   guest can be messaged. The camp's own Telegram/email alert DOES fire once,
   marked TEST-VERIFY. The row is removed afterwards. Nothing is posted unless
   the live site has a database AND this script is able to clean up.

   KEYS, read from the environment or from server/.env (git-ignored). They are
   never printed, and each is only sent to the service it belongs to:
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   schema check, and deleting the row
     LHSC_GITHUB_TOKEN   optional: a GitHub token that can push to this
                         repository, for reading the real /admin booking list

   EXIT CODE   0 everything passed   1 something failed   2 nothing failed,
   but some checks could not run (each one says why)
   ========================================================================= */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const baseArg = args.find(a => a.startsWith('--base='));
const unknown = args.filter(a => !['--write', '--no-layout'].includes(a) && a !== baseArg);
if (unknown.length) { console.error('Unknown option: ' + unknown.join(' ')); process.exit(1); }
/* Another address is only accepted on this computer, for testing the script
   itself: a key must never be sent to a host somebody typed by mistake. */
const BASE = baseArg ? new URL(baseArg.slice(7)).origin : 'https://lighthousesurfcamp.com';
if (baseArg && !['localhost', '127.0.0.1'].includes(new URL(BASE).hostname)) { console.error('--base only accepts localhost.'); process.exit(1); }
const WRITE = args.includes('--write'), LAYOUT = !args.includes('--no-layout');

const root = new URL('../', import.meta.url);
const text = p => readFileSync(new URL(p, root), 'utf8');
const envFile = existsSync(new URL('server/.env', root)) ? text('server/.env') : '';
const key = name => (process.env[name] ||
  (new RegExp('^\\s*' + name + '\\s*=(.*)$', 'm').exec(envFile) || [])[1] || '').trim().replace(/^(['"])(.*)\1$/, '$2');
const SB_URL = key('SUPABASE_URL').replace(/\/+$/, ''), SB_KEY = key('SUPABASE_SERVICE_ROLE_KEY'), GH = key('LHSC_GITHUB_TOKEN');
const LOCAL_DB = !!(SB_URL && SB_KEY);

/* ---------- Reporting ---------- */
const count = { ok: 0, fail: 0, skip: 0 };
const secrets = [SB_KEY, GH].filter(Boolean);
const say = (kind, what, why) => {
  let line = { ok: '  ok    ', fail: '  FAIL  ', skip: '  skip  ' }[kind] + what + (why ? ': ' + why : '');
  for (const s of secrets) line = line.split(s).join('[hidden]');
  count[kind]++; console.log(line);
};
const check = (pass, what, why) => { say(pass ? 'ok' : 'fail', what, pass ? '' : why); return !!pass; };
const skip = (what, why) => say('skip', what, why);
const part = async (title, run) => {
  console.log('\n' + title);
  try { await run(); } catch (e) { say('fail', title, e.message + (e.cause ? ' (' + (e.cause.code || e.cause.message) + ')' : '')); }
};

/* ---------- Requests ---------- */
async function http(url, opts = {}) {
  const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...opts });
  const body = await r.text();
  let json = null; try { json = JSON.parse(body); } catch { /* a page, not data */ }
  return { status: r.status, headers: r.headers, body, json };
}
const site = (path, opts) => http(BASE + path, opts);
const sb = (path, opts = {}) => http(SB_URL + '/rest/v1/' + path, {
  ...opts, headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', ...opts.headers }
});
const admin = (opts = {}) => site('/api/bookings', { ...opts, headers: { Authorization: 'Bearer ' + GH, 'Content-Type': 'application/json' } });
async function pool(list, size, run) {
  const queue = [...list];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await run(queue.shift()); }));
}

const LANGS = ['', 'de/', 'ch/', 'fr/', 'it/', 'es/', 'ru/', 'ja/', 'he/'];
const PAGES = ['index', 'stay', 'lessons', 'rentals', 'packages', 'things-to-do', 'wellness', 'gallery', 'reviews', 'about', 'book', 'thank-you'];
const LAYERS = ['rays', 'sun', 'spikes', 'base', 'crown', 'wave', 'surfer', 'spray', 'front'];
const WIDTHS = [320, 360, 390, 430];
const KEY_PAGES = ['index', 'stay', 'packages', 'book'];

/* LHSC-TESTVERIFY-… fits the shape the live endpoint insists on, so the tag
   needs no exception in the endpoint. A real page puts the time there. */
const REF = 'LHSC-TESTVERIFY-' + randomBytes(5).toString('hex').toUpperCase();
const MARK = 'test-verify@example.com';
let liveDb = false, adminOk = false;

/* ---------- 1. Database ---------- */
await part('1. Database and settings', async () => {
  const r = await site('/api/payhere-status?order=' + REF);
  /* The live function answers "unverifiable" only when either setting is
     missing, which is better proof than reading Vercel's settings page. */
  liveDb = r.status === 404 && r.json?.status === 'unknown';
  check(liveDb, 'Vercel has SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY',
    r.json?.status === 'unverifiable' ? 'one or both are missing. Add them in Vercel and redeploy (ADMIN-GUIDE.md, Part 5)' : 'unexpected answer ' + r.status);

  const sql = (/create table if not exists public\.bookings \(([\s\S]*?)\n\);/.exec(text('supabase/schema.sql')) || [])[1] || '';
  const cols = [...sql.matchAll(/^ {2}([a-z_]+)\s+(?:uuid|text|numeric|jsonb|timestamptz)\b/gm)].map(m => m[1]);
  check(cols.length >= 14 && ['order_id', 'status', 'items', 'guest'].every(c => cols.includes(c)), 'schema.sql lists ' + cols.length + ' columns', 'the file could not be understood');
  if (!LOCAL_DB) return skip('Table and columns in Supabase', 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set on this computer');
  const t = await sb('bookings?limit=0&select=' + cols.join(','));
  check(t.status === 200, 'Supabase has the bookings table with every column',
    [401, 403].includes(t.status) ? 'the key was refused' : (t.json?.message || 'answer ' + t.status) + '. Run supabase/schema.sql again');
});

/* ---------- 2. Admin and sign-in ---------- */
await part('2. Admin and sign-in', async () => {
  const [page, js, auth, back, anon] = await Promise.all([site('/admin/'), site('/admin/admin.js'),
    site('/api/auth?provider=github&scope=repo'), site('/api/callback'), site('/api/bookings')]);
  check(page.status === 200 && /admin\.js/.test(page.body), '/admin/ loads', 'answer ' + page.status);
  check(js.status === 200 && js.body.includes('bookingsScreen'), 'The admin has its Bookings screen', 'not found in admin.js');
  let to = null; try { to = new URL(auth.headers.get('location')); } catch { /* reported below */ }
  check(auth.status === 302 && to?.origin + to?.pathname === 'https://github.com/login/oauth/authorize' && to.searchParams.get('client_id'),
    'Sign-in goes to GitHub', 'answer ' + auth.status);
  check(to?.searchParams.get('redirect_uri') === BASE + '/api/callback', 'GitHub sends people back to this site', 'wrong return address');
  const cookie = auth.headers.get('set-cookie') || '';
  check(to?.searchParams.get('state') && /lhsc_oauth_state=/.test(cookie) && /httponly/i.test(cookie), 'Sign-in is protected by a one-time code', 'state or its cookie is missing');
  check(back.status === 400, 'A sign-in without a code is refused', 'answer ' + back.status);
  check(anon.status === 401 && !anon.json?.bookings, 'Bookings are hidden from anyone not signed in', 'answer ' + anon.status);
  if (!GH) return skip('Reading the Bookings list as an admin', 'LHSC_GITHUB_TOKEN is not set');
  const list = await admin();
  adminOk = check(list.status === 200 && list.json?.connected === true && Array.isArray(list.json.bookings), 'A signed-in admin can read the Bookings list',
    list.json?.connected === false ? 'the database is not connected' : 'answer ' + list.status);
});

/* ---------- 3. One test booking ---------- */
await part('3. Test booking', async () => {
  if (!WRITE) return skip('Filing a test booking', 'add --write to include it');
  if (!liveDb) return skip('Filing a test booking', 'the live site has no database to file it in');
  if (!LOCAL_DB && !adminOk) return skip('Filing a test booking', 'it could not be cleaned up without the Supabase keys or LHSC_GITHUB_TOKEN');

  /* Priced from the rates the live site is showing now, not this checkout. */
  const [packs, sets] = await Promise.all([site('/content/packages.json'), site('/content/settings.json')]);
  const item = packs.json?.items?.find(i => i.active !== false && Number(i.price) > 0);
  if (!check(item && sets.json, 'Live rates can be read', 'content/packages.json or settings.json did not load')) return;
  const rate = Number(sets.json.booking?.depositRate), dep = rate > 0 && rate < 1 ? rate : 0.25;
  const total = Number(item.price) * 2, deposit = Math.round(total * dep);
  const payload = JSON.stringify({
    cart: [{ id: item.id, qty: 2 }], locale: '', reference: REF, shown: total, elapsed: 5000,
    guest: { first: 'TEST-VERIFY', last: 'Please ignore', email: MARK, phone: '+00 000 0000', guests: '2', notes: 'Automatic check. Not a real booking.' }
  });
  const post = () => site('/api/booking-request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload });
  console.log('        reference ' + REF);

  try {
    const one = await post();
    const saved = check(one.status === 200 && one.json?.saved === true, 'The request is saved',
      one.json?.saved === false ? 'accepted but not stored: run supabase/schema.sql again, and check the key in Vercel' : 'answer ' + one.status + ' ' + (one.json?.error || ''));
    check(one.json?.reference === REF && one.json?.status === 'PENDING_WHATSAPP', 'Its status is PENDING_WHATSAPP', 'got ' + one.json?.status);
    if (one.json) console.log('        camp alert (Telegram or email): ' + (one.json.notified ? 'sent' : 'none sent'));
    /* An unsaved request would not be recognised, and would alert the camp again. */
    if (!saved) return;

    const two = await post();
    check(two.status === 200 && two.json?.repeated === true && two.json.reference === REF, 'Sending it again reuses the same reference', 'answer ' + two.status);

    const row = (await site('/api/payhere-status?order=' + REF)).json || {};
    check(Number(row.subtotal) === total, 'Total is rate x quantity (' + total + '), with no tax or service charge', 'got ' + row.subtotal);
    check(row.items?.length === 1 && Number(row.items[0].total) === total, 'No extra line was added', (row.items?.length || 0) + ' lines');
    check(Number(row.deposit) === deposit && Number(row.deposit) + Number(row.balance) === total, 'Deposit and balance add up to the total', row.deposit + ' + ' + row.balance);

    if (LOCAL_DB) {
      const rows = (await sb('bookings?select=order_id,status&order_id=eq.' + REF)).json;
      check(rows?.length === 1 && rows[0].status === 'PENDING_WHATSAPP', 'Supabase holds exactly one row', rows?.length === 0 ? 'none here: are these keys for the same project as Vercel?' : 'got ' + rows?.length);
    }
    if (adminOk) {
      const mine = ((await admin()).json?.bookings || []).filter(b => b.order_id === REF);
      check(mine.length === 1 && mine[0].status === 'PENDING_WHATSAPP', 'It appears once in the admin Bookings list', 'found ' + mine.length);
    } else skip('It appears in the admin Bookings list', 'LHSC_GITHUB_TOKEN is not set');
  } finally {
    /* Exact reference AND the test address, so no real booking can match. */
    let gone = false;
    if (LOCAL_DB) {
      const d = await sb('bookings?order_id=eq.' + REF + '&guest->>email=eq.' + encodeURIComponent(MARK), { method: 'DELETE', headers: { Prefer: 'return=representation' } }).catch(() => null);
      if (d?.status === 200 && d.json?.length === 1) { gone = true; say('ok', 'Test row deleted'); }
    }
    if (!gone && adminOk) {
      const c = await admin({ method: 'PATCH', body: JSON.stringify({ reference: REF, status: 'cancelled' }) }).catch(() => null);
      if (c?.status === 200) { gone = true; say('ok', 'Test row marked cancelled (deleting needs the Supabase keys)'); }
    }
    if (!gone) {
      const left = await site('/api/payhere-status?order=' + REF).catch(() => null);
      check(left?.json?.status === 'unknown', 'No test row was left behind', 'remove ' + REF + ' by hand in Supabase');
    }
  }
});

/* ---------- 4. Pages ---------- */
await part('4. Pages and logo', async () => {
  const all = LANGS.flatMap(l => PAGES.map(p => '/' + l + p + '.html')), bad = [], noLogo = [], flow = [], art = new Set();
  await pool(all, 12, async path => {
    const r = await site(path).catch(e => ({ status: e.message, body: '' }));
    if (r.status !== 200) return bad.push(path + ' ' + r.status);
    for (const n of LAYERS) {
      const src = (new RegExp('class="la-' + n + '" src="([^"]+)"').exec(r.body) || [])[1];
      if (src) art.add(new URL(src, BASE + path).pathname); else noLogo.push(path + ' ' + n);
    }
    if (path.endsWith('/book.html') && (r.body.split('id="waBtn"').length !== 2 || r.body.includes('id="payBtn"'))) flow.push(path);
  });
  check(!bad.length, all.length + ' pages answer 200', bad.slice(0, 5).join(', '));
  check(!noLogo.length, 'Every page has all ' + LAYERS.length + ' logo layers', noLogo.slice(0, 5).join(', '));
  check(!flow.length, 'Every booking page has one WhatsApp button and no pay button', flow.join(', '));
  const lost = [];
  await pool(art, 9, async p => { const r = await site(p); if (r.status !== 200 || !/^image\//.test(r.headers.get('content-type') || '')) lost.push(p); });
  check(art.size === LAYERS.length && !lost.length, 'All ' + LAYERS.length + ' logo pictures load', lost.join(', ') || art.size + ' found');
});

/* ---------- 5. Sideways scrolling, in a real browser ---------- */
if (LAYOUT) await part('5. Layout at ' + WIDTHS.join('/') + 'px', async () => {
  const exe = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && existsSync(p));
  if (!exe || typeof WebSocket === 'undefined') return skip('Sideways scrolling', exe ? 'needs Node 22 or later' : 'no Edge or Chrome found; set BROWSER_PATH');

  const dir = mkdtempSync(join(tmpdir(), 'lhsc-verify-')), sleep = ms => new Promise(r => setTimeout(r, ms));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  const over = [], broken = [];
  let done = 0, close = () => proc.kill();
  try {
    let port; for (let i = 0; i < 60 && !port; i++) { await sleep(250); try { port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* still starting */ } }
    if (!port) throw new Error('the browser did not start');
    const tab = async () => {
      const t = await (await fetch('http://127.0.0.1:' + port + '/json/new?about:blank', { method: 'PUT' })).json();
      const ws = new WebSocket(t.webSocketDebuggerUrl), wait = new Map(); let id = 0;
      await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error('browser tab did not open')); });
      ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); wait.delete(d.id); };
      return (method, params = {}) => new Promise((r, x) => {
        const n = ++id, timer = setTimeout(() => x(new Error(method + ' took too long')), 25000);
        wait.set(n, d => { clearTimeout(timer); d.error ? x(new Error(d.error.message)) : r(d.result); });
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    };
    const jobs = LANGS.flatMap(l => KEY_PAGES.map(p => '/' + l + p + '.html'));
    await Promise.all(Array.from({ length: 4 }, async () => {
      const cdp = await tab(); await cdp('Page.enable'); await cdp('Network.enable');
      await cdp('Network.setBlockedURLs', { urls: ['*.mp4', '*.webm'] });
      const run = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page script failed'); return r.result.value; };
      while (jobs.length) {
        const path = jobs.shift();
        try {
          const size = width => cdp('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
          await size(WIDTHS[0]); await cdp('Page.navigate', { url: BASE + path });
          let ready = false;
          for (let i = 0; i < 80 && !ready; i++) { await sleep(150); ready = await run('location.pathname===' + JSON.stringify(path) + '&&document.readyState==="complete"').catch(() => false); }
          if (!ready) throw new Error('did not finish loading');
          await run('document.fonts.ready.then(()=>1)');
          for (const w of WIDTHS) {
            await size(w); await sleep(120);
            const [vw, px] = await run('[document.documentElement.clientWidth,Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-document.documentElement.clientWidth]');
            done++;
            if (vw !== w || px > 0) over.push(path + ' at ' + w + ': ' + (vw !== w ? 'laid out at ' + vw : px + 'px'));
          }
        } catch (e) { broken.push(path + ' ' + e.message); }
      }
    }));
    const v = await (await fetch('http://127.0.0.1:' + port + '/json/version')).json(), ws = new WebSocket(v.webSocketDebuggerUrl);
    await new Promise(r => { ws.onopen = r; ws.onerror = r; });
    close = async () => { const end = new Promise(r => proc.once('exit', r)); try { ws.send('{"id":1,"method":"Browser.close"}'); } catch { /* killed below */ } await Promise.race([end, sleep(3000)]); proc.kill(); };
  } finally {
    await close();
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* temporary folder, harmless */ }
  }
  check(!broken.length, 'Every key page opened in the browser', broken.slice(0, 4).join(', '));
  check(done && !over.length, 'No sideways scrolling in ' + done + ' views (' + KEY_PAGES.join(', ') + ' in ' + LANGS.length + ' languages)', over.slice(0, 6).join(', ') || 'nothing was measured');
});

console.log('\n' + count.ok + ' passed, ' + count.fail + ' failed, ' + count.skip + ' skipped');
console.log(count.fail ? 'Result: FAILED' : count.skip ? 'Result: nothing failed, but not everything was checked' : 'Result: all checks passed');
process.exitCode = count.fail ? 1 : count.skip ? 2 : 0;
