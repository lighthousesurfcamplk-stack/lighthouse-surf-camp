"""Cuts the painted logo (source.jpg) into the see-through layers that the
website moves: assets/img/logo/*.webp.

Only needed again if the artwork itself changes:   python tools/logo/cut.py
Needs Pillow and numpy. It prints the LAYERS table for tools/build/logo.js.
Browsers keep these files for a year, so raise V after any change.

How: hand-drawn outlines (in pixels of source.jpg) say roughly where each part
is, and colour decides its exact edge. Three things are not copied:
  - the painted light beams, because the stylesheet draws a beam that can turn;
  - the sun, redrawn as a whole disc in its own colours, because the painting
    hides part of it and it would show a gap when it moves;
  - the soft gold glow round lamp and sun, redrawn so that it can breathe."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

V = 2
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'img', 'logo')
X0, Y0, X1, Y1 = 220, 150, 1780, 1540          # the emblem, without the words
SCALE = 1000 / (X1 - X0)
BG = np.array([12., 45., 54.])

rgb = np.asarray(Image.open(os.path.join(HERE, 'source.jpg')).convert('RGB')).astype(float)[Y0:Y1, X0:X1]
H, W = rgb.shape[:2]
yy, xx = np.mgrid[Y0:Y1, X0:X1]                # in pixels of source.jpg
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
dist = np.abs(rgb - BG).max(2)
leafy = np.maximum(R, G) - B                   # high on leaves, sand and sun; low on sea, foam and beams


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


def area(*pts):
    """The inside of a hand-drawn outline."""
    im = Image.new('L', (W, H))
    ImageDraw.Draw(im).polygon([(x - X0, y - Y0) for x, y in pts], fill=255)
    return np.asarray(im) > 0


def shrink(m, px):
    return ~grow(~m, px)


def tidy(m, least):
    """Without specks smaller than `least` pixels."""
    lab, info = islands(m)
    ok = np.zeros(lab.max() + 1, bool)
    for k, q in info.items():
        ok[k] = q[0] >= least
    return ok[lab]


def blur(m, r):
    return np.asarray(Image.fromarray((m * 255).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))) / 255.


def heal(src, known, fix):
    """Paints `fix` with the nearest colours of `known`."""
    out, todo = src.copy(), fix.copy()
    for r in (2, 5, 10, 20, 40, 80):
        box = lambda a: np.asarray(Image.fromarray(a.clip(0, 255).round().astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(float)
        k = box(known * 255.)
        got = todo & (k > 12)
        for c in range(3):
            v = box(np.where(known, src[..., c], 0))
            out[..., c][got] = (v[got] / k[got] * 255).clip(0, 255)
        todo &= ~got
    return out


# ---- Lighthouse, hills, bushes, trunk and board ------------------------------
tower = area((913, 303), (920, 298), (930, 296), (940, 298), (947, 303), (949, 312), (943, 331), (972, 343), (1001, 364), (1011, 381), (1011, 397),
             (995, 405), (995, 481), (1025, 497), (1026, 535), (1031, 543), (1031, 562), (1000, 579), (1022, 950), (1033, 954), (1033, 984),
             (809, 992), (809, 955), (823, 951), (851, 579), (821, 562), (821, 543), (829, 535), (826, 497), (859, 481), (859, 405), (844, 397),
             (844, 379), (859, 364), (888, 343), (915, 331), (911, 312))
board = area((548, 830), (566, 830), (640, 905), (690, 1010), (714, 1165), (690, 1160), (588, 1112), (535, 960), (535, 890))
trunk = area((536, 688), (572, 690), (500, 900), (456, 1070), (456, 1098), (385, 1098), (425, 860), (505, 770))
land = area((230, 1262), (230, 1045), (380, 1025), (440, 1000), (560, 1000), (600, 1090), (715, 1100), (680, 1000), (680, 905), (815, 905), (815, 960), (1033, 960),
            (1035, 976), (1081, 983), (1117, 1001), (1149, 1027), (1175, 1045), (1175, 1144), (715, 1144), (850, 1215), (850, 1262))
nuts = ((xx - 553) ** 2 + (yy - 676) ** 2 < 190) | ((xx - 577) ** 2 + (yy - 684) ** 2 < 190)
ground = tidy(land & (leafy > 30) & (rgb.max(2) > 90) & (B < 150), 60)
# Where foam lies over the ends of the hills, carry the rock on beneath it
under = grow(ground, 10) & land & grow(B > 130, 2) & ((xx > 1080) | ((xx > 720) & (xx < 860) & (yy > 1170)))
earth = heal(rgb, ground & ~under, under)
ground |= under
earth = heal(earth, ground, grow(under, 5) & ~ground & (B > 90))
gaps = area((1000, 990), (1031, 988), (1110, 1012), (1160, 1045), (1172, 1100), (1172, 1140), (900, 1140), (900, 990))      # dark clefts, no sun through them
base = tower | nuts | ground | (board & (dist > 45)) | (trunk & (dist > 45))

# ---- Palm leaves -------------------------------------------------------------
crown = tidy(area((250, 700), (330, 440), (760, 440), (770, 560), (842, 640), (842, 660), (770, 900), (690, 900), (590, 720), (520, 700), (380, 900), (340, 900))
             & (leafy > 30) & (rgb.max(2) > 85) & (B < 150) & ~tower & ~trunk & ~grow(nuts, 4) & ~board, 60)

# ---- The breaking wave, solid from its foam down to the seam -------------------
# The seam between it and the swells in front follows the darkest way near this line
gx = [220, 330, 430, 500, 560, 620, 660, 700, 750, 800, 850, 900, 950, 1000, 1050, 1100, 1200, 1300, 1400, 1480, 1530, 1780]
gy = [1425, 1398, 1384, 1361, 1353, 1352, 1357, 1361, 1371, 1384, 1396, 1403, 1405, 1394, 1381, 1366, 1354, 1356, 1370, 1391, 1401, 1445]
guide = np.interp(np.arange(X0, X1), gx, gy).round().astype(int) - Y0
R_ = 9
cost = np.stack([dist[guide + d, np.arange(W)] for d in range(-R_, R_ + 1)], 1)
total, back = cost.copy(), np.zeros_like(cost, int)
for x in range(1, W):
    for j in range(2 * R_ + 1):
        at = j + guide[x] - guide[x - 1]
        lo, hi = max(0, at - 1), min(2 * R_ + 1, at + 2)
        if lo >= hi:
            lo, hi = (0, 1) if at < 0 else (2 * R_, 2 * R_ + 1)
        k = lo + int(np.argmin(total[x - 1, lo:hi]))
        total[x, j] += total[x - 1, k]
        back[x, j] = k
seam, j = np.zeros(W, int), int(np.argmin(total[-1]))
for x in range(W - 1, -1, -1):
    seam[x] = guide[x] + j - R_
    j = back[x, j]
over = (yy - Y0) < seam                        # above the seam

foam = B > 140
water = foam | ((B > R + 22) & (dist > 38))
place = area((560, 1400), (590, 1300), (700, 1225), (715, 1130), (860, 1120), (1000, 1140), (1090, 1146), (1100, 1060), (1190, 950), (1330, 880), (1430, 880), (1640, 850),
             (1760, 1000), (1760, 1400), (1480, 1450)) & over
lab, info = islands(place & water)
body = lab == max(info, key=lambda k: info[k][0])
hill = grow(land & (xx < 860) & (yy > 1140) & ground, 7) & ~foam & (yy < 1250)
behind = area((640, 1150), (730, 1155), (860, 1212), (850, 1232), (800, 1240), (760, 1255), (700, 1290), (640, 1300)) | grow((R - B > 60) & (yy < 1060) & (xx < 1290), 1)
fill = (np.cumsum(body, 0) > 0) & (np.cumsum(body[::-1], 0)[::-1] > 0) & (xx > 640) & ~hill & ~behind
solid = body | fill
drops = tidy(area((1080, 1090), (1110, 1000), (1190, 930), (1300, 850), (1420, 850), (1640, 830), (1760, 950), (1760, 1060), (1700, 1060), (1500, 940), (1200, 1090), (1120, 1180))
             & (B > 135) & ~solid & ~area((1080, 1000), (1150, 1000), (1180, 1050), (1130, 1050)), 8)
loose = tidy(over & (dist > 40) & ~solid & ((yy > 1262) | (foam & (xx < 860) & (yy > 1190)) | ((yy > 1228) & (B > R - 40) & (xx < 700)) | ((xx > 715) & (yy > 1130) & (yy < 1262) & (B > R))) & ~ground
             & (yy > 1130) & (yy < 1400), 12)
front = tidy(~over & (dist > 26), 40)

# ---- The surfer, and the water behind them -------------------------------------
near = area((1258, 1182), (1258, 1142), (1290, 1104), (1345, 1090), (1350, 1070), (1390, 1070), (1395, 1125), (1435, 1150), (1430, 1175), (1400, 1165), (1355, 1155),
            (1385, 1185), (1385, 1210), (1420, 1218), (1420, 1230), (1350, 1262), (1250, 1284), (1190, 1284), (1180, 1268), (1240, 1246), (1268, 1215), (1291, 1190), (1294, 1140), (1284, 1182))
lab, info = islands(near & (dist < 60))
rider = lab == max(info, key=lambda k: info[k][0])
deck = area((1188, 1274), (1245, 1251), (1300, 1241), (1415, 1222), (1395, 1240), (1300, 1266), (1225, 1279)) & (R - B > 50)
rider |= shrink(grow(rider | deck, 3), 3) & near & ((R - B > 20) | (dist < 75) | deck)
rider = tidy(rider, 200)
print('surfer', [int(v) for v in (xx[rider].min(), yy[rider].min(), xx[rider].max(), yy[rider].max())])
fix = grow(rider, 5)
shade = grow(rider, 16) & (dist < 95)          # their shadow, not to be smeared over the water

# ---- Sun: a whole disc, coloured row by row as in the painting -------------------
SX, SY, SR = 1221, 902, 200
r = np.hypot(xx - SX, yy - SY)
seen = (r < SR - 8) & (R - B > 90) & ~grow(solid | drops, 6) & ~grow(base, 12)
rows_ = [k for k in range(H) if seen[k].sum() > 25]
tone = np.stack([np.interp(np.arange(H), rows_, [np.median(rgb[k][seen[k]][:, c]) for k in rows_]) for c in range(3)], 1)
kern = np.ones(15) / 15
tone = np.stack([np.convolve(np.pad(tone[:, c], 7, 'edge'), kern, 'valid') for c in range(3)], 1)
sun = np.clip(SR + .5 - r, 0, 1)
halo = .5 * np.clip(1 - (r - SR) / 150, 0, 1) ** 2.2
sun_a = np.maximum(sun, np.where(yy < 1140, halo, 0))
sun_c = np.where(sun[..., None] > 0, tone[:, None, :], np.array([246., 150., 62.]))
spikes = area((1000, 600), (1060, 480), (1560, 480), (1620, 700), (1600, 900), (1420, 910), (1421, 900), (1000, 850)) & (r > SR + 3) & (R - B > 135) & ~grow(tower, 6) & ~foam
spikes = tidy(spikes, 60)
rays = tidy(area((690, 380), (690, 150), (1170, 150), (1170, 378), (1070, 380), (1008, 362), (930, 290), (850, 362), (790, 380)) & (R > 165) & (leafy > 70) & ~grow(tower, 6), 40)
lamp = np.hypot(xx - 928, (yy - 430) * 1.05)
lamp_a = .42 * np.clip(1 - lamp / 290, 0, 1) ** 1.6

rows = []
os.makedirs(OUT, exist_ok=True)
size = (round(W * SCALE), round(H * SCALE))
still = Image.new('RGBA', size)


def write(name, col, a):
    # premultiplied while shrinking, so no dark or light fringe appears
    pm = np.dstack([col * a[..., None], a * 255]).clip(0, 255)
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32)).resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    im = Image.fromarray(np.dstack([np.clip(c / np.maximum(al, 1) * 255, 0, 255) for c in ch[:3]] + [al]).round().astype(np.uint8), 'RGBA')
    still.alpha_composite(im)
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()
    f = os.path.join(OUT, f'{name}-{V}.webp')
    im.crop((x0, y0, x1, y1)).save(f, quality=80, alpha_quality=85, method=6)
    rows.append(f"  {name}: [{x0}, {y0}, {x1 - x0}, {y1 - y0}],   /* {os.path.getsize(f) / 1024:.1f} KB */")


def soft(m, src=rgb):
    """Colour and edge of flat shapes that stand on the dark ground."""
    a = np.where(grow(m, 2), np.clip((np.abs(src - BG).max(2) - 8) / 70, 0, 1), 0)
    return np.clip((src - (1 - a[..., None]) * BG) / np.maximum(a[..., None], .05), 0, 255), a


def cut(m, src=rgb):
    """Colour and edge of shapes that touch other colours: the outermost
    pixels are repainted from inside, so nothing of the neighbour stays."""
    core = shrink(m, 1)
    return heal(src, core, grow(m, 3) & ~core), blur(m, .8)


def stack(under, top):
    (c0, a0), (c1, a1) = under, top
    a = a1 + a0 * (1 - a1)
    return (c1 * a1[..., None] + c0 * (a0 * (1 - a1))[..., None]) / np.maximum(a, 1e-3)[..., None], a


def rim(m, px, more=False):
    """The dark outline of the painting, so a shape stands clear of what passes behind it."""
    return np.broadcast_to(BG, rgb.shape), blur(grow(m, px) | more, 1.5)


write('rays', *stack((np.broadcast_to(np.array([238., 176., 66.]), rgb.shape), lamp_a), cut(rays)))
write('sun', sun_c, sun_a)
write('spikes', *cut(spikes))
write('base', *stack(rim(base, 8, gaps), stack(soft(base & ~tower, earth), cut(tower))))
write('crown', *stack(rim(crown, 6), soft(crown)))
write('wave', *stack(soft(loose), cut(solid, heal(rgb, solid & ~fix & ~shade, fix))))
write('surfer', *cut(rider))
write('spray', *cut(drops))
write('front', *stack(rim(front, 3), soft(front)))
print('size', size)
print('\n'.join(rows))
if os.environ.get('DEBUG'):
    d = os.environ['DEBUG']
    s = Image.new('RGBA', size, (11, 45, 54, 255)); s.alpha_composite(still); s.convert('RGB').save(d + '/still.png')
    sheet = Image.new('RGB', (1500, 1340), (150, 60, 150))
    for i, n in enumerate(['rays', 'sun', 'spikes', 'base', 'crown', 'wave', 'surfer', 'spray', 'front']):
        im = Image.open(os.path.join(OUT, f'{n}-{V}.webp')).convert('RGBA'); im.thumbnail((490, 440))
        sheet.paste(im, (i % 3 * 500, i // 3 * 446), im)
    sheet.save(d + '/sheet.png')
