# Turns the pictures in art/images into what the realistic sample needs: sample/art/*.webp and src/real-art.json
import json, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
IN, OUT = 'art/images/', 'sample/art/'; os.makedirs(OUT, exist_ok=True); J = {'cars': {}, 'cuts': {}, 'fronts': {}}
from concurrent.futures import ThreadPoolExecutor
pool, jobs = ThreadPoolExecutor(6), [] # files are written side by side
def save(im, n, q=82): jobs.append(pool.submit(im.copy().save, OUT + n + '.webp', quality=q, method=5, exact=True)); return n
def bleed(a): # colour of the nearest solid pixel under everything transparent
    i = distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True); b = a.copy(); b[..., :3] = a[i[0], i[1], :3]; return b
def project(P, c, L):
    yaw, p, d, f, cx, cy = c; P = np.asarray(P, float); x, y, z = P[:, 0], P[:, 1] - .8, P[:, 2]; cs, sn = np.cos(yaw), np.sin(yaw); z = z - (0 if abs(yaw) < 1e-6 else L / 2)
    X = x * cs - z * sn; Z = z * cs + x * sn; Y = y * np.cos(p) + Z * np.sin(p); K = Z * np.cos(p) - y * np.sin(p) + d; return np.stack([cx + f * X / K, cy - f * Y / K], 1)
def fit(n): return json.load(open(f'art/fit/{n}.json'))
UNDER = {'car-white': .3, 'car-black': .42, 'angkot': .45, 'bus-red': .4, 'truck-box': .92, 'car-hatch': .3, 'pickup': .55}
def skin(name, img, cam, F, side): # opaque picture, except under the body where the road shows between the wheels
    im = Image.open(IN + img + '.png').convert('RGBA'); a = np.array(im); m = max(im.size); b = bleed(a); (W, L, H), yu = F['dim'], UNDER[name]; w = W / 2
    k = Image.new('L', im.size, 0); g = ImageDraw.Draw(k); quads = [[(-w * 1.08, -.4, 0), (w * 1.08, -.4, 0), (w * 1.08, yu, 0), (-w * 1.08, yu, 0)]] + ([[(-w, -.4, -.1), (-w, -.4, L * 1.05), (-w, yu, L * 1.05), (-w, yu, -.1)]] if side else [])
    for q in quads: g.polygon([tuple(v) for v in project(q, cam, L) * m], fill=255)
    b[..., 3] = np.where(np.array(k) > 0, a[..., 3], 255); return Image.fromarray(b), m
def mesh(name, F, sideF=None, flat=None):
    (W, L, H), (hb, a0, a1, c1, c0, wt) = F['dim'], F['body']; w, t = W / 2, W / 2 * min(1, wt); r = .1; V, U, I = [], [], []; rear = F['rear']
    def grid(A, B, C, D, uv, n=6, m=6): # A B bottom, D C top, counted the way that faces out
        o = len(V); A, B, C, D = map(np.array, (A, B, C, D)); P = [(A * (1 - i / n) + B * (i / n)) * (1 - j / m) + (D * (1 - i / n) + C * (i / n)) * (j / m) for j in range(m + 1) for i in range(n + 1)]; V.extend([p.tolist() for p in P]); U.extend(uv(np.array(P)).tolist())
        for j in range(m):
            for i in range(n): q = o + j * (n + 1) + i; I.extend([q, q + 1, q + n + 2, q, q + n + 2, q + n + 1])
    R = lambda P: np.c_[project(P, rear, L), np.zeros(len(P))]
    if sideF:
        (W2, L2, H2), (h2, a02, a12, c12, c02, wt2) = sideF['dim'], sideF['body']
        def T(P):
            Q = np.array(P); y = np.array(P)[:, 1]; low = y <= hb; Q[:, 0] = -W2 / 2; Q[:, 1] = np.where(low, y / hb * h2, h2 + (y - hb) / (H - hb) * (H2 - h2)); k = np.clip((y - hb) / (H - hb), 0, 1); Q[:, 0] = -W2 / 2 * (1 - k * (1 - min(1, wt2)))
            z = P[:, 2]; b, f = a0 + (a1 - a0) * k, c0 + (c1 - c0) * k; b2, f2 = a02 + (a12 - a02) * k, c02 + (c12 - c02) * k; Q[:, 2] = np.where(low, z / L * L2, b2 + (z - b) / (f - b) * (f2 - b2)); return np.c_[project(Q, sideF['turn'], L2), np.ones(len(P))]
    else:
        def T(P): # no side picture: wrap the back round the corner
            Q = np.array(P); Q[:, 0] = -w * .8 + (P[:, 2] / L % 1) * w * 1.6; Q[:, 2] = 0; return R(Q)
    paint = lambda P: np.repeat((T if sideF else R)(np.array([[-w, hb * .82, L * .45]])), len(P), 0)
    dark = lambda P: np.tile([[-1, -1, 2]], (len(P), 1))
    grid((-w + r, 0, 0), (w - r, 0, 0), (w - r, hb, 0), (-w + r, hb, 0), R, 8, 8); grid((-w + r, hb, 0), (w - r, hb, 0), (w - r, hb, a0), (-w + r, hb, a0), R, 4, 1); grid((-w + r, hb, a0), (w - r, hb, a0), (t - r * .6, H, a1), (-t + r * .6, H, a1), R, 8, 8); grid((-t, H, a1), (t, H, a1), (t, H, c1), (-t, H, c1), R, 4, 8)
    for s in (-1, 1):
        M = (lambda f: (lambda P: f(P * [-1, 1, 1])))(T) if s > 0 else T; q = lambda A, B, C, D, uv, n, m: grid(A, B, C, D, uv, n, m) if s > 0 else grid(B, A, D, C, uv, n, m)
        q((s * (w - r), 0, 0), (s * w, 0, r), (s * w, hb, r), (s * (w - r), hb, 0), R, 2, 8); q((s * (w - r), hb, a0), (s * w, hb, a0 + r), (s * t, H, a1 + r * .6), (s * (t - r * .6), H, a1), R, 2, 8)
        q((s * w, 0, r), (s * w, 0, L), (s * w, hb, L), (s * w, hb, r), M, 14, 6); q((s * w, hb, a0 + r), (s * w, hb, c0), (s * t, H, c1), (s * t, H, a1 + r * .6), M, 14, 6)
    grid((w, .3, L), (-w, .3, L), (-w, hb, L), (w, hb, L), paint, 1, 1); grid((-w, hb, c0), (w, hb, c0), (w, hb, L), (-w, hb, L), paint, 1, 1); grid((w, hb, c0), (-w, hb, c0), (-t, H, c1), (t, H, c1), dark, 1, 1); grid((w, .24, 0.15), (-w, .24, 0.15), (-w, .24, L), (w, .24, L), dark, 1, 1); grid((-w, .26, .5), (w, .26, .5), (w, hb * .7, .5), (-w, hb * .7, .5), dark, 1, 1)
    return np.array(V), np.array(U), I
