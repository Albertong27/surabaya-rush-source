import { Builder } from './models.js';
// Jl. Panglima Sudirman is two one-way roads side by side; they part around Bambu Runcing and meet again.
// The loop follows the left one. This draws the right one; its geometry is in fork.js and its rules in sim.js.
const segD = (x, z, a, b, c, d) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
export function makeSplit(track) {
  const m = track.m, { has, c, gap, pose, hw: HW, s0: S0, s1: S1 } = track.fork;
  // side streets that really cross here (the mapped line of this road itself is ignored)
  const crossed = (s, x) => { const q = track.pose(s, x); return m.streets.some(r => { for (let i = 1; i + 3 < r.length; i += 2) { const [a, b, e, f] = [r[i] / 10, r[i + 1] / 10, r[i + 2] / 10, r[i + 3] / 10], l = Math.hypot(e - a, f - b) || 1; if (Math.abs(((e - a) * q.fx + (f - b) * q.fz) / l) < .75 && segD(q.x, q.z, a, b, e, f) < r[0] / 20 + .4) return true; } return false; }); };
  const room = (s, x) => { const q = track.pose(s, x); let d = 99; for (const f of m.bld) { if (Math.abs(f[1] / 10 - q.x) > 90 || Math.abs(f[2] / 10 - q.z) > 90) continue; for (let i = 1; i < f.length; i += 2) { const j = i + 2 < f.length ? i + 2 : 1; d = Math.min(d, segD(q.x, q.z, f[i] / 10, f[i + 1] / 10, f[j] / 10, f[j + 1] / 10)); } } return d; };
  const N = Math.ceil((S1 - S0) / track.ds), cut = [], out = [], wide = [];
  for (let k = 0; k <= N; k++) { const s = S0 + k * track.ds, g = gap(s); cut[k] = g > .35 && g < 5 && crossed(s, track.hw(s) + g / 2); out[k] = crossed(s, Math.max(track.hw(s), c(s) + HW) + 1.5); wide[k] = Math.max(.35, Math.min(3, room(s, Math.max(track.hw(s), c(s) + HW)) - .4)); }
  const idx = s => Math.max(0, Math.min(N, Math.round((s - S0) / track.ds)));
  return {
    has, gap,
    // does the loop have a kerb on its right here?
    kerb: s => gap(s) > .35 && !cut[idx(s)],
    build(add, { plain, roadM, walkM, markM, bulbM }) {
      const seed = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(777);
      for (let k0 = 0; k0 < N; k0 += 50) {
        const road = new Builder(), walk = new Builder(), marks = new Builder(), furn = new Builder(), bulbs = new Builder();
        for (let k = k0; k < Math.min(N, k0 + 50); k++) {
          const s = S0 + k * track.ds, t = Math.min(S1, s + track.ds), cs = c(s), ct = c(t), hs = track.hw(s), ht = track.hw(t), gs = gap(s), gt = gap(t), P = (q, x, y) => { const p = track.pose(q, x); return [p.x, y, p.z]; };
          const strip = (b, a1, b1, a2, b2, y1, y2, col, uv) => b.quad(P(s, a1, y1), P(s, b1, y2), P(t, b2, y2), P(t, a2, y1), col, uv), Y = -.012, kc = k % 2 ? 0xf4f2ea : 0x2b2d2f;
          strip(road, cs - HW, cs + HW, ct - HW, ct + HW, Y, Y, [0x4b4e51, 0x494c4f, 0x4d5053][k * 7 % 3], [0, s / 5, HW * .4, t / 5]);
          // median or garden between the two roads
          if (gs > 0 && gt > 0 && (cut[k] || gs <= .35)) strip(road, hs, cs - HW, ht, ct - HW, Y, Y, 0x4b4e51, [0, s / 5, gs / 5, t / 5]);
          else if (gs > .35 && gt > 0) {
            const e = Math.min(.3, gs * .4), f = Math.min(.3, gt * .4), l1 = hs + e, l2 = ht + f, r1 = cs - HW - e, r2 = ct - HW - f; strip(road, r1, r1 + e - .02, r2, r2 + f - .02, .17, .17, kc); strip(road, cs - HW - .02, cs - HW, ct - HW - .02, ct - HW, .17, Y, kc);
            if (gs < 4.6) strip(road, l1, r1, l2, r2, .17, .17, 0xb9a792);
            else { const w = Math.min(1.5, gs * .16), v = Math.min(1.5, gt * .16), uv = [0, s / 3.2, .5, t / 3.2]; strip(walk, l1, l1 + w, l2, l2 + v, .17, .17, 0xf2ece4, uv); strip(walk, r1 - w, r1, r2 - v, r2, .17, .17, 0xf2ece4, uv); strip(road, l1 + w, r1 - w, l2 + v, r2 - v, .18, .18, k % 2 ? 0x7fae58 : 0x79a853); }
          }
          // outer kerb and pavement
          const o1 = Math.max(hs, cs + HW), o2 = Math.max(ht, ct + HW), w1 = wide[k], w2 = wide[Math.min(N, k + 1)];
          { if (out[k]) strip(road, o1, o1 + 3.4, o2, o2 + 3.4, Y, -.07, 0x55585a); else { const e = Math.min(.3, w1 * .4), f = Math.min(.3, w2 * .4); strip(road, o1, o1 + .02, o2, o2 + .02, Y, .17, kc); strip(road, o1 + .02, o1 + e, o2 + .02, o2 + f, .17, .17, kc); if (w1 > 1.5) strip(walk, o1 + e, o1 + w1, o2 + f, o2 + w2, .17, .17, 0xf2ece4, [0, s / 3.2, 1, t / 3.2]); else strip(road, o1 + e, o1 + w1, o2 + f, o2 + w2, .17, .17, 0xbda18c); strip(road, o1 + w1, o1 + w1 + .02, o2 + w2, o2 + w2 + .02, .17, -.24, 0xa39885); } }
          // lane lines, once clear of the loop's own road
          if (gs > -.2) { const line = x => marks.quad(P(s, cs + x - .07, .006), P(s, cs + x + .07, .006), P(t, ct + x + .07, .006), P(t, ct + x - .07, .006), 0xe8e6dc); line(-HW + .28); line(HW - .28); if (k % 3 === 0) for (const x of [-1.45, 1.45]) line(x); }
          // trees, garden, lamps
          const tree = (x, big = 1) => { const p = track.pose(s, x), H = (3.6 + seed() * 1.4) * big, leaf = [0x4f8a3f, 0x5d8f45, 0x447a38][Math.floor(seed() * 3)]; furn.cyl(.22 * big, H, p.x, .1, p.z, 0x6d5a45, 7, .14).crown(1.9 * big, p.x, H + 1, p.z, leaf, .75).crown(1.3 * big, p.x + 1.2 - seed() * 2.4, H + 1.9, p.z + 1.2 - seed() * 2.4, leaf, .75); };
          if (gs > -2 && !out[k] && w1 > 2.2 && k % 4 === 1) tree(o1 + w1 - .7);
          if (s > 3192 && s < 3303 && !crossed(s, o1 + 7) && !crossed(s, o1 + 10) && k % 3 === 0 && room(s, o1 + 8) > 4) tree(o1 + 6 + seed() * 5, 1.25);
          if (gs > 3 && gs < 14 && k % 2 === 0) { const p = track.pose(s, hs + gs / 2); if (typeof __REAL__ !== 'undefined' && __REAL__) furn.cut('bush', p.x, .1, p.z, 1.5); else furn.box(1.5, .5 + seed() * .2, 1.5, p.x, .16, p.z, [0xd9402f, 0x6fa84f, 0x5c9446, 0xe0a030][k / 2 % 4], { tw: 1.1, tl: 1.1 }); if (gs > 7 && k % 4 === 0) furn.crown(.8, p.x, 1, p.z, 0x568c44, .8); }
          if (gs > .6 && gs < 5 && !cut[k] && k % 13 === 5) { const p = track.pose(s, hs + gs / 2), rx = -p.fz, rz = p.fx; if (typeof __REAL__ !== 'undefined' && __REAL__) for (const d of [-1, 1]) furn.lamp(bulbs, p.x, p.z, p.x + rx * d, p.z + rz * d); else { furn.cyl(.1, 7.4, p.x, .15, p.z, 0x5a6b66, 6); for (const d of [-1, 1]) { const x = p.x + rx * 1.9 * d, z = p.z + rz * 1.9 * d; furn.quad([p.x, 7.3, p.z], [x, 7.5, z], [x, 7.6, z], [p.x, 7.45, p.z], 0x5a6b66).quad([p.x, 7.45, p.z], [x, 7.6, z], [x, 7.5, z], [p.x, 7.3, p.z], 0x5a6b66); bulbs.box(.5, .12, .5, x, 7.42, z, 0xffffff); } } }
        }
        add(road, roadM, true); add(walk, walkM, true); add(marks, markM); add(furn, plain); add(bulbs, bulbM);
      }
      // carry the zebra crossings over
      const z = new Builder(); for (const s of track.crossings) if (has(s) && gap(s) > 0) for (let x = -HW + .6; x < HW - .3; x += 1.1) { const P = (e, u) => { const p = track.pose(s + e, c(s) + x + u); return [p.x, .008, p.z]; }; z.quad(P(-1.7, -.28), P(-1.7, .28), P(1.7, .28), P(1.7, -.28), 0xf1efe6); } add(z, markM);
    },
  };
}
