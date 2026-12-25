import { Builder } from './models.js';
// The vehicles as seen from close by: curved bodies with smooth shading. Far away the simple ones in models.js are used.
// Every vehicle points towards -z with its wheels on y = 0 and keeps the size the driving rules use.
const { sin, cos, PI, abs, hypot, max, min } = Math, TAU = PI * 2;
class Shape extends Builder {
  // skin over a row of rings with equal numbers of points; colour may depend on (ring, point)
  skin(rings, color, { a = true, b = true } = {}) {
    const C = rings.map(r => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length, s[2] + p[2] / r.length], [0, 0, 0])), n = rings[0].length, col = typeof color === 'function' ? color : () => color;
    const face = (p, q, r, c, o) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (hypot(...N) < 1e-7) return; const d = N[0] * (p[0] + q[0] + r[0] - 3 * o[0]) + N[1] * (p[1] + q[1] + r[1] - 3 * o[1]) + N[2] * (p[2] + q[2] + r[2] - 3 * o[2]); d < 0 ? this.tri(p, r, q, c) : this.tri(p, q, r, c); };
    for (let i = 0; i + 1 < rings.length; i++) { const o = C[i].map((v, k) => (v + C[i + 1][k]) / 2); for (let j = 0; j < n; j++) { const k = (j + 1) % n, c = col(i, j); if (c === null) continue; face(rings[i][j], rings[i][k], rings[i + 1][k], c, o); face(rings[i][j], rings[i + 1][k], rings[i + 1][j], c, o); } }
    const L = rings.length - 1; for (const [on, e, o] of [[a, 0, C[min(1, L)]], [b, L, C[max(0, L - 1)]]]) if (on) for (let j = 0; j < n; j++) face(C[e], rings[e][j], rings[e][(j + 1) % n], col(e ? L - 1 : 0, j), o);
    return this;
  }
  // body along z. stations: [z, half width, bottom, top, corner radius, shoulder: width at the top as a share]
  body(st, color, q = 3) {
    return this.skin(st.map(([z, w, y0, y1, r = .12, sh = .94]) => { const p = [], h = y1 - y0; r = min(r, h / 2, w); for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let k = 0; k <= q; k++) { const t = k / q * PI / 2, f = sx * sy > 0 ? t : PI / 2 - t, y = y0 + h / 2 + sy * (h / 2 - r + r * sin(f)), m = sh + (1 - sh) * min(1, max(0, 1.6 * (1 - (y - y0) / h))); p.push([sx * (w - r + r * cos(f)) * m, y, z]); } return p; }), color);
  }
  // upright shape from flat rounded outlines. levels: [y, half width, front z, back z, corner radius]
  stack(lv, color, q = 3) {
    return this.skin(lv.map(([y, w, z0, z1, r = .15]) => { const p = [], c = (z0 + z1) / 2, l = (z1 - z0) / 2; r = min(r, w, l); for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) for (let k = 0; k <= q; k++) { const t = k / q * PI / 2, f = sx * sz > 0 ? t : PI / 2 - t; p.push([sx * (w - r + r * cos(f)), y, c + sz * (l - r + r * sin(f))]); } return p; }), color);
  }
  // box with round edges, optionally narrower at the top
  soft(w, h, l, x, y, z, color, r = .05, { tw = w, tl = l, tz = 0, q = 2 } = {}) {
    r = min(r, w / 2, h / 2, l / 2); const R = []; for (let i = 0; i <= q; i++) R.push([y + r - r * cos(i / q * PI / 2), r * (1 - sin(i / q * PI / 2))]); for (let i = 0; i <= q; i++) R.push([y + h - r + r * sin(i / q * PI / 2), r * (1 - cos(i / q * PI / 2))]);
    const at = this.pos.length; this.stack(R.map(([e, d]) => { const k = (e - y) / h, W = (w + (tw - w) * k) / 2 - d, L = (l + (tl - l) * k) / 2 - d, c = z + tz * k; return [e, max(W, .004), c - max(L, .004), c + max(L, .004), max(r - d * .6, .003)]; }), color, q); if (x) for (let i = at; i < this.pos.length; i += 3) this.pos[i] += x; return this;
  }
  egg(rx, ry, rz, x, y, z, color, n = 12, m = 7) { const R = []; for (let i = 0; i <= m; i++) { const e = -PI / 2 + PI * (.04 + .92 * i / m); R.push(Array.from({ length: n }, (_, j) => [x + cos(j / n * TAU) * cos(e) * rx, y + sin(e) * ry, z + sin(j / n * TAU) * cos(e) * rz])); } return this.skin(R, color); }
  // bent pipe through points; r may be a list
  pipe(pts, r, color, n = 6) {
    return this.skin(pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; let u = abs(d[0]) > .8 ? [0, 1, 0] : [1, 0, 0]; const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = u.map((v, j) => v - d[j] * k); const m = hypot(...u); u = u.map(v => v / m); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], R = Array.isArray(r) ? r[i] : r; return Array.from({ length: n }, (_, j) => { const c = cos(j / n * TAU) * R, s = sin(j / n * TAU) * R; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; }); }), color);
  }
  // tyre with a round shoulder and a rim with spokes
  tyre(r, w, x, y, z, { n = 16, rim = .62, metal = 0xb9bec2, dark = 0x3a3f43, tread = 0x1b1c1e } = {}) {
    const ring = (q, e) => Array.from({ length: n }, (_, j) => [x + e, y + cos(j / n * TAU) * q, z + sin(j / n * TAU) * q]), h = w / 2, s = abs(x) < .3 ? [-1, 1] : [Math.sign(x)];
    this.skin([ring(r * rim, -h * .8), ring(r * .9, -h), ring(r, -h * .55), ring(r, h * .55), ring(r * .9, h), ring(r * rim, h * .8)], tread, { a: false, b: false });
    for (const d of s) { const o = ring(r * rim, d * h * .8), i = ring(r * rim * .3, d * h * .62), c = [x + d * h * .7, y, z]; for (let j = 0; j < n; j++) { const k = (j + 1) % n, f = (p, q, t, c) => d > 0 ? this.tri(p, q, t, c) : this.tri(p, t, q, c); const m = j % 3 ? dark : metal; f(o[j], o[k], i[k], m); f(o[j], i[k], i[j], m); f(c, i[j], i[k], metal); } } return this;
  }
  // thin wheel with wire spokes
  wire(r, x, y, z, { n = 18, mud = 0 } = {}) { const P = Array.from({ length: n + 1 }, (_, j) => [x, y + cos(j / n * TAU) * r * .955, z + sin(j / n * TAU) * r * .955]); this.pipe(P, r * .055, 0x1d1f21, 5); this.pipe(P.map(p => [p[0], y + (p[1] - y) * .92, z + (p[2] - z) * .92]), r * .022, 0xc8ccd0, 4); for (let j = 0; j < 8; j++) this.pipe([[x, y, z], [x, y + cos(j / 8 * TAU) * r * .9, z + sin(j / 8 * TAU) * r * .9]], .006, 0xb4b9bd, 3); this.pipe([[x - .05, y, z], [x + .05, y, z]], .035, 0x8d9397, 6); if (mud) this.pipe(P.slice(0, 7).map(p => [p[0], y + (p[1] - y) * 1.16, z + (p[2] - z) * 1.16 * mud]), .022, 0x2b2e31, 5); return this; }
  // soft-cornered dark patch under the vehicle
  shade(w, l) { const q = 4, P = [], r = min(w, l) * .32; for (const [sx, sz] of [[1, -1], [-1, -1], [-1, 1], [1, 1]]) for (let k = 0; k <= q; k++) { const t = k / q * PI / 2, f = sx * sz < 0 ? t : PI / 2 - t; P.push([sx * (w / 2 - r + r * cos(f)), .035, sz * (l / 2 - r + r * sin(f))]); } P.forEach((p, i) => { const b = P[(i + 1) % P.length], o = [0, .035, 0]; (b[0] * p[2] - p[0] * b[2]) < 0 ? this.tri(o, b, p, 0x34373a) : this.tri(o, p, b, 0x34373a); }); return this; }
  // round shading: corners that nearly line up share one normal, real edges stay sharp
  smooth(limit = .62) {
    const M = new Map(), P = this.pos, N = this.nor, n = P.length / 3, key = i => Math.round(P[i * 3] * 800) + ',' + Math.round(P[i * 3 + 1] * 800) + ',' + Math.round(P[i * 3 + 2] * 800), out = new Array(P.length);
    for (let i = 0; i < n; i++) { const k = key(i), l = M.get(k); l ? l.push(i) : M.set(k, [i]); }
    for (const l of M.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > limit) { x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; } const m = hypot(x, y, z) || 1; out[i * 3] = x / m; out[i * 3 + 1] = y / m; out[i * 3 + 2] = z / m; }
    this.nor = out; return this;
  }
}
const pick = (a, t) => a[Math.floor(t * a.length) % a.length], SKIN = 0x9a6a48, GLASS = 0x26343f, DARK = 0x202326;
const PAINT = [0xf2f2ee, 0x2a2d31, 0xaeb4b8, 0xa8322b, 0x24476e, 0x7d6a55];
// someone sitting: hands on the bars, feet on the pegs or pedals
function rider(b, { seat, z, lean, shirt, pants, head, hat = false, hands, feet, wide = 0 }) {
  const hip = [0, seat + .06, z], sh = [0, seat + .5, z - lean], hy = seat + .8, hz = z - lean - .05;
  b.skin([[.15, .12, 0], [.17, .13, .12], [.16, .115, .28], [.2, .125, .44], [.17, .1, .53], [.07, .06, .58]].map(([rx, rz, h]) => { const k = h / .5; return Array.from({ length: 12 }, (_, j) => [cos(j / 12 * TAU) * rx, hip[1] - .05 + h, hip[2] + (sh[2] - hip[2]) * k + sin(j / 12 * TAU) * rz]); }), shirt);
  b.pipe([[0, seat + .54, hz + .03], [0, seat + .68, hz]], .055, SKIN, 7);
  if (hat) { b.egg(.105, .13, .115, 0, hy, hz, SKIN); b.skin([[.34, 0], [.2, .1], [.05, .17]].map(([r, h]) => Array.from({ length: 14 }, (_, j) => [cos(j / 14 * TAU) * r, hy + .06 + h, hz + sin(j / 14 * TAU) * r])), 0xd9b876); }
  else { b.egg(.145, .15, .165, 0, hy + .02, hz, head, 14, 8); b.egg(.122, .06, .075, 0, hy + .03, hz - .098, 0x1c2227, 14, 8); }
  for (const s of [-1, 1]) {
    const S = [s * .185, seat + .46, sh[2]], H = [s * hands[0], hands[1], hands[2]], E = [(S[0] + H[0]) / 2 + s * .07, (S[1] + H[1]) / 2 - .09, (S[2] + H[2]) / 2 + .04]; b.pipe([S, E, [E[0] * .4 + H[0] * .6, E[1] * .4 + H[1] * .6, E[2] * .4 + H[2] * .6]], [.066, .055, .046], shirt, 7).pipe([[E[0] * .45 + H[0] * .55, E[1] * .45 + H[1] * .55, E[2] * .45 + H[2] * .55], H], [.038, .034], SKIN, 6).egg(.045, .045, .05, ...H, SKIN, 7, 4);
    const F = [s * feet[0], feet[1] + (s > 0 ? wide : 0), feet[2]], K = [s * (feet[0] + .03), max(seat - .02, F[1] + .3), min(F[2] - .02, z - .3)]; b.pipe([[s * .09, seat + .02, z], K, [F[0], F[1] + .08, F[2]]], [.09, .075, .05], pants, 8).egg(.05, .045, .125, F[0], F[1] + .03, F[2] - .05, 0x24211f, 8, 4);
  }
}
function scooter(b, c, z = .3, small = false) { // body of an underbone motorbike
  const n = small ? 10 : 16, o = { n, rim: .66 }; b.tyre(.29, .1, 0, .29, -.68, o).tyre(.29, .12, 0, .29, .67, o);
  b.body([[-.1, .06, .42, .6, .05], [.12, .13, .4, .7, .08], [.45, .15, .44, .74, .09], [.8, .11, .56, .76, .07], [.97, .05, .64, .74, .04]], c, 2); // tail
  b.soft(.27, .1, .78, 0, .72, .36, 0x17191b, .045, { tw: .22, tz: .02 }); // seat
  b.skin([[.36, .17, -.56, .3], [.55, .2, -.55, .34], [.78, .17, -.5, .36], [.95, .1, -.44, .3]].map(([y, w, zz, d]) => Array.from({ length: 10 }, (_, j) => { const a = j / 9 * PI; return [cos(a) * w, y, zz + .16 - sin(a) * .16]; })), c, { a: false, b: false }); // leg shield
  b.soft(.24, .1, .5, 0, .3, -.1, 0x2a2d30, .04).pipe([[0, .29, .67], [0, .33, .3], [0, .36, -.05]], .05, 0x34383b, 6);
  for (const s of [-1, 1]) b.pipe([[s * .075, .29, -.68], [s * .07, .62, -.56]], .024, 0x8b9094, 6).pipe([[s * .1, .3, .64], [s * .12, .62, .46]], .026, 0x6d7276, 6).pipe([[s * .17, .99, -.44], [s * .34, 1.01, -.36]], .022, DARK, 6);
  b.pipe(Array.from({ length: 6 }, (_, j) => { const a = -.9 + j / 5 * 1.9; return [0, .29 + cos(a) * .35, -.68 + sin(a) * .35]; }), .055, c, 6); // front mudguard
  b.egg(.14, .11, .12, 0, .96, -.47, c, 10, 6).egg(.085, .065, .05, 0, .955, -.57, 0xfff4cf, 9, 5).egg(.085, .045, .035, 0, .68, .965, 0xff3b28, 8, 4).soft(.2, .14, .015, 0, .43, .92, 0xf1f1ee, .005, { q: 1 });
  b.pipe([[.13, .3, .1], [.16, .32, .45], [.17, .38, .85]], [.03, .045, .05], 0x9a9fa3, 7); if (!small) for (const s of [-1, 1]) b.pipe([[s * .24, 1.02, -.4], [s * .3, 1.17, -.42]], .009, DARK, 4).egg(.062, .045, .014, s * .32, 1.2, -.42, DARK, 8, 4);
}
// cabin with pillars at the corners: levels as in stack(), roof colour on top
function cabin(b, lv, paint, glass = GLASS, posts = []) {
  const q = 3, n = 16; b.stack(lv, (i, j) => i > lv.length - 4 ? paint : j % 4 === 3 ? glass : paint, q);
  for (let i = 0; i < lv.length - 3; i++) for (const [[y0, w0], [y1, w1]] of [[lv[i], lv[i + 1]]]) for (const z of posts) for (const s of [-1, 1]) b.quad(...(s > 0 ? [[w0 + .006, y0, z + .05], [w0 + .006, y0, z - .05], [w1 + .006, y1, z - .05], [w1 + .006, y1, z + .05]] : [[-w0 - .006, y0, z - .05], [-w0 - .006, y0, z + .05], [-w1 - .006, y1, z + .05], [-w1 - .006, y1, z - .05]]), paint); return b;
}
// wheels at xs with a dark arch on the body side, which is `side` metres from the middle
function wheels(b, xs, zs, r, w, arch, side) { for (const d of [-1, 1]) for (const z of zs) { const n = 16, e = d * (side + .008), P = (j, q) => { const a = j / n * TAU; return [e, max(.19, r + cos(a) * q), z + sin(a) * q]; }; for (let j = 0; j < n; j++) { const A = P(j, r + arch), B = P(j + 1, r + arch), C = P(j + 1, r * .5), D = P(j, r * .5); d > 0 ? b.quad(A, D, C, B, 0x141516) : b.quad(A, B, C, D, 0x141516); } b.tyre(r, w, d * xs, r, z); } }
const line = (b, s, x, y, z0, z1, h, c) => b.quad(...(s > 0 ? [[x, y, z1], [x, y, z0], [x, y + h, z0], [x, y + h, z1]] : [[-x, y, z0], [-x, y, z1], [-x, y + h, z1], [-x, y + h, z0]]), c);
export const DETAIL = {
  bicycle(t, player) {
    const b = new Shape().shade(.6, 1.7), f = player ? 0xffc928 : 0x3a7bbf; b.wire(.34, 0, .34, -.54).wire(.34, 0, .34, .54, { mud: 1 });
    const BB = [0, .32, .08], ST = [0, .8, .22], HD = [0, .82, -.36]; b.pipe([BB, ST], .022, f).pipe([BB, [0, .66, -.38]], .026, f).pipe([[0, .72, .2], HD], .024, f).pipe([ST, [0, .92, .25]], .015, 0xb4b9bd).pipe([HD, [0, .97, -.4]], .018, 0xb4b9bd).pipe([HD, [0, .6, -.45]], .026, f);
    for (const s of [-1, 1]) b.pipe([[s * .02, .78, .21], [s * .05, .34, .54]], .012, f, 5).pipe([[s * .03, .32, .1], [s * .05, .34, .54]], .012, f, 5).pipe([[s * .04, .62, -.44], [s * .05, .34, -.54]], .014, f, 5).pipe([[0, .97, -.4], [s * .18, 1, -.42], [s * .27, .98, -.32]], .015, DARK, 6);
    b.pipe([[-.05, .32, .08], [.05, .32, .08]], .09, 0x6d7276, 10).skin([[.1, .3], [.06, .16], [.02, .05]].map(([w], i) => Array.from({ length: 8 }, (_, j) => [cos(j / 8 * TAU) * w, .93 + (i === 1 ? .025 : 0), .2 + i * -.07 + sin(j / 8 * TAU) * .09])), DARK).egg(.09, .035, .14, 0, .945, .24, DARK, 10, 5).egg(.035, .035, .02, 0, .72, .27, 0xe0301e, 7, 4);
    rider(b, { seat: .95, z: .22, lean: .27, shirt: 0xe8503a, pants: 0x2d3a52, head: 0xf5f3ea, hands: [.25, 1.02, -.36], feet: [.12, .2, .02], wide: .22 }); return b.smooth();
  },
  motorbike(t, player) {
    const b = new Shape().shade(.8, 2), c = player ? 0xd9372b : pick([0x1f2326, 0xb52a24, 0xe9e9e4, 0x23508a, 0x3a3f44, 0x8a1f2b], t), ojek = !player && t * 7 % 1 < .4, shirt = player ? 0x1f5fa8 : ojek ? 0x1fa24a : pick([0x59616a, 0xc9b28a, 0x7a3b52, 0x2e5a68, 0xb9bcbd], t * 3 % 1);
    scooter(b, c); rider(b, { seat: .8, z: .28, lean: .08, shirt, pants: 0x30343b, head: player ? 0xffc928 : ojek ? 0x1b8a3e : pick([0x25282b, 0xe8e8e4, 0xa62f2a], t * 5 % 1), hands: [.31, 1.03, -.34], feet: [.17, .34, -.18] });
    if (!player && t * 13 % 1 < .3) { const s = pick([0xb87a94, 0x7c93a8, 0xd9c7a2], t * 11 % 1); b.skin([[.16, .12, 0], [.18, .13, .15], [.2, .12, .42], [.08, .07, .56]].map(([x, z, h]) => Array.from({ length: 10 }, (_, j) => [cos(j / 10 * TAU) * x, .8 + h, .66 + sin(j / 10 * TAU) * z])), s).egg(.14, .15, .155, 0, 1.52, .63, 0xe6e6e2); for (const d of [-1, 1]) b.pipe([[d * .1, .82, .62], [d * .2, .8, .3], [d * .19, .42, .42]], [.085, .07, .045], 0x3c4048, 7).pipe([[d * .19, 1.24, .62], [d * .24, 1.05, .48], [d * .16, 1.02, .3]], [.06, .05, .042], s, 7).egg(.045, .045, .05, d * .16, 1.02, .28, SKIN, 7, 4); }
    else if (ojek && t * 17 % 1 < .6) b.soft(.48, .44, .42, 0, .8, .76, 0x1fa24a, .06).soft(.485, .06, .425, 0, 1.0, .76, 0xf1f4ee, .02, { q: 1 });
    return b.smooth();
  },
  parked(t) { const b = new Shape(); scooter(b, pick([0x1f2326, 0xb52a24, 0xe9e9e4, 0x23508a, 0x3a3f44, 0x8a1f2b], t), .3, true); return b.smooth(); },
  car(t, player) {
    const b = new Shape().shade(1.95, 4.45), c = player ? 0xffc928 : pick(PAINT, t), mpv = !player && t * 7 % 1 < .6, trim = 0x2b2f33;
    if (mpv) {
      b.body([[-2.13, .6, .36, .62, .1], [-2.05, .76, .28, .74, .16], [-1.8, .85, .24, .86, .18], [-1.25, .88, .23, .97, .18], [-.7, .89, .23, 1.02, .14], [.6, .89, .23, 1.04, .14], [1.7, .88, .24, 1.04, .14], [2.02, .84, .28, 1.02, .14], [2.12, .74, .36, .94, .1]], c);
      cabin(b, [[.99, .83, -1.12, 2.04, .2], [1.2, .79, -.82, 2.0, .2], [1.5, .7, -.42, 1.9, .2], [1.6, .63, -.26, 1.8, .22], [1.65, .45, .05, 1.6, .25]], c, GLASS, [-.05, .92]);
      for (const s of [-1, 1]) b.pipe([[s * .6, 1.67, .05], [s * .6, 1.69, .8], [s * .6, 1.66, 1.5]], .018, 0x9aa0a4, 5);
    } else {
      b.body([[-2.13, .58, .36, .58, .1], [-2.05, .76, .27, .68, .15], [-1.8, .85, .22, .77, .18], [-1.2, .88, .21, .86, .16], [-.6, .89, .21, .92, .14], [.8, .89, .21, .95, .14], [1.6, .88, .23, .96, .16], [2.02, .82, .28, .92, .15], [2.12, .7, .36, .84, .1]], c);
      cabin(b, [[.88, .81, -1.0, 1.95, .2], [1.08, .77, -.62, 1.84, .22], [1.34, .68, -.2, 1.56, .22], [1.43, .61, -.04, 1.42, .24], [1.47, .42, .22, 1.2, .25]], c, GLASS, [.32]);
    }
    wheels(b, .85, [-1.33, 1.3], .32, .17, .055, .89); const y = mpv ? .06 : 0;
    b.body([[-2.16, .5, .33, .47, .05], [-2.1, .74, .3, .49, .06]], trim, 2).body([[2.1, .72, .3, .46, .06], [2.16, .56, .33, .43, .05]], trim, 2).soft(.62, .09, .04, 0, .54 + y, -2.11, 0x1a1c1e, .02).soft(.44, .13, .02, 0, .6 + y, 2.12, 0xf1f1ee, .008, { q: 1 }).soft(.4, .1, .02, 0, .38, -2.165, 0xf1f1ee, .008, { q: 1 });
    for (const s of [-1, 1]) { b.egg(.19, .085, .1, s * .62, .58 + y, -2.02, 0xfff4cf, 12, 6).egg(.14, mpv ? .17 : .1, .07, s * .66, .76 + y, 2.04, 0xe52d1f, 10, 6).egg(.09, .07, .09, s * .95, mpv ? 1.08 : .98, mpv ? -.72 : -.52, c, 10, 5); for (const [z, e] of [[-.38, .4], [.52, 1.28]]) line(b, s, .9, .7 + y, e - .28, e - .1, .035, 0xc4c8cb); line(b, s, .893, .27, -.95, .92, .07, trim); }
    return b.smooth();
  },
  angkot(t) {
    const b = new Shape().shade(1.8, 4), c = pick([0x2f8f5b, 0xe2b32b, 0x3a78b5, 0xc7502f], t);
    b.body([[-1.94, .62, .36, .72, .12], [-1.88, .76, .28, .88, .16], [-1.7, .82, .25, 1.0, .16], [-1.2, .84, .24, 1.04, .12], [1.6, .84, .24, 1.04, .12], [1.86, .81, .28, 1.02, .14], [1.94, .72, .34, .96, .1]], c);
    cabin(b, [[.98, .8, -1.74, 1.88, .16], [1.25, .78, -1.5, 1.86, .16], [1.58, .73, -1.14, 1.8, .18], [1.7, .67, -.98, 1.72, .2], [1.75, .5, -.7, 1.5, .22]], c, 0x25323b, [-.72, .12, .98]);
    for (const s of [-1, 1]) { line(b, s, .845, .66, -1.5, 1.7, .12, 0xf4f1e6); b.egg(.13, .11, .06, s * .55, .66, -1.92, 0xfff4cf, 12, 6).soft(.15, .3, .05, s * .66, .62, 1.925, 0xe52d1f, .02).egg(.04, .1, .07, s * .92, 1.18, -1.42, DARK, 8, 5); }
    wheels(b, .8, [-1.28, 1.18], .29, .16, .05, .84); b.soft(1.5, .13, .1, 0, .29, -1.93, 0x2b2f33, .04).soft(1.5, .13, .1, 0, .29, 1.93, 0x2b2f33, .04).soft(.7, .2, .16, 0, 1.76, -.62, 0xf4f1e6, .05).soft(.44, .13, .02, 0, .5, 1.965, 0x22262a, .008, { q: 1 }).soft(.8, .1, .03, 0, .5, -1.95, 0x1a1c1e, .02); return b.smooth();
  },
  bus(t, player) {
    const L = player ? 10 : 11, H = L / 2, b = new Shape().shade(2.6, L + .1), c = player || t < .5 ? 0xc92a27 : pick([0x2c62a3, 0xe9e7df, 0x2f8a6b], t * 5 % 1), band = 0xf6f3ea, g = 0x1f2b34;
    b.body([[-H, 1.02, .42, 1.3, .12], [-H + .08, 1.17, .34, 1.36, .14], [-H + .35, 1.24, .32, 1.38, .12], [H - .3, 1.24, .32, 1.38, .12], [H - .06, 1.19, .36, 1.36, .14], [H, 1.08, .44, 1.32, .12]], c, 3);
    b.stack([[1.36, 1.225, -H + .05, H - .04, .24], [1.5, 1.225, -H + .06, H - .04, .24], [2.4, 1.19, -H + .16, H - .08, .26], [2.5, 1.18, -H + .18, H - .09, .26], [2.76, 1.14, -H + .24, H - .14, .3], [2.92, 1.0, -H + .42, H - .3, .34], [2.97, .7, -H + .8, H - .7, .4]], (i, j) => i === 0 ? band : i === 1 ? g : c, 3);
    for (const s of [-1, 1]) { for (let z = -H + 1.9; z < H - .4; z += 1.45) b.quad(...(s > 0 ? [[1.232, 1.5, z + .06], [1.232, 1.5, z - .06], [1.197, 2.4, z - .06], [1.197, 2.4, z + .06]] : [[-1.232, 1.5, z - .06], [-1.232, 1.5, z + .06], [-1.197, 2.4, z + .06], [-1.197, 2.4, z - .06]]), c); line(b, s, 1.243, .78, -H + 1, H - .8, .07, band); b.soft(.36, .2, .1, s * .82, .62, -H + .01, 0xfff4cf, .04).soft(.18, .52, .08, s * .96, .7, H + .005, 0xe52d1f, .03).pipe([[s * 1.1, 2.55, -H + .2], [s * 1.3, 2.45, -H - .12], [s * 1.32, 2.2, -H - .14]], .03, DARK, 5).soft(.12, .44, .2, s * 1.33, 1.72, -H - .13, DARK, .05); }
    line(b, -1, 1.24, .5, -H + .55, -H + 1.5, .86, 0x2a3842); // front door
    wheels(b, 1.195, [-L * .29, L * .27], .48, .22, .08, 1.24); b.soft(1.55, .32, .1, 0, 2.44, -H + .16, 0x111417, .04).soft(1.15, .15, .02, 0, 2.53, -H + .1, 0xffb52e, .01, { q: 1 }).soft(1.3, .26, .06, 0, 2.46, H - .08, 0x111417, .03).soft(.8, .13, .02, 0, 2.52, H - .04, 0xffb52e, .01, { q: 1 }).soft(2.1, .2, .14, 0, .33, -H + .04, 0x2b2f33, .06).soft(2.1, .2, .14, 0, .33, H - .04, 0x2b2f33, .06).soft(1.3, .42, .04, 0, .72, H + .015, 0x33383c, .015).soft(1.45, .3, 3, 0, 2.94, L * .1, 0xdfddd5, .12);
    b.pipe([[0, 1.5, -H + .04], [0, 2.42, -H + .15]], .025, DARK, 4); return b.smooth();
  },
  becak(t) {
    const b = new Shape().shade(1.2, 2.5), c = pick([0xd8432f, 0x2d72a8, 0x2f9a62], t), k = pick([0xf0c23b, 0xe9e4d4, 0xe0703a], t * 3 % 1), K = 0x2a2d30;
    for (const x of [-.53, .53]) b.wire(.35, x, .36, -.72); b.wire(.35, 0, .36, .92, { mud: 1 }); b.pipe([[-.53, .36, -.72], [.53, .36, -.72]], .025, K, 6);
    b.body([[-1.12, .34, .46, .62, .07], [-1.0, .43, .42, .72, .1], [-.5, .45, .42, .78, .12], [-.16, .45, .44, .8, .12]], c).soft(.9, .66, .13, 0, .76, -.14, c, .06, { tz: .06 }).soft(.76, .12, .5, 0, .78, -.46, 0x7a2f2a, .05).soft(.74, .42, .09, 0, .92, -.24, 0x7a2f2a, .04);
    const R = []; for (let i = 0; i <= 6; i++) { const a = i / 6, z = -1.04 + a * 1.0, y = 1.62 + sin(a * PI) * .16 - (a < .2 ? (.2 - a) * .5 : 0); R.push(Array.from({ length: 9 }, (_, j) => { const e = j / 8 * 2 - 1; return [e * .5, y - e * e * .1, z]; })); } for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { b.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], k); b.quad(R[i][j + 1].map((v, q) => v - (q === 1 ? .02 : 0)), R[i + 1][j + 1].map((v, q) => v - (q === 1 ? .02 : 0)), R[i + 1][j].map((v, q) => v - (q === 1 ? .02 : 0)), R[i][j].map((v, q) => v - (q === 1 ? .02 : 0)), 0x5a5148); }
    for (const s of [-1, 1]) b.pipe([[s * .43, .78, -.12], [s * .46, 1.2, -.1], [s * .47, 1.6, -.12]], .02, K, 5).pipe([[s * .43, .7, -.98], [s * .47, 1.52, -.98]], .018, K, 5).pipe([[s * .45, .8, -.95], [s * .47, .98, -.7], [s * .47, 1.0, -.2]], .035, k, 6).pipe([[s * .3, .5, -.2], [s * .04, .42, .4], [s * .05, .36, .92]], .02, K, 5);
    b.pipe([[0, .55, -.1], [0, .62, .3], [0, .9, .66]], .025, K, 6).pipe([[0, .36, .45], [0, .92, .68]], .022, K, 6).pipe([[-.05, .36, .45], [.05, .36, .45]], .09, 0x6d7276, 10).egg(.1, .04, .15, 0, .95, .68, K, 10, 5).pipe([[-.36, 1.13, .08], [.36, 1.13, .08]], .022, K, 6);
    rider(b, { seat: .97, z: .64, lean: .14, shirt: pick([0xefe9da, 0x4c6b8a, 0x8a4a3b], t * 5 % 1), pants: 0x3c3a36, head: SKIN, hat: true, hands: [.27, 1.16, .1], feet: [.13, .26, .4], wide: .2 }); return b.smooth();
  },
};
DETAIL.moto = DETAIL.motorbike;
