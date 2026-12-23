'use strict';
/* Turns one image path from the content files into a complete, fast tag.

   The admin uploads foo.jpg plus foo-400/-640/-800/-960/-1280 in JPEG and
   WebP. Whatever sizes exist on disk are offered to the browser, and the
   real width and height are read from the file so the page never jumps
   while a photograph loads. */
const fs = require('fs'), path = require('path'), frame = require('./frame.js');
const ROOT = path.join(__dirname, '..', '..');
const STEPS = [400, 640, 800, 960, 1280];
const dirs = {}, sizes = {};
const missing = new Set();

function has(p) {
  const d = path.posix.dirname(p);
  if (!dirs[d]) { try { dirs[d] = new Set(fs.readdirSync(path.join(ROOT, d))); } catch (e) { dirs[d] = new Set(); } }
  return dirs[d].has(path.posix.basename(p));
}

/* Width and height straight from the file header; no image library. */
function size(p) {
  if (sizes[p]) return sizes[p];
  let out = null;
  try {
    const b = fs.readFileSync(path.join(ROOT, p));
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2, turned = false;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xff) { i++; continue; }
        const len = b.readUInt16BE(i + 2);
        if (m === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') {
          const t = i + 10, le = b.toString('latin1', t, t + 2) === 'II';
          const r16 = o => le ? b.readUInt16LE(o) : b.readUInt16BE(o), r32 = o => le ? b.readUInt32LE(o) : b.readUInt32BE(o);
          const ifd = t + r32(t + 4), n = r16(ifd);
          for (let k = 0; k < n; k++) if (r16(ifd + 2 + k * 12) === 0x112) turned = r16(ifd + 10 + k * 12) >= 5;
        }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          out = { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
          if (turned) out = { w: out.h, h: out.w };
          break;
        }
        i += 2 + len;
      }
    } else if (b.toString('latin1', 1, 4) === 'PNG') out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    else if (b.toString('latin1', 8, 12) === 'WEBP') {
      const k = b.toString('latin1', 12, 16);
      if (k === 'VP8X') out = { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      else if (k === 'VP8 ') out = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      else { const v = b.readUInt32LE(21); out = { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    }
  } catch (e) { /* reported by the caller as missing */ }
  return (sizes[p] = out || { w: 0, h: 0 });
}

const remote = p => /^(https?:)?\/\//.test(p);

function sources(src) {
  if (remote(src) || !/\.(jpe?g|png|webp)$/i.test(src)) return { set: '', webp: '', w: 0, h: 0 };
  if (!has(src)) { missing.add(src); return { set: '', webp: '', w: 0, h: 0 }; }
  const { w, h } = size(src), ext = src.match(/\.\w+$/)[0], base = src.slice(0, -ext.length);
  const line = e => STEPS.filter(s => s < w && has(`${base}-${s}${e}`)).map(s => [`${base}-${s}${e}`, s]);
  const a = line(ext), b = ext === '.webp' ? [] : line('.webp');
  if (a.length) a.push([src, w]);
  if (b.length && has(base + '.webp')) b.push([base + '.webp', w]);
  return { set: a, webp: b, w, h };
}

/* A smaller sibling for thumbnails and the booking list. */
function near(src, want) {
  const s = sources(src).set || [];
  const hit = s.find(x => x[1] >= want);
  return hit ? hit[0] : src;
}

function tag(img, o, ctx) {
  o = o || {};
  if (!img || !img.src) return '';
  const s = sources(img.src), U = p => remote(p) ? p : ctx.root + p;
  const join = l => l.map(x => `${encodeURI(U(x[0]))} ${x[1]}w`).join(', ');
  const sz = frame.sizes(o.sizes || '100vw', img), lazy = !o.eager;
  const at = [
    `src="${encodeURI(U(img.src))}"`,
    s.set && s.set.length ? `srcset="${join(s.set)}" sizes="${sz}"` : '',
    s.w ? `width="${s.w}" height="${s.h}"` : '',
    `alt="${ctx.attr(img.alt || '')}"`,
    lazy ? 'loading="lazy" decoding="async"' : 'fetchpriority="high"',
    frame.attrs(img, o.cls, o.phone).trim()
  ].filter(Boolean).join(' ');
  return s.webp && s.webp.length
    ? `<picture><source type="image/webp" srcset="${join(s.webp)}" sizes="${sz}"><img ${at}></picture>`
    : `<img ${at}>`;
}

module.exports = { tag, near, size, sources, has, missing, ROOT };
