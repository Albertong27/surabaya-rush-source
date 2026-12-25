import { Builder, MODELS } from './models.js';
import { edges, rect, slab, lid } from './mall.js';
import { drawStreet, edgeOf, piece } from './street.js';
import DATA from './kota.json';
import { picInternatio } from './real.js';
import { picCerutu, picSinga, picJavasche, picJmp, picOffice } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// The drive to Kota Lama, the old town: Gedung Internatio, Gedung Cerutu, Gedung Singa, De Javasche Bank, Jembatan Merah and the
// Kalimas. Lines and outlines are from OpenStreetMap, fronts are simplified from Street View and heights are estimates.
export const INTERNATIO = { name: 'Gedung Internatio', x: -536, z: -3172 }, MERAH = { name: 'Jembatan Merah', x: -407, z: -3073 };
export const addKota = m => { m.bld = m.bld.concat(DATA.bld); m.streets = m.streets.concat(DATA.streets); m.parks = m.parks.concat(DATA.parks); m.water = m.water.concat(DATA.water); return m; };
const yawOf = e => Math.atan2(e.nx, e.nz), two = (b, p, q, s, t, c) => b.quad(p, q, s, t, c).quad(q, p, t, s, c);
export function makeKotaLama(track) {
  const r = track.kota, N = track.north, m = track.m, a = N.into(r.a), b = N.into(r.b), covers = (x, z, pad = 1) => z < -1925 && r.far(x, z) < r.hw + pad;
  return {
    covers,
    build(add, M) {
      const { plain, glassM, sign, scene, chunks } = M, old = u => u > r.uAt(-790, -3203) && u < r.uAt(-505, -2850);
      drawStreet(add, M, m, r, { y: -.024, edge: edgeOf([...piece(N, a - 20, a + 170), ...piece(N, b - 130, b + 60)]), old, park: u => u > r.uAt(-520, -3104) && u < r.uAt(-470, -2980) });
      const put = o => { scene.add(o); chunks.push(o); }, group = (x, z, rad, make) => { const from = chunks.length, b = new Builder(), g = new Builder(); make(b, g); add(b, plain); add(g, glassM, true); for (const o of chunks.slice(from)) { o.userData.c = o.position.clone().set(x, 0, z); o.userData.r = rad; } };
      group(-540, -3130, 130, (b, g) => { internatio(b, sign, put, add); cerutu(b, add); javasche(b, sign, put, add); for (const k of ['h6', 'h7', 'h8']) colonial(b, DATA[k], 9.5, 0xf4f1e8, 0xa8482f, 3, false, add, { h6: 'old-1', h7: 'old-4', h8: 'old-2' }[k]); });
      group(-500, -3010, 110, b => { singa(b, add); colonial(b, DATA.h1, 9, 0xf7f5ef, 0xa8482f, 2.6, true, add, 'old-1'); colonial(b, DATA.h2, 10, 0xf1ead9, 0x9c4a34, 3, false, add, 'old-2'); colonial(b, DATA.h3, 10.5, 0xf6f3ea, 0, 0, true, add, 'old-1'); colonial(b, DATA.h4, 9, 0xe9dfc8, 0xa8482f, 2.6, false, add, 'old-4'); colonial(b, DATA.h5, 13, 0xf4efe2, 0xb0563a, 4, true, add, 'old-2'); });
      group(-440, -3300, 150, (b, g) => plaza(b, g, sign, put, add));
      group(-285, -1970, 70, b => colonial(b, DATA.bappeda, 13, 0xf5f3ec, 0xa8482f, 3.4, false, add, 'gov-1'));
      group(-460, -3130, 80, b => garden(b, sign, put)); group(-430, -3000, 160, b => river(b, sign, put, r));
    },
  };
}
// arched opening `w` wide on a front: dark inside, a band of brick or plaster around it
function arch(b, e, u, w, y0, h, dark, band, t = .4) {
  const R = w / 2, y = y0 + h - R, at = (a, k, o) => e.at(u - Math.cos(a) * k, y + Math.sin(a) * k, o); rect(b, e, u - R, u + R, y0, y, .07, dark);
  for (const d of [-1, 1]) rect(b, e, u + d * (R + t / 2) - t / 2, u + d * (R + t / 2) + t / 2, y0, y, .12, band);
  for (let i = 0; i < 8; i++) { const p = i / 8 * Math.PI, q = (i + 1) / 8 * Math.PI; two(b, at(p, 0, .07), at(q, R, .07), at(p, R, .07), at(p, 0, .07), dark); two(b, at(p, R, .12), at(q, R, .12), at(q, R + t, .12), at(p, R + t, .12), band); }
}
const window = (b, e, a, c, y0, y1, frame = 0xfaf8f2, glass = 0x3d4f58) => { rect(b, e, a - .12, c + .12, y0 - .15, y1 + .15, .05, frame); rect(b, e, a, c, y0, y1, .08, glass); rect(b, e, (a + c) / 2 - .05, (a + c) / 2 + .05, y0, y1, .11, frame); rect(b, e, a, c, y0 + (y1 - y0) * .66, y0 + (y1 - y0) * .66 + .1, .11, frame); };
// a tiled roof that slopes in from every wall to a smaller flat top
function hip(b, P, T, h, k, c, over = .7) {
  const x = P.reduce((a, q) => a + q[0], 0) / P.length, z = P.reduce((a, q) => a + q[1], 0) / P.length, top = P.map(q => [x + (q[0] - x) * k, z + (q[1] - z) * k]);
  edges(P).forEach((e, i) => { const j = (i + 1) % P.length, A = e.at(0, T, over), B = e.at(e.l, T, over); two(b, A, B, [top[i][0], T + h, top[i][1]], [top[j][0], T + h, top[j][1]], c); }); lid(b, top, T + h, c);
}
// a white office from colonial days
function colonial(b, P, T, wall, roof, h, arches = false, add = null, kind = '') {
  if (REAL) { picOffice(add, P, T, kind); lid(b, P, T - .3, 0x6d6663); if (roof) hip(b, P, T - .3, h, .45, 0x8a4c3a); return; }
  const floors = Math.max(2, Math.round(T / 4.6)), F = T / floors;
  for (const e of edges(P)) { rect(b, e, 0, e.l, -.2, T, 0, wall); rect(b, e, 0, e.l, -.2, .8, .05, 0x8d8a82); if (e.l < 2.4) continue; const n = Math.max(1, Math.round(e.l / 3.6)), W = e.l / n;
    for (let k = 0; k < n; k++) for (let f = 0; f < floors; f++) { const u = (k + .5) * W; if (arches && !f && W > 2.6) arch(b, e, u, Math.min(2.2, W - 1.1), .1, F - .9, 0x34434a, 0xe3dccb, .25); else window(b, e, u - Math.min(.75, W * .28), u + Math.min(.75, W * .28), f * F + (f ? .9 : 1.1), f * F + F - .8); }
    for (let f = 1; f < floors; f++) slab(b, e, f * F - .15, .28, .22, 0xfdfbf6); slab(b, e, T - .35, .5, .45, 0xfdfbf6); }
  lid(b, P, T, 0xb7b0a2); if (roof) hip(b, P, T + .1, h, .45, roof);
}
function internatio(b, sign, put, add) {
  const P = DATA.internatio, T = REAL ? 17.6 : 16.5, E = edges(P), front = E.reduce((a, e) => e.nx > .5 && e.l > a.l ? e : a, { l: 0 });
  if (REAL) picInternatio(add, E, front, T); else for (const e of E) { rect(b, e, 0, e.l, -.2, T, 0, 0xf7f6f1); rect(b, e, 0, e.l, -.2, 1, .06, 0xa8a59b); if (e.l < 2.5) continue; const n = Math.max(1, Math.round(e.l / 4.4)), W = e.l / n; for (let k = 0; k < n; k++) { const u = (k + .5) * W, w = Math.min(1.5, W * .36); if (W > 3) arch(b, e, u, w * 2, .2, 4.4, 0x3a4a52, 0xe9e5da, .3); for (const y of [6, 11]) { window(b, e, u - w, u - .15, y, y + 3.3, 0xffffff, 0x4a5f69); window(b, e, u + .15, u + w, y, y + 3.3, 0xffffff, 0x4a5f69); } rect(b, e, k * W - .22, k * W + .22, 5.3, T, .16, 0xfdfcf8); } for (const y of [5, 10.2]) slab(b, e, y, .35, .35, 0xffffff); slab(b, e, T - .5, .7, .9, 0xfdfcf8); slab(b, e, T + .5, .7, .1, 0xf1efe7); }
  if (REAL) { lid(b, P, T - .3, 0x6d6663); return hip(b, [P[1], P[2], P[7], P[8]], T - .35, 4.6, .45, 0x8a4c3a, -.35); }
  lid(b, P, T + 1.1, 0xaaa69c); hip(b, P, T + 1, 3, .5, 0x9d5a45, -.8);
  const m = front.l / 2; rect(b, front, m - 9, m + 9, T, T + 3.4, .2, 0xf9f8f3); slab(b, front, T + 3.4, .4, .5, 0xffffff); put(sign('INTERNATIO', 14, 1.9, front.at(m, T + 1.9, .35), yawOf(front), '#3a3f40', null, '800 {}px Georgia,serif'));
}
// Gedung Cerutu: white with a red tiled roof and a round tower whose dome looks like a cigar
function cerutu(b, add) {
  const P = DATA.cerutu, T = 12; if (REAL) { picCerutu(add, edges(P)); lid(b, P, T - .3, 0x6d6663); return hip(b, P, T - .3, 5.4, .45, 0x96452f, -.2); } colonial(b, P, T, 0xf8f7f3, 0x9c3f2c, 5.4, true); const E = edges(P), f = E.reduce((a, e) => e.nz < -.5 && e.l > a.l ? e : a, { l: 0 }), m = f.l / 2;
  rect(b, f, m - 4, m + 4, T - .4, T + 1.5, .3, 0xfaf9f5); two(b, f.at(m - 4, T + 1.5, .3), f.at(m + 4, T + 1.5, .3), f.at(m, T + 6, .3), f.at(m, T + 6, .3), 0xfaf9f5); { const [x, y, z] = f.at(m, T + 2.4, .4); b.ball(.55, x, y, z, 0x3b4a50); }
  const [x, z] = [-535.6, -3094.4]; b.cyl(2.7, 17, x, -.2, z, 0xf8f7f3, 14, 2.6).cyl(3.1, .5, x, 12.4, z, 0xffffff, 14, 3.1).cyl(3.1, .5, x, 16.7, z, 0xffffff, 14, 3.1); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; b.box(.7, 2.2, .7, x + Math.cos(a) * 2.4, 13.7, z + Math.sin(a) * 2.4, 0x3b4a50); }
  let R = 2.7, y = 17.2; for (const [q, h] of [[2.95, 1.6], [2.8, 1.8], [2.2, 1.7], [1.2, 1.4], [.1, 1]]) { b.cyl(R, h, x, y, z, 0xb0402c, 14, q); R = q; y += h; } b.cyl(.06, 1.8, x, y - .2, z, 0x3d4244, 5, .03);
}
function javasche(b, sign, put, add) {
  const P = DATA.javasche, T = 11; if (REAL) { picJavasche(add, edges(P)); lid(b, P, T - .3, 0x6d6663); return hip(b, P, T - .3, 5, .6, 0x4d5054, -.2); } colonial(b, P, T, 0xf6f4ed, 0x6e7577, 6, true); const e = edges(P).reduce((a, q) => q.nz > .5 && q.l > a.l ? q : a, { l: 0 }), m = e.l / 2; rect(b, e, m - 5, m + 5, -.1, T + 2.4, .35, 0xfaf8f2); for (const k of [-1, 0, 1]) arch(b, { ...e, at: (u, y, o) => e.at(u, y, o + .35) }, m + k * 3, 2, .1, 4.6, 0x37464d, 0xd8cfba, .25);
  put(sign('DE JAVASCHE BANK', 8.6, .9, e.at(m, T + 1, .5), yawOf(e), '#3a3f40', null, '700 {}px Georgia,serif'));
}
// Gedung Singa: brick arches, balconies and two lions beside the door
function singa(b, add) {
  const P = DATA.singa, T = 11; if (REAL) { picSinga(add, edges(P)); lid(b, P, T - .3, 0x6d6663); return hip(b, P, T - .3, 4, .4, 0x93482f, .3); } for (const e of edges(P)) { rect(b, e, 0, e.l, -.2, T, 0, 0xf3f0e6); rect(b, e, 0, e.l, 5.2, 5.6, .06, 0xb08a4a); if (e.l < 4) continue; const front = e.nx > .6, n = Math.max(1, Math.round(e.l / 5.4)), W = e.l / n;
    for (let k = 0; k < n; k++) { const u = (k + .5) * W; if (front) { arch(b, e, u, 3, .1, 4.5, 0x3a322c, 0x8c4a3a, .55); rect(b, e, u - 1.9, u + 1.9, 6.1, 7, .3, 0xfaf7ee); for (let j = -3; j <= 3; j++) rect(b, e, u + j * .5 - .1, u + j * .5 + .1, 6.25, 6.85, .33, 0x7c776b); rect(b, e, u - 1.7, u + 1.7, 7, 9.6, .07, 0x3a322c); } else window(b, e, u - .9, u + .9, 6.4, 9); }
    if (front) { rect(b, e, 0, e.l, 9.9, 10.5, .1, 0xc79a45); for (const d of [-1, 1]) { const [x, , z] = e.at(e.l / 2 + d * 2.6, 0, 1.1), q = Math.atan2(e.nx, e.nz); b.box(.9, .8, 1.5, x, 0, z, 0xe6e0d0).box(.55, .75, 1.1, x, .8, z, 0xc9a25a).box(.6, .7, .6, x + Math.sin(q) * .5, 1.4, z + Math.cos(q) * .5, 0xb88a3e); } } slab(b, e, T - .3, .45, .5, 0xfaf7ee); }
  lid(b, P, T, 0xb7b0a2); hip(b, P, T, 3.6, .3, 0x9c4a34);
}
function plaza(b, g, sign, put, add) {
  const P = DATA.jmp, T = 25; if (REAL) picJmp(add, edges(P)); else for (const e of edges(P)) { g.quad(e.at(0, 5), e.at(e.l, 5), e.at(e.l, T), e.at(0, T), 0xd9d3c6, [0, 0, Math.max(1, Math.round(e.l / 3.6)), 5]); for (const y of [5, 9, 13, 17, 21]) slab(b, e, y, 1.5, .25, 0xefe6d6); rect(b, e, 0, e.l, -.2, 5, 0, 0x6f7f84); slab(b, e, T, 1, .4, 0xb5483a); if (e.l > 4) for (let u = 1; u < e.l - 3; u += 4.5) rect(b, e, u, u + 3.4, .1, 3.2, .06, [0x8f2320, 0x35444a, 0xc9b38a][Math.floor(u) % 3]); }
  lid(b, P, T + 1, 0xb1ada4); const e = edges(P).filter(q => q.nz > .5).sort((a, c) => c.l - a.l)[0]; rect(b, e, 1, e.l - 1, T - 4, T - 1, .5, 0xb5483a); put(sign('JEMBATAN MERAH PLAZA', Math.min(26, e.l - 3), 2, e.at(e.l / 2, T - 2.5, .6), yawOf(e), '#ffffff'));
}
const palm = (b, x, z, h, t) => { if (REAL) return b.cut('tree-palm', x, -.1, z, (h + 1.6) / 10.5); b.cyl(.22, h, x, -.1, z, 0x8a7a62, 7, .14); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + t, c = Math.cos(a), s = Math.sin(a), P = (r, y, w) => [x + c * r - s * w, h + y, z + s * r + c * w]; two(b, P(0, 0, -.1), P(0, 0, .1), P(1.3, .5, .32), P(1.3, .5, -.32), 0x5f9447); two(b, P(1.3, .5, -.32), P(1.3, .5, .32), P(2.7, -.5, .06), P(2.7, -.5, -.06), 0x4f8240); } };
// Taman Jayengrono: a square with lawns, palms and a low white wall, and becaks waiting in front
function garden(b, sign, put) {
  const E = edges(DATA.jayengrono), cx = -462, cz = -3138; b.cyl(9, .12, cx, -.18, cz, 0xcab79c, 24, 9).cyl(3.4, .6, cx, -.1, cz, 0xeee9dc, 16, 3.2).cyl(1.1, 3.2, cx, .5, cz, 0xf4f1e8, 10, .6).ball(.9, cx, 4.2, cz, 0xc79a45);
  for (const e of E) { const n = Math.round(e.l / 6), W = e.l / n, road = e.nz > .5; for (let k = 0; k < n; k++) { if (Math.abs(k - n / 2 + .5) < 1) continue; const A = e.at(k * W, -.2, -.8), B = e.at((k + 1) * W, -.2, -.8), up = (p, y) => [p[0], y, p[2]]; two(b, A, B, up(B, .55), up(A, .55), REAL ? 0xfefdfc : 0xf3f0e7); const [x, , z] = e.at((k + .5) * W, 0, -2.4); b.crown(.9, x, .4, z, k % 3 ? 0x5f9447 : 0xd9566a, .75); const [p, , q] = e.at((k + .5) * W, 0, -5.5); if (k % 2) palm(b, p, q, 4.6 + k % 3 * .5, k); else b.cyl(.24, 4, p, -.1, q, 0x6d5a45, 7, .15).crown(2.1, p, 5, q, 0x4f8240, .75).crown(1.4, p + 1.2, 5.9, q + .8, 0x5d8f45, .75); }
    const [x, , z] = e.at(e.l / 2, 0, -5), l = Math.hypot(cx - x, cz - z), dx = -(cz - z) / l * 2, dz = (cx - x) / l * 2; two(b, [x - dx, -.15, z - dz], [x + dx, -.15, z + dz], [cx + dx, -.15, cz + dz], [cx - dx, -.15, cz - dz], 0xcab79c);
    if (road) { const u = e.l * .2; { const A = e.at(u - 5, 0, -.5), B = e.at(u + 5, 0, -.5), up = (p, y) => [p[0], y, p[2]]; two(b, up(A, -.1), up(B, -.1), up(B, 1.7), up(A, 1.7), 0xa8392e); } put(sign('TAMAN JAYENGRONO', 8.6, .9, e.at(u, .95, -.4), yawOf(e), '#ffffff')); for (let k = 0; k < 4; k++) { const [p, , q] = e.at(e.l * .55 + k * 3.4, 0, 1.8); REAL ? b.cut('becak', p, 0, q) : b.append(MODELS.becak(k / 4), p, 0, q, yawOf(e) + 1.2); } } }
}
// the Kalimas with its walls, boats, and Jembatan Merah with red railings
function river(b, sign, put, r) {
  const W = [[-431, -3066], [-386, -3057.5]], N = [[-425.5, -3089], [-382.5, -3080]], up = ([x, z], y) => [x, y, z]; b.quad(up(N[0], -.115), up(W[0], -.115), up(W[1], -.115), up(N[1], -.115), 0x56585a);
  for (const [A, B] of [W, N]) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(l / 2.6), P = k => [A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n]; for (const y of [.35, .75, 1.15]) two(b, up(P(0), y), up(P(n), y), up(P(n), y + .1), up(P(0), y + .1), 0xc8281f); for (let k = 0; k <= n; k++) { const q = P(k), end = k === 0 || k === n; b.box(end ? 1.1 : .2, end ? 2.6 : 1.35, end ? 1.1 : .2, q[0], -.15, q[1], end ? 0xb5241c : 0xd0362b); if (end) b.box(1.4, .25, 1.4, q[0], 2.45, q[1], 0xf1ece0); } }
  b.box(.5, 2, 9.4, -434.5, -.1, -3057, 0xa8241c); put(sign('JEMBATAN MERAH', 8.6, 1.15, [-434.82, 1.15, -3057], -Math.PI / 2, '#ffffff'));
  for (const w of DATA.water.slice(0, 2)) { const p = []; for (let i = 0; i < w.length; i += 2) p.push([w[i] / 10, w[i + 1] / 10]); for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 8)), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if (r.far(mx, mz) > 75 || Math.abs(mz + 3070) < 26 || mz > -2380 || l < 2) continue;
      for (let k = 0; k < n; k++) { const a = [A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n], c = [A[0] + (B[0] - A[0]) * (k + 1) / n, A[1] + (B[1] - A[1]) * (k + 1) / n], red = mz < -2860; two(b, up(a, -.2), up(c, -.2), up(c, .5), up(a, .5), 0xb9b2a2); two(b, up(a, .95), up(c, .95), up(c, 1.05), up(a, 1.05), red ? 0xc8281f : 0x7d8784); b.box(.22, 1.2, .22, a[0], -.1, a[1], red ? 0xc8281f : 0x7d8784); } } }
  for (const [x, z, a, c] of [[-424, -3010, .3, 0x2f6f8f], [-446, -2925, .25, 0xb5533a], [-392, -3125, .25, 0x3f8a5a]]) { if (REAL) { b.cut('boat', x, -.95, z, .85, a + Math.PI / 2); continue; } const C = Math.cos(a), D = Math.sin(a), g = new Builder(); g.box(2.2, .8, 7, 0, -.1, 0, c, { tw: 2.6, tl: 8.4 }).box(1.6, 1.1, 2.6, 0, .7, 1.4, 0xe9dfc8).box(2, .14, 3.2, 0, 1.8, 1.4, 0x8a5a34); b.append(g, x, 0, z, a); }
}
