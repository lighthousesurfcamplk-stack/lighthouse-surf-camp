/* /api/inquiry — the guest's direct message to the camp.
   ---------------------------------------------------------------------------
   WHY THIS EXISTS

   Every route to the camp used to end in WhatsApp, which means handing over a
   phone number before you have even asked the price of a bed. A large share of
   our guests fly in from Europe, Israel and Japan, and plenty of them will not
   do that for a first enquiry -- so they closed the tab instead. This endpoint
   is the alternative: a name, an email, a message, and nothing else required.

   Native Vercel Node function, zero dependencies: `fetch` is global on the
   Node 18+ runtime, so there is still no package.json and no build step in
   this repository. Same reason api/auth.js and api/callback.js are written
   this way.

   TWO CHANNELS, NEITHER ONE LOAD-BEARING

   A message is dispatched to Resend (email) and Telegram (instant alert) in
   parallel through Promise.allSettled. Either can be unconfigured, rate
   limited or simply having a bad afternoon; the guest is told "sent" as long
   as at least ONE channel actually delivered. If both fail or neither is
   configured, the guest is told the truth and pointed at WhatsApp, because a
   green tick over a message that reached nobody is worse than an error.

   SETUP -- all optional, but configure at least one channel:

     RESEND_API_KEY      resend.com -> API Keys. Without it, email is skipped.
     INQUIRY_TO_EMAIL    where enquiries land. Default: the camp's Gmail.
     INQUIRY_FROM_EMAIL  the sender. Default: onboarding@resend.dev, which
                         Resend lets any account send from, so this works
                         before the domain is verified. Move it to the camp's
                         own domain once Resend has verified it -- Gmail
                         trusts a verified sender far more than a shared one.
     TELEGRAM_BOT_TOKEN  @BotFather. Without it, Telegram is skipped.
     TELEGRAM_CHAT_ID    @userinfobot, or the group's chat id.

   See ADMIN-GUIDE.md Part 7 for the click-by-click version.
   --------------------------------------------------------------------------- */
'use strict';

/* ---------------------------------------------------------------- limits -- */

/* Caps, not suggestions. Every one of these is enforced server-side even
   though the HTML enforces it too: maxlength on an input is a courtesy to the
   guest, and completely absent from a hand-rolled POST. */
const LIMITS = {
  name: 80,
  email: 160,
  phone: 40,
  interest: 60,
  message: 4000
};

const MIN_MESSAGE = 8;

/* The interest dropdown's values. Anything else is dropped rather than
   relayed: this string ends up in an email subject line and a Telegram
   message, and an unbounded one is a free billboard. */
const INTERESTS = [
  'wooden-cabanas',
  'mountain-bungalow',
  'dormitory',
  'packages',
  'lessons',
  'wellness',
  'other'
];

/* Shown to the camp instead of the slug above. */
const INTEREST_LABELS = {
  'wooden-cabanas': 'Wooden cabanas',
  'mountain-bungalow': 'Mountain Bungalow',
  'dormitory': 'Dormitory bed',
  'packages': 'Surf camp packages',
  'lessons': 'Surf lessons',
  'wellness': 'Wellness & yoga',
  'other': 'Something else'
};

/* Deliberately loose. The job here is to catch "forgot the @" and obvious
   junk, not to adjudicate RFC 5322 -- a regex that tries to is both wrong and
   a way to reject a guest with a perfectly valid address. The real check is
   whether our reply arrives. */
const EMAIL_RE = /^[^\s@,;:<>"']+@[^\s@,;:<>"'.]+(?:\.[^\s@,;:<>"'.]+)+$/;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* A human cannot type a name, an email address and a sentence in two seconds.
   A script fills the whole form and posts it in well under one, so this single
   number catches more automated submissions than the honeypot does. */
const MIN_ELAPSED_MS = 2000;

/* ---------------------------------------------------------------- helpers -- */

function json(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  /* Nothing here is cacheable and the body can carry an error reason, so say
     so explicitly rather than trusting a CDN's defaults. */
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(body));
}

/* The host the request actually arrived on, taken from the proxy headers
   Vercel sets. Same helper as api/auth.js, and for the same reason: the
   production domain, *.vercel.app and every preview deployment have to work
   with nothing in this file to edit. */
function originOf(req) {
  const first = v => String(v || '').split(',')[0].trim();
  const proto = first(req.headers['x-forwarded-proto']) || 'https';
  const host = first(req.headers['x-forwarded-host']) || first(req.headers.host);
  return host ? proto + '://' + host : '';
}

/* Trim, collapse runs of whitespace, strip control characters and cut to the
   cap. Control characters matter: a raw newline inside a mail header is how
   header injection works, and these values go into a subject line. */
function clean(v, max) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, max);
}

