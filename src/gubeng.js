import { Builder, MODELS, park } from './models.js';
import DATA from './gubeng.json';
import { picGubeng } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// Stasiun Gubeng and the street in front of it. Lines, tracks, platforms and outlines are from OpenStreetMap; the front is
// simplified from Street View (long white hall, tiled roof, dark doors, big trees). Heights are estimates and the train livery is invented.
export const STATION = { name: 'Stasiun Gubeng', x: 1103, z: 110 };
export const addDistrict = (m, more = []) => { const gone = new Set([...DATA.drop, ...more]); m.bld = m.bld.filter((_, i) => !gone.has(i)).concat(DATA.bld); m.streets = m.streets.concat(DATA.streets); m.rails = DATA.rails; return m; };
export function makeGubeng(track) {
  const r = track.station, H = r.hw, m = track.m, n = Math.round(r.L), mod = (x, z, pad) => r.far(x, z) < H + pad;
  const loopEdge = (x, z) => { let d = 99; for (let s = 2150; s < 2330; s += 1.5) { const q = track.pose(s); d = Math.min(d, Math.hypot(q.x - x, q.z - z) - track.hw(s)); } return d; };
  const segD = (x, z, a, b, c, d) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
  return {
    // does the station road cover the loop's left edge here? pad = metres out from the edge
    open(s, pad = .3) { if (s < 2180 || s > 2310) return false; const q = track.pose(s, -(track.hw(s) + pad)); return mod(q.x, q.z, .1); },
    covers: (x, z, pad = 1) => x > 960 && x < 1120 && z > -190 && z < 230 && mod(x, z, pad),
    build(add, { plain, roadM, walkM, markM, bulbM, wallM, sign, scene, chunks }) {
      const P = (u, x, y) => { const q = r.pose(r.s0 + u, x); return [q.x, y, q.z]; }, Y = -.012, two = (b, p, q, s, t, c) => b.quad(p, q, s, t, c).quad(q, p, t, s, c);
      const side = (u, x) => { const [a, , b] = P(u, x, 0), q = r.pose(r.s0 + u); return m.streets.some(g => { for (let i = 1; i + 3 < g.length; i += 2) { const [e, f, c, d] = [g[i] / 10, g[i + 1] / 10, g[i + 2] / 10, g[i + 3] / 10]; if (Math.abs(e - a) + Math.abs(f - b) > 160) continue; const l = Math.hypot(c - e, d - f) || 1; if (Math.abs(((c - e) * q.fx + (d - f) * q.fz) / l) < .7 && segD(a, b, e, f, c, d) < g[0] / 20) return true; } return false; }); };
      // how much room there is beside the road before the next carriageway
      const other = (u, d) => { const [x, , z] = P(u, d * H, 0); return Math.min(r.far(x, z, 0, u - 45), r.far(x, z, u + 45, r.L)) - H; }, clearLoop = (u, d) => { const [x, , z] = P(u, d * (H + .3), 0); return loopEdge(x, z) > .2; };
      const E = { [-1]: [], 1: [] }, room = [], gate = []; for (let i = 0; i <= n; i++) { const u = i * r.L / n; for (const d of [-1, 1]) E[d][i] = clearLoop(u, d) && other(u, d) > .3; { const [x, , z] = P(u, H, 0); room[i] = u > 400 && u < 465 ? 2.4 : Math.max(.2, Math.min(4.3, other(u, 1) / 2 + .06, loopEdge(x, z) - 3)); } gate[i] = side(u, -H - 1.4); }
      const nearZebra = u => r.crossings.some(c => Math.abs(c - u) < 2.6);
      for (let i0 = 0; i0 < n; i0 += 60) {
        const road = new Builder(), walk = new Builder(), marks = new Builder(), furn = new Builder(), bulbs = new Builder();
        for (let i = i0; i < Math.min(n, i0 + 60); i++) {
          const u = i * r.L / n, v = (i + 1) * r.L / n, kc = i % 4 < 2 ? 0xf4f2ea : 0x2b2d2f, strip = (b, a1, b1, a2, b2, y1, y2, c, uv) => b.quad(P(u, a1, y1), P(u, b1, y2), P(v, b2, y2), P(v, a2, y1), c, uv), grey = [0x4b4e51, 0x494c4f, 0x4d5053][i * 7 % 3];
          strip(road, -H, H, -H, H, Y, Y, grey, [0, u / 5, H * .4, v / 5]);
          const inTurn = u > 408 && u < 458, st = r.station(r.s0 + u);
          // left: kerb and pavement, open at side streets
          if (E[-1][i] && E[-1][i + 1]) {
            if (gate[i] || gate[i + 1]) strip(road, -H - 2.6, -H, -H - 2.6, -H, -.07, Y, 0x55585a);
            else { strip(road, -H - .02, -H, -H - .02, -H, .17, Y, kc); strip(road, -H - .3, -H - .02, -H - .3, -H - .02, .17, .17, kc); strip(walk, -H - 2.6, -H - .3, -H - 2.6, -H - .3, .17, .17, 0xf2ece4, [1, u / 3.2, 0, v / 3.2]); strip(road, -H - 2.62, -H - 2.6, -H - 2.62, -H - 2.6, -.24, .17, 0xa39885);
              const k = i % 13, [x, , z] = P(u, -H - 2, 0), q = r.pose(r.s0 + u), yaw = Math.atan2(-q.fx, -q.fz);
              if (!inTurn && !nearZebra(u) && k === 4 && Math.abs(q.z + 38) > 20 && !(st < 0 && Math.abs(q.z - 114) < 17)) { const T = 4.6 + i * 7 % 5 * .3; furn.cyl(.26, T, x, .15, z, 0x6d5a45, 7, .17).crown(2, x, T + .9, z, 0x4f8240, .75).crown(1.5, x + 1.1, T + 1.7, z + .9, 0x5d8f45, .75).crown(1.4, x - 1, T + 1.5, z - 1, 0x447a38, .75); }
              else if (k === 9 && i % 26 === 9) { const [a, , b] = P(u, -H + .9, 0); if (REAL) furn.lamp(bulbs, x, z, a, b); else { furn.box(.14, 7, .14, x, .15, z, 0x5a6b66).quad([x, 7.1, z], [a, 7.35, b], [a, 7.45, b], [x, 7.25, z], 0x5a6b66).quad([x, 7.25, z], [a, 7.45, b], [a, 7.35, b], [x, 7.1, z], 0x5a6b66); if (Math.abs(q.z + 38) > 18) bulbs.box(.5, .12, .5, a, 7.3, b, 0xffffff); } }
              else if (st && k === 7 && i % 26 === 7) for (let j = 0; j < 4; j++) { const [a, , b] = P(u + j * .75, -H - 1.7, 0); park(((i * 13 + j * 37) % 100 / 100), a, .17, b, yaw + 1.35); }
              else if (st < 0 && (k === 1 || k === 11)) furn.append(MODELS.stander((i * 29 % 100) / 100, i % 2 ? .7 : 0), ...[P(u, -H - 1.1, 0)].flatMap(p => [p[0], .17, p[2]]), yaw + (i % 3) * 1.6); }
          }
          // right: kerb, a planted strip and the brown fence between the two directions
          if (E[1][i] && E[1][i + 1]) {
            const w = room[i], w2 = room[i + 1], e = Math.min(.3, w * .3), e2 = Math.min(.3, w2 * .3); strip(road, H, H + .02, H, H + .02, Y, .17, kc); strip(road, H + .02, H + e, H + .02, H + e2, .17, .17, kc); strip(road, H + e, H + w, H + e2, H + w2, .17, .17, w > 1 ? (i % 2 ? 0x7fae58 : 0x79a853) : 0xb9a792); if (w > 2.3) strip(road, H + w, H + w + .02, H + w2, H + w2 + .02, .17, -.24, 0xa39885);
            if (u > 95 && u < 405 && !nearZebra(u) && !nearZebra(v)) { for (const y of [.62, 1.12]) two(furn, P(u, H + w, y), P(v, H + w2, y), P(v, H + w2, y + .08), P(u, H + w, y + .08), 0x6f7674); if (i % 3 === 0) { const [x, , z] = P(u, H + w, 0); furn.box(.16, 1.2, .16, x, .15, z, 0x8a5a34); } }
            if (u > 95 && u < 405 && i % 11 === 6 && !nearZebra(u) && w > 1.2) { const [x, y, z] = P(u, H + w, 0); if (Math.abs(z + 38) > 14) furn.cyl(.14, 2.6, x, .15, z, 0x6d5a45, 6, .1).crown(1.15, x, 3.3, z, i % 3 ? 0x5c9446 : 0xe9a3b4, .8); }
          }
          const line = x => strip(marks, x - .07, x + .07, x - .07, x + .07, .006, .006, 0xe8e6dc); if (E[-1][i]) line(-H + .28); if (E[1][i]) line(H - .28); if (i % 6 < 3 && (E[1][i] || E[-1][i])) line(0);
        }
        add(road, roadM, true); add(walk, walkM, true); add(marks, markM); add(furn, plain); add(bulbs, bulbM);
      }
      { const z = new Builder(); for (const c of r.crossings) for (let x = -H + .5; x < H - .3; x += 1.1) z.quad(P(c - 1.7, x - .28, .008), P(c - 1.7, x + .28, .008), P(c + 1.7, x + .28, .008), P(c + 1.7, x - .28, .008), 0xf1efe6); add(z, markM); }
      { const g = new Builder(); const R = Math.min(3.6, r.far(1094.5, -157) - H - .2); g.cyl(R, .36, 1094.5, -.2, -157, 0x79a853, 20, R).box(R * 1.8, .36, 38, 1094.4, -.2, -138, 0x79a853).cyl(.3, 4.4, 1094.5, .1, -156, 0x6d5a45, 8, .2).crown(2.4, 1094.5, 5.4, -156, 0x4f8240, .8).crown(1.7, 1095.8, 6.6, -156.8, 0x5d8f45, .8); for (let k = 0; k < 9; k++) g.crown(.5, 1094.5 + Math.cos(k * .7) * (R - .7), .4, -157 + Math.sin(k * .7) * (R - .7), k % 2 ? 0xd9566a : 0x5c9446, .8); add(g, plain); }

      const own = (list, c, rad) => { for (const o of list) { o.userData.c = o.position.clone().set(c[0], 0, c[1]); o.userData.r = rad; } };
      // the old station hall, facing the street
      { const b = new Builder(), A = [1109.4, 37], B = [1095.4, 193], L = Math.hypot(B[0] - A[0], B[1] - A[1]), fx = (B[0] - A[0]) / L, fz = (B[1] - A[1]) / L, W = 5, F = (u, y, e) => [A[0] + fx * u - fz * e, y, A[1] + fz * u + fx * e]; // e = metres toward the street
        const wall = (u1, u2, y1, y2, e, c) => two(b, F(u1, y1, e), F(u2, y1, e), F(u2, y2, e), F(u1, y2, e), c), M = 78, D = REAL ? 6.3 : 13, V = REAL ? 6 : 4.25;
        if (REAL) { two(b, F(0, -.2, -W), F(L, -.2, -W), F(L, V, -W), F(0, V, -W), 0xefece3); for (const u of [0, L]) two(b, F(u, -.2, -W), F(u, -.2, W), F(u, V, W), F(u, V, -W), 0xefece3); } else {
        two(b, F(0, -.2, W), F(L, -.2, W), F(L, 4.5, W), F(0, 4.5, W), 0xf5f2ea); two(b, F(0, -.2, -W), F(L, -.2, -W), F(L, 4.5, -W), F(0, 4.5, -W), 0xefece3); for (const u of [0, L]) two(b, F(u, -.2, -W), F(u, -.2, W), F(u, 4.5, W), F(u, 4.5, -W), 0xefece3); wall(0, L, -.1, .95, W + .04, 0x33373a); wall(0, L, 4.1, 4.3, W + .05, 0xd9a43a);
        for (let u = 3; u < L - 2; u += 4) { if (Math.abs(u - M) < D) continue; const door = Math.round(u / 4) % 4 === 1; wall(u - .85, u + .85, door ? .05 : 1.05, 3.45, W + .06, 0xe3dfd3); wall(u - .65, u + .65, door ? .05 : 1.2, 3.3, W + .09, door ? 0x5b3a22 : 0x3b4a50); wall(u - .04, u + .04, door ? .05 : 1.2, 3.3, W + .12, 0xe3dfd3); if (!door) wall(u - .65, u + .65, 2.5, 2.58, W + .12, 0xe3dfd3); }
        }
        // tiled roof with hipped ends
        const e = W + (REAL ? .5 : 1.1), R = V + 3.35; two(b, F(-1, V, e), F(L + 1, V, e), F(L - 5, R, 0), F(5, R, 0), 0xb0563a); two(b, F(-1, V, -e), F(L + 1, V, -e), F(L - 5, R, 0), F(5, R, 0), 0xa04c33); for (const [u, k] of [[-1, 5], [L + 1, L - 5]]) b.tri(F(u, V, e), F(u, V, -e), F(k, R, 0), 0x964730).tri(F(u, V, -e), F(u, V, e), F(k, R, 0), 0x964730);
        for (let k = 1; k < 5; k++) { const y = V + (R - V) * k / 5, q = e * (1 - k / 5); wall(0, L, y, y + .07, q + .03, 0x8f4530); }
        // entrance: taller gabled front and a canopy over the pavement
        const f = W + .7; if (REAL) { for (const d of [-1, 1]) { for (const [w, h1, h2] of [[D, -.1, 6.2], [D - 1.75, 6, 10.6]]) two(b, F(M + d * w, h1, -2), F(M + d * w, h1, f), F(M + d * w, h2, f), F(M + d * w, h2, -2), 0xefece3); two(b, F(M + d * D, 9.7, f), F(M, 13.4, f), F(M, 13.4, -2), F(M + d * D, 9.7, -2), 0x8a4c3a); } } else {
        wall(M - D, M + D, -.1, 6.4, f, 0xfbf9f3); for (const u of [M - D, M + D]) two(b, F(u, -.1, 0), F(u, -.1, f), F(u, 6.4, f), F(u, 6.4, 0), 0xefece3); b.tri(F(M - D, 6.4, f), F(M + D, 6.4, f), F(M, 10.4, f), 0xfbf9f3).tri(F(M + D, 6.4, f), F(M - D, 6.4, f), F(M, 10.4, f), 0xfbf9f3);
        for (const d of [-1, 1]) two(b, F(M + d * (D + .8), 6.1, f + .7), F(M, 10.7, f + .7), F(M, 10.7, -2), F(M + d * (D + .8), 6.1, -2), d < 0 ? 0xb0563a : 0xa04c33); wall(M - D, M + D, -.1, .95, f + .04, 0x33373a);
        for (let k = -2; k <= 2; k++) { const u = M + k * 4.6; wall(u - 1.5, u + 1.5, .05, 3.2, f + .06, 0xe3dfd3); wall(u - 1.3, u + 1.3, .05, 3.05, f + .09, 0x4f6a75); wall(u - .05, u + .05, .05, 3.05, f + .12, 0xe3dfd3); } wall(M - 1.1, M + 1.1, 7.3, 9, f + .05, 0xe3dfd3); wall(M - .9, M + .9, 7.45, 8.85, f + .08, 0x3b4a50);
        two(b, F(M - D, 3.7, f), F(M + D, 3.7, f), F(M + D, 3.45, f + 2), F(M - D, 3.45, f + 2), 0xc7ccc9); wall(M - D, M + D, 3.4, 3.75, f + 2, 0x24407a); for (let k = 0; k <= 4; k++) { const [x, , z] = F(M - D + .4 + k * (2 * D - .8) / 4, 0, f + 1.85); b.cyl(.09, 3.5, x, 0, z, 0xe9ecee, 8); } }
        // forecourt, planters
        two(b, F(-4, -.09, W), F(L + 2, -.09, W), F(L + 2, -.09, W + 2.3), F(-4, -.09, W + 2.3), 0xb9ada0); for (let u = 6; u < L; u += 8) { if (Math.abs(u - M) < D + 1) continue; const [x, , z] = F(u, 0, W + 1.1); b.box(1.5, .5, .8, x, -.05, z, 0xd98a4a).crown(.55, x, .75, z, u % 3 ? 0x5c9446 : 0xe05a50, .8); }
        // the block at the north end
        b.box(9.5, 5.4, 15.5, 1110.6, -.2, 28, 0xf5f2ea).box(11.4, 2.4, 17.4, 1110.6, 5.2, 28, 0xb0563a, { tw: 1, tl: 8 }); for (const z of [23, 27, 31]) b.box(.1, 2.1, 1.3, 1105.82, 1.2, z, 0x3b4a50);
        const at = F(M, 0, 0), before = chunks.length; add(b, plain); if (REAL) picGubeng(add, F, L, M, D, W); else { const yaw = Math.atan2(-fz, fx), s1 = sign('STASIUN SURABAYA GUBENG', 22, 1.5, F(M, 5.35, f + .14), yaw, '#24407a', null, '800 {}px system-ui,sans-serif'); scene.add(s1); chunks.push(s1); } own(chunks.slice(before), [at[0], at[2]], 90); }

      // tracks, platforms with roofs, and waiting trains
      { const b = new Builder(), roof = new Builder(), before = chunks.length;
        for (const g of DATA.rails) for (let i = 1; i < g.length; i++) { const [a, c] = [g[i - 1], g[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = -(c[1] - a[1]) / l, z = (c[0] - a[0]) / l, S = (o, w, y, col) => b.quad([a[0] + x * (o - w), y, a[1] + z * (o - w)], [a[0] + x * (o + w), y, a[1] + z * (o + w)], [c[0] + x * (o + w), y, c[1] + z * (o + w)], [c[0] + x * (o - w), y, c[1] + z * (o - w)], col); S(0, 1.5, -.15, 0x8b8377); S(-.53, .07, -.08, 0x4a4643); S(.53, .07, -.08, 0x4a4643); }
        for (const p of DATA.platforms) { const mid = (i, j) => [(p[i][0] + p[j][0]) / 2, (p[i][1] + p[j][1]) / 2]; let e = [[p[0], p[1]], [p[3], p[2]]]; const len = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]); if (len(p[0], p[1]) > len(p[1], p[2])) e = [[p[1], p[2]], [p[0], p[3]]]; const [[a, c], [d, f]] = e, T = (q, y) => [q[0], y, q[1]]; two(b, T(a, .85), T(c, .85), T(f, .85), T(d, .85), 0xcfc8b8); for (const [q, w] of [[a, d], [c, f]]) two(b, T(q, -.24), T(w, -.24), T(w, .85), T(q, .85), 0xa9a294);
          const lerp = (q, w, t) => [q[0] + (w[0] - q[0]) * t, q[1] + (w[1] - q[1]) * t], m0 = lerp(a, c, .5), m1 = lerp(d, f, .5), N = len(m0, m1), wx = (c[0] - a[0]) / len(a, c), wz = (c[1] - a[1]) / len(a, c); if (N < 100) continue; const q1 = lerp(m0, m1, .08), q2 = lerp(m0, m1, .72), O = (q, o, y) => [q[0] + wx * o, y, q[1] + wz * o]; two(roof, O(q1, -3, 5.1), O(q2, -3, 5.1), O(q2, 0, 5.7), O(q1, 0, 5.7), 0x9fa9ab); two(roof, O(q1, 3, 5.1), O(q2, 3, 5.1), O(q2, 0, 5.7), O(q1, 0, 5.7), 0x8d989a); for (let t = 0; t <= 1; t += .1) { const [x, , z] = O(lerp(q1, q2, t), 0, 0); roof.cyl(.12, 4.8, x, .85, z, 0x2f6f8f, 6); } }
        const walkLine = (g, w) => { for (let i = 1; i < g.length; i++) { const l = Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); if (w <= l) { const t = w / l; return [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * t, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * t]; } w -= l; } return g.at(-1); };
        const train = (g, from, cars, engine) => { let w = from; for (let k = 0; k < cars; k++) { const loco = !REAL && engine && k === 0, Ln = loco ? 14 : 19.6, a = walkLine(g, w), c = walkLine(g, w + Ln); w += Ln + .7; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < Ln * .9) return; const dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, Q = (u, y, o) => [a[0] + dx * u - dz * o, y, a[1] + dz * u + dx * o], body = loco ? 0xd8dcdc : 0xeef0ee, w2 = 1.42, face = (o, u1, u2, y1, y2, col) => two(b, Q(u1, y1, o), Q(u2, y1, o), Q(u2, y2, o), Q(u1, y2, o), col);
            for (const o of [-w2, w2]) { const q = Math.sign(o) * .03; face(o, 0, l, .55, 3.5, body); if (REAL) { const [x, y, z] = Q(l / 2, -.12, o * 1.05); b.cut('train-side', x, y, z, l / 19.6, Math.atan2(-dz, dx)); continue; } face(o + q, 0, l, .95, 1.3, 0xe2702a); face(o + q, 0, l, .6, .9, 0x24407a); if (!loco) for (let u = 1.6; u < l - 1.8; u += 2.05) face(o + q, u, u + 1.4, 1.75, 2.65, 0x31424b); else { face(o + q, .8, 2.4, 1.9, 2.8, 0x31424b); face(o + q, 4, l - 1.5, 1.6, 2.5, 0xb9bfbf); } }
            for (const u of [0, l]) { two(b, Q(u, .55, -w2), Q(u, .55, w2), Q(u, 3.5, w2), Q(u, 3.5, -w2), loco ? 0xe2702a : 0xc9cdcb); } for (const [o1, y1, o2, y2] of [[-w2, 3.5, -.8, 3.95], [-.8, 3.95, .8, 3.95], [.8, 3.95, w2, 3.5]]) two(b, Q(0, y1, o1), Q(l, y1, o1), Q(l, y2, o2), Q(0, y2, o2), 0xaab1b1); face(0, 0, l, -.05, .55, 0x2b2f31); for (const u of [2.6, l - 2.6]) for (const o of [-.8, .8]) face(o, u - 1.2, u + 1.2, -.08, .55, 0x222628); } };
        const long = DATA.rails.map(g => ({ g: g[0][1] <= g.at(-1)[1] ? g : [...g].reverse(), z: Math.min(g[0][1], g.at(-1)[1]) })).filter(o => o.g.some(p => p[1] > -20 && p[1] < 60)).sort((p, q) => p.g[0][0] - q.g[0][0]); long.forEach((o, i) => { if (i % 2 === 0) { const start = Math.max(4, -10 - o.z); train(o.g, start, 6, i % 4 === 0); } });
        // the newer hall on the far side of the tracks
        const h = DATA.hall, up = 8.4; h.forEach((p, i) => { const q = h[(i + 1) % h.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); two(b, [p[0], -.24, p[1]], [q[0], -.24, q[1]], [q[0], up, q[1]], [p[0], up, p[1]], 0xf1eee6); for (let u = 2; u < l - 2; u += 3.6) { const T = (w, y) => { const nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; return [p[0] + (q[0] - p[0]) * w / l + nx * k, y, p[1] + (q[1] - p[1]) * w / l + nz * k]; }; let k = .06; for (k of [.06, -.06]) for (const y of [.8, 4.6]) two(b, T(u - 1.1, y), T(u + 1.1, y), T(u + 1.1, y + 2.4), T(u - 1.1, y + 2.4), 0x4f7f95); } }); b.box(26, 3.4, 92, 1174, up, 92, 0xb0563a, { tw: 4, tl: 76 });
        add(b, plain); add(roof, plain); own(chunks.slice(before), [1130, 70], 190); }
    },
  };
}