def paintmask(rgb): x = rgb.astype(float) / 255; mx, mn = x.max(2), x.min(2); s = (mx - mn) / np.maximum(mx, .01); return gaussian_filter(np.clip((mx - .34) / .2, 0, 1) * np.clip((.2 - s) / .1, 0, 1), .7)[..., None]
def tint(im, c): a = np.array(im); m = paintmask(a[..., :3]); x = a[..., :3] / 255.; a[..., :3] = np.clip((x * (1 - m) + np.minimum(1, x ** 1.15 * 1.12) * np.array(c) * m) * 255, 0, 255); return Image.fromarray(a)
PAINT = {'car-white': None, 'car-silver': (.62, .64, .66), 'car-red': (.55, .07, .07), 'car-blue': (.1, .18, .4), 'car-grey': (.24, .25, .27)}
def vehicle(name, variants=None, sideof=None):
    F = fit(name); SF = F if F['turn'] else (fit(sideof) if sideof else None); V, U, I = mesh(name, F, SF); im, m = skin(name, name, F['rear'], F, False); parts = [(im, m)]
    if SF: s, ms = skin(sideof or name, (sideof or name) + '-turn', SF['turn'], SF, True); parts.append((tint(s, (.98, .74, .06)) if name == 'car-hatch' else s, ms))
    K = 512; A = []; UV = np.zeros((len(U), 2))
    for k, (p, mm) in enumerate(parts):
        q = U[:, 2] == k; u = U[q, :2] * mm; lo, hi = u.min(0) - 6, u.max(0) + 6; c = Image.new('RGBA', (int(hi[0] - lo[0]) + 1, int(hi[1] - lo[1]) + 1)); src = np.array(p); yy = np.clip(np.arange(c.height) + int(lo[1]), 0, p.height - 1); xx = np.clip(np.arange(c.width) + int(lo[0]), 0, p.width - 1); c = Image.fromarray(src[yy][:, xx])
        A.append(c.resize((K, K), Image.LANCZOS)); UV[q] = np.c_[(u[:, 0] - int(lo[0])) / c.width / len(parts) + k / len(parts), 1 - (u[:, 1] - int(lo[1])) / c.height]
    S = Image.new('RGBA', (K * len(parts), K + 16), (14, 15, 17, 255))
    for k, a in enumerate(A): S.paste(a, (k * K, 0))
    UV[:, 1] = (UV[:, 1] * K + 16) / (K + 16); UV[U[:, 2] == 2] = (.5, .4 * 16 / (K + 16)); (W, L, H) = F['dim']
    names = [save(S if c is None else tint(S, c), n) for n, c in (variants or {name: None}).items()]
    pos = V * [1, 1, -1]; J['cars'][name] = {'tex': names, 'dim': [W, L, H], 'pos': np.round(pos, 3).ravel().tolist(), 'uv': np.round(UV, 4).ravel().tolist(), 'idx': [int(i) for i in I]}
for a in [('car-white', PAINT), ('car-black',), ('angkot',), ('bus-red',), ('truck-box',), ('car-hatch', None, 'car-white'), ('pickup',)]: vehicle(*a)
# flat cut-outs: height in metres, picture height
CUT = {'moto-player': (1.72, 512), 'moto-ojek': (1.74, 512), 'moto-delivery': (1.76, 512), 'moto-commuter': (1.7, 512), 'becak': (2.05, 448), 'bicycle': (1.85, 448), 'person-woman': (1.6, 384), 'person-man': (1.68, 384), 'person-police': (1.76, 384), 'food-cart': (2.5, 448), 'tree-street': (8.5, 640), 'tree-palm': (10.5, 640), 'lamp-tunjungan': (4.6, 512), 'bin': (1.1, 256)}
for n, (h, px) in CUT.items():
    a = np.array(Image.open(IN + n + '.png').convert('RGBA')); ys, xs = np.where(a[..., 3] > 40); a = bleed(a)[max(0, ys.min() - 3):ys.max() + 2, max(0, xs.min() - 3):xs.max() + 4]; im = Image.fromarray(a); wpx = round(im.width * px / im.height)
    save(im.resize((wpx, px), Image.LANCZOS), n); J['cuts'][n] = [round(h * wpx / px, 3), h]
