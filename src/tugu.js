import { Builder } from './models.js';
import { edges, rect, slab, lid } from './mall.js';
import { drawStreet, edgeOf, piece } from './street.js';
import DATA from './tugu.json';
import { picTugu } from './real.js';
import { picSiola, picBg, picGate } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// The drive to Tugu Pahlawan: its streets, the monument and its park, Siola and BG Junction. Lines and outlines are from
// OpenStreetMap; fronts are simplified from Street View. Heights are estimates, except the monument (about 41 m).
export const TUGU = { name: 'Tugu Pahlawan', x: -461.7, z: -2061.6 }, SIOLA = { name: 'Siola', x: -497, z: -904 }, BG = { name: 'BG Junction', x: -960, z: -1040 };
export const tuguDrop = DATA.drop;
export const addNorth = m => { m.bld = m.bld.concat(DATA.bld); m.streets = m.streets.concat(DATA.streets); m.parks = m.parks.concat(DATA.parks); m.water = m.water.concat(DATA.water); return m; };
export function makeTugu(track) {
  const r = track.north, K = track.kota, H = r.hw, m = track.m, pts = []; for (let s = 6080; s < 6960; s += 1.5) { const q = track.pose(s); pts.push([q.x, q.z, track.hw(s)]); }
  const loop = edgeOf(pts), out = edgeOf(piece(K, 0, 160)), back = edgeOf(piece(K, K.L - 160, K.L)), box = (x, z) => x > -960 && x < -360 && z < -895, covers = (x, z, pad = 1) => box(x, z) && r.far(x, z) < H + pad;
  return {
    // does the new road cover the loop's left edge here? pad = metres out from the edge
    open(s, pad = .3) { if (s < 6290 || s > 6770) return false; if (s > 6640 && s < 6690) return pad < .9; /* the point where the two roads meet */ const q = track.pose(s, -(track.hw(s) + pad)); return covers(q.x, q.z, .1); },
    covers,
    build(add, M) {
      const { plain, glassM, wallM, bulbM, sign, scene, chunks } = M, two = (b, p, q, s, t, c) => b.quad(p, q, s, t, c).quad(q, p, t, s, c);
      drawStreet(add, M, m, r, { y: -.012, edge: (x, z) => Math.min(loop(x, z), out(x, z), back(x, z)), park: u => u > r.corner + 4 && u < r.turn - 8 });
      const keep = (from, x, z, rad) => { for (const o of chunks.slice(from)) { o.userData.c = o.position.clone().set(x, 0, z); o.userData.r = rad; } }, put = o => { scene.add(o); chunks.push(o); };
      monument(add, { plain, bulbM, two, scene }, keep, chunks); siola(add, { plain, wallM }, keep, chunks, sign, put); mall(add, { plain, wallM, glassM }, keep, chunks, sign, put);
    },
  };
}
// Tugu Pahlawan: a white fluted column on a green pedestal, in a walled lawn with trees and the museum behind it
function monument(add, { plain, bulbM, two, scene }, keep, chunks) {
  const from = chunks.length, b = new Builder(), g = new Builder(), { x: X, z: Z } = TUGU, E = edges(DATA.park), ring = (r1, y1, r2, y2, k, c, bump = 1) => { for (let i = 0; i < k; i++) { const p = j => { const a = -j / k * Math.PI * 2, f = j % 2 ? bump : 1; return [Math.cos(a) * f, Math.sin(a) * f]; }, [a, d] = p(i), [e, f] = p(i + 1); b.quad([X + a * r1, y1, Z + d * r1], [X + e * r1, y1, Z + f * r1], [X + e * r2, y2, Z + f * r2], [X + a * r2, y2, Z + d * r2], c); } };
  // paving, steps, pedestal
  b.cyl(21, .12, X, -.18, Z, 0xb5654c, 32, 21).cyl(15, .3, X, -.1, Z, 0xe9e4d8, 32, 15).cyl(11, .35, X, .2, Z, 0xb5654c, 24, 11).cyl(7.6, .4, X, .55, Z, 0xeeeae0, 20, 7.4); if (REAL) picTugu(X, .9, Z); else { ring(5.6, .95, 3.3, 3.1, 10, 0x1f7a52); ring(3.4, 3.1, 3.1, 3.7, 20, 0xd9a43a); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; b.box(.7, 1.5, .7, X + Math.cos(a) * 3, 3.1, Z + Math.sin(a) * 3, 0xe0a93c, { tw: .1, tl: .1 }); }
  ring(2.35, 3.2, 1.45, 37.4, 20, 0xf7f6f1, .84); ring(1.75, 37.2, 1.75, 38.3, 20, 0xd6b98a); ring(1.45, 38.3, .95, 39.2, 20, 0xf2efe6); ring(.95, 39.2, .02, 41.2, 10, 0xe6c58c); ring(1.45, 37.1, 1.75, 37.25, 20, 0xcbb084); }
  for (let k = 0; k < 24; k++) if (k % 6) { const a = k / 24 * Math.PI * 2, x = X + Math.cos(a) * 16.4, z = Z + Math.sin(a) * 16.4; b.box(3.4, 1.1, .5, x, -.1, z, 0xf1eee6, { yaw: 0 }); if (k % 2) b.cyl(.16, 4.2, x, 0, z, 0xf4f1e8, 8).ball(.34, x, 4.4, z, 0xf6e3a0); }
  // paths to the south gate and to the museum
  const path = (x1, z1, x2, z2, w, c) => { const l = Math.hypot(x2 - x1, z2 - z1), dx = -(z2 - z1) / l * w, dz = (x2 - x1) / l * w; two(b, [x1 - dx, -.15, z1 - dz], [x1 + dx, -.15, z1 + dz], [x2 + dx, -.15, z2 + dz], [x2 - dx, -.15, z2 - dz], c); };
  path(X, Z + 20, -462, -1946, 4.5, 0xc98a72); path(X, Z - 20, -452, -2086, 6, 0xc98a72); path(-462, -1950, -408, -1942, 5, 0xc7bda9); path(-530, -2010, X - 20, Z, 2.4, 0xd9cfba); path(-392, -2030, X + 20, Z, 2.4, 0xd9cfba);
  // the wall, hedge and trees around the park; low enough to see the monument over it
  for (const e of E) { const N = Math.max(1, Math.round(e.l / 5)), W = e.l / N; for (let k = 0; k < N; k++) { const u = k * W, [x, , z] = e.at(u + W / 2, 0, -1), gate = z > -1955 && (Math.abs(x + 408) < 9 || Math.abs(x + 462) < 6); if (gate) continue;
      if (!REAL) { two(b, e.at(u, -.2, -1), e.at(u + W, -.2, -1), e.at(u + W, .75, -1), e.at(u, .75, -1), 0xefebe1); for (const y of [1.15, 1.6]) two(b, e.at(u, y, -1), e.at(u + W, y, -1), e.at(u + W, y + .08, -1), e.at(u, y + .08, -1), 0x2f6b52); { const [a, , c] = e.at(u, 0, -1); b.box(.36, 1.9, .36, a, -.1, c, 0xf6f3ea); } }
      for (const o of [.25, .75]) { const [a, , c] = e.at(u + W * o, 0, -2.4); g.crown(1.05, a, .45, c, k % 3 ? 0x6d9a4c : 0x8fb04f, .85); }
      if (k % 2 === 0) { const [a, , c] = e.at(u + W / 2, 0, -6), h = 3.6 + k * 7 % 4 * .4; g.cyl(.26, h, a, -.1, c, 0x6d5a45, 7, .16).crown(2.3, a, h + 1.2, c, 0x4f8240, .75).crown(1.6, a + 1.3, h + 2, c + .8, 0x5d8f45, .75).crown(1.5, a - 1.1, h + 1.9, c - 1, 0x447a38, .75); }
      else { const [a, , c] = e.at(u + W / 2, 0, 1.6); g.cyl(.2, 3.8, a, -.1, c, 0x6d5a45, 7, .13).crown(1.5, a, 4.6, c, 0x5d8f45, .78); } } }
  if (REAL) picGate(add, E, (x, z) => z > -1955 && (Math.abs(x + 408) < 9 || Math.abs(x + 462) < 6));
  // the south-east entrance: two stone gate posts with Javanese roofs, and the long white canopy beside it
  if (!REAL) { for (const [x, z] of [[-417, -1936.5], [-399.5, -1934]]) b.box(3, 2.7, 1.8, x, -.1, z, 0xa8a08c).box(4.4, .8, 3.2, x, 2.6, z, 0x5b3a2c, { tw: 2.4, tl: 1.2 }).box(2.4, 1.3, 1.2, x, 3.4, z, 0x4e3126, { tw: 1.6, tl: .1 }); }
  { const A = [-419, -1945], B = [-452, -1949.6], l = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / l, dz = (B[1] - A[1]) / l, F = (u, y, e) => [A[0] + dx * u + dz * e, y, A[1] + dz * u - dx * e]; for (const y of [3.3, 3.75]) two(b, F(0, y, -3), F(l, y, -3), F(l, y, 3), F(0, y, 3), 0xf1f1ec); for (const e of [-3, 3]) two(b, F(0, 3.3, e), F(l, 3.3, e), F(l, 3.75, e), F(0, 3.75, e), 0xffffff); for (let u = 1; u < l; u += 5) for (const e of [-2.5, 2.5]) { const [x, , z] = F(u, 0, e); b.cyl(.14, 3.4, x, -.1, z, 0xe9ecea, 8); } }
  // the museum: a low hall with three stepped roofs
  { const M = DATA.museum; for (const e of edges(M)) { rect(b, e, 0, e.l, -.2, 4.4, 0, 0xe9e4d6); if (e.l > 8) for (let u = 2.5; u < e.l - 2; u += 4) rect(b, e, u - 1.1, u + 1.1, .7, 3.4, .06, 0x4a6670); slab(b, e, 4.1, .5, .5, 0xb9ad96); } lid(b, M, 4.5, 0xb5ab97); for (const [x, s] of [[-473, 16], [-453, 22], [-432, 16]]) b.box(s, s * .28, s, x, 4.5, -2108, 0x7d8f86, { tw: s * .5, tl: s * .5 }).box(s * .5, s * .22, s * .5, x, 4.5 + s * .28, -2108, 0x9fb3a8, { tw: .4, tl: .4 }); }
  // flag poles
  for (let k = -2; k <= 2; k++) { const x = X + k * 5, z = Z + 30; b.cyl(.07, 9, x, 0, z, 0xe8ebea, 6); two(b, [x, 7.4, z], [x + 1.9, 7.4, z + .3], [x + 1.9, 8.1, z + .3], [x, 8.1, z], 0xffffff); two(b, [x, 8.1, z], [x + 1.9, 8.1, z + .3], [x + 1.9, 8.8, z + .3], [x, 8.8, z], 0xd0312d); }
  add(b, plain); add(g, plain); keep(from, X, Z, 260);
}
// Siola: the pink former department store at the north end of Jl. Tunjungan, with a rounded corner of red and white fins
function siola(add, { plain, wallM }, keep, chunks, sign, put) {
  const from = chunks.length, b = new Builder(), wall = new Builder(), PINK = 0xb8505f, T = 16.5;
  if (REAL) picSiola(add, edges(DATA.siola)); else for (const e of edges(DATA.siola)) {
    const n = Math.max(1, Math.round(e.l / 5.2)), W = e.l / n, round = e.l < 9; rect(b, e, 0, e.l, -.2, T, 0, PINK);
    for (let k = 0; k < n; k++) { const a = k * W + .55, c = (k + 1) * W - .55; if (c - a < .5) continue; rect(b, e, a, c, .1, 3.5, .05, 0x34454c); rect(b, e, a, c, 3.5, 4.3, .1, 0xf3efe6); rect(b, e, (a + c) / 2 - .05, (a + c) / 2 + .05, .1, 3.5, .08, 0xd9d4c8); if (!round) { rect(b, e, a, c, 5.6, 8.4, .05, 0x3b4c55); for (const t of [.25, .5, .75]) rect(b, e, a + (c - a) * t - .05, a + (c - a) * t + .05, 5.6, 8.4, .09, 0xf3efe6); rect(b, e, a, c, 6.9, 7, .09, 0xf3efe6); rect(b, e, a, c, 10.6, 13, .05, 0x3b4c55); rect(b, e, (a + c) / 2 - .05, (a + c) / 2 + .05, 10.6, 13, .09, 0xf3efe6); } }
    for (const [y, t] of [[4.4, .5], [9, .55], [13.6, .4], [T - .1, .6]]) slab(b, e, y, t, round ? .5 : .35, 0xf6f2ea);
    if (round || e.nx < -.6) for (let u = .4; u < e.l - .2; u += 1.05) rect(b, e, u - .24, u + .24, 9.6, T, .32, 0xf8f5ee);
  }
  lid(b, DATA.siola, T + .1, 0xa9a49a); b.box(14, 3, 9, -486, T, -907, 0xe4ded2); add(b, plain); add(wall, wallM, true);
  if (!REAL) put(sign('SIOLA', 13, 2.6, [-523.6, T + 2.4, -914], -Math.PI * .62, '#ffffff', '#a83b4b')); b2(add, plain); keep(from, SIOLA.x, SIOLA.z, 60);
  function b2(ad, p) { const f = new Builder(); f.box(.3, 2.2, .3, -521, T, -918, 0x7d8784).box(.3, 2.2, .3, -519, T, -909, 0x7d8784); ad(f, p); }
}
// BG Junction: a white mall with a tall curved glass corner
function mall(add, { plain, glassM }, keep, chunks, sign, put) {
  const from = chunks.length, b = new Builder(), glass = new Builder(), T = 27;
  if (REAL) picBg(add, edges(DATA.bg), T); else for (const e of edges(DATA.bg)) {
    const curve = e.x > -930 && e.l < 16, n = Math.max(1, Math.round(e.l / 7)), W = e.l / n;
    if (curve || e.x > -900) { glass.quad(e.at(0, 5.4), e.at(e.l, 5.4), e.at(e.l, T), e.at(0, T), 0xa9c4d2, [0, 0, Math.max(1, Math.round(e.l / 3)), 6]); for (let u = 0; u < e.l; u += 3) rect(b, e, u, Math.min(e.l, u + .3), 5.4, T, .25, 0xf4f3ef); for (const y of [10, 15.5, 21]) slab(b, e, y, .45, .35, 0xf4f3ef); }
    else { rect(b, e, 0, e.l, 5.4, T, 0, 0xf1efe9); for (let k = 0; k < n; k++) { rect(b, e, k * W + .1, k * W + .3, 5.4, T, .06, 0xc9c7c0); if (k % 3 === 1 && W > 4) rect(b, e, k * W + .8, (k + 1) * W - .8, 12, 20, .08, [0xe0772f, 0xd43f35, 0x2f7d9e][k % 9 / 3 | 0]); } slab(b, e, 21.5, .8, .2, 0xe0772f); }
    rect(b, e, 0, e.l, -.2, 5.4, 0, 0x5f767e); for (let k = 0; k < n; k++) rect(b, e, k * W + .5, (k + 1) * W - .5, .1, 3.4, .06, [0x8f2320, 0x35444a, 0x4b6470, 0xc9b38a][k % 4]); slab(b, e, 4.9, .8, 1.6, 0xd43f35); slab(b, e, T, 1, .5, 0xfaf9f5);
  }
  lid(b, DATA.bg, T + .8, 0xb4b1a9); b.cyl(9, 5, -912, T + .8, -982, 0xe9e7e1, 20, 9).box(30, 4, 18, -1040, T + .8, -1105, 0xdedbd3);
  add(b, plain); add(glass, glassM, true); if (!REAL) put(sign('BG JUNCTION', 20, 2.6, [-885.6, 23.6, -992], Math.PI / 2, '#c5302a', '#faf9f5')); keep(from, BG.x, BG.z, 130);
}
