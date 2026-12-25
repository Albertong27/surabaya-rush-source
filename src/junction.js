import { Builder } from './models.js';
// The Balai Pemuda junction: two right-turn roads around the island with the fountain (Taman Air Mancur).
export function makeJunction(track) {
  const T = track.turns, inTurn = (x, z, pad = .15) => T.some(r => r.far(x, z) < r.hw + pad);
  const onLoop = (x, z, pad = 0) => { for (const [a, b] of [[925, 1035], [2820, 2935]]) for (let s = a; s <= b; s += 1.5) { const q = track.pose(s), dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.fx + dz * q.fz) < 1 && Math.abs(-dx * q.fz + dz * q.fx) < track.hw(s) + pad) return true; } return false; };
  const near = s => s > 930 && s < 1030 || s > 2825 && s < 2930;
  return {
    // the loop's right edge here: 0 = usual pavement, 1 = open to a turn, 2 = kerb of the island
    side(s) { if (!near(s)) return 0; const q = track.pose(s, track.hw(s) + .25); return inTurn(q.x, q.z) ? 1 : s > T[0].a && s < T[1].b || s > T[1].a && s < T[0].b ? 2 : 0; },
    inTurn,
    build(add, { plain, roadM, walkM, markM }) {
      const road = new Builder(), walk = new Builder(), marks = new Builder(), furn = new Builder(), rim = [];
      for (const r of T) {
        const n = Math.round(r.L), P = (u, x, y) => { const q = r.pose(r.s0 + u, x); return [q.x, y, q.z]; }, H = r.hw, Y = -.012;
        const edge = d => Array.from({ length: n + 1 }, (_, i) => { const q = r.pose(r.s0 + i * r.L / n, d * (H + .25)); return !onLoop(q.x, q.z, .1); }), clear = i => { const q = r.pose(r.s0 + i * r.L / n, -H - .3); return !onLoop(q.x, q.z, 1.4); }, E = { [-1]: edge(-1), 1: edge(1) };
        for (let i = 0; i < n; i++) {
          const u = i * r.L / n, v = (i + 1) * r.L / n, strip = (b, a1, b1, y1, y2, c, uv) => b.quad(P(u, a1, y1), P(u, b1, y2), P(v, b1, y2), P(v, a1, y1), c, uv), kc = i % 3 < 1.5 ? 0xf4f2ea : 0x2b2d2f;
          strip(road, -H, H, Y, Y, [0x4b4e51, 0x494c4f, 0x4d5053][i * 7 % 3], [0, u / 5, H * .4, v / 5]);
          if (E[1][i] && E[1][i + 1]) { strip(road, H, H + .02, Y, .17, kc); strip(road, H + .02, H + .3, .17, .17, kc); strip(walk, H + .3, H + 2.6, .17, .17, 0xf2ece4, [0, u / 3.2, 1, v / 3.2]); strip(road, H + 2.6, H + 2.62, .17, -.24, 0xa39885); if (i % 12 === 6) { const [x, , z] = P(u, H + 1.9, 0); furn.cyl(.2, 4, x, .15, z, 0x6d5a45, 7, .13).crown(1.7, x, 4.6, z, 0x4f8a3f, .75).crown(1.2, x + .8, 5.4, z - .6, 0x5d8f45, .75); } }
          if (E[-1][i] && E[-1][i + 1]) { strip(road, -H - .3, -H - .02, .17, .17, kc); strip(road, -H - .02, -H, .17, Y, kc); if (clear(i)) rim.push(P(u, -H - .3, .17)); }
          const line = x => strip(marks, x - .07, x + .07, .006, .006, 0xe8e6dc); if (E[1][i]) line(H - .28); if (E[-1][i]) line(-H + .28); if (i % 6 < 3 && (E[1][i] || E[-1][i])) line(.57);
        }
        if (r.light) for (let x = -H + .6; x < H - .3; x += 1.1) marks.quad(P(17.3, x - .28, .008), P(17.3, x + .28, .008), P(20.7, x + .28, .008), P(20.7, x - .28, .008), 0xf1efe6);
      }
      // island: lawn, hedge and fountain
      for (let s = 930; s < 2930; s += 1.4) { if (s > 1030 && s < 2825) s = 2825; if (this.side(s) === 2) { const q = track.pose(s, track.hw(s) + .3); if (!inTurn(q.x, q.z, 1.4)) rim.push([q.x, .17, q.z]); } }
      const xs = rim.map(p => p[0]), zs = rim.map(p => p[2]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, ring = rim.sort((a, b) => Math.atan2(a[2] - cz, a[0] - cx) - Math.atan2(b[2] - cz, b[0] - cx));
      const lerp = (p, k, y) => [cx + (p[0] - cx) * k, y, cz + (p[2] - cz) * k]; let inner = 1e9; for (const p of ring) inner = Math.min(inner, Math.hypot(p[0] - cx, p[2] - cz));
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; walk.quad(p, q, lerp(q, .86, .17), lerp(p, .86, .17), 0xe9dfd2, [0, 0, .5, .5]).quad(q, p, lerp(p, .86, .17), lerp(q, .86, .17), 0xe9dfd2, [0, 0, .5, .5]); furn.tri(lerp(p, .86, .19), lerp(q, .86, .19), [cx, .19, cz], 0x79a853).tri(lerp(q, .86, .19), lerp(p, .86, .19), [cx, .19, cz], 0x79a853); });
      const R = Math.min(4.6, inner * .6);
      furn.cyl(R, .75, cx, .19, cz, 0xe8e2d4, 24, R).cyl(R - .35, .06, cx, .93, cz, 0x4f8f8a, 24, R - .35).cyl(R * .16, 1.7, cx, .9, cz, 0xd9d2c2, 12, R * .1).cyl(R * .22, .35, cx, 2.3, cz, 0xe8e2d4, 16, R * .5).cyl(R * .46, .05, cx, 2.63, cz, 0x6fb0ac, 16, R * .46).cyl(.12, 1.5, cx, 2.6, cz, 0xdff2f3, 8, .04);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); for (let j = 0; j < 4; j++) { const t = j / 4, y = t => .95 + Math.sin(t * Math.PI) * 1.5, e = R * .8 - R * .4 * t; furn.box(.09, .5, .09, cx + c * e, y(t), cz + d * e, 0xdff2f3); } furn.crown(.55, cx + c * (R + .9), .5, cz + d * (R + .9), k % 2 ? 0x5c9446 : 0xd9566a, .8); }
      for (const p of ring.filter((_, i) => i % 11 === 4)) { const [x, , z] = lerp(p, .74, 0); if (Math.hypot(x - cx, z - cz) > R + 2.4) furn.cyl(.16, 2.6, x, .17, z, 0x6d5a45, 7, .11).crown(1.3, x, 3.2, z, 0x4f8a3f, .8); }
      // lane arrows: which lanes go left and which go right
      for (const r of T) for (const back of [16, 44]) { const s = r.a - back, L = track.lanes(s); for (let k = 0; k < L; k++) { const X = track.laneX(s, k), d = X > r.over ? 1 : -1, P = (u, e) => { const q = track.pose(s + e, X + u * d); return [q.x, .014, q.z]; }, two = (a, b, c, e) => marks.quad(a, b, c, e, 0xf1efe6).quad(b, a, e, c, 0xf1efe6); two(P(-.12, 0), P(.12, 0), P(.12, 2.4), P(-.12, 2.4)); two(P(-.12, 2.4), P(.12, 2.1), P(.75, 2.9), P(.6, 3.15)); marks.tri(P(.35, 3.45), P(1.0, 2.6), P(1.25, 3.7), 0xf1efe6).tri(P(1.0, 2.6), P(.35, 3.45), P(1.25, 3.7), 0xf1efe6); } }
      add(road, roadM, true); add(walk, walkM, true); add(marks, markM); add(furn, plain);
    },
  };
}
// Every place where the player chooses: s of the decision, what is on each side, and where the overhead sign stands.
export const choices = track => [...track.turns.map(r => ({ s: r.a, left: r.left, right: r.right, sign: r.a - 78 })), { s: 3010, left: 'Left road', right: 'Right road', sub: 'Both pass Bambu Runcing', sign: 2944 }, { s: 1880, left: 'Upper road', right: 'Lower road', sign: 1814 }, { s: track.station.a, left: track.station.left, right: track.station.right, sign: 2112, roads: [0, 4] }, { s: track.north.a, left: track.north.left, right: track.north.right, sign: 6262 }, { s: track.kota.a, left: track.kota.left, right: track.kota.right, sign: track.kota.a - 62, roads: [6], on: 6 }];
