import { DETAIL } from './vehicles.js';
import { Builder, MODELS } from './models.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// Simplified models. Local frame: x along the street, +z towards the road, front at z = 0.
export const LANDMARKS = [
  { name: 'Hotel Majapahit', s: 120, side: -1, back: 5, w: 58, d: 26 },
  { name: 'Grahadi', s: 693, side: -1, back: 20, w: 46, d: 22 },
  { name: 'Balai Pemuda', s: 885, side: -1, back: 7, w: 32, d: 22 },
  { name: 'Monkasel', s: 2356, side: 1, back: 7, w: 78, d: 14 },
  { name: 'Bambu Runcing', s: 3243, side: 1, back: 0, w: 16, d: 17 },
  { name: 'Tunjungan Plaza', s: 5285, side: -1, back: 11, w: 60, d: 5 },
];
export function landmarkPose(track, l) {
  const h = track.hw(l.s) + 3.4 + l.back, q = track.pose(l.s, l.side * h), rx = -q.fz, rz = q.fx, zx = -l.side * rx, zz = -l.side * rz;
  return { x: q.x, z: q.z, yaw: Math.atan2(zx, zz), zx, zz, at: (u, v) => [q.x + zz * u + zx * v, q.z - zx * u + zz * v] };
}
const W = 0xf7f4ea, R = 0xc2643a, D = 0x3c4a50, G = 0x6fa055, HEDGE = 0x4c7f3c, GOLD = 0xd9a441;
const hip = (b, w, h, d, x, y, z, c = R) => b.box(w, h, d, x, y, z, c, { tw: Math.max(.3, w - d * .9), tl: .3 });
const openings = (b, n, w, x0, y, z, ow, oh, c = D) => { for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w / n - w / 2; b.box(ow + .24, oh + .24, .08, x, y - .12, z - .01, 0xe2dccc).box(ow, oh, .12, x, y, z + .02, c).box(.08, oh, .16, x, y, z + .02, 0xf1eee4).box(ow, .07, .16, x, y + oh * .6, z + .02, 0xf1eee4); } };
const columns = (b, n, w, x, y, z, h, r = .28) => { for (let i = 0; i < n; i++) { const X = x - w / 2 + i * w / (n - 1); b.cyl(r, h, X, y, z, W, 10).box(r * 2.6, .22, r * 2.6, X, y, z, 0xe6dfcd).box(r * 2.6, .22, r * 2.6, X, y + h - .22, z, 0xe6dfcd); } };
const flag = (b, x, y, z, h = 7) => { b.cyl(.09, h, x, y, z, 0xd9dcda, 6).ball(.16, x, y + h, z, GOLD).box(2.4, .75, .05, x + 1.25, y + h - .8, z, 0xd8232a).box(2.4, .75, .05, x + 1.25, y + h - 1.55, z, 0xffffff); };
export function palm(b, x, y, z, h = 9, r = 2.6, t = 0) {
  if (REAL) { b.cut('tree-palm', x, y, z, (h + 1.6) / 10.5); return b; }
  b.cyl(.26, h, x, y, z, 0xa39c8c, 7, .17).cyl(.2, 1.2, x, y + h - .4, z, 0x7fa055, 7, .1);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t, c = Math.cos(a), s = Math.sin(a), up = i % 2 ? 1 : .45, P = (k, y1, w) => [x + c * r * k - s * w, y + h + y1, z + s * r * k + c * w], col = i % 2 ? 0x5f9440 : 0x4d8038; let A = P(.02, .6, -.1), B = P(.02, .6, .1); for (const [k, q, w] of [[.5, .6 + up, .42], [.85, up * .6, .34], [1.05, up * .6 - 1.2, .04]]) { const C = P(k, q, w), E = P(k, q, -w); b.quad(A, B, C, E, col).quad(E, C, B, A, col); A = E; B = C; } }
  return b;
}
const hedge = (b, w, x, z, h = .8, c = HEDGE) => { for (let i = 0; i < w / 1.2; i++) b.box(1.24, h + (i * 7 % 3) * .06, .9, x - w / 2 + (i + .5) * 1.2, .05, z, i % 2 ? c : 0x568a44, { tw: 1.1, tl: .7 }); };
const lampPost = (b, x, z) => { if (REAL) return b.cut('lamp-tunjungan', x, .05, z, .9); b.cyl(.1, 3.4, x, .05, z, 0x23282a, 6).ball(.24, x, 3.7, z, 0xfff1c9); for (const s of [-1, 1]) b.box(.5, .06, .06, x + s * .3, 3.1, z, 0x23282a).ball(.18, x + s * .55, 3.35, z, 0xfff1c9); };
const people = (b, list) => list.forEach(([x, z, a], i) => b.append(MODELS.stander((i * .37 + .11) % 1, i % 2 ? .6 : 0), x, .05, z, a));
const bikes = (b, n, x, z, gap = .85) => { if (REAL) { for (let i = 0; i < n * gap / 2; i++) b.cut(i % 3 ? 'bikes-3' : 'bikes-2', x + i * 2, .05, z); return; } for (let i = 0; i < n; i++) b.append(DETAIL.parked((i * .29 + .07) % 1), x + i * gap, .05, z, .12); };
const MAKE = {
  'Hotel Majapahit'(b) { // white stepped blocks with flat roofs, green awnings, slim towers and royal palms
    const flat = (w, h, d, x, y, z) => b.box(w, h, d, x, y, z, 0xf8f7f1).box(w + .9, .35, d + .9, x, y + h, z, 0xe4e3dc);
    b.box(58, .1, 5, 0, .02, 1, 0xc9bda9); if (REAL) flat(55, 12, 14, 0, 0, -9);
    if (!REAL) { flat(17, 8.6, 14, -20, 0, -9); flat(11, 11.4, 9, -23, 0, -11.5); flat(4.4, 14.6, 4.4, -13.6, 0, -6.5); b.cyl(.12, 3.4, -13.6, 14.9, -6.5, 0xd9dcda, 6);
    flat(18, 7.4, 8, -3, 0, -14.5); flat(28, 7.8, 13, 15, 0, -10); flat(14, 10.6, 9, 18, 0, -12); for (const x of [6, 27]) { flat(3.4, 14, 3.4, x, 0, -9.5); b.cyl(.85, 3.2, x, 14.3, -9.5, 0x53605f, 8, .5).cyl(.4, 1.8, x, 17.5, -9.5, 0x3d4847, 8, .08); }
    openings(b, 5, 15, -20, .3, -1.96, 2.3, 2.7, 0x6d5a38); openings(b, 5, 15, -20, 4.9, -1.96, 2.2, 1.9); openings(b, 6, 17, -3, .3, -10.46, 2, 2.7); openings(b, 6, 17, -3, 4.3, -10.46, 1.9, 2.1); openings(b, 9, 26, 15, .4, -3.46, 1.9, 2.8); openings(b, 9, 26, 15, 4.6, -3.46, 1.9, 1.9);
    for (const [x, w, z] of [[-20, 17.4, -1.4], [-3, 17, -9.9]]) { b.quad([x - w / 2, 3.1, z + 1.7], [x + w / 2, 3.1, z + 1.7], [x + w / 2, 4, z - .5], [x - w / 2, 4, z - .5], 0x23795a); b.box(w, .45, .06, x, 2.7, z + 1.7, 0x1c6449); }
    b.box(13, .5, 5, 15, 3.9, -1.4, 0xf1efe8); hedge(b, 12.6, 15, .3, .5, 0x5d9a49); for (const x of [9.4, 20.6]) b.box(.7, 3.9, .7, x, 0, .5, 0xf1efe8);
    for (let i = 0; i < 12; i++) b.box(1.5, .5 + (i % 3) * .12, .7, -10.6 + i * 1.4, 3.75, -10, i % 2 ? 0x5a9a48 : 0x6aa956); }
    hedge(b, 18, 18, 2.6, .8); hedge(b, 14, -2, 1.4, .8); [[-9, 1.6, 10.5], [-2, .4, 9], [5.4, 2, 12.5], [11, 2.4, 13], [25, 2, 12]].forEach(([x, z, h], i) => palm(b, x, 0, z, h, 2.9, i)); lampPost(b, 2, 2.6); lampPost(b, 21, 3); lampPost(b, -13, 2.6); if (!REAL) flag(b, 18, 11, -9, 5); people(b, [[-15, 2.4, 1], [-17, 2.7, -1.6], [14, 1.2, 0]]);
  },
  Grahadi(b) { // white centre with an orange roof, low wings, lawn, crowned gate posts and gold chains
    b.box(46, .12, 17, 0, .05, 9.5, G).box(9, .14, 16, 0, .06, 8.6, 0xc9bea9).box(6, .2, 5, 0, .05, 11.5, 0x7fb163); if (REAL) { b.box(41, 11, 13, 0, 0, -9.6, 0xe9e4d8); hip(b, 42, 6.4, 13.4, 0, 11, -9.7, 0x7d4a3c); }
    if (!REAL) { b.box(20, 8.4, 11, 0, 0, -9, W).box(21.4, .4, 12.4, 0, 8.4, -9, 0xe9e3d4); hip(b, 22.4, 4.2, 13.2, 0, 8.8, -9); openings(b, 7, 18, 0, 5, -3.46, 1.5, 2.3, 0x6b4a34); openings(b, 5, 16, 0, .5, -3.46, 1.8, 3.2, 0x57412f);
    b.box(20, .5, 4.4, 0, 0, -1.4, 0xe3dccb).box(20.6, .8, 4.6, 0, 4.1, -1.4, W); columns(b, 8, 19, 0, .5, .4, 3.6, .3); for (let i = 0; i < 21; i++) b.box(.12, .7, .12, -9.8 + i * .98, 4.9, .6, W); b.box(20, .14, .2, 0, 5.6, .6, W);
    b.cyl(1.2, .3, 0, 8.7, -2.6, 0x8a7f6c, 14).box(2.6, 2.4, .3, 0, 8.8, -2.6, W, { tw: 1.6 }).ball(.6, 0, 10, -2.45, GOLD); }
    for (const s of [-1, 1]) { if (!REAL) { b.box(12.6, 4.4, 9, s * 16.3, 0, -9.4, W).box(13.4, .3, 10.4, s * 16.3, 4.4, -9.2, 0xe9e3d4); hip(b, 14, 3, 11.4, s * 16.3, 4.7, -9.2); openings(b, 5, 12, s * 16.3, .7, -4.86, 1.4, 2.7, 0x57412f); columns(b, 5, 12, s * 16.3, 0, -4.1, 4.4, .16); } palm(b, s * 20, 0, 4, 5.5, 2.8, s); palm(b, s * 21.4, 0, 9, 4.6, 2.6, s * 2); for (const [x, z] of [[9, 3], [13, 2], [16.5, 6.6]]) b.crown(.9, s * x, .7, z, 0x5f9a4a); }
    for (let i = 0; i < 7; i++) { const x = -21 + i * 7; b.box(1.5, .3, 1.5, x, .05, 19, 0xe9e5da).box(1.15, 2, 1.15, x, .35, 19, W, { tw: 1 }).box(1.5, .28, 1.5, x, 2.35, 19, W).cyl(.34, .3, x, 2.63, 19, GOLD, 10, .5).cyl(.5, .4, x, 2.93, 19, 0xe9b956, 10, .3).ball(.17, x, 3.45, 19, GOLD);
      if (i < 6) { b.box(5.6, .5, .5, x + 3.5, .05, 19, 0xd9b55a); for (let k = 0; k < 18; k++) b.box(.05, .8, .05, x + 1 + k * .3, .55, 19, 0x23282a); b.box(5.6, .05, .06, x + 3.5, 1.3, 19, 0x23282a); for (let k = 0; k < 8; k++) { const u = (k + .5) / 8, y = 2.2 - Math.sin(u * Math.PI) * .75; b.box(.66, .1, .12, x + .75 + u * 5.5, y, 19.1, 0xe9b956); } } }
    hedge(b, 14, -12, 17.6); hedge(b, 14, 12, 17.6); flag(b, 0, .1, 13, 12);
    for (const s of [-1, 1]) { b.cyl(.06, 6.6, s * 14, .1, 18.2, 0xc9cdcb, 5); for (let k = 0; k < 5; k++) b.box(.9 - k * .06, 1.2, .05, s * 14 + .5, 1.5 + k * 1.02, 18.2, k % 2 ? 0xf6f4ee : 0xd8232a); }
  },
  'Balai Pemuda'(b) { // white hall, octagonal tower with a ribbed dome, verandah on slim posts
    if (REAL) { b.box(33, .14, 8, 0, .03, 1.4, 0xd6cab4).box(31, 10, 13, 1, 0, -10.5, 0xe9e4d8); hip(b, 30, 5, 13.4, 2, 10, -10.6, 0x8a4c3a); hedge(b, 10, 8, 4.2, .5); palm(b, 14.6, 0, 3.6, 5, 2.4); lampPost(b, -4, 4); lampPost(b, -13, 4); people(b, [[-6, 2.6, .4], [-5.2, 2.9, -2], [-11, 3.4, 2]]); return; }
    const C = 0xfbf9f1, T = 0xb4533a; b.box(33, .14, 8, 0, .03, 1.4, 0xd6cab4);
    b.box(22, 7, 13, 5, 0, -10.5, C); hip(b, 23.4, 4.6, 14.4, 5, 7, -10.5, 0xa84632); openings(b, 7, 20, 5, 4.2, -3.96, 1.3, 1.7); openings(b, 6, 20, 5, .3, -3.96, 1.7, 3, 0x6b4130);
    b.box(5.4, 9.4, 1.4, 8.6, 0, -4.2, C).box(4, 1.1, 1.3, 8.6, 9.4, -4.2, C).box(2.4, 1.1, 1.2, 8.6, 10.5, -4.2, C, { tw: .5 }).cyl(.1, 1.3, 8.6, 11.6, -4.2, C, 6); openings(b, 1, 3, 8.6, 6.4, -3.46, 1.5, 2);
    b.cyl(4.7, 7.4, -9.6, 0, -6, C, 8).cyl(5.1, .4, -9.6, 7.4, -6, 0xe6dfcd, 8).cyl(4.1, 3.4, -9.6, 7.8, -6, C, 8).cyl(4.5, .4, -9.6, 11.2, -6, 0xe6dfcd, 8);
    const prof = [[4.1, 11.6], [3.8, 13], [3.1, 14.4], [2, 15.6], [1.1, 16.2]]; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, c = (i + 1) / 16 * Math.PI * 2, P = ([r, y], t, o = 0) => [-9.6 + Math.sin(t) * (r + o), y, -6 + Math.cos(t) * (r + o)]; for (let k = 0; k < 4; k++) { b.quad(P(prof[k], a), P(prof[k], c), P(prof[k + 1], c), P(prof[k + 1], a), T); if (i % 2 === 0) b.quad(P(prof[k], a - .06, .12), P(prof[k], a + .06, .12), P(prof[k + 1], a + .08, .12), P(prof[k + 1], a - .08, .12), C); } }
    b.cyl(1.1, 1.3, -9.6, 16.1, -6, C, 8).cyl(1.35, .25, -9.6, 17.4, -6, 0xe6dfcd, 8).cyl(1.1, .9, -9.6, 17.6, -6, C, 8, .1).cyl(.05, 3, -9.6, 18.4, -6, 0x8a9290, 5);
    for (let i = -2; i <= 2; i++) { const a = i * Math.PI / 4 + Math.PI / 8 * 0, x = -9.6 + Math.sin(a) * 3.9, z = -6 + Math.cos(a) * 3.9; for (const o of [-.5, .5]) b.box(.55, 1.9, .55, x + Math.cos(a) * o, 8.5, z - Math.sin(a) * o, D); }
    b.quad([-15.4, 3.3, .9], [16.4, 3.3, .9], [16.4, 4.4, -4], [-15.4, 4.4, -4], 0x9c5240).box(31.8, .3, .12, .5, 3.1, .9, C); for (let i = 0; i < 14; i++) b.cyl(.09, 3.1, -15 + i * 2.38, .1, .7, C, 6); b.box(31.6, .05, 5, .5, .14, -1.4, 0xbfae94);
    hedge(b, 10, 8, 4.2, .5); b.box(12, .4, 2, 8, .05, 2.8, 0x8ab7bd, { top: 0x9fd0d6 }); b.crown(1, 1, .9, 4.2, 0x568c44); palm(b, 14.6, 0, 3.6, 5, 2.4); lampPost(b, -4, 4); lampPost(b, -13, 4); people(b, [[-6, 2.6, .4], [-5.2, 2.9, -2], [3, 1.8, 1], [12, -1, 0], [-11, 3.4, 2]]);
  },
  Monkasel(b) { // submarine monument: green and black hull, blue fence, arch gate and parked motorbikes
    b.box(80, .12, 15, 0, .04, -7, G); const L = 74, N = 20, K = 28, P = (i, j) => { const u = i / K * 2 - 1, r = 3.1 * Math.pow(Math.max(.02, 1 - Math.pow(Math.abs(u), 2.6)), .55), a = j / N * Math.PI * 2; return [u * L / 2, 4.9 + Math.cos(a) * r, -7.6 + Math.sin(a) * r * .95]; };
    if (!REAL) { for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) { const c = Math.cos((j + .5) / N * Math.PI * 2); b.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c > .35 ? 0x33403c : c > -.15 ? 0x3f8f57 : c > -.25 ? 0xe8e8e0 : 0x23292b); }
    b.box(54, .5, 2.6, 0, 7.8, -7.6, 0x3a4246); for (let x = -26; x <= 26; x += 2.6) b.box(.06, 1, .06, x, 8.3, -6.4, 0xbfc7c6); b.box(52, .05, .05, 0, 9.3, -6.4, 0xbfc7c6); b.box(12, 4.4, 2.5, 4, 8.1, -7.6, 0x3f8f57, { tw: 8.4, tl: 1.9 }).box(8.6, .3, 2.2, 4, 12.5, -7.6, 0x2d6b41).cyl(.18, 4.6, 5.4, 12.6, -7.6, 0x6b7579, 8).cyl(.13, 3.4, 3.4, 12.6, -7.6, 0x6b7579, 8).cyl(.1, 5.4, 1.8, 12.6, -7.6, 0x59a06e, 6).box(1.6, 5, .3, -L / 2 + 3, 2.6, -7.6, 0x2c3336).box(1.6, .3, 5, -L / 2 + 3, 4.9, -7.6, 0x2c3336); for (const x of [2, 4, 6]) b.cyl(.3, .06, x, 10.4, -6.4, 0x1d2325, 8);
    for (let i = 0; i < 5; i++) b.box(.7, .7, .1, L / 2 - 7 - i * 1.3, 5.6, -5.4, 0x1d2325);
    for (let x = -28; x <= 28; x += 7) b.box(1.4, 2.6, 5, x, 0, -7.6, 0xd2ccbd, { tl: 4 }); }
    for (let x = -39; x <= 39; x += 3) { if (Math.abs(x + 30) < 3) continue; b.box(.5, 1.9, .5, x, .05, -.3, 0x2f6fb4).box(.62, .14, .62, x, 1.95, -.3, 0xf4f2ea); if (x < 39) { for (const y of [.5, 1, 1.5]) b.box(2.6, .1, .1, x + 1.5, y, -.3, 0x4f93d2); b.box(2.6, .3, .3, x + 1.5, .05, -.3, 0xe9e6da); } }
    for (const s of [-1, 1]) b.box(.9, 4.2, .9, -30 + s * 4, .05, -.3, 0xf1efe6).box(1.1, .3, 1.1, -30 + s * 4, 4.2, -.3, 0x2f6fb4); for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * Math.PI, x = -30 - Math.cos(a) * 4, y = 4.5 + Math.sin(a) * 1.6; b.box(1.6, 1.1, .4, x, y - .5, -.3, 0x2f6fb4); }
    bikes(b, 26, -20, 2.6); bikes(b, 14, 12, 2.6); for (const [x, z] of [[-24, -2], [16, -2.2], [31, -2], [-6, -2]]) { if (REAL) { b.cut('tree-street', x, .05, z, .8); continue; } b.box(.4, 4.4, .4, x, .05, z, 0x6d5a45, { tw: .26, tl: .26 }).crown(2, x, 5.4, z, 0x4f8a40, .8).crown(1.4, x + 1.3, 6.2, z + .3, 0x609a4a, .8); } flag(b, -14, .1, -1.4, 7); people(b, [[-30, 1.6, 0], [-29, 2.4, 2], [9, 1.8, 1], [10, 2.1, -1], [-22.5, 1.4, .5]]);
  },
  'Bambu Runcing'(b) { // golden sharpened bamboo in a garden
    b.cyl(7.6, .1, 0, .17, -8.3, 0xc9a58f, 24).cyl(5.6, .06, 0, .26, -8.3, 0x5f9aa3, 24).cyl(4.4, .7, 0, .3, -8.3, 0xcbbfa6, 18).cyl(3.6, .5, 0, 1, -8.3, 0xb9ad95, 18);
    if (!REAL) { [[0, 0, 17], [-1.75, .5, 14.6], [1.75, .5, 15.6], [-.95, -1.55, 13], [.95, -1.55, 13.8]].forEach(([x, z, h], q) => { const r = .95, n = 14, c = 0xd9a23c, P = (i, y) => { const a = i / n * Math.PI * 2; return [x + Math.sin(a) * r, y, -8.3 + z + Math.cos(a) * r]; }, top = i => h + 1.2 + Math.cos(i / n * Math.PI * 2 + q) * 1.5;
      for (let i = 0; i < n; i++) { b.quad(P(i, 1.4), P(i + 1, 1.4), P(i + 1, top(i + 1)), P(i, top(i)), i % 2 ? c : 0xe6b24c); b.tri([x, h + 1.1, -8.3 + z], P(i, top(i)), P(i + 1, top(i + 1)), 0xf3d38a); } for (let y = 4; y < h - 1; y += 3) b.cyl(r + .07, .2, x, y, -8.3 + z, 0xa9782a, n); }); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 6.2; if (REAL) { b.cut('bush', Math.sin(a) * r, .25, -8.3 + Math.cos(a) * r, 1.3); continue; } b.box(.9, .7 + (i % 3) * .15, .9, Math.sin(a) * r, .3, -8.3 + Math.cos(a) * r, i % 3 === 0 ? 0xd9402f : i % 2 ? 0x5c9446 : 0x78ad52, { tw: .6, tl: .6 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5; palm(b, Math.sin(a) * 7.9, .17, -8.3 + Math.cos(a) * 7.9, 4.6 + i % 3 * .9, 2.4, i); }
  },
  'Tunjungan Plaza'(b) { // forecourt only: the mall itself is in mall.js
    b.box(60, .1, 5, 0, .03, -1.5, 0xcfc6b6); hedge(b, 26, -15, .4, .7); hedge(b, 22, 18, .4, .7); for (let i = 0; i < 6; i++) palm(b, -25 + i * 10, 0, -1, 5.5 + (i * 5 % 3), 2.7, i); for (const x of [-20, -5, 10, 25]) lampPost(b, x, .6); people(b, [[-3, .4, 0], [2, .2, 1.4], [3, .6, -1.4], [5, 0, 3]]);
  },
};
// lettering: [text, x, y, z, width, height, colour, background]
export const SIGNS = REAL ? { Monkasel: [['MONUMEN KAPAL SELAM', -30, 6.5, -.04, 7.4, .95, '#ffffff', '#2f6fb4']] } : { 'Hotel Majapahit': [['HOTEL MAJAPAHIT', 15, 8.9, -3, 15, 1.7, '#2e3836', null]], Monkasel: [['MONUMEN KAPAL SELAM', -30, 6.5, -.04, 7.4, .95, '#ffffff', '#2f6fb4']], 'Balai Pemuda': [['BALAI PEMUDA', 4, 3.72, .98, 6.4, .8, '#ffffff', '#7c3b2c']] };
export const landmarkBuilder = l => { const b = new Builder(); if (REAL) b.cuts = []; MAKE[l.name](b); return b; };
export const landmarkGeometry = l => landmarkBuilder(l).geometry(); // for tools/check-landmarks.mjs
