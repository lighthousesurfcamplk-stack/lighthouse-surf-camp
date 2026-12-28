'use strict';
/* The Light House Surf Camp logo, in its two sizes.
   ---------------------------------------------------------------------
   1. emblem()  the small one beside the name in the header. An SVG drawing
      that follows the painted logo: lighthouse, palm, board on a red hill,
      half sun with rays, breaking wave. About 2 KB, inside the page itself.

   2. art()     the painted logo, large: footer, and the home banner if
      Settings > Moving logo says so. tools/logo/cut.py cut the painting into
      nine see-through pictures, stacked here exactly where they were, so at
      rest it looks like the original. They load only when scrolled near.

   Both move the same way. The light (.lg-beam) is an HTML box, not SVG and not
   part of the painting, because iPhone Safari turns HTML in real 3D on the
   graphics chip but not parts of an SVG. Every layer moves by transform or
   opacity only, so the page is never laid out again while it runs. The
   movement is in assets/css/style.css under "Logo"; without .lg-live, or for
   visitors who ask for less motion, it is a still picture.

   No ids and no gradients inside the SVGs, so a page can carry two copies.
   Colours come from classes, picked from the painted logo: k = tower and
   board, s = the same as a line, d = its shaded side, u = sun and lamp, o =
   sunrays, h = hill, roof and stripes, v = shade on the hill, m = palm trunk,
   g and l = leaves in shade and light, c = windows, w = foam, t and a = sea,
   dark and bright. Changing --lg-* on any parent changes the colour variant;
   see the stylesheet.

   Decorative for screen readers: the link around it already says the name. */

