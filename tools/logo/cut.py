"""Cuts the painted logo (source.jpg) into the see-through layers that the
website moves: assets/img/logo/*.webp.

Only needed again if the artwork itself changes:   python tools/logo/cut.py
Needs Pillow and numpy. It prints the LAYERS table for tools/build/logo.js.
Browsers keep these files for a year, so raise V after any change.

How: the picture is flat shapes on one dark teal. Shapes that do not touch are
found as "islands" and sorted by place and colour. The two islands that do
touch (sand and sea) are parted by colour. The painted light beams are left
out, because the stylesheet draws a beam that can turn."""
import os
import numpy as np
from PIL import Image, ImageFilter

V = 1
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'img', 'logo')
X0, Y0, X1, Y1 = 220, 150, 1780, 1540          # the emblem, without the words
SCALE = 1000 / (X1 - X0)
BG = np.array([12., 45., 54.])

rgb = np.asarray(Image.open(os.path.join(HERE, 'source.jpg')).convert('RGB')).astype(float)[Y0:Y1, X0:X1]
H, W = rgb.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
dist = np.abs(rgb - BG).max(2)
warm = rgb[..., 0] - rgb[..., 2]


def islands(m):
    """Connected areas of a mask: a label image and [area, x0, y0, x1, y1]."""
    parent, runs, prev = [], [], []

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for y in range(H):
        e = np.flatnonzero(np.diff(np.r_[0, m[y].astype(np.int8), 0]))
        cur = []
        for s, t in zip(e[::2], e[1::2]):
            i = len(parent)
            parent.append(i)
            runs.append((y, s, t))
            cur.append((s, t, i))
            for ps, pt, pi in prev:
                if ps < t and s < pt:
                    parent[root(i)] = root(pi)
        prev = cur
    lab, info = np.zeros((H, W), np.int32), {}
    for i, (y, s, t) in enumerate(runs):
        r = root(i) + 1
        lab[y, s:t] = r
        q = info.setdefault(r, [0, W, H, 0, 0])
        q[0] += t - s
        q[1], q[2], q[3], q[4] = min(q[1], s), min(q[2], y), max(q[3], t), max(q[4], y + 1)
    return lab, info


def grow(m, px):
    """The mask, px wider on every side."""
    im = Image.fromarray(m.astype(np.uint8) * 255)
    while px > 0:
        k = min(px, 4)
        im = im.filter(ImageFilter.MaxFilter(2 * k + 1))
        px -= k
    return np.asarray(im) > 0


lab, info = islands(dist > 26)
L = {k: np.zeros((H, W), bool) for k in ('rays', 'sun', 'spikes', 'crown', 'base', 'wave', 'spray', 'front')}
biggest = max((k for k in info if info[k][2] > 500), key=lambda k: info[k][0])
for k, (area, x0, y0, x1, y1) in info.items():
    if area < 6 or (area < 60 and y1 < 560):         # dust, and torn ends of the beams
        continue
    box = np.s_[y0:y1, x0:x1]
    m = lab[box] == k
    cx, cy, tone = (x0 + x1) / 2, (y0 + y1) / 2, warm[box][m].mean()
    if k == biggest:
        continue
    if x1 - x0 > 1000 and y0 < 250:                     # beams and lamp room
        m = m & (xx[box] >= 640) & (xx[box] <= 776)
        to = 'base'
    elif y1 < 240 and not 620 < x0 < 700:
        to = 'rays'
    elif cx > 785 and y0 > 350 and y1 < 760 and tone > 40:
        to = 'sun' if area > 30000 else 'spikes'
    elif cx < 610 and y0 < 560 and cy < 640 and y1 < 750:
        to = 'crown'
    elif cy > 1235 or (x0 < 60 and cy > 1050):
        to = 'front'
    elif tone < 14:
        to = 'spray' if area < 420 and max(x1 - x0, y1 - y0) < 30 and cy < 1000 and cx > 700 else 'wave'
    else:
        to = 'base'
    L[to][box] |= m

# Sand and sea touch each other: warm pixels are sand, and the soft pixels
# along an edge follow whichever is nearer.
big = lab == biggest
sand = big & (warm > 25) & (yy < 1095)
sea = big & ~sand & ((warm < 12) & (dist > 90) | (yy >= 1095))
for _ in range(8):
    rest = big & ~sand & ~sea
    sand |= grow(sand, 1) & rest
    sea |= grow(sea, 1) & big & ~sand
sea |= big & ~sand
# The palest rim of the hills looks like foam, and foam has a few warm specks:
# a scrap cut off from its own side belongs to the other.
for mine, other in ((sea, sand), (sand, sea)):
    sl, si = islands(mine)
    for k, q in si.items():
        if q[0] < 1500:
            other |= sl == k
            mine &= sl != k