# building fronts, measured on a 1000 x 667 grid: crop, pixels per metre, blank boards, glowing glass
FR = {'shop-1': ((35, 36, 985, 616), 47, [(117, 392, 239, 438), (433, 390, 566, 438), (760, 394, 912, 431)], [(78, 488, 288, 588), (398, 488, 604, 588), (150, 200, 212, 296), (566, 230, 614, 304)]),
 'shop-2': ((0, 28, 1000, 607), 41, [(10, 392, 238, 441), (260, 392, 488, 441), (513, 392, 740, 441), (763, 392, 990, 441)], [(512, 488, 716, 604), (268, 122, 410, 202), (760, 122, 902, 202), (512, 290, 690, 366)]),
 'cafe-1': ((45, 36, 955, 612), 52, [(330, 418, 670, 463)], [(95, 475, 350, 586), (390, 475, 586, 586), (622, 475, 906, 586), (112, 182, 176, 304), (470, 182, 530, 304), (840, 182, 890, 304)]),
 'corner-deco': ((0, 24, 1000, 636), 31, [(30, 498, 200, 538), (243, 498, 416, 538), (450, 498, 632, 538), (810, 498, 978, 538)], [(36, 560, 204, 624), (480, 560, 612, 624), (808, 560, 962, 624), (250, 152, 424, 196), (50, 284, 220, 330), (792, 284, 962, 330), (452, 414, 628, 460)])}
NAMES = {'shop-1': [['TOKO MAPAN', 'BATIK ASRI', 'OPTIK JAYA'], ['KOPI TEMPO', 'ROTI LAWAS', 'PENJAHIT RAPI']], 'shop-2': [['FOTOKOPI CEPAT', 'APOTEK SEHAT', 'WARUNG BU SRI', 'TOKO LISTRIK'], ['SOTO CAK MAN', 'SERVIS HP', 'DEPOT RAWON', 'TOKO KAIN']], 'cafe-1': [['Kedai Tunjungan'], ['Rumah Kopi Lama']], 'corner-deco': [['BUKU ILMU', 'JAM & ARLOJI', 'ES KRIM PUTRI', 'TIKET WISATA'], ['TOKO SEPATU', 'STUDIO FOTO', 'JAMU SEGAR', 'KANTOR POS LAMA']]}
def font(n, z): return ImageFont.truetype('C:/Windows/Fonts/' + n, z)
def board(im, box, text, k):
    x0, y0, x1, y1 = box; W, H = x1 - x0, y1 - y0; a = np.array(im)[int(y0) + 4:int(y1) - 4, int(x0) + 4:int(x1) - 4, :3]; dark = a.mean() < 130; z = int(H * .62); fn = ['georgiab.ttf', 'arialbd.ttf', 'trebucbd.ttf'][k % 3]
    while font(fn, z).getlength(text) > W * .88: z -= 1
    ink = (245, 236, 210) if dark else [(122, 28, 24), (24, 60, 46), (30, 44, 84), (60, 40, 26)][k % 4]; l = Image.new('L', im.size, 0); ImageDraw.Draw(l).text(((x0 + x1) / 2, (y0 + y1) / 2), text, font=font(fn, z), fill=225, anchor='mm'); im.paste(Image.new('RGB', im.size, ink), (0, 0), l)
rng = np.random.default_rng(5)
def front(n, cr, ppm, boards, glass, to):
    src = Image.open(IN + n + '.png').convert('RGB'); k = src.width / 1000; wm, hm = (cr[2] - cr[0]) / ppm, (cr[3] - cr[1]) / ppm; a = np.array(src).astype(int); sky = (a.min(2) > 214) & (a[..., 2] >= a[..., 0] - 1); top = int(75 * k); al = np.full(a.shape[:2], 255, np.uint8)
    if n not in ('cafe-1', 'ruko-1'): run = np.cumprod(sky, 0).astype(bool); run[top:] = False; al[run] = 0
    lit = np.zeros(a.shape[:2] + (3,)); lum = a.mean(2) / 255
    for i, (x0, y0, x1, y1) in enumerate(glass):
        s = np.s_[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]; L = lum[s]; h, w = L.shape; up = i >= (3 if n in ('cafe-1', 'corner-deco') else 2 if n in ('shop-1', 'ruko-1') else 1); f = np.clip((.5 - L) / .25, 0, 1) * (np.linspace(1.15, .55, h)[:, None]) * (.7 + .5 * gaussian_filter(rng.random((h, w)), 9 * k) * 1.2); f = gaussian_filter(f, .8); f = f * np.clip(.3 + 1.9 * (L - np.percentile(L, 8)) / max(.08, np.percentile(L, 92) - np.percentile(L, 8)), .22, 1.25) * .8; lit[s] = f[..., None] * np.array([1, .72, .4] if i % 3 else [1, .8, .55]) * (.5 if up else 1)
    for v in range(2):
        im = src.copy()
        for i, b in enumerate(boards): board(im, [q * k for q in b], NAMES[n][v][i], i + v * 2 + len(n))
        im.putalpha(Image.fromarray(al)); c = [int(q * k) for q in cr]; im.crop(c).resize((1024, round(1024 * hm / wm)), Image.LANCZOS).save(OUT + f'{n}-{v}.webp', quality=80, method=5)
    save(Image.fromarray(np.uint8(np.clip(lit, 0, 1) * 255)).crop(c).resize((512, round(512 * hm / wm)), Image.LANCZOS), n + '-lit', 75); to[n] = [round(wm, 2), round(hm, 2)]