/* Sunrays: alternately long and short, around the half sun at 45.5, 40.5 */
const RAYS = Array.from({ length: 11 }, (_, i) => {
  const a = (-172 + i * 16.4) * Math.PI / 180, far = i % 2 ? 14 : 18, at = (r, t) => (45.5 + r * Math.cos(t)).toFixed(1) + ' ' + (40.5 + r * Math.sin(t)).toFixed(1);
  return `M${at(11.4, a - .085)}L${at(far, a)}L${at(11.4, a + .085)}z`;
}).join('');
const SUN = `<path class="o" d="${RAYS}"/><path class="u" d="M35.500 40.500a10 10 0 0 1 20 0z"/>`;
const TRUNK = '<path class="m" stroke-width="2.200" d="M11.800 50.500c.4-8 2-14.500 5.400-21"/>';
const PALM = '<path class="g" d="M17.400 29.600c-1.600-5.600-6.600-8-11.600-5 4.800-.2 8.400 1.400 11.600 5zM17.400 29.800C12 27.400 5.600 29.400 3.800 35c4-3.600 8-5 13.600-5.200zM17.300 30c-4.800 1.200-8 5.600-7 11.200 1-4.800 3.200-8 7-11.200zM17 29.600c-1-5.400 1-9.600 6.400-10.800-3.400 3-5 6.200-6.400 10.800z"/><path class="l" d="M17.500 29.700c2.600-4.600 7.600-5.600 10.700-1.200-3.600-1-6.600-.8-10.700 1.200zM17.400 30c4.800-.4 8 3.400 7.600 9.200-1.600-4.400-3.800-6.800-7.600-9.200z"/>';
const HILL = '<path class="h" d="M3.500 53c4-4.600 10-6.600 16-5 3-2.600 8-3.600 13-3.200 5 .4 9 2.600 12 6.200l-8 4H8z"/><path class="v" d="M8 53.500c3-2.700 7-4 11.500-3.600-3 .8-5 2.200-6.500 4.400zM29 47.400c4.500-.2 8.500 1.400 11.500 4.600-3.600-1.400-7.500-2-11.500-4.600z"/>';
const BOARD = '<g transform="rotate(-15 22.500 45)"><path class="k" d="M22.500 34c2.400 3 3.300 6.600 3.300 10.200 0 3-.8 5.600-1.800 7.800h-3c-1-2.200-1.800-4.800-1.800-7.800 0-3.600.9-7.200 3.300-10.200z"/><path class="h" d="M22 36h1v16h-1z"/></g>';
const TOWER = '<path class="k" d="M28.600 22h6.800l2.800 26H25.800z"/><path class="d" d="M28.600 22h2.300l-1.300 26h-3.800z"/><path class="h" d="M28.050 26.500h7.900l.25 2.200h-8.400zM27.200 35h9.600l.25 2.200h-10.100z"/><path class="c" d="M33 30.500h1.500v3H33zM33.500 39.500H35V43h-1.500z"/><path class="h" d="M25.800 19.200h12.400v2.800H25.800z"/><path class="u" d="M27.900 12h8.200v7.200h-8.200z"/><path class="s" stroke-width="1.100" d="M27.900 12v7.200M36.100 12v7.200"/><path class="h" d="M26.600 12.200c.4-3.400 2.400-5.200 4.700-5.700V5h1.400v1.500c2.300.5 4.300 2.300 4.700 5.700z"/><circle class="h" cx="32" cy="4.600" r="1.300"/><circle class="w" cx="32" cy="15.300" r="2.500"/>';
const WAVE = '<path class="t" d="M34 55.500c7-1.500 10-6.500 13.500-9.500 4-3 9.500-2 12.500 2 1.600 5-2 9.500-9 10.500-6 .6-12-.8-17-3z"/><path class="a" d="M38.500 56.200c5.600-1.200 8.700-4.500 11.600-7.300 2.500-2.200 5.700-2.100 7.700-.1-2.200-.4-4.300.6-5.900 2.600-2.700 3.300-7 5-13.400 4.800z"/><path class="w" d="M27 54c6.500-.4 10.500-3.400 13.500-7.400 3.600-5 9-7.400 14.500-5.600 4.600 1.500 7.400 5.200 7.600 9.800-2.400-3.600-5.800-5.400-9.200-4.400-4 1.200-5 5.600-2.200 8 2.600 2.200 6.600 2.200 10.300-.2-3.200 4.600-8.600 6.200-15.500 5.600-7-.6-12-2.800-19-5.800z"/>';
const FRONT = '<path class="w" d="M3 57.500c7-3.600 14-3.600 21.500-1.200 8 2.600 16.500 4 28.500 1.200-8.500 5-20 6-30 3.200-7-2-13-3.600-20-3.200z"/><path class="a" d="M9 61.200c6.500-.8 12.500 1.200 20 1.500s14-.9 20-3.200c-5 3.900-12.500 5-20 4.400-7.500-.5-13-2.300-20-2.700z"/>';

const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 64 64">${body}</svg>`;

/* live: let it move */
function emblem(live) {
  return `<span class="lg logo-mark${live ? ' lg-live' : ''}" aria-hidden="true"><span class="lg-lamp"><span class="lg-beam"></span></span>${svg('lg-sun', SUN)}${svg('lg-base', HILL + TRUNK + BOARD + TOWER)}${svg('lg-palm', PALM)}${svg('lg-wave', WAVE)}${svg('lg-front', FRONT)}<span class="lg-flare"></span></span>`;
}

/* The painted logo. Each layer: left, top, width, height in a 1000 x 891
   frame, as printed by tools/logo/cut.py. V is the number in the file names;
   browsers keep these files for a year, so new artwork needs a new number.
   Order matters: later ones stand in front. */
