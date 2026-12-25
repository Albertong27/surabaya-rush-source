import * as THREE from 'three';
import { Builder } from './models.js';
import MALL from './mall.json';
import PLAZA from './plazas.json';
import { picTunjunganPlaza } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// The Tunjungan Plaza complex: real outline and tower heights from OpenStreetMap, simplified fronts.
export const pairs = f => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i], f[i + 1]]); return p; };
export const mallRings = [MALL.outer, ...MALL.towers.map(t => t.p), PLAZA.surabaya, PLAZA.grand];
const inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const OUT = pairs(MALL.outer), RINGS = mallRings.map(pairs);
export const inMall = (x, z) => RINGS.some(p => inside(p, x, z));
// each edge of a ring with its outward normal; `at(u, y, e)` = u metres along, y up, e out
export function edges(p) {
  return p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (a[0] - b[0]) / l, tz = (a[1] - b[1]) / l, nx = -tz, nz = tx; return { l, nx, nz, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, at: (u, y, e = 0) => [b[0] + tx * u + nx * e, y, b[1] + tz * u + nz * e] }; });
}
export const rect = (b, e, u0, u1, y0, y1, o, c, uv) => b.quad(e.at(u0, y0, o), e.at(u1, y0, o), e.at(u1, y1, o), e.at(u0, y1, o), c, uv);
export const slab = (b, e, y, t, o, c) => { rect(b, e, -.05, e.l + .05, y, y + t, o, c); b.quad(e.at(0, y + t, o), e.at(e.l, y + t, o), e.at(e.l, y + t, 0), e.at(0, y + t, 0), c); b.quad(e.at(0, y, 0), e.at(e.l, y, 0), e.at(e.l, y, o), e.at(0, y, o), c); };
export const panels = (b, e, y0, y1, w, h, o, c) => { const n = Math.max(1, Math.round(e.l / w)), m = Math.max(1, Math.round((y1 - y0) / h)), W = e.l / n, H = (y1 - y0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) rect(b, e, i * W + .05, (i + 1) * W - .05, y0 + j * H + .05, y0 + (j + 1) * H - .05, o, typeof c === 'function' ? c(i, j) : c); };
const fins = (b, e, y0, y1, gap, c) => { for (let u = gap / 2; u < e.l; u += gap) { rect(b, e, u - .28, u + .28, y0, y1, .5, c); b.quad(e.at(u + .28, y0, .5), e.at(u + .28, y0, 0), e.at(u + .28, y1, 0), e.at(u + .28, y1, .5), c); b.quad(e.at(u - .28, y0, 0), e.at(u - .28, y0, .5), e.at(u - .28, y1, .5), e.at(u - .28, y1, 0), c); } };
export function lid(b, p, y, c) { const v = p.map(q => new THREE.Vector2(...q)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) { const A = p[i], B = p[j], C = p[k], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), q = s => [s[0], y, s[1]]; cr > 0 ? b.tri(q(A), q(C), q(B), c) : b.tri(q(A), q(B), q(C), c); } }

