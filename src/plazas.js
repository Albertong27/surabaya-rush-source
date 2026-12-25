import { Builder } from './models.js';
import PLAZA from './plazas.json';
import { pairs, edges, rect, slab, panels, lid } from './mall.js';
import { picPlazaSurabaya, picGrandCity } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// Plaza Surabaya (Jl. Pemuda) and Grand City (corner of Jl. Walikota Mustajab and Jl. Gubeng Pojok):
// real outlines from OpenStreetMap, simplified fronts. Heights are estimates. Posters and shopfronts are made up.
export const PLACES = [{ name: 'Plaza Surabaya', s: 2530, side: 1, x: 735, z: 25 }, { name: 'Grand City', s: 1790, side: -1, x: 930, z: -300 }];
// the ring moved outwards by o metres, corners kept closed
function grow(p, o) {
  const E = edges(p); return p.map((v, i) => { const a = E[(i - 1 + p.length) % p.length], b = E[i], k = Math.max(.5, 1 + a.nx * b.nx + a.nz * b.nz); return [v[0] + (a.nx + b.nx) * o / k, v[1] + (a.nz + b.nz) * o / k]; });
}
// quads between two grown rings along edge i: f(u, v) with u, v in 0..1
const skin = (lo, hi, y0, y1, i) => { const j = (i + 1) % lo.length, m = (a, b, t) => a + (b - a) * t; return (u, v) => { const A = lo[j], B = lo[i], C = hi[j], D = hi[i]; return [m(m(A[0], B[0], u), m(C[0], D[0], u), v), m(y0, y1, v), m(m(A[1], B[1], u), m(C[1], D[1], u), v)]; }; };
const face = (b, f, u0, u1, v0, v1, c) => b.quad(f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1), c);
const both = (b, p, q, r, s, c) => b.quad(p, q, r, s, c).quad(q, p, s, r, c);

