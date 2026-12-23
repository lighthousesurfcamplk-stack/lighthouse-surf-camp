'use strict';
/* How a photograph sits inside its frame.

   Any photo in content/ may carry, beside src and alt:
     position        "50% 15%"  the point to keep in view, across then down
     mobilePosition  "40% 20%"  the same for phones (760px and narrower)
     fit             "contain"  show the whole photo; otherwise it fills
     zoom            1.2        1 to 1.5, closing in on that point
     mobileZoom      1.3        the same for phones, where a tall banner has
                                no spare height to slide a face out from
                                under the menu without closing in
   All five are optional. A photo without them prints exactly the HTML it
   always did, so nothing moves until somebody chooses to move it.

   This is the only place those fields are read. The build (images.js), the
   admin's live preview (admin/store.js) and the booking list (page.js) all
   call it, and the `.fr` rule in style.css does the rest. The page carries
   numbers rather than a finished object-position, because a full-width
   banner also has to allow for the menu lying across its top edge. */
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* "50% 15%" to [50, 15]; anything else to null. */
function point(s) {
  const m = /^\s*(-?[\d.]+)%\s+(-?[\d.]+)%\s*$/.exec(s || '');
  return m && isFinite(m[1]) && isFinite(m[2]) ? [clamp(+m[1], 0, 100), clamp(+m[2], 0, 100)] : null;
}
const zoomOf = (i, phone) => clamp(+(i && ((phone && i.mobileZoom) || i.zoom)) || 1, 1, 1.5);
const whole = i => !!i && i.fit === 'contain';
const framed = i => !!i && !!(point(i.position) || point(i.mobilePosition) || whole(i) || zoomOf(i) > 1 || zoomOf(i, true) > 1);

/* The CSS variables for one photo. `phone` is a second photo that takes its
   place on phones (the first frame of the film), with framing of its own. */
function vars(i, phone) {
  if (!framed(i) && !framed(phone)) return '';
  const out = [], put = (k, v) => out.push(k + ':' + v);
  const p = point(i && i.position), m = phone ? point(phone.mobilePosition) || point(phone.position) || [50, 50] : point(i && i.mobilePosition);
  if (p) { put('--x', p[0]); put('--y', p[1]); }
  if (m) { put('--xm', m[0]); put('--ym', m[1]); }
  if (whole(i)) put('--fit', 'contain');
  if (zoomOf(i) > 1) put('--zoom', zoomOf(i));
  if (phone) { put('--fitm', whole(phone) ? 'contain' : 'cover'); put('--zoomm', zoomOf(phone, true)); }
  else if (zoomOf(i, true) !== zoomOf(i)) put('--zoomm', zoomOf(i, true));
  return out.join(';');
}
/* The same answers as plain values, for the small sample frames in the admin. */
const place = (i, phone) => { const p = (phone && point(i && i.mobilePosition)) || point(i && i.position) || [50, 50]; return { x: p[0], y: p[1], whole: whole(i), zoom: zoomOf(i, phone) }; };
/* ' class="…" style="…"' for a tag; just the class when nothing is framed. */
function attrs(i, cls, phone) {
  const v = vars(i, phone), c = [cls, v && 'fr'].filter(Boolean).join(' ');
  return (c ? ` class="${c}"` : '') + (v ? ` style="${v}"` : '');
}
/* A closer crop needs a larger file: "50vw" at zoom 1.2 asks for "60vw". */
const sizes = (s, i) => {
  const z = zoomOf(i), m = zoomOf(i, true);
  if (z > 1) s = s.replace(/([\d.]+)(vw|px)(?=\s*(,|$))/g, (_, n, u) => Math.round(n * z) + u);
  return m !== z ? `(max-width:760px) ${Math.round(m * 100)}vw, ${s}` : s;
};

module.exports = { point, place, framed, vars, attrs, sizes };
