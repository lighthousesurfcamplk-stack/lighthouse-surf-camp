/* =========================================================================
   /api/bookings -- the list behind /admin -> Bookings
   =========================================================================
   Guests' names and phone numbers, so nothing is answered without proof of
   who is asking. The proof is the GitHub sign-in /admin already has: the
   token comes in the Authorization header, and GitHub itself is asked whether
   it may write to this website's repository. That is the same bar as
   publishing. ALLOWED_GITHUB_LOGINS, when set for /api/callback, applies too.

     GET                                 the newest 200 bookings
     PATCH {reference, status}           move a WhatsApp booking along

   A booking paid through PayHere cannot be changed here: its status belongs
   to PayHere's signed callback.
   ========================================================================= */
const ph = require('./_payhere');

const REPO = process.env.GITHUB_REPO || 'lighthousesurfcamplk-stack/lighthouse-surf-camp';
const BY_HAND = ['PENDING_WHATSAPP', 'confirmed', 'cancelled'];
const COLUMNS = 'order_id,status,currency,subtotal,deposit,balance,items,guest,locale,created_at,updated_at';

async function allowed(headers) {
  const token = (/^Bearer ([\w.-]{20,300})$/.exec(headers.authorization || '') || [])[1];
  if (!token) return 401;
  const ask = function (path) {
    return fetch('https://api.github.com' + path, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'lighthouse-surf-camp-cms' }
    });
  };
  const [who, repo] = await Promise.all([ask('/user'), ask('/repos/' + REPO)]);
  if (who.status === 401 || repo.status === 401) return 401;
  if (!who.ok || !repo.ok) return who.status >= 500 || repo.status >= 500 ? 502 : 403;
  const login = String((await who.json()).login || '').toLowerCase();
  const can = (await repo.json()).permissions;
  const list = (process.env.ALLOWED_GITHUB_LOGINS || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
  return can && can.push && (!list.length || list.indexOf(login) > -1) ? 200 : 403;
}

exports.handler = async function (event) {
  const method = event.httpMethod;
  if (method !== 'GET' && method !== 'PATCH') return ph.json(405, { error: 'method' }, { Allow: 'GET, PATCH' });

  let gate;
  try { gate = await allowed(event.headers || {}); } catch (e) { gate = 502; }
  if (gate !== 200) return ph.json(gate, { error: gate === 401 ? 'signin' : gate === 403 ? 'forbidden' : 'github' });

  /* Said plainly rather than answered with an empty list: "no bookings" and
     "nowhere to keep bookings" are very different news. */
  if (!ph.dbReady()) return ph.json(200, { connected: false, bookings: [] });

  try {
    if (method === 'GET') {
      const rows = await ph.db('GET', ph.TABLE + '?select=' + COLUMNS + ',payhere&order=created_at.desc&limit=200') || [];
      /* The screen needs to know THAT PayHere owns a row, not what it sent. */
      rows.forEach(function (r) { r.card = !!r.payhere; delete r.payhere; });
      return ph.json(200, { connected: true, bookings: rows });
    }
    const b = ph.parseBody(event) || {};
    if (!/^LHSC-[0-9A-Z-]{6,40}$/.test(b.reference || '') || BY_HAND.indexOf(b.status) < 0) return ph.json(400, { error: 'invalid' });
    const rows = await ph.db('PATCH',
      ph.TABLE + '?order_id=eq.' + b.reference + '&payhere=is.null&status=in.(' + BY_HAND.join(',') + ')',
      { status: b.status, updated_at: new Date().toISOString() }, 'return=representation');
    return rows && rows.length ? ph.json(200, { ok: true, status: rows[0].status }) : ph.json(404, { error: 'missing' });
  } catch (e) {
    console.error('[bookings]', e.message);
    return ph.json(502, { error: 'database' });
  }
};