/* The message keeps its line breaks -- it is a paragraph, not a field -- so it
   gets its own cleaner: carriage returns normalised, control characters other
   than newline removed, runs of blank lines collapsed. */
function cleanMessage(v, max) {
  return String(v == null ? '' : v)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Vercel parses a JSON body into req.body for us, but only when the client
   sent the right Content-Type. A urlencoded post (which is what the form
   degrades to if its JS ever fails to load) arrives as a string, and a
   mislabelled one arrives as a Buffer. Handle all three rather than 400-ing a
   guest whose message is sitting right there in the request. */
function readBody(req) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;

  const raw = Buffer.isBuffer(b) ? b.toString('utf8') : (typeof b === 'string' ? b : '');
  if (!raw) return {};

  const type = String(req.headers['content-type'] || '');
  if (type.indexOf('application/json') > -1 || /^\s*[{[]/.test(raw)) {
    try { return JSON.parse(raw); } catch (e) { return {}; }
  }
  const out = {};
  new URLSearchParams(raw).forEach((v, k) => { out[k] = v; });
  return out;
}

/* ---------------------------------------------------------- notifications -- */

/* Resend's REST API, called directly. The SDK would be one npm dependency for
   one POST, and a package.json in this repository means a build step on a site
   that currently has none. */
async function sendEmail(f) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { channel: 'email', skipped: 'RESEND_API_KEY not set' };

  const to = process.env.INQUIRY_TO_EMAIL || 'lighthousesurfcamp.lk@gmail.com';
  /* Resend accepts onboarding@resend.dev from any account, so email works the
     moment the API key is set -- before the camp's own domain is verified. */
  const from = process.env.INQUIRY_FROM_EMAIL
    || 'Light House Surf Camp <onboarding@resend.dev>';

  const subject = 'Website enquiry — ' + f.name
    + (f.interestLabel ? ' (' + f.interestLabel + ')' : '');

  const rows = [
    ['Name', f.name],
    ['Email', f.email],
    ['Phone / WhatsApp', f.phone || '—'],
    ['Interested in', f.interestLabel || '—'],
    ['Check-in', f.checkin || '—'],
    ['Check-out', f.checkout || '—'],
    ['Page', f.page || '—'],
    ['Language', f.locale || 'en']
  ];

  const text = rows.map(r => r[0] + ': ' + r[1]).join('\n')
    + '\n\n---\n\n' + f.message + '\n';

  const html = '<div style="font:15px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;color:#1c2733">'
    + '<h2 style="font-size:17px;margin:0 0 14px">New website enquiry</h2>'
    + '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:18px">'
    + rows.map(r =>
        '<tr><td style="padding:3px 14px 3px 0;color:#6b7785;white-space:nowrap">' + esc(r[0])
        + '</td><td style="padding:3px 0"><b>' + esc(r[1]) + '</b></td></tr>').join('')
    + '</table>'
    + '<div style="padding:14px 16px;background:#f5f3ef;border-left:3px solid #b3623d;'
    + 'white-space:pre-wrap">' + esc(f.message) + '</div>'
    + '<p style="margin:18px 0 0;font-size:13px;color:#6b7785">'
    + 'Reply to this email and it goes straight to the guest.</p></div>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: from,
        to: [to],
        /* The whole point of the feature: hitting Reply in Gmail answers the
           guest, with no copying an address out of the body. */
        reply_to: f.email,
        subject: subject,
        text: text,
        html: html
      })
    });
    if (!res.ok) {
      throw new Error('resend ' + res.status + ' ' + (await res.text()).slice(0, 300));
    }
    return { channel: 'email', ok: true };
  } catch (e) {
    console.error('[inquiry] email failed --', e.message);
    return { channel: 'email', error: e.message };
  }
}

/* Telegram, as plain text with no parse_mode. Deliberate: in HTML or Markdown
   mode a guest's message containing a stray '<' or '*' either breaks the alert
   or gets rejected by the API, and the camp loses the enquiry over a
   punctuation mark. Plain text cannot be malformed. */
async function sendTelegram(f) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    return { channel: 'telegram', skipped: 'TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not set' };
  }

  const lines = [
    '🌊 New website enquiry',
    '',
    'Name:  ' + f.name,
    'Email: ' + f.email
  ];
  if (f.phone) lines.push('Phone: ' + f.phone);
  if (f.interestLabel) lines.push('Wants: ' + f.interestLabel);
  if (f.checkin || f.checkout) {
    lines.push('Dates: ' + (f.checkin || '?') + ' → ' + (f.checkout || '?'));
  }
  lines.push('', f.message);

  try {
    const res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chat,
        text: lines.join('\n').slice(0, 4000),
        disable_web_page_preview: true
      })
    });
    if (!res.ok) {
      throw new Error('telegram ' + res.status + ' ' + (await res.text()).slice(0, 300));
    }
    return { channel: 'telegram', ok: true };
  } catch (e) {
    console.error('[inquiry] telegram failed --', e.message);
    return { channel: 'telegram', error: e.message };
  }
}