const V = 2, LAYERS = {
  rays: [294, 21, 320, 311],   /* 11.1 KB */
  sun: [439, 279, 406, 356],   /* 15.2 KB */
  spikes: [507, 240, 354, 236],   /* 14.3 KB */
  base: [30, 87, 583, 624],   /* 38.7 KB */
  crown: [21, 194, 369, 281],   /* 22.1 KB */
  wave: [18, 482, 953, 318],   /* 44.6 KB */
  surfer: [618, 598, 156, 130],   /* 4.9 KB */
  spray: [557, 465, 399, 158],   /* 6.5 KB */
  front: [137, 763, 707, 113],   /* 21.2 KB */
};
/* root: the way back to the site's top folder ('' or '../') */
function art(live, root) {
  const pic = k => { const [x, y, w, h] = LAYERS[k]; return `<img class="la-${k}" src="${root}assets/img/logo/${k}-${V}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async" style="left:${x / 10}%;top:${(y / 8.91).toFixed(2)}%;width:${w / 10}%">`; };
  return `<span class="lg lg-art${live ? ' lg-live' : ''}" aria-hidden="true"><span class="lg-lamp"><span class="lg-beam"></span></span>${Object.keys(LAYERS).map(pic).join('')}<span class="lg-flare"></span></span>`;
}

/* The same emblem as a file of its own (assets/img/logo-light.svg and
   logo-dark.svg), for print, social profiles or a designer. The build writes
   them, so they always match the website. */
const TONES = {
  light: { k: '#FAF3E8', d: '#E3C6A4', c: '#0B2D36', u: '#F4B95F', o: '#E9975A', h: '#C86843', v: '#93431F', m: '#C98B52', g: '#5A9E5A', l: '#8CC46A', t: '#2F8F83', a: '#1FA39A', w: '#FFFFFF', b: '#FAF3E8' },   /* on dark */
  dark: { k: '#0B2D36', d: '#2C5560', c: '#F4B95F', u: '#F4B95F', o: '#C86843', h: '#C86843', v: '#93431F', m: '#8A5630', g: '#3F7A43', l: '#5A9E5A', t: '#2F8F83', a: '#1FA39A', w: '#0D333D', b: '#C86843' }   /* on sand */
};
function file(tone) {
  const t = TONES[tone], fill = Object.keys(t).filter(k => k !== 'b').map(k => `.${k}{fill:${t[k]}}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 72 64" role="img" aria-label="Light House Surf Camp"><style>${fill}.s,.m{fill:none;stroke:${t.k};stroke-linecap:round}.m{stroke:${t.m}}</style><defs><linearGradient id="b" x1="-4" x2="68" gradientUnits="userSpaceOnUse"><stop stop-color="${t.b}" stop-opacity="0"/><stop offset=".45" stop-color="${t.b}" stop-opacity=".9"/><stop offset=".55" stop-color="${t.b}" stop-opacity=".9"/><stop offset="1" stop-color="${t.b}" stop-opacity="0"/></linearGradient></defs><path fill="url(#b)" d="M-4 6.500 32 14.300 68 6.500v17.600L32 16.300-4 24.100z"/>${SUN}${HILL}${TRUNK}${BOARD}${TOWER}${PALM}${WAVE}${FRONT}</svg>\n`;
}

/* The painted logo in the home banner, and the place for a finished 3D file.
   Everything here comes from Settings > Moving logo:

     file       .webm (see-through) or .mp4
     fileApple  the same clip for iPhone, iPad and Mac Safari, which do not
                show a .webm's transparency (HEVC with alpha, .mov or .mp4)
     spline     a https://my.spline.design/ address

   The page always arrives with the painted logo. main.js reads the data-*
   attributes after the page has finished loading and only then fetches a
   file, fading it in once it is really playing. If anything fails, or the
   visitor prefers less motion or saves data, the painting simply stays. */
const SPLINE = /^https:\/\/my\.spline\.design\/[\w\-./?=&%]+$/;
function slot(m, root, attr) {
  if (!m || !m.enabled) return '';
  const a = (k, v) => v ? ` data-${k}="${attr(v)}"` : '';
  const at = f => f ? (/^https:\/\//.test(f) ? f : root + f) : '';
  const url = String(m.spline || '').trim();
  return `<div class="hero-emblem" data-motion${a('file', at(m.file))}${a('apple', at(m.fileApple))}${a('spline', SPLINE.test(url) ? url : '')} aria-hidden="true">${art(true, root)}</div>`;
}

module.exports = { emblem, art, slot, file };
