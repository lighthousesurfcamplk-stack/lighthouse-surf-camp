'use strict';
/* The Light House Surf Camp emblem: one drawing, used everywhere.
   ---------------------------------------------------------------------
   A lighthouse in front of a rising sun, a coconut palm to its left, a
   surfboard standing in the sand to its right, two swells in front, and a
   white beam that turns around the lamp.

   It is made of thin layers stacked in one square (<span class="lg">):

     .lg-beam   the light. An HTML box, not SVG, because iPhone Safari turns
                HTML in real 3D on the graphics chip but not parts of an SVG.
     .lg-palm .lg-base .lg-wave .lg-front   four small SVGs, same viewBox.
     .lg-flare  the lamp itself, brightest as the beam faces the visitor.

   Every layer moves by transform or opacity only, so the page is never laid
   out again while it runs. The movement is in assets/css/style.css under
   "Logo"; without .lg-live (or with reduced motion) it is a still picture.

   No ids and no gradients inside the SVGs, so the header and the footer can
   both carry a copy. Colours come from classes: k = main colour, s = the
   same as a line, u = sun, c = cut-out, w = spray. Changing --lg-* on any
   parent changes the colour variant; see the stylesheet.

   Decorative for screen readers: the link around it already says the name. */

const PALM = '<path class="s" stroke-width="2.4" d="M15.500 51c.6-8-.4-15-4-21.500"/><path class="k" d="M11.300 30.600c2-5.600 6.800-7.600 11-4.800-4.300-.4-7.600 1.200-11 4.800zM11.300 30.600c-1-5.800-5.300-8.600-9.900-6.400 4.200.4 7.200 2.400 9.900 6.400zM11.300 30.200c4.600-2.400 9.400-.8 10.600 4.200-3-3-6.200-4.200-10.600-4.200zM11.300 30.200c-4.800-1.600-9.200.8-9.600 5.800 2.400-3.600 5.400-5.400 9.600-5.800zM11.300 30.200c-3.600 2-5 5.800-3.200 9.800.1-3.900 1-7 3.200-9.800zM11 30.600c-1.200-4.600.2-8.600 4.200-10.400-2 3.200-3.200 6.200-4.200 10.400z"/>';
const SUN = '<path class="u" d="M19.300 50.500a15 15 0 1 1 25.400 0z"/>';
const TOWER = '<path class="k" d="M27.900 21.500h8.200l2.700 30H25.200z"/><path class="c" d="M27.250 28.200h9.500l.5 5.400h-10.500zM26.250 39.400h11.500l.5 5.400h-12.500z"/><path class="k" d="M26 18.900h12v2.600H26zM27.600 11.600 31.300 7.400V4.800h1.400v2.600l3.700 4.200z"/><path class="s" stroke-width="1.400" d="M28.900 11.500v7.500M35.100 11.500v7.500"/><circle class="w" cx="32" cy="15.300" r="2.300"/>';
const BOARD = '<g transform="rotate(8 51 52)"><path class="k" d="M51 25.500c3 3.800 4.300 8.400 4.300 13.200 0 5-1.200 9.300-2.600 13.300h-3.400c-1.400-4-2.600-8.300-2.600-13.300 0-4.800 1.300-9.400 4.300-13.200z"/><path class="c" d="M50.400 28.500h1.200V52h-1.200z"/><path class="u" d="M46.900 36.200h8.200l.2 3.200h-8.600z"/></g>';
const WAVE = '<path class="s" stroke-width="2.600" d="M4 53.200q3.500-3.800 7 0t7 0 7 0 7 0 7 0 7 0 7 0 7 0"/>';
const FRONT = '<path class="w-s" stroke-width="2.200" d="M14.500 59.200q3-3.200 6 0t6 0 6 0 6 0 6 0 6 0"/>';

const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 64 64">${body}</svg>`;

/* live: let it move. big: the large version in the home banner, whose layers
   also stand at different depths. */
function emblem(live, big) {
  return `<span class="lg${big ? ' lg-big' : ' logo-mark'}${live ? ' lg-live' : ''}" aria-hidden="true"><span class="lg-lamp"><span class="lg-beam"></span></span>${svg('lg-sun', SUN)}${svg('lg-palm', PALM)}${svg('lg-base', TOWER + BOARD)}${svg('lg-wave', WAVE)}${svg('lg-front', FRONT)}<span class="lg-flare"></span></span>`;
}

/* The same emblem as a file of its own (assets/img/logo-light.svg and
   logo-dark.svg), for print, social profiles or a designer. The build writes
   them, so they always match the website. */
const TONES = {
  light: { k: '#FAF3E8', c: '#0B2D36', u: '#C86843', w: '#FFFFFF', b: '#FFFFFF' },   /* on dark */
  dark: { k: '#0B2D36', c: '#F2EAE0', u: '#C86843', w: '#FAF3E8', b: '#AC5232', f: '#0D333D' }   /* on sand */
};
function file(tone) {
  const t = TONES[tone];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 72 64" role="img" aria-label="Light House Surf Camp"><style>.k{fill:${t.k}}.s,.w-s{fill:none;stroke:${t.k};stroke-linecap:round}.w-s{stroke:${t.f || t.w}}.u{fill:${t.u}}.c{fill:${t.c}}.w{fill:${t.w}}</style><defs><linearGradient id="b" x1="-4" x2="68" gradientUnits="userSpaceOnUse"><stop stop-color="${t.b}" stop-opacity="0"/><stop offset=".45" stop-color="${t.b}" stop-opacity=".9"/><stop offset=".55" stop-color="${t.b}" stop-opacity=".9"/><stop offset="1" stop-color="${t.b}" stop-opacity="0"/></linearGradient></defs><path fill="url(#b)" d="M-4 6.500 32 14.300 68 6.500v17.600L32 16.300-4 24.100z"/>${SUN}${PALM}${TOWER}${BOARD}${WAVE}${FRONT}</svg>\n`;
}

/* The large emblem in the home banner, and the place for a finished 3D file.
   Everything here comes from Settings > Moving logo:

     file       .webm (see-through) or .mp4
     fileApple  the same clip for iPhone, iPad and Mac Safari, which do not
                show a .webm's transparency (HEVC with alpha, .mov or .mp4)
     spline     a https://my.spline.design/ address

   The page always arrives with the drawn emblem. main.js reads the data-*
   attributes after the page has finished loading and only then fetches a
   file, fading it in once it is really playing. If anything fails, or the
   visitor prefers less motion or saves data, the drawing simply stays. */
const SPLINE = /^https:\/\/my\.spline\.design\/[\w\-./?=&%]+$/;
function slot(m, root, attr) {
  if (!m || !m.enabled) return '';
  const a = (k, v) => v ? ` data-${k}="${attr(v)}"` : '';
  const at = f => f ? (/^https:\/\//.test(f) ? f : root + f) : '';
  const url = String(m.spline || '').trim();
  return `<div class="hero-emblem" data-motion${a('file', at(m.file))}${a('apple', at(m.fileApple))}${a('spline', SPLINE.test(url) ? url : '')} aria-hidden="true">${emblem(true, true)}</div>`;
}

module.exports = { emblem, slot, file };