function surabaya({ wall, glass, sign, add }) {
  const b = new Builder(), P = pairs(PLAZA.surabaya), E = edges(P), T = 21, signs = [], out = grow(P, 3), up = grow(P, .9), shop = [0x8f2320, 0x2b2d2f, 0x3f5a66, 0xc9b38a, 0x2f4d7e];
  if (REAL) { picPlazaSurabaya(add, E, E.filter(e => e.nz > .7).sort((a, c) => c.l - a.l)[0]); lid(b, P, T - .2, 0x6d6663); return { b, signs, centre: [735, 25], radius: 105 }; }
  E.forEach((e, i) => {
    const bays = Math.max(1, Math.round(e.l / 3.4)), front = e.nz > .35 || e.nx < -.35 && e.z > 0;
    if (!front) { wall.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, T), e.at(0, T), 0xe2e0da, [0, 0, bays, 6]); return; }
    // set-back ground floor behind brown columns
    glass.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, 5.8), e.at(0, 5.8), 0x71878c, [0, 0, bays, 2]); const n = Math.max(1, Math.round(e.l / 7)), W = e.l / n;
    for (let k = 0; k < n; k++) { rect(b, e, k * W + .5, (k + 1) * W - .5, .1, 3.1, .07, shop[(k * 3 + i) % 5]); rect(b, e, k * W + 1, (k + 1) * W - 1, 2.35, 2.85, .11, 0xf1ede2); }
    if (e.l > 5) for (let k = 0; k <= n; k++) { const u = Math.min(e.l - .5, Math.max(.5, k * W)), [x, , z] = e.at(u, 0, 2.3); b.box(1, 5.9, 1, x, 0, z, 0x6f5a4c); b.box(1.25, .5, 1.25, x, 0, z, 0x4f4038).box(1.25, .35, 1.25, x, 5.5, z, 0x8b7666); }
    // silver cladding that leans back, in small diamonds
    const f = skin(out, up, 5.8, 17.6, i), nu = Math.max(1, Math.round(e.l / 1.9)), nv = 6; b.quad(f(0, 0), f(1, 0), e.at(e.l, 5.8), e.at(0, 5.8), 0x5c4a40).quad(e.at(0, 5.8), e.at(e.l, 5.8), f(1, 0), f(0, 0), 0x5c4a40);
    for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = u / nu, c = (u + 1) / nu, d = v / nv, g = (v + 1) / nv, m = f((a + c) / 2, (d + g) / 2), t = [0xc3c8cc, 0xaeb5ba, 0xd6dadd, 0x9da5ab]; b.tri(f(a, d), f(c, d), m, t[0]).tri(f(c, d), f(c, g), m, t[1]).tri(f(c, g), f(a, g), m, t[2]).tri(f(a, g), f(a, d), m, t[3]); }
    // green glazed top floor under a thin roof
    glass.quad(e.at(0, 17.6, .1), e.at(e.l, 17.6, .1), e.at(e.l, T, .1), e.at(0, T, .1), 0x9cc3b4, [0, 0, bays, 1]); slab(b, e, 17.5, .35, .95, 0x9aa3a2); slab(b, e, T, .5, 2, 0x4f7f6b);
    if (e.nx < -.35 && e.z > 20 && e.l > 6) slab(b, e, 5.2, 1, 3.6, 0xf08a24);
  });
  lid(b, P, T + .02, 0xb7b8b2); b.box(26, 4, 20, 720, T, -8, 0xd4d5cf).box(18, 3, 30, 768, T, 38, 0xc6c8c2);
  // curved entrance: glass drum, orange canopy and the name
  const F = E.filter(e => e.nz > .7).sort((a, c) => c.l - a.l)[0], mid = F.l * .3, R = 11, N = 14, pt = (r, k, y) => { const a = Math.PI * k / N; return F.at(mid - Math.cos(a) * r, y, Math.sin(a) * r * .62 + 1.5); };
  for (let k = 0; k < N; k++) {
    glass.quad(pt(R, k, 0), pt(R, k + 1, 0), pt(R, k + 1, 7.4), pt(R, k, 7.4), 0xa9c4c4, [k / 2, 0, k / 2 + .5, 2]); b.quad(pt(R + 1.6, k, 7), pt(R + 1.6, k + 1, 7), pt(R + 1.6, k + 1, 8.7), pt(R + 1.6, k, 8.7), 0xf2a02c);
    glass.quad(pt(R - .6, k, 8.7), pt(R - .6, k + 1, 8.7), pt(R - .6, k + 1, 11.4), pt(R - .6, k, 11.4), 0x86a5a8, [k / 2, 0, k / 2 + .5, 1]); b.quad(pt(R + .8, k, 11.4), pt(R + .8, k + 1, 11.4), pt(R + .8, k + 1, 12), pt(R + .8, k, 12), 0x8d9592);
    for (const [r, y, c] of [[R + 1.6, 8.7, 0xd98a1f], [R + .8, 12, 0xa9b0ad]]) b.tri(pt(r, k, y), pt(r, k + 1, y), F.at(mid, y, 0), c); b.tri(pt(R + 1.6, k + 1, 7), pt(R + 1.6, k, 7), F.at(mid, 7, 0), 0xf6ead2);
  }
  const yaw = Math.atan2(F.nx, F.nz); signs.push(sign('PLAZA SURABAYA', 13, 1.5, F.at(mid, 9.95, R * .62 + 1.9), yaw, '#ffffff', '#6d5a4e', '600 {}px Georgia,serif'), sign('PLAZA SURABAYA', 26, 3, F.at(F.l * .7, 12, 2.6), yaw, '#37424a', null, '700 {}px Georgia,serif'));
  // lawn strip, hedge and globe lamps in front
  for (let u = 6; u < F.l - 4; u += 4) { if (Math.abs(u - mid) < R + 5) continue; const [x, , z] = F.at(u, 0, 8.2), h = { ...F, l: 4, at: (a, y, o) => F.at(u - 2 + a, y, o) }; rect(b, h, 0, 4, -.2, .75, 8.8, 0x4a853c); b.quad(h.at(0, .75, 8.8), h.at(4, .75, 8.8), h.at(4, .75, 7.6), h.at(0, .75, 7.6), 0x5f9b4a); b.quad(h.at(0, -.17, 11), h.at(4, -.17, 11), h.at(4, -.17, 6.4), h.at(0, -.17, 6.4), 0x7fa95c); if (u % 12 < 4) { b.cyl(.09, 3.6, x, 0, z, 0x6b6f70, 6); for (const [d, y] of [[-.55, 3.3], [.55, 3.3], [0, 3.9]]) b.crown(.27, x + d, y, z, 0xf7f3e4); } }
  return { b, signs, centre: [735, 25], radius: 105 };
}