/* ----------------------------------------------------------------- handler -- */

module.exports = async function handler(req, res) {
  /* Same-origin form, so there is no CORS to grant -- but a preflight can
     still arrive from a browser extension or a prefetcher, and answering it
     with 405 logs noise. */
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return json(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  /* ORIGIN CHECK. A form on our own pages always sends an Origin header, and
     it always equals the host the request arrived on. A mismatch means the
     post came from somewhere else -- which for an unauthenticated endpoint
     that sends mail is the whole attack: a page on another domain quietly
     posting through our API key.

     A missing Origin is allowed through: curl sends none, and so does the
     local Express dev server, which is how this gets tested. The honeypot,
     the timing floor and the validation below still apply. */
  const self = originOf(req);
  const origin = String(req.headers.origin || '').replace(/\/+$/, '');
  if (origin && self && origin !== self) {
    console.warn('[inquiry] rejected cross-origin post from', origin);
    return json(res, 403, { ok: false, error: 'bad_origin' });
  }

  const body = readBody(req);

  /* HONEYPOT. A field hidden from people and from screen readers, which a
     form-filling bot cannot tell apart from the real ones. A hit is answered
     with a cheerful 200 and nothing is sent: telling a spammer their post was
     rejected is telling them how to get past it. */
  if (clean(body.website, 200)) {
    console.warn('[inquiry] honeypot tripped, discarded');
    return json(res, 200, { ok: true, channels: [] });
  }

  /* TIMING FLOOR. The form stamps how long it was on screen. Absent (an older
     cached page, or a hand-made post) is fine; present and impossibly fast is
     not a person. */
  const elapsed = Number(body.elapsed);
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < MIN_ELAPSED_MS) {
    console.warn('[inquiry] submitted in', elapsed, 'ms, discarded');
    return json(res, 200, { ok: true, channels: [] });
  }

  /* -------- validation -------- */

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email).toLowerCase();
  const phone = clean(body.phone, LIMITS.phone);
  const message = cleanMessage(body.message, LIMITS.message);

  const bad = [];
  if (name.length < 2) bad.push('name');
  if (!EMAIL_RE.test(email)) bad.push('email');
  if (message.length < MIN_MESSAGE) bad.push('message');
  if (bad.length) return json(res, 400, { ok: false, error: 'invalid', fields: bad });

  /* Optional fields are dropped when malformed rather than rejected: a guest
     should not be refused because a date picker handed us something odd. */
  const rawInterest = clean(body.interest, LIMITS.interest).toLowerCase();
  const interest = INTERESTS.indexOf(rawInterest) > -1 ? rawInterest : '';
  const checkin = DATE_RE.test(clean(body.checkin, 10)) ? clean(body.checkin, 10) : '';
  const checkout = DATE_RE.test(clean(body.checkout, 10)) ? clean(body.checkout, 10) : '';

  const fields = {
    name: name,
    email: email,
    phone: phone,
    interest: interest,
    interestLabel: interest ? INTEREST_LABELS[interest] : '',
    checkin: checkin,
    checkout: checkout,
    message: message,
    /* Context for whoever reads the alert, not guest-supplied content: which
       language's page they were on, and which page. Capped and scrubbed like
       everything else because it still arrives in the request. */
    locale: clean(body.locale, 8).replace(/[^a-z-]/gi, ''),
    page: clean(body.page, 60).replace(/[^\w./-]/g, '')
  };

  /* -------- dispatch -------- */

  /* allSettled, not all: a rejected promise from one channel must not stop the
     other, and neither must stop the guest getting an answer. */
  const settled = await Promise.allSettled([sendEmail(fields), sendTelegram(fields)]);
  const results = settled.map((s, i) => s.status === 'fulfilled'
    ? s.value
    : { channel: i === 0 ? 'email' : 'telegram', error: String(s.reason && s.reason.message || s.reason) });

  const delivered = results.filter(r => r.ok).map(r => r.channel);

  if (!delivered.length) {
    /* Nothing reached the camp. Say so: a success message over a message that
       went nowhere means a guest waits a week for a reply that is never
       coming. The front end turns this into the WhatsApp fallback. */
    console.error('[inquiry] no channel delivered --', JSON.stringify(results));
    const unconfigured = results.every(r => r.skipped);
    return json(res, unconfigured ? 503 : 502, {
      ok: false,
      error: unconfigured ? 'not_configured' : 'delivery_failed',
      channels: results
    });
  }

  console.log('[inquiry] delivered via', delivered.join(' + '));
  return json(res, 200, { ok: true, channels: delivered });
};
