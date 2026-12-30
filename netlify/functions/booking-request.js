/* =========================================================================
   /api/booking-request -- a booking the guest confirms on WhatsApp
   =========================================================================
   book.html posts here at the same moment it opens WhatsApp. Nothing is
   charged: the row is filed as PENDING_WHATSAPP and stays that way until
   somebody at the camp confirms it in /admin -> Bookings.

   The browser mints the reference, the server only checks its shape. That is
   deliberate. iOS refuses to open WhatsApp from anything but the tap itself,
   so the message has to be written before any reply from here could arrive,
   and the guest, the camp and the database must all quote one number. The
   column is unique, so a repeated post lands on the row already there and
   can never overwrite it.

   What the browser does NOT decide is money. Ids and quantities come in;
   priceCart() prices them from the rates typed in /admin: price x quantity,
   with no tax and no service charge added anywhere.

   ENV (all optional; each channel is skipped when it is not configured)
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   where the booking is kept
     TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID      alert to the camp
     RESEND_API_KEY, INQUIRY_FROM_EMAIL, INQUIRY_TO_EMAIL   same as /api/inquiry
   ========================================================================= */
const ph = require('./_payhere');

const STATUS = 'PENDING_WHATSAPP';
const REFERENCE_RE = /^LHSC-[0-9A-Z]{6,12}-[0-9A-F]{10}$/;

/* Nobody chooses a trip and types their details in two seconds; a script does. */
const MIN_ELAPSED_MS = 2000;

const first = function (v) { return String(v || '').split(',')[0].trim(); };

/* Same rule as /api/inquiry: the page and the endpoint share a host, whatever
   that host is, so previews work with nothing to edit. */
function foreign(headers) {
  const origin = headers.origin;
  if (!origin) return false;
  const host = first(headers['x-forwarded-host']) || first(headers.host);
  try { return new URL(origin).host !== host; } catch (e) { return true; }
}

/* A newline in a name could forge a second line in the camp's alert. Notes
   are a paragraph and keep theirs. */
function tidy(guest) {
  Object.keys(guest).forEach(function (k) {
    guest[k] = k === 'notes'
      ? guest[k].replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ')
      : guest[k].replace(/[\u0000-\u001f\u007f]+/g, ' ');
  });
  return guest;
}

function summary(row, shown) {
  const g = row.guest;
  return [
    'Reference: ' + row.order_id,
    'Status: awaiting WhatsApp confirmation (nothing paid)',
    '',
    ph.receiptLines(row),
    '',
    'Total: ' + ph.amount(row.subtotal),
    'Deposit once confirmed: ' + ph.amount(row.deposit),
    'Balance on arrival: ' + ph.amount(row.balance),
    shown !== null && Math.abs(shown - row.subtotal) > 0.005
      ? 'NOTE: the guest saw ' + ph.amount(shown) + '. A price changed while their page was open.' : null,
    '',
    'Name: ' + (g.first + ' ' + g.last).trim(),
    'Email: ' + g.email,
    'Phone: ' + g.phone,
    'Surf level: ' + (g.level || '-'),
    'Guests: ' + (g.guests || '-'),
    'Arrival: ' + (g.date || 'flexible'),
    'Country: ' + (g.country || '-'),
    'Notes: ' + (g.notes || '-')
  ].filter(function (l) { return l !== null; }).join('\n');
}

/* _payhere.sendMail needs a verified sender domain. This goes to the camp's
   own inbox, so it uses the same defaults as the message form. */
async function mailCamp(subject, text, replyTo) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { skipped: true };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.INQUIRY_FROM_EMAIL || 'Light House Surf Camp <onboarding@resend.dev>',
        to: [process.env.INQUIRY_TO_EMAIL || 'lighthousesurfcamp.lk@gmail.com'],
        reply_to: replyTo, subject: subject, text: text
      })
    });
    if (!res.ok) throw new Error('resend ' + res.status + ' ' + (await res.text()).slice(0, 200));
    return { ok: true };
  } catch (e) {
    console.error('[booking] email alert failed --', e.message);
    return { error: true };
  }
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return ph.json(405, { ok: false, error: 'method' }, { Allow: 'POST' });
  if (foreign(event.headers || {})) return ph.json(403, { ok: false, error: 'bad_origin' });
  if (String(event.body || '').length > 20000) return ph.json(413, { ok: false, error: 'too_large' });

  const body = ph.parseBody(event);
  if (!body || typeof body !== 'object') return ph.json(400, { ok: false, error: 'unreadable' });
  if (body.website || !(Number(body.elapsed) >= MIN_ELAPSED_MS)) return ph.json(400, { ok: false, error: 'rejected' });

  const reference = String(body.reference || '');
  if (!REFERENCE_RE.test(reference)) return ph.json(400, { ok: false, error: 'reference' });

  const priced = ph.priceCart(body.cart);
  if (priced.error) return ph.json(400, { ok: false, error: priced.error });
  const guest = ph.cleanGuest(body.guest);
  if (guest.error) return ph.json(400, { ok: false, error: guest.error });

  const now = new Date().toISOString();
  const row = {
    order_id: reference, status: STATUS, currency: priced.currency,
    subtotal: priced.subtotal, deposit: priced.deposit, balance: priced.balance, deposit_rate: priced.rate,
    items: priced.lines, guest: tidy(guest), locale: ph.localeDir(body.locale) || 'en',
    created_at: now, updated_at: now
  };

  let saved = false;
  try {
    const out = await ph.db('POST', ph.TABLE, row, 'return=minimal');
    saved = !(out && out.skipped);
  } catch (e) {
    /* Already filed: a double tap or a retry. The camp has had its alert. */
    if (e.status === 409) return ph.json(200, { ok: true, reference: reference, status: STATUS, saved: true, repeated: true });
    console.error('[booking] could not save', reference, '--', e.message);
  }

  const shown = Number.isFinite(body.shown) ? body.shown : null;
  const text = summary(row, shown);
  const sent = await Promise.all([
    ph.tellCamp('BOOKING REQUEST (WhatsApp)\n' + text),
    mailCamp('Booking request ' + reference + ' - ' + (guest.first + ' ' + guest.last).trim(), text, guest.email)
  ]);
  const notified = sent.some(function (r) { return r.ok; });

  /* Only claim success if the camp can actually find it somewhere. */
  const ok = saved || notified;
  return ph.json(ok ? 200 : 503, { ok: ok, reference: reference, status: STATUS, saved: saved, notified: notified });
};