drop = L['spikes'] & (warm < 12) & (dist > 150) & (xx > 1230) & (yy > 570)      # a drop of spray touches one sunray
L['spikes'] &= ~grow(drop, 3)
L['spray'] |= drop
L['base'] |= sand
# The swells in front part from the breaking wave along this line
line = np.interp(np.arange(W), [0, 405, 470, 600, 700, 850, 920, W], [1165, 1165, 1209, 1235, 1240, 1228, 1207, 1207])
L['front'] |= sea & (yy > line - np.where((np.arange(W) > 380) & (np.arange(W) < 500), 14, 0))
L['wave'] |= sea & (yy <= line)

# The surfer is a dark hole in the wave. Lift them out and paint the water
# behind them, so that they can ride a little on their own.
hole, hi = islands((dist < 60) & (xx > 940) & (xx < 1215) & (yy > 925) & (yy < 1140))
surfer = hole == hole[985, 1130]
print('surfer', hi[hole[985, 1130]])
fix = grow(surfer, 4) & (yy > 925) & (yy < 1140)
paint, known = rgb.copy(), (~fix & L['wave']).astype(float)
acc, wt = np.zeros_like(rgb), np.zeros((H, W))
box = np.s_[880:1190, 900:1260]
for r in (4, 9, 18, 36):
    b = lambda a, k255=1: np.asarray(Image.fromarray((a * k255).clip(0, 255).round().astype(np.uint8)).filter(ImageFilter.BoxBlur(r))) / k255
    kb = b(known[box], 255)
    got = (wt[box] == 0) & (kb > .04)
    for c in range(3):
        v = b(known[box] * rgb[box][..., c]) / np.maximum(kb, 1e-6)
        acc[box][..., c][got] = v[got]
    wt[box][got] = 1
inner = fix
paint[inner] = acc[inner]
L['wave'] |= inner

rows = []
os.makedirs(OUT, exist_ok=True)
still = Image.new('RGBA', (round(W * SCALE), round(H * SCALE)))


def save(name, m, src, back=0, solid=None, seam=None):
    """One layer. back: a dark rim that wide, as in the painting, so a shape
    stands clear of whatever passes behind it."""
    near = grow(m, 2)
    a = np.where(near, np.clip((np.abs(src - BG).max(2) - 8) / 70, 0, 1), 0)
    if solid is not None:
        a = np.maximum(a, solid)
    col = np.clip((src - (1 - a[..., None]) * BG) / np.maximum(a[..., None], .05), 0, 255)
    if back:
        rim = np.asarray(Image.fromarray((grow(m, back) & (True if seam is None else ~grow(seam, 3))).astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.5))) / 255.
        col = col * a[..., None] + BG * (1 - a[..., None])
        a = np.maximum(a, rim)
    # premultiplied while shrinking, so no dark or light fringe appears
    pm = np.dstack([col * a[..., None], a * 255]).clip(0, 255)
    size = (round(W * SCALE), round(H * SCALE))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32)).resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    out = np.dstack([np.clip(c / np.maximum(al, 1) * 255, 0, 255) for c in ch[:3]] + [al]).round().astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    still.alpha_composite(im)
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()
    f = os.path.join(OUT, f'{name}-{V}.webp')
    im.crop((x0, y0, x1, y1)).save(f, quality=78, alpha_quality=85, method=6)
    rows.append(f"  {name}: [{x0}, {y0}, {x1 - x0}, {y1 - y0}],   /* {os.path.getsize(f) / 1024:.1f} KB */")


save('rays', L['rays'], rgb)
save('spikes', L['spikes'], rgb)
save('sun', L['sun'], rgb)
save('base', L['base'], rgb, 9)
save('crown', L['crown'], rgb, 7)
save('wave', L['wave'], paint, 5, seam=L['front'])
sm = np.asarray(Image.fromarray(surfer.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(.7))) / 255.
fake = np.broadcast_to(BG, rgb.shape).copy()
save('surfer', surfer, fake, 0, sm)
save('spray', L['spray'], rgb)
save('front', L['front'], rgb, 4, seam=L['wave'])
print('size', still.size)
print('\n'.join(rows))
if os.environ.get('DEBUG'):
    d = os.environ['DEBUG']
    s = Image.new('RGBA', still.size, (11, 45, 54, 255)); s.alpha_composite(still); s.convert('RGB').save(d + '/still.png')
    sheet = Image.new('RGB', (1500, 1340), (150, 60, 150))
    for i, n in enumerate(['rays', 'spikes', 'sun', 'base', 'crown', 'wave', 'surfer', 'spray', 'front']):
        im = Image.open(os.path.join(OUT, f'{n}-{V}.webp')).convert('RGBA'); im.thumbnail((490, 440))
        sheet.paste(im, (i % 3 * 500, i // 3 * 446), im)
    sheet.save(d + '/sheet.png')