for n, v in list(FR.items()): front(n, *v, J['fronts'])
im = Image.open(IN + 'tower-glass.png').convert('RGB'); w, h = im.size; im.crop((0, int(h * .012), w, int(h * .985))).resize((640, 960), Image.LANCZOS).save(OUT + 'tower-glass.webp', quality=78)
def seamless(n, px, soft=.12): # blend the borders with the picture shifted by half, only where opposite edges differ
    a = np.array(Image.open(IN + n + '.png').convert('RGB').resize((px, px), Image.LANCZOS)).astype(float); low = np.stack([gaussian_filter(a[..., i], px / 5, mode='wrap') for i in range(3)], 2); a = a - low + low.mean((0, 1)); e = lambda x: np.abs(x[0] - x[-1]).mean() + np.abs(x[:, 0] - x[:, -1]).mean(); before = e(a)
    if n in ('tex-asphalt', 'tex-wall'):
        b = np.roll(a, (px // 2, px // 2), (0, 1)); d = np.minimum(np.arange(px), np.arange(px)[::-1]) / px; m = np.clip(np.minimum.outer(d, d) / soft, 0, 1)[..., None]; m = m * m * (3 - 2 * m); a = a * m + b * (1 - m)
    print(n, 'edge step', round(before, 1), '->', round(e(a), 1)); return Image.fromarray(np.uint8(np.clip(a, 0, 255)))
for n in ['tex-asphalt', 'tex-paving', 'tex-tiles', 'tex-wall']: save(seamless(n, 1024 if n != 'tex-wall' else 512), n, 80)
save(Image.open(IN + 'sky-dusk.png').convert('RGB').resize((1024, 440), Image.LANCZOS), 'sky-dusk', 85)
a = np.array(Image.open(IN + 'skyline-dusk.png').convert('RGBA')); ys = np.where(a[..., 3].max(1) > 40)[0]; a = bleed(a)[ys.min():ys.max() + 1]; im = Image.fromarray(a); save(im.resize((1024, round(1024 * im.height / im.width)), Image.LANCZOS), 'skyline-dusk'); J['skyline'] = round(im.height / im.width, 4)
# rest of the city: every ordinary building picture goes into one of two sheets, so a whole street is drawn in a few steps.
# All positions on a 1000 wide grid. m: size in metres, units: how many equal parts the width can be cut into,
# floors: (line above the ground floor, line below the roof edge, how many) for tall buildings
R1B = [(12, 401, 236, 446), (263, 401, 486, 446), (513, 401, 737, 446), (763, 401, 987, 446)]; R1G = [(306, 470, 469, 595), (766, 470, 919, 595), (74, 213, 197, 276), (559, 213, 683, 276), (802, 213, 925, 276)]
R2B = [(53, 327, 199, 373), (303, 327, 446, 374), (552, 327, 694, 374), (801, 327, 943, 373)]; R2G = [(28, 456, 237, 589), (269, 456, 484, 594), (547, 444, 697, 589), (763, 478, 970, 589), (42, 217, 109, 293), (394, 214, 462, 293), (642, 214, 709, 293), (780, 214, 848, 293)]
K = {
 'ruko-1': dict(at=(0, 0, 0, 1024, 512), crop=(8, 70, 990, 606), m=(16, 8.8), units=4, low=.425, boards=R1B, glass=R1G, ground=2, names=['TOKO REJEKI', 'SEMBAKO BAROKAH', 'BENGKEL JAYA', 'APOTEK WARAS']),
 'ruko-1b': dict(img='ruko-1', at=(0, 0, 512, 1024, 512), crop=(8, 70, 990, 606), m=(16, 8.8), units=4, low=.425, boards=R1B, glass=R1G, ground=2, names=['PERCETAKAN ABADI', 'TOKO SUMBER', 'ANEKA PLASTIK', 'KELONTONG BU TIN']),
 'ruko-2': dict(at=(0, 0, 1024, 1024, 512), crop=(2, 72, 993, 598), m=(16, 8.5), units=4, low=.45, boards=R2B, glass=R2G, ground=4, names=['SERVIS HP', 'WARUNG PECEL', 'TOKO BESI', 'DEPOT SOTO']),
 'ruko-2b': dict(img='ruko-2', at=(0, 0, 1536, 1024, 512), crop=(2, 72, 993, 598), m=(16, 8.5), units=4, low=.45, boards=R2B, glass=R2G, ground=4, names=['PULSA MURAH', 'NASI CAMPUR', 'ALAT LISTRIK', 'RAWON BU YAH']),
 'ruko-3': dict(at=(0, 1024, 0, 1024, 516), crop=(0, 64, 997, 624), m=(18, 10.2), units=3, boards=[(40, 428, 312, 470), (374, 428, 650, 470), (710, 428, 984, 470)], names=['KLINIK GIGI', 'STUDIO DESAIN', 'KANTOR NOTARIS'], glass=[(74, 494, 330, 609), (380, 494, 642, 609), (694, 494, 948, 609), (39, 162, 230, 267), (791, 162, 984, 267), (464, 161, 656, 239), (791, 317, 984, 422)], ground=3),
 'warung-1': dict(at=(0, 1024, 516, 1024, 384), crop=(12, 222, 986, 598), m=(12, 4.6), units=3, roof=1, boards=[(50, 318, 262, 366), (400, 318, 602, 366), (738, 318, 950, 366)], names=['WARUNG BU SITI', 'TAMBAL BAN', 'TOKO KECIL'], glass=[(39, 378, 317, 555), (361, 378, 642, 555), (689, 411, 961, 555)], ground=3),
 'house-1': dict(at=(0, 1024, 900, 1024, 344), crop=(0, 270, 1000, 600), m=(15, 5), units=2, roof=1, boards=[], names=[], glass=[(83, 353, 222, 447), (778, 353, 918, 447)], ground=0),
 'gov-1': dict(at=(0, 1024, 1244, 1024, 380), crop=(0, 267, 1000, 633), m=(24.4, 8.9), units=1, roof=1, boards=[(396, 384, 607, 409)], names=['KANTOR DINAS'], glass=[(x0, y0, x1, y1) for y0, y1 in ((483, 569), (335, 400)) for x0, x1 in ((28, 64), (103, 133), (181, 213), (259, 300), (337, 379), (442, 484), (513, 559), (624, 664), (704, 742), (788, 820), (869, 898), (942, 969))], ground=12),
 'minimarket-1': dict(at=(0, 1024, 1624, 1024, 424), crop=(247, 174, 993, 542), m=(9.8, 4.9), units=1, boards=[(330, 192, 670, 240), (790, 190, 975, 242)], names=['SEGAR MART', 'KOPI PAGI'], glass=[(742, 339, 953, 539)], bright=[(267, 339, 711, 539)], ground=9),
 'apartment-1': dict(at=(1, 0, 0, 682, 1024), crop=(0, 168, 1000, 1452), m=(23.4, 30), units=6, floors=(1285, 250, 8), boards=[(8, 1292, 136, 1325), (175, 1292, 306, 1325), (347, 1292, 480, 1325), (515, 1292, 645, 1325), (689, 1292, 824, 1325), (860, 1292, 993, 1325)], names=['CUCI KILAT', 'POTONG RAMBUT', 'TOKO MAKMUR', 'AIR ISI ULANG', 'WARNET', 'JAHIT RAPI'], glass=[], cols=[(21, 61), (72, 145), (169, 242), (263, 302), (363, 400), (413, 484), (513, 584), (602, 639), (702, 739), (755, 826), (855, 927), (940, 979)], win=(.2, .85)),
 'hotel-1': dict(at=(1, 682, 0, 682, 1024), crop=(0, 110, 1000, 1404), m=(27.8, 36), units=8, floors=(1216, 182, 9), boards=[(118, 1170, 318, 1206), (622, 1239, 816, 1272)], names=['HOTEL KENANGA', 'RESTORAN'], glass=[(185, 1282, 368, 1384), (432, 1282, 1000, 1376)], cols=[(40, 89), (166, 215), (414, 463), (537, 586), (790, 839), (911, 960)], win=(.3, .72)),
 'office-1': dict(at=(1, 1364, 0, 682, 1024), crop=(69, 142, 929, 1400), m=(19.2, 28.1), units=3, floors=(1221, 227, 6), boards=[(385, 1228, 622, 1280)], names=['GRAHA ARJUNO'], glass=[(97, 1285, 331, 1390), (376, 1285, 626, 1394), (661, 1285, 903, 1390)], cols=[(69 + 71.7 * k, 69 + 71.7 * (k + 1)) for k in range(12)], win=(.02, .58)),
 'office-2': dict(at=(1, 0, 1024, 682, 1024), crop=(0, 100, 976, 1443), m=(27, 37.2), units=22, floors=(1165, 178, 7), boards=[], names=[], glass=[(0, 1225, 976, 1430)], cols=[(88.7 * k, 88.7 * (k + 1)) for k in range(11)], win=(.02, .96)),
 'old-1': dict(at=(1, 1364, 1024, 682, 256), crop=(9, 120, 989, 618), m=(21, 10.7), units=3, wash=.1, boards=[(103, 404, 242, 440), (430, 404, 571, 440), (756, 404, 896, 440)], names=['KANTOR DAGANG', 'MUSEUM KOTA', 'ARSIP LAMA'], glass=[(148, 461, 206, 492), (470, 461, 531, 492), (791, 461, 852, 492)], ground=3),
 'old-2': dict(at=(1, 1364, 1280, 682, 256), crop=(0, 165, 1000, 624), m=(22, 10.1), units=1, wash=.1, boards=[], names=[], glass=[(469, 472, 533, 506), (111, 472, 172, 506), (829, 472, 889, 506)], ground=3),
 'old-3': dict(at=(1, 1364, 1536, 682, 256), crop=(10, 250, 988, 598), m=(17.3, 6.2), units=2, roof=1, wash=.08, boards=[(170, 314, 330, 353), (672, 314, 833, 353)], names=['GUDANG 3', 'GUDANG 4'], glass=[(55, 319, 133, 379), (554, 319, 636, 379)], ground=0),
 'old-4': dict(at=(1, 1364, 1792, 682, 256), crop=(11, 180, 989, 606), m=(18, 7.9), units=4, roof=1, wash=.08, boards=[(31, 383, 234, 421), (277, 383, 479, 421), (521, 383, 724, 421), (764, 383, 968, 421)], names=['TOKO JAMU', 'EMAS SETIA', 'TEH & KOPI', 'KAIN BATIK'], glass=[(67, 430, 237, 459), (297, 430, 480, 459), (521, 430, 708, 459), (762, 430, 938, 459)], ground=4),
 'tower-2': dict(at=(1, 682, 1024, 682, 1024), crop=(45, 52, 945, 1448), m=(53, 82), units=24, floors=(1247, 178, 17), boards=[], names=[], glass=[(45, 1275, 945, 1440)], cols=[(45 + 37.5 * k, 45 + 37.5 * (k + 1)) for k in range(24)], win=(0, 1)),
}
sheets = [Image.new('RGB', (2048, 2048), (90, 84, 80)) for _ in range(2)]; glows = [Image.new('RGB', (1024, 1024)) for _ in range(2)]; J['kinds'] = {}
for n, d in K.items():
    im = Image.open(IN + d.get('img', n) + '.png').convert('RGB'); k = im.width / 1000; px = lambda q: tuple(int(round(v * k)) for v in q)
    if n == 'minimarket-1': # other colours than a real chain has, and a white name panel
        c = px((0, 170, 760, 265)); h = np.array(im.crop(c).convert('HSV')); h[..., 0] = (h[..., 0].astype(int) + 100) % 256; h[..., 1] = np.uint8(h[..., 1] * .8); im.paste(Image.fromarray(h, 'HSV').convert('RGB'), c); ImageDraw.Draw(im).rectangle(px((318, 186, 682, 246)), fill=(238, 238, 234))
    a = np.array(im) / 255.; L = a.mean(2); blue = a[..., 2] - a[..., 0]; lit = np.zeros(L.shape); hot = np.maximum(np.clip((.42 - L) / .16, 0, 1), np.clip((blue - .06) / .08, 0, 1))
    for i, g in enumerate(d['glass']): x0, y0, x1, y1 = px(g); shape = hot[y0:y1, x0:x1]; lit[y0:y1, x0:x1] = shape * (.12 + 2.1 * L[y0:y1, x0:x1]) * (1 if i < d.get('ground', 99) else (.75 if rng.random() < .6 else 0)) * np.linspace(1.15, .6, y1 - y0)[:, None]
    for g in d.get('bright', []): x0, y0, x1, y1 = px(g); lit[y0:y1, x0:x1] = L[y0:y1, x0:x1] ** 1.5 * .85
    if 'floors' in d:
        lo, hi, F = d['floors']; f = (lo - hi) / F
        for i in range(F):
            for c0, c1 in d['cols']:
                if rng.random() < .36: x0, y0, x1, y1 = px((c0, hi + f * (i + d['win'][0]), c1, hi + f * (i + d['win'][1]))); lit[y0:y1, x0:x1] = hot[y0:y1, x0:x1] * (.4 + 1.1 * L[y0:y1, x0:x1]) * (.6 + .5 * rng.random())
    if 'wash' in d: y0, y1 = int(d['crop'][1] * k), int(d['crop'][3] * k); lit[y0:y1] += d['wash'] * (.3 + L[y0:y1]) * (np.linspace(0, 1, y1 - y0)[:, None] ** 1.5 * 1.6 + .2)
    for i, (b, s) in enumerate(zip(d['boards'], d['names'])): board(im, [q * k for q in b], s, i + len(n))
    s, X, Y, w, h = d['at']; c = px(d['crop']); q = 4; pic = im.crop(c).resize((w - 2 * q, h - 2 * q), Image.LANCZOS); sheets[s].paste(Image.fromarray(np.pad(np.array(pic), ((q, q), (q, q), (0, 0)), 'edge')), (X, Y))
    warm = Image.fromarray(np.uint8(np.clip(gaussian_filter(lit, .8)[..., None] * [1, .76, .47], 0, 1) * 255)).crop(c).resize((w // 2 - q, h // 2 - q), Image.LANCZOS); glows[s].paste(warm, (X // 2 + q // 2, Y // 2 + q // 2))
    o = J['kinds'][n] = {'s': s, 'r': [round((X + q) / 2048, 5), round(1 - (Y + h - q) / 2048, 5), round((w - 2 * q) / 2048, 5), round((h - 2 * q) / 2048, 5)], 'm': d['m'], 'n': d['units'], 'low': d.get('low', 0), 'roof': d.get('roof', 0)}
    if 'floors' in d: ch = d['crop'][3] - d['crop'][1]; o['f'] = [round((d['crop'][3] - lo) / ch, 4), round((d['crop'][3] - hi) / ch, 4), F]
for s in range(2): save(sheets[s], f'city-{s}', 80); save(glows[s], f'city-{s}-lit', 75)
# Gedung Internatio: roof cut away (the game has a real one behind), the see-through arches closed, windows lit
im = Image.open(IN + 'lm-internatio.png').convert('RGBA'); a = np.array(im); hole = np.zeros(a.shape[:2], bool); hole[860:1016, 60:220] = hole[860:1016, 1316:1480] = True; a[hole & (a[..., 3] < 200)] = (38, 33, 30, 255); a = bleed(a)
for x0, x1 in ((222, 582), (954, 1314)): a[:384, x0:x1, 3] = 0
a[:, :52, 3] = a[:, 1486:, 3] = 0; a[a[..., 3] < 8, 3] = 0
im = Image.fromarray(a); g = ImageDraw.Draw(im); g.text((766, 338), 'INTERNATIO', font=font('georgiab.ttf', 13), fill=(58, 52, 46, 255), anchor='mm')
box = (52, 260, 1486, 1016); save(im.crop(box).resize((1400, 738), Image.LANCZOS), 'lm-internatio')
L = a[..., :3].mean(2); lit = np.zeros(a.shape[:2]); lit[470:580] = np.clip((105 - L[470:580]) / 45, 0, 1) * .75; lit[655:690] = np.clip((105 - L[655:690]) / 45, 0, 1) * .5; r = np.linspace(.75, .3, 160)[:, None]; lit[852:1012] = np.clip((150 - L[852:1012]) / 90, 0, 1) * r
on = rng.random(24) < .7; lit[470:580] *= on[(np.arange(a.shape[1]) - 52).clip(0, 1433) * 24 // 1434]; lit = gaussian_filter(lit, 1.2); save(Image.fromarray(np.uint8(np.clip(lit[..., None] * [1, .74, .44], 0, 1) * 255)).crop(box).resize((700, 369), Image.LANCZOS), 'lm-internatio-lit', 75)
# landmarks: two sheets with see-through parts. Positions on a 900 wide grid (Bambu Runcing: 620). eave: above this line only what
# lies in `keep` stays, because the game has a real roof there. glow: windows below this line may be lit
from scipy.ndimage import label, find_objects
MARKS = {
 'lm-majapahit': dict(at=(0, 0, 0, 1024, 380), crop=(20, 274, 880, 599), text=[((380, 452, 520, 476), 'HOTEL MAJAPAHIT')], glow=360, wash=.16),
 'lm-grahadi': dict(at=(0, 0, 380, 1024, 460), crop=(18, 205, 885, 599), glow=370, wash=.16),
 'lm-balai-pemuda': dict(at=(0, 0, 840, 1024, 560), crop=(42, 122, 871, 599), text=[((237, 452, 326, 465), 'BALAI PEMUDA')], glow=355, wash=.14),
 'lm-plaza-surabaya': dict(at=(0, 0, 1400, 1024, 380), crop=(32, 252, 869, 598), text=[((338, 312, 512, 346), 'PLAZA SURABAYA')], glow=330, wash=.05, off=[(30, 405, 318, 548), (580, 405, 870, 548)]),
 'lm-monkasel': dict(at=(0, 0, 1780, 1024, 268), crop=(36, 165, 864, 401), glow=999, wash=.05),
 'lm-bg-junction': dict(at=(0, 1024, 0, 1024, 640), crop=(66, 76, 838, 598), text=[((300, 122, 640, 150), 'BG JUNCTION')], glow=78, wash=.04, off=[(180, 225, 838, 440)]),
 'lm-cerutu': dict(at=(0, 1024, 640, 1024, 640), crop=(78, 77, 825, 599), eave=357, keep=[[(482, 360), (482, 306), (562, 232), (562, 228), (596, 228), (596, 232), (677, 306), (677, 360)], [(724, 360), (724, 70), (826, 70), (826, 360)]], text=[((530, 361, 630, 376), 'GEDUNG CERUTU')], glow=385, wash=.16),
 'lm-jmp': dict(at=(0, 1024, 1280, 1024, 768), crop=(139, 110, 759, 598), glow=150, wash=.03),
 'lm-grand-city': dict(at=(1, 0, 0, 1024, 680), crop=(44, 58, 831, 597), text=[((392, 345, 508, 385), 'GRAND CITY')], glow=60, wash=.04),
 'lm-siola': dict(at=(1, 0, 680, 1024, 650), crop=(37, 65, 865, 598), text=[((392, 119, 508, 137), 'SIOLA'), ((92, 467, 295, 487), 'PUSAT KERAJINAN'), ((606, 467, 808, 487), 'MUSEUM SURABAYA')], glow=190, wash=.12),
 'lm-singa': dict(at=(1, 0, 1330, 1024, 718), crop=(62, 102, 839, 598), eave=264, keep=[[(515, 268), (515, 226), (540, 222), (578, 160), (590, 103), (608, 103), (620, 160), (658, 222), (683, 226), (683, 268)]], glow=300, wash=.14),
 'lm-javasche': dict(at=(1, 1024, 0, 1024, 620), crop=(50, 108, 851, 598), eave=266, keep=[[(384, 270), (384, 226), (402, 195), (428, 150), (440, 109), (460, 109), (472, 150), (498, 195), (516, 226), (516, 270)]], text=[((398, 297, 502, 311), 'DE JAVASCHE BANK')], glow=350, wash=.16),
 'lm-tunjungan-plaza': dict(at=(1, 1024, 620, 1024, 480), crop=(38, 205, 863, 591), text=[((410, 470, 690, 494), 'TUNJUNGAN PLAZA')], glow=262, wash=.04, shine=1, off=[(38, 320, 240, 470), (400, 320, 863, 470)]),
 'lm-gubeng': dict(at=(1, 1024, 1100, 720, 420), crop=(33, 278, 592, 596), eave=457, keep=[[(306, 460), (306, 270), (594, 270), (594, 460)]], text=[((416, 490, 484, 505), 'STASIUN GUBENG')], glow=470, wash=.16),
 'lm-museum': dict(at=(1, 1024, 1520, 720, 420), crop=(22, 313, 631, 599), glow=999, wash=.16),
 'lm-bambu-runcing': dict(at=(1, 1744, 1100, 304, 948), g=620, crop=(196, 60, 427, 831), glow=999, wash=.2),
}
sheets = [np.zeros((2048, 2048, 4), np.uint8) for _ in range(2)]; glows = [Image.new('RGB', (1024, 1024)) for _ in range(2)]; J['marks'] = {}
for n, d in MARKS.items():
    im = Image.open(IN + n + '.png').convert('RGBA'); k = im.width / d.get('g', 900); px = lambda q: tuple(int(round(v * k)) for v in q); a = np.array(im); own = a[..., 3] > 128
    if 'eave' in d:
        m = Image.new('L', im.size, 0); g = ImageDraw.Draw(m)
        for q in d['keep']: g.polygon([px(v) for v in q], fill=1)
        off = np.array(m) == 0; off[int(d['eave'] * k):] = False; a[off, 3] = 0
        if n == 'lm-gubeng': a[int(300 * k):int(456 * k)][:, :int(300 * k), 3] = 0
    a = bleed(a); im = Image.fromarray(a)
    for q, s in d.get('text', []):
        q = px(q); H, W = q[3] - q[1], q[2] - q[0]; z = H
        while font('georgiab.ttf', z).getlength(s) > W * .94: z -= 1
        dark = a[q[1]:q[3], q[0]:q[2], :3].mean() < 120; ImageDraw.Draw(im).text(((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), s, font=font('georgiab.ttf', z), fill=(245, 238, 220, 255) if dark else (58, 44, 40, 255), anchor='mm')
    x = a[..., :3] / 255.; L = x.mean(2); sat = x.max(2) - x.min(2); lit = np.zeros(L.shape); gy = int(min(d['glow'] * k, a.shape[0])); blue = x[..., 2] - x[..., 0]
    dark = own & ((L < .33) & (sat < .16) | (blue > .06) & (L < .72)); dark[:gy] = False
    for q in d.get('off', []): q = px(q); dark[q[1]:q[3], q[0]:q[2]] = False
    lab, cnt = label(gaussian_filter(dark.astype(float), 1.2) > .35)
    for i, sl in enumerate(find_objects(lab)):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h * w < 60 or h < 7 or w < 5: continue
        r = lab[sl] == i + 1
        if r.mean() < .62 or w > h * (6 if n in ('lm-jmp', 'lm-tunjungan-plaza', 'lm-plaza-surabaya', 'lm-bg-junction', 'lm-grand-city') else 2.2): continue
        lit[sl] += (.4 if h * w > 40000 else 1) * r * (0 if rng.random() > .7 else (.55 + .35 * rng.random())) * (.35 + 1.4 * np.minimum(L[sl], .6))
    if d.get('shine'): lit += own * np.clip((x[..., 0] - x[..., 2] - .1) / .3, 0, .6) * np.clip((L - .55) / .2, 0, 1) * (np.arange(a.shape[0])[:, None] > 530 * k)
    y0, y1 = int(d['crop'][1] * k), int(d['crop'][3] * k); ramp = np.zeros(L.shape); ramp[y0:y1] = np.linspace(.25, 1, y1 - y0)[:, None] ** 1.3; lit = np.maximum(lit, 0) + d['wash'] * ramp * (.2 + L) * own; lit[a[..., 3] < 60] = 0
    s, X, Y, w, h = d['at']; c = px(d['crop']); q = 3; pic = np.array(im.crop(c).resize((w - 2 * q, h - 2 * q), Image.LANCZOS)); sheets[s][Y:Y + h, X:X + w] = np.pad(pic, ((q, q), (q, q), (0, 0)), 'edge')
    warm = Image.fromarray(np.uint8(np.clip(gaussian_filter(lit, .8)[..., None] * [1, .77, .48], 0, 1) * 255)).crop(c).resize((w // 2 - q, h // 2 - q), Image.LANCZOS); glows[s].paste(warm, (X // 2 + 1, Y // 2 + 1))
    J['marks'][n[3:]] = {'s': s, 'r': [round((X + q) / 2048, 5), round(1 - (Y + h - q) / 2048, 5), round((w - 2 * q) / 2048, 5), round((h - 2 * q) / 2048, 5)], 'c': d['crop']}
for s in range(2): save(Image.fromarray(sheets[s]), f'marks-{s}', 80); save(glows[s], f'marks-{s}-lit', 75)
# Tugu Pahlawan: the column only, the game has the steps
a = np.array(Image.open(IN + 'lm-tugu.png').convert('RGBA')); a = bleed(a)[48:1424, 326:698]; im = Image.fromarray(a); save(im.resize((round(1024 * im.width / im.height), 1024), Image.LANCZOS), 'lm-tugu'); J['tugu'] = [round(40.3 * im.width / im.height, 2), 40.3]
for j in jobs: j.result()
# street objects cut out of a picture: source, part of its solid area (left, top, right, bottom), height in metres, picture height, where the foot stands
for n, src, (l, t, r, b), h, px, foot in [('tree-tabebuya', 0, (0, 0, 1, 1), 8, 640, .5), ('tree-shade', 0, (0, 0, 1, 1), 10, 640, .5), ('planter', 'plants-1', (.352, 0, .655, 1), 1.35, 256, .5), ('bush', 'plants-1', (.352, 0, .655, .6), .8, 192, .5),
        ('lamp-road', 0, (0, 0, 1, 1), 7.6, 1024, .904), ('bikes-3', 'bikes-parked', (0, 0, .595, 1), 1.15, 256, .5), ('bikes-2', 'bikes-parked', (.585, 0, 1, 1), 1.15, 256, .5), ('moto-wrong', 0, (0, 0, 1, 1), 1.72, 512, .5), ('person-vendor', 0, (0, 0, 1, 1), 1.68, 384, .5),
        ('person-woman-2', 0, (0, 0, 1, 1), 1.6, 384, .5), ('person-cross', 0, (0, 0, 1, 1), 1.7, 384, .5), ('boat', 0, (0, 0, 1, 1), 5.1, 384, .5), ('train-side', 0, (0, 0, 1, 1), 4.08, 256, .5)]:
    a = np.array(Image.open(IN + (src or n) + '.png').convert('RGBA')); ys, xs = np.where(a[..., 3] > 40); x0, y0 = xs.min(), ys.min(); w, H = xs.max() + 1 - x0, ys.max() + 1 - y0; a = bleed(a)[int(y0 + t * H):int(y0 + b * H), int(x0 + l * w):int(x0 + r * w)]
    if src == 'plants-1': # uneven edges where the leaves of the next plant are cut off
        hh, ww = a.shape[:2]; yy, xx = np.mgrid[0:hh, 0:ww]; edge = np.minimum(xx, ww - 1 - xx) / ww; ragged = .05 + gaussian_filter(np.random.default_rng(3).standard_normal((hh, ww)), 9) * 1.1; a[(edge < ragged) & (yy < H * .56), 3] = 0
        if n == 'bush': a[(yy > hh * .8) & (edge < .16 * (yy / hh - .8) / .2), 3] = 0
    im = Image.fromarray(a); wpx = round(im.width * px / im.height); save(im.resize((wpx, px), Image.LANCZOS), n); W = h * wpx / px; J['cuts'][n] = [round(W, 3), h, round(W * (.5 - foot), 3)]
for n in ['roof-tile', 'roof-flat', 'grass', 'concrete', 'water', 'hoarding']: save(Image.open(IN + f'tex-{n}.png').convert('RGB').resize((512, 512), Image.LANCZOS), 'tex-' + n, 80)
json.dump(J, open('src/real-art.json', 'w'), separators=(',', ':')); f = [os.path.getsize(OUT + x) for x in os.listdir(OUT)]; print(len(f), 'files', round(sum(f) / 1e6, 2), 'MB, json', os.path.getsize('src/real-art.json') // 1024, 'KB')
