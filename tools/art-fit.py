# Finds, for each vehicle photo, the camera it was taken with and a simple body shape, by matching outlines.
# usage: python tools/art-fit.py name [more names]   -> art/fit/name.json (and a check picture in art/fit)
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import differential_evolution, minimize
from scipy.spatial import ConvexHull
D = 'art/images/'; N = 100; SEED = int(os.environ.get('SEED', 3)); OUT = f'art/fit/s{SEED}'
# width, length, height in metres; does it have a bonnet; first guess for the belt line
SIZE = {'car-white': (1.75, 4.4, 1.7, .95), 'car-black': (1.9, 4.8, 1.85, 1.1), 'angkot': (1.65, 3.9, 1.85, 1.0), 'bus-red': (2.5, 11, 3.1, 1.6), 'truck-box': (2.25, 6.6, 3.05, 1.3), 'car-hatch': (1.72, 4.0, 1.5, .9), 'pickup': (1.65, 4.2, 1.8, .9)}
def mask(f):
    a = Image.open(D + f).convert('RGBA').getchannel('A'); s = N / max(a.size); a = a.resize((round(a.width * s), round(a.height * s)), Image.BOX)
    m = Image.new('L', (N, N)); m.paste(a, (0, 0)); m = np.array(m) > 110; return fill(m), a.size
def fill(m): # between the outermost pixels of a row counts as body: holes under the car do not matter
    c = np.arange(N); o = m.any(1); l = np.where(o, m.argmax(1), N); r = np.where(o, N - 1 - m[:, ::-1].argmax(1), -1); return (c >= l[:, None]) & (c <= r[:, None])
def body(q, W, L, H): # q: belt height, rear glass foot, rear roof edge, front roof edge, windscreen foot, roof width. x right, y up, z forward from the rear bumper
    hb, a0, a1, c1, c0, wt = q; w, t = W / 2, W / 2 * wt; low = [(s * w, y, z) for s in (-1, 1) for y in (0, hb) for z in (0, L)]
    cab = [(s * w, hb, z) for s in (-1, 1) for z in (a0, c0)] + [(s * t, H, z) for s in (-1, 1) for z in (a1, c1)]; return np.array(low), np.array(cab)
def project(P, c, L): # c: yaw, pitch, distance, focal, centre x, centre y (picture units 0..1)
    yaw, p, d, f, cx, cy = c; x, y, z = P[:, 0], P[:, 1] - .8, P[:, 2]; cs, sn = np.cos(yaw), np.sin(yaw); z = z - (0 if abs(yaw) < 1e-6 else L / 2)
    X = x * cs + z * sn * -1; Z = z * cs + x * sn; Y = y * np.cos(p) + Z * np.sin(p); K = Z * np.cos(p) - y * np.sin(p) + d; return np.stack([cx + f * X / K, cy - f * Y / K], 1)
def draw(q, c, dim):
    im = Image.new('1', (N, N)); g = ImageDraw.Draw(im)
    for P in body(q, *dim):
        u = project(P, c, dim[1]) * N; g.polygon([tuple(v) for v in u[ConvexHull(u).vertices]], fill=1)
    return fill(np.array(im))
def iou(a, b): return 1 - (a & b).sum() / max(1, (a | b).sum())
def run(name):
    W, L, H, hb = SIZE[name]; dim = (W, L, H); M, s = mask(name + '.png'); turn = os.path.exists(D + name + '-turn.png'); T, st = mask(name + '-turn.png') if turn else (None, None)
    box = name in ('bus-red', 'truck-box'); ys, xs = np.where(M); f0 = (xs.max() - xs.min()) / N / W * 10; cx, cy = xs.mean() / N, ys.mean() / N
    B = [(hb * .75, hb * 1.25), (0, .08 if box else .45), (.02, .15 if box else 1.1), (L * .5, L * (.99 if box else .8)), (L * .66, L), (.72, 1)]
    R = [(.05, .5), (6, 22), (f0 * .5, f0 * 2.4), (cx - .06, cx + .06), (cy - .1, cy + .28)]
    if turn: ys, xs = np.where(T); tx, ty = xs.mean() / N, ys.mean() / N; f1 = (xs.max() - xs.min()) / N / (W * .8 + L * .55) * 12; R += [(.2, 1.05), (.02, .5), (6, 24), (f1 * .4, f1 * 2.6), (tx - .15, tx + .15), (ty - .15, ty + .28)]
    def cost(v):
        q = v[:6]
        if q[2] < q[1] or q[4] < q[3]: return 2 + max(0, q[1] - q[2]) + max(0, q[3] - q[4])
        try:
            e = iou(M, draw(q, [0, *v[6:11]], dim))
            if turn: e += 1.3 * iou(T, draw(q, v[11:17], dim))
        except Exception: return 5
        return e
    r = differential_evolution(cost, B + R, popsize=5, maxiter=130, seed=SEED, tol=1e-6, polish=False); r = minimize(cost, r.x, method='Nelder-Mead', options={'maxiter': 1500, 'xatol': 1e-4, 'fatol': 1e-5}); v = r.x
    a, b = iou(M, draw(v[:6], [0, *v[6:11]], dim)), iou(T, draw(v[:6], v[11:17], dim)) if turn else 0
    json.dump({'dim': dim, 'body': list(v[:6]), 'rear': [0, *v[6:11]], 'turn': list(v[11:17]) if turn else None, 'miss': [a, b]}, open(f'{OUT}/{name}.json', 'w'))
    S = Image.new('RGB', (1200, 600), (90, 120, 90))
    for i, (f, c) in enumerate([(name, [0, *v[6:11]])] + ([(name + '-turn', v[11:17])] if turn else [])):
        im = Image.open(D + f + '.png').convert('RGBA'); k = 600 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k))); S.paste(im, (i * 600, 0), im); g = ImageDraw.Draw(S); lo, ca = body(v[:6], *dim)
        for P, E in ((lo, [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)]), (ca, [(0, 1), (2, 3), (0, 2), (1, 3), (4, 5), (6, 7), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)])):
            u = project(P, c, L) * 600 + [i * 600, 0]
            for x, y in E: g.line([tuple(u[x]), tuple(u[y])], fill=(0, 255, 255), width=2)
    S.save(f'{OUT}/{name}.png'); print(name, 'miss rear %.3f turn %.3f' % (a, b), 'body', np.round(v[:6], 2), 'yaw %.2f pitch %.2f / %.2f' % (v[11] if turn else 0, v[6], v[12] if turn else 0))
os.makedirs(OUT, exist_ok=True)
for n in sys.argv[1:]: run(n)
