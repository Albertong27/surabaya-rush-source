import * as THREE from 'three';
import ART from './real-art.json';
import { Builder } from './models.js';
import { photo, glow, rowWalls, addRows, stand } from './real.js';
// Landmarks in the realistic look: each picture is wrapped round the building's real outline. Places in a picture are given on
// the 900 wide grid of tools/art-make.py. Only in the sample build, like real.js.
const M = ART.marks, uv = (n, x, y) => { const { r, c } = M[n]; return [r[0] + r[2] * (x - c[0]) / (c[2] - c[0]), r[1] + r[3] * (c[3] - y) / (c[3] - c[1])]; };
class Pics { // collects quads, then hands over one mesh for each sheet and one for its lights
  p = [new Builder(), new Builder()]; g = [new Builder(), new Builder()];
  quad(n, A, B, C, D, x0, x1, y0, y1) { const u = [...uv(n, x0, y0), ...uv(n, x1, y1)]; for (const b of [this.p[M[n].s], this.g[M[n].s]]) b.quad(A, B, C, D, 0xffffff, u); }
  tri(n, P, T) { const u = T.flatMap(t => uv(n, ...t)); this.p[M[n].s].tri(...P, 0xffffff, u); }
  // a picture along walls that follow each other. segs: parts of the picture from left to right; y0 to y1 of the picture is h metres high
  wrap(n, walls, segs, y0, y1, h, o = 0) {
    const L = walls.reduce((a, e) => a + e.l, 0), W = segs.reduce((a, s) => a + s[1] - s[0], 0), top = M[n].c[1], H = h * (y0 - top) / (y0 - y1) - .2; let w = 0, u = 0, k = 0, d = 0;
    while (w < walls.length && k < segs.length) { const e = walls[w], s = segs[k], sl = (s[1] - s[0]) / W * L, step = Math.min(e.l - u, sl - d), x = t => s[0] + (s[1] - s[0]) * t / sl; if (step > .01) this.quad(n, e.at(u, -.2, o), e.at(u + step, -.2, o), e.at(u + step, H, o), e.at(u, H, o), x(d), x(d + step), y0, top); u += step; d += step; if (e.l - u < .011) { w++; u = 0; } if (sl - d < .011) { k++; d = 0; } }
  }
  done(add) { for (const s of [0, 1]) { add(this.p[s], photo('marks-' + s, { color: 0xcdb8ae }), true); add(this.g[s], glow(`marks-${s}-lit`), true); } }
}
// parts repeated until they are about l metres long at k grid units a metre; a short wall gets only the first bit
function fill(l, k, segs) { const W = segs.reduce((a, s) => a + s[1] - s[0], 0), n = Math.round(l * k / W); if (n > 1) return Array(n).fill(segs).flat(); if (l * k > W * .75) return segs; const r = []; let left = Math.max(12, l * k); for (const [a, b] of segs) { r.push([a, Math.min(b, a + left)]); left -= b - a; if (left <= 0) break; } return r; }
const len = c => c.reduce((a, e) => a + e.l, 0);
// walls that pass the test, joined into rows that run from left to right as seen from the street
function runs(E, test) { const n = E.length, on = E.map(test), out = []; for (let i = n - 1; i >= 0; i--) { if (!on[i] || (on[(i + 1) % n] && !on.every(Boolean))) continue; const c = []; for (let k = i; on[(k + n) % n] && c.length < n; k--) c.push(E[(k + n) % n]); out.push(c); if (on.every(Boolean)) break; } return out; }