export function buildMall({ wall, glass, sign, add }) {
  const b = new Builder(), T = 28, w = wall, white = 0xf1efe9, signs = [];
  const front = [];
  if (REAL) { picTunjunganPlaza(add, edges(OUT), e => (e.z < -290 && e.x > -372 && e.x < -212 && e.nz < 0) || (e.x <= -372 && e.x > -410 && e.z < -360) || (e.x > -226 && e.nx > .3), MALL.towers.map(t => ({ p: pairs(t.p), h: t.h, style: t.style }))); lid(b, OUT, 27.8, 0x6d6663); for (const t of MALL.towers) lid(b, pairs(t.p), t.h - .2, 0x6d6663); return { b, signs, centre: [-300, -240], radius: 260 }; }
  for (const e of edges(OUT)) {
    const embong = e.z < -290 && e.x > -372 && e.x < -212 && e.nz < 0, corner = e.x <= -372 && e.x > -410 && e.z < -360, east = e.x > -226 && e.nx > .3 && !embong, bays = Math.max(1, Math.round(e.l / 3.4));
    if (embong) { // curved lilac front, dark lattice block, ribbed parking decks above
      const dark = e.x < -322 && e.x > -352; front.push(e);
      glass.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, 7), e.at(0, 7), 0x9fb4b8, [0, 0, bays, 2]); rect(b, e, 0, e.l, 7, T, 0, dark ? 0x343a40 : 0xb8a9bd); slab(b, e, 6.6, .4, 4.6, 0x7e8c8a);
      if (dark) { panels(b, e, 8, 18, 3, 3.3, .06, 0x4a5158); const n = Math.max(1, Math.round(e.l / 3.4)), W = e.l / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u = i * W, y = 8 + j * 3.3, s = (i + j) % 2; b.quad(e.at(u + (s ? W : 0), y, .12), e.at(u + (s ? W : 0) + .16, y, .12), e.at(u + (s ? 0 : W) + .16, y + 3.3, .12), e.at(u + (s ? 0 : W), y + 3.3, .12), 0xc9cfd2); } }
      else panels(b, e, 7.6, 18, 2.3, 1.75, .08, (i, j) => [0xdccfe2, 0xd5c7dd, 0xe2d7e7][(i * 5 + j * 3) % 3]);
      slab(b, e, 18.1, .7, .7, white); rect(b, e, 0, e.l, 18.8, T, .1, 0x59615f); fins(b, e, 18.8, T, 1.5, white); for (let y = 21.6; y < T; y += 3) rect(b, e, 0, e.l, y, y + .5, .3, white); slab(b, e, T, 1, .8, white);
    } else if (corner) { // blue and white diamond cladding
      glass.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, 16), e.at(0, 16), 0xbfd6dc, [0, 0, bays, 4]); const n = Math.max(1, Math.round(e.l / 2.4)), W = e.l / n; rect(b, e, 0, e.l, 16, T, .1, 0xdfe9ec);
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const u = i * W, y = 16 + j * 2.4, c = [0x3f8fb8, 0x8fc3d6, 0xf5f8f8, 0x5ba7c6][(i * 3 + j * 5) % 4], d = [0xe6f0f2, 0x2f7ba6, 0xa9d2df][(i + j * 2) % 3]; b.tri(e.at(u, y, .15), e.at(u + W, y, .15), e.at(u, y + 2.4, .15), c); b.tri(e.at(u + W, y, .15), e.at(u + W, y + 2.4, .15), e.at(u, y + 2.4, .15), d); }
    } else if (east) { // white panel grid above pink stone
      glass.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, 4.6), e.at(0, 4.6), 0x8fa9a2, [0, 0, bays, 1]); rect(b, e, 0, e.l, 4.6, T, 0, 0xb9b3aa); slab(b, e, 4.5, .4, 2, 0x2f8f74); panels(b, e, 5, 12, 2.4, 2.3, .08, 0xd9b3a6); panels(b, e, 12.2, T, 1.7, 1.75, .08, (i, j) => j === 1 || j === 2 ? 0xb9c6b4 : 0xf0ede4); slab(b, e, T, .8, .5, white);
      if (e.l > 24) for (let u = 7, k = 0; u < e.l - 7; u += 13, k++) { rect(b, e, u - 4.2, u + 4.2, 17.2, 25.2, .2, 0x4e5657); rect(b, e, u - 3.9, u + 3.9, 17.5, 24.9, .26, [0xc94a3d, 0x2c6f9e, 0xe7b23a, 0x3c8d66][k % 4]); rect(b, e, u - 2.6, u + 2.6, 20.4, 21.6, .3, 0xffffff); rect(b, e, u - 1.7, u + 1.7, 18.8, 19.5, .3, 0xffffff); }
    } else w.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, T), e.at(0, T), white, [0, 0, bays, 8]);
  }
  lid(b, OUT, T + .02, 0xa5a59d);
  for (const t of MALL.towers) {
    const p = pairs(t.p), E = edges(p), floors = Math.round(t.h / 3.6); let cx = 0, cz = 0; for (const q of p) { cx += q[0] / p.length; cz += q[1] / p.length; }
    for (const e of E) {
      const bays = Math.max(1, Math.round(e.l / 3.2)), uv = [0, 0, bays, floors], full = (B, c) => B.quad(e.at(0, -.2), e.at(e.l, -.2), e.at(e.l, t.h), e.at(0, t.h), c, uv);
      if (t.style === 'flat') full(w, 0xe3e3dc);
      else if (t.style === 'ribs') { rect(b, e, 0, e.l, -.2, t.h, 0, 0x6d7576); if (e.z < -300) { fins(b, e, T, t.h, 1.7, white); for (let y = T + 2.6; y < t.h; y += 3.2) rect(b, e, 0, e.l, y, y + .5, .3, white); } slab(b, e, t.h - .6, .6, .6, white); }
      else if (t.style === 'hotel') { rect(b, e, 0, e.l, -.2, t.h, 0, 0xe6dac0); const F = 10; for (let k = 0; k < F; k++) { const y = 1 + k * 3.4; rect(b, e, .7, e.l - .7, y + (k < 1 ? 0 : .9), y + 2.7, .06, k > 5 && k < 8 ? 0x2d5877 : 0x3b6d8c); for (let u = 2.5; u < e.l - 1; u += 2.5) rect(b, e, u - .06, u + .06, y + .9, y + 2.7, .1, 0xcfc4ab); } slab(b, e, t.h, .9, .4, 0xf1e9d6); }
      else { full(glass, t.style === 'teal' ? 0x7fc4cf : 0xc4dcec); slab(b, e, t.h, 1.6, .25, 0xdfe5e6); if (t.style === 'teal') for (let y = 4; y < t.h; y += 7.2) slab(b, e, y, .35, .2, 0xdfe8e8); }
    }
    lid(b, p, t.h, 0xb3b5b0); b.box(8, 4.5, 8, cx, t.h, cz, 0xd3d5d1);
  }
  // sign letters across the lilac front: pick the edges in the middle of the curve
  const s0 = front.filter(e => e.x > -322).sort((a, c) => Math.abs(a.x + 286) - Math.abs(c.x + 286))[0];
  if (s0) signs.push(sign('TUNJUNGAN PLAZA', 24, 3, s0.at(s0.l / 2, 14, 1.1), Math.atan2(s0.nx, s0.nz), '#5b4a66', null, '600 {}px Georgia,serif'));
  const H = edges(pairs(MALL.towers.at(-1).p)).filter(e => e.nx > .3).sort((a, c) => c.l - a.l)[0];
  if (H) signs.push(sign('HOTEL TUNJUNGAN', 17, 2.4, H.at(H.l / 2, 25.6, .5), Math.atan2(H.nx, H.nz), '#e7c564', null, '600 {}px Georgia,serif'));
  return { b, signs, centre: [-300, -240], radius: 260 };
}