const grand = track => ({ wall, glass, sign, add }) => {
  const b = new Builder(), P = pairs(PLAZA.grand), E = edges(P), T = 21, signs = [], roof = grow(P, 1.7), gold = [0xd9b568, 0xd2ab5b, 0xe0bf77]; let k = 0;
  if (REAL) picGrandCity(add, E, e => e.z > -345 && e.x < 939 && e.z > -330 || (e.x < 939 && e.x > 830 && e.z > -300)); else E.forEach((e, i) => {
    const bays = Math.max(1, Math.round(e.l / 3.4)), curve = e.z > -345 && e.x < 939, hall = e.x > 938 && e.x < 1036 && e.z > -262 && e.z < -170 && e.nz > .3;
    if (hall) { // convention hall: grey panels, blue glass, a gold end
      const g = Math.min(26, e.l * .22); rect(b, e, 0, e.l, -.2, 18, 0, 0x8d9396); panels(b, e, .2, 18, 3.6, 2.2, .06, (x, y) => [0xc4c8ca, 0xb8bdc0, 0xcdd1d2][(x + y * 2) % 3]);
      glass.quad(e.at(g + 6, .2, .5), e.at(e.l - 14, .2, .5), e.at(e.l - 14, 14.5, .5), e.at(g + 6, 14.5, .5), 0x9cc4da, [0, 0, Math.round(e.l * .6 / 3.2), 4]); slab(b, e, 14.4, .8, 2.4, 0xd9dcdc); slab(b, e, 18, .8, 1, 0xe7e9e8);
      rect(b, e, e.l - 13, e.l, .2, 16, .9, 0xb98f45); panels(b, { ...e, l: 13, at: (u, y, o) => e.at(e.l - 13 + u, y, o) }, .2, 16, 2.2, 1.3, .96, (x, y) => gold[(x * 2 + y) % 3]);
      signs.push(sign('GRAND CITY CONVEX', 30, 2.4, e.at(e.l * .5, 16.4, 1.2), Math.atan2(e.nx, e.nz), '#2b4b63', null, '700 {}px system-ui,sans-serif')); return;
    }
    if (!curve) { wall.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, T), e.at(0, T), 0xdcdedb, [0, 0, bays, 6]); return; }
    // curved front: shop glass, gold stone, grey louvres, wide roof band
    glass.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, 4.6), e.at(0, 4.6), 0x8fa9a6, [0, 0, bays, 1]); slab(b, e, 4.5, .55, .9, 0x8b9290); rect(b, e, 0, e.l, 5, 9.2, .05, 0xb48f48); panels(b, e, 5.1, 9.1, 2.4, 1.1, .1, (x, y) => gold[(x * 2 + y + i) % 3]);
    slab(b, e, 9.2, .8, .55, 0x7e8583); rect(b, e, 0, e.l, 10, 17.8, .05, 0xc9cdcb); for (let y = 10.4; y < 17.6; y += .75) rect(b, e, 0, e.l, y, y + .1, .1, 0x9aa19f);
    if (e.l > 12) { const w = 9.4, n = Math.max(1, Math.floor(e.l / 12)); for (let q = 0; q < n; q++, k++) { const c = e.l * (q + .5) / n, h = w / 2, S = [[0xd9482b, 0xf7d9a0, 0x21445c], [0x2f7f79, 0xf4efe2, 0xe6a52e], [0x3d3a6e, 0xe9b7c4, 0xf6f1e4]][k % 3]; rect(b, e, c - h - .3, c + h + .3, 10.6, 17.4, .2, 0xf4f4f0); rect(b, e, c - h, c + h, 10.9, 17.1, .26, S[0]); b.tri(e.at(c - h, 10.9, .3), e.at(c + h * .5, 10.9, .3), e.at(c - h * .4, 16.4, .3), S[1]).tri(e.at(c - h * .2, 10.9, .33), e.at(c + h, 10.9, .33), e.at(c + h * .55, 14.8, .33), S[2]); rect(b, e, c + h * .2, c + h * .8, 15.5, 16.3, .33, S[1]); } }
    const f = skin(P, roof, 17.8, 18.8, i), g = skin(roof, roof, 18.8, T, i); both(b, f(0, 0), f(1, 0), f(1, 1), f(0, 1), 0x8d9492); face(b, g, 0, 1, 0, 1, 0xaab0ad); b.quad(g(0, 1), g(1, 1), e.at(e.l, T, 0), e.at(0, T, 0), 0xc2c7c4);
  });
  lid(b, P, T, 0xc3c5bf); b.box(44, 4.5, 34, 895, T, -350, 0xe6e8e6).box(30, .3, 22, 965, T, -345, 0x5f9f56).cyl(9, 3.5, 893, T, -300, 0xb9c9cf, 18, 8);
  // entrance canopy on columns
  const C = E.filter(e => e.x > 905 && e.x < 939 && e.nz > .5 && e.l > 8).sort((a, c) => c.x - a.x)[0];
  if (!REAL && C) { const L = C.l + 6, q = (u, y, o) => C.at(u - 3, y, o); both(b, q(0, 8.4, .2), q(L, 8.4, .2), q(L, 7, 11), q(0, 7, 11), 0xd8dccf); for (let u = 0; u <= L; u += 2.6) both(b, q(u, 8.7, .2), q(u + .3, 8.7, .2), q(u + .3, 7.3, 11), q(u, 7.3, 11), 0xf2f3ee); for (let u = 1; u < L; u += (L - 2) / 3) { const [x, , z] = q(u, 0, 10); b.cyl(.4, 7, x, 0, z, 0x9aa19b, 10); }
    signs.push(sign('GRAND CITY', 14, 2.2, C.at(C.l / 2, 8.9, 10.6), Math.atan2(C.nx, C.nz), '#ffffff', '#2b4b63', '700 {}px Georgia,serif')); }
  const W = E.filter(e => e.x < 905 && e.z > -320 && e.l > 6).sort((a, c) => c.l - a.l)[0]; if (!REAL && W) signs.push(sign('GRAND CITY', 21, 2.1, W.at(W.l / 2, 19.9, 1.95), Math.atan2(W.nx, W.nz), '#1f3340', null, '700 {}px Georgia,serif'));
  // white fence and flower bed along the road, open at the gate
  // where the raised road parts from the loop, the frontage stays behind that road's own pavement
  const line = q => Math.max(track.hw(q) + track.m.sl[track.idx(q)], track.upper.has(q) ? track.upper.hw - track.upper.c(q) + 2.4 : 0);
  for (let s = 1716; s < 1880; s += 2) { if (s > 1838 && s < 1858) continue; const x = -(line(s) + .5), p = track.pose(s, x), r = track.pose(s + 2, -(line(s + 2) + .5)); if (REAL) both(b, [p.x, -.2, p.z], [r.x, -.2, r.z], [r.x, 1.5, r.z], [p.x, 1.5, p.z], 0xfefdfc); else for (const y of [.35, 1.35]) both(b, [p.x, y, p.z], [r.x, y, r.z], [r.x, y + .1, r.z], [p.x, y + .1, p.z], 0xf3f4f1);
    if (!REAL) for (let j = 0; j < 4; j++) { const X = p.x + (r.x - p.x) * j / 4, Z = p.z + (r.z - p.z) * j / 4; both(b, [X, -.2, Z], [X + (r.x - p.x) * .1, -.2, Z + (r.z - p.z) * .1], [X + (r.x - p.x) * .1, 1.65, Z + (r.z - p.z) * .1], [X, 1.65, Z], 0xffffff); }
    const g = track.pose(s, x - 1.6); if (s % 4 === 0) b.crown(.75, g.x, .15, g.z, s % 12 === 0 ? 0xd9566a : 0x5c9446, .8); }
  // garden behind the fence, then the paved forecourt
  for (let s = 1716; s < 1884; s += 4) { const e = q => -(line(q) + .8), A = track.pose(s, e(s)), B = track.pose(s + 4, e(s + 4)), gate = s > 1836 && s < 1860, far = (q, d) => track.pose(q, e(q) - d), C = far(s + 4, 9), D = far(s, 9), G = far(s + 4, 22), H = far(s, 22), v = (p, y) => [p.x, y, p.z];
    both(b, v(A, -.17), v(B, -.17), v(C, -.17), v(D, -.17), gate ? 0x6a6c6d : s % 8 ? 0x7fae58 : 0x79a853); both(b, v(D, -.18), v(C, -.18), v(G, -.18), v(H, -.18), 0xb3aca0);
    if (!gate && s % 16 === 4) { b.cyl(.2, 3.4, D.x, -.1, D.z, 0x6d5a45, 7, .13).crown(1.6, D.x, 3.9, D.z, 0x4f8a3f, .8); } }
  return { b, signs, centre: [955, -285], radius: 170 };
};
export const buildPlazas = track => [surabaya, grand(track)];