// old town
export function picCerutu(add, E) {
  const g = new Pics(), K = 19.8, all = [[88, 286], [286, 484], [484, 677], [677, 724]]; E.forEach((e, i) => g.wrap('cerutu', [e], i === 5 ? all : i === 0 ? all.slice(1) : fill(e.l, K, [[88, 286]]), 598, 358, 12)); g.done(add);
  stand('marks-0', -535.6, -.2, -3094.4, 5, 26.3, [...uv('cerutu', 725, 598), ...uv('cerutu', 825, 77)], 2.4);
}
export function picSinga(add, E) { const g = new Pics(); E.forEach((e, i) => g.wrap('singa', [e], i === 1 ? [[224, 839]] : fill(e.l, 30, [[683, 839]]), 597, 265, 11)); g.done(add); }
export function picJavasche(add, E) { const g = new Pics(), w = [170, 305], full = [[50, 170], w, w, [305, 595], [595, 730], [595, 730], [730, 851]]; g.wrap('javasche', [E[4], E[3]], full, 597, 268, 11); g.wrap('javasche', [E[1]], full, 597, 268, 11); for (const i of [0, 2]) g.wrap('javasche', [E[i]], fill(E[i].l, 30, [w]), 597, 268, 11); g.done(add); }
export function picJmp(add, E) { const g = new Pics(); for (const e of E) g.wrap('jmp', [e], fill(e.l, 19.5, [0, 1, 2, 3, 4].map(k => [139 + k * 124, 263 + k * 124])), 598, 110, 26); g.done(add); }
export function picOffice(add, P, T, kind) { const c = {}; let q = 7; rowWalls(c, P, T, () => (q = q * 16807 % 2147483647) / 2147483647, () => true, kind); addRows(c, add); }
// north
export function picSiola(add, E) { const g = new Pics(), K = 27.8; g.wrap('siola', [E[3], E[2], E[1]], [[300, 600]], 598, 140, 16.5); for (const i of [0, 4, 5, 6]) g.wrap('siola', [E[i]], fill(E[i].l, K, [[37, 362], [538, 864]]), 598, 140, 16.5); g.done(add); }
export function picBg(add, E, T) { const g = new Pics(), K = 17.8; for (const c of runs(E, e => e.l < 16)) g.wrap('bg-junction', c, fill(len(c), K, [[74, 168]]), 598, 118, T); for (const e of E) if (e.l >= 16) g.wrap('bg-junction', [e], fill(e.l, K, [[187, 831]]), 598, 118, T); g.done(add); }
export function picGate(add, E, skip) { // the white wall round the park, with its gate
  const g = new Pics(); for (const e of E) { const N = Math.max(1, Math.round(e.l / 5)); for (let k = 0; k < N; k++) { const u = k * e.l / N, w = e.l / N, [x, , z] = e.at(u + w / 2, 0, -1); if (!skip(x, z)) g.quad('museum', e.at(u, -.2, -1), e.at(u + w, -.2, -1), e.at(u + w, 1.6, -1), e.at(u, 1.6, -1), 32, 163, 598, 488); } }
  g.quad('museum', [-416.6, -.2, -1936.4], [-400, -.2, -1934], [-400, 9, -1934], [-416.6, 9, -1936.4], 268, 631, 598, 313); g.done(add);
}
// malls
export function picTunjunganPlaza(add, E, isFront, towers) {
  const g = new Pics(), K = 12.3; for (const c of runs(E, isFront)) g.wrap('tunjungan-plaza', c, fill(len(c), K, [[38, 243], [243, 398], [398, 703]]), 590, 250, 28); for (const c of runs(E, e => !isFront(e))) g.wrap('tunjungan-plaza', c, fill(len(c), K, [[703, 802]]), 590, 250, 28); g.done(add);
  towers.forEach((t, i) => picOffice(add, t.p, t.h, { hotel: 'hotel-1', teal: 'office-2', ribs: 'tower-2', flat: 'office-1' }[t.style] || ['tower-2', 'office-2'][i % 2]));
}
export function picPlazaSurabaya(add, E, F) { const g = new Pics(), K = 13.2, L = [32, 305], R = [595, 868]; for (const e of E) { const n = Math.max(2, Math.round((e.l - 22) / 20.6)), a = n >> 1; g.wrap('plaza-surabaya', [e], e === F ? [...Array(a).fill(L), [305, 595], ...Array(n - a).fill(R)] : fill(e.l, K, [L, R]), 597, 320, 21); } g.done(add); }
export function picGrandCity(add, E, curve) { const g = new Pics(), A = [44, 655], B = [44, 330]; for (const c of runs(E, curve)) g.wrap('grand-city', c, [B, A, B, A, [655, 830], B], 596, 195, 21); for (const e of E) if (!curve(e)) g.wrap('grand-city', [e], fill(e.l, 19, [B]), 596, 195, 21); g.done(add); }
export function picGubeng(add, F, L, m, D, W) { // F(u, y, e): u along the hall from left to right, e towards the street
  const g = new Pics(), at = (a, b, e) => ({ l: b - a, at: (u, y) => F(a + u, y, e) }); for (const [a, b] of [[0, m - D], [m + D, L]]) g.wrap('gubeng', [at(a, b, W + .04)], fill(b - a, 22.5, [[33, 285]]), 595, 459, 6.2); g.wrap('gubeng', [at(m - D, m + D, W + .74)], [[308, 592]], 595, 278, 14.1); g.done(add);
}
// landmarks beside the loop, in their own frame: x along the street, z towards it
export function picMark(name, q, add) {
  const P = (x, y, z) => { const [a, b] = q.at(x, z); return [a, y, b]; }, g = new Pics(), flat = (n, x0, x1, h, z) => { const [a, b, c, d] = M[n].c; g.quad(n, P(x0, 0, z), P(x1, 0, z), P(x1, h, z), P(x0, h, z), a, c, d, b); };
  if (name === 'Hotel Majapahit') flat('majapahit', -28.5, 28.5, 17.5, -1.9);
  if (name === 'Grahadi') flat('grahadi', -22, 22, 18, -2.9);
  if (name === 'Balai Pemuda') flat('balai-pemuda', -17, 17, 19.4, -3.8);
  if (name === 'Bambu Runcing') { const [x, z] = q.at(0, -8.3), c = M['bambu-runcing'].c; stand('marks-1', x, 1.3, z, 5.4, 18, [...uv('bambu-runcing', c[0], c[3]), ...uv('bambu-runcing', c[2], c[1])]); }
  if (name === 'Monkasel') {
    const K = 11.16, X = x => (x - 450) / K, Y = y => (400 - y) / K, Z = -7.6, C = [[38, 298, 325], [45, 293, 350], [65, 293, 368], [100, 297, 375], [200, 303, 382], [375, 306, 387], [500, 306, 387], [700, 309, 383], [780, 313, 364], [840, 321, 341], [862, 326, 334]], N = 16;
    flat('monkasel', X(36), X(864), Y(165), Z); for (const o of [-1.1, 1.1]) g.quad('monkasel', P(X(370), Y(308), Z + o), P(X(505), Y(308), Z + o), P(X(505), Y(238), Z + o), P(X(370), Y(238), Z + o), 370, 505, 308, 238);
    const at = (i, j) => { const [x, t, b] = C[i], a = j / N * Math.PI * 2, y = (t + b) / 2 - Math.cos(a) * (b - t) / 2 * .95; return [P(X(x), Y(y), Z + Math.sin(a) * Math.min(3.3, (b - t) / 2 / K)), [x, y]]; };
    for (let i = 0; i < C.length - 1; i++) for (let j = 0; j < N; j++) { const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; g.tri('monkasel', [a[0], b[0], c[0]], [a[1], b[1], c[1]]); g.tri('monkasel', [a[0], c[0], d[0]], [a[1], c[1], d[1]]); }
  }
  g.done(add);
}
