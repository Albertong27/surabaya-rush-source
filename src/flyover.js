import { Builder } from './models.js';
// Jl. Gubeng Pojok by Grand City: the loop is the lower road along the river. The main road runs beside it on the left,
// raised behind a painted wall, and Jl. Prof. Dr. Moestopo climbs from it over the railway (OpenStreetMap ways 466543840,
// 1451319598 and 29100233). The raised road can be driven: its geometry is in fork.js and its rules in sim.js. The two
// Moestopo ramps are scenery. The murals are invented.
const HIGH = 6.6, Y = -.012;
export const flyover = track => {
  const U = track.upper, { s0: A, s1: B, hw: HW, gap, y: h } = U, at = (s, x, y) => { const q = track.pose(s, x); return [q.x, y, q.z]; };
  // metres left of the loop's centre line: the raised road's near and far edge, and the wall's face
  const near = s => -U.c(s) - HW, far = s => -U.c(s) + HW, kerb = s => Math.min(.5, gap(s) * .55), wall = s => track.hw(s) + kerb(s);
  const has = s => U.has(s);
  // the two ramps as [x, z, height] with their half width
  const from = (s, x) => { const q = track.pose(s, -x); return [q.x, q.z, h(s)]; };
  const RAMPS = [{ w: 5.6, p: [from(1926, 13.4), from(1944, 14.2), from(1960, 17), [993, -73, 3.3], [1011, -62, 4.4], [1034, -52, 5.6], [1062, -44, HIGH], [1120, -38, HIGH], [1190, -33, HIGH], [1258, -28, HIGH], [1330, -14, HIGH]] },
    { w: 4, p: [[1330, -1, HIGH], [1257, -15, HIGH], [1190, -20, HIGH], [1120, -25.5, HIGH], [1075, -29, 6], [1040, -34, 4.6], [1014, -38, 3.2], from(2016, 13), from(2036, 11), from(2052, 11)] }];
  const smooth = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)); for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } o.push(p.at(-1)); return o; };
  const paths = RAMPS.map(r => ({ w: r.w, p: smooth(r.p) }));
  return {
    has, paths, far,
    // does this building outline (tenths of a metre, height first) stand under a high part of the flyover?
    under(f) { for (let i = 1; i < f.length; i += 2) { const j = i + 2 < f.length ? i + 2 : 1; for (let k = 0; k < 8; k++) { const x = (f[i] + (f[j] - f[i]) * k / 8) / 10, z = (f[i + 1] + (f[j + 1] - f[i + 1]) * k / 8) / 10; if (x < 1015 || z < -100 || z > 20) continue; for (const r of paths) for (const p of r.p) if (Math.hypot(p[0] - x, p[1] - z) < r.w + 3) return true; } } return false; },
    build(add, { plain, roadM, markM, bulbM }) {
      const two = (b, p, q, r, s, c) => b.quad(p, q, r, s, c).quad(q, p, s, r, c), PAINT = [0x2f8fc4, 0xf0a63a, 0x3c9d63, 0xd9482b, 0x7a57a8, 0xf3d9a4, 0x1f5f86];
      // where a ramp leaves or joins, the raised road has no kerb on that side
      const mouth = s => { const q = track.pose(s, -far(s) - 1.6); return s > 1910 && s < 2070 && paths.some(r => r.p.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < r.w + 1.2)); };
      const end = B - 2; let nose = 0; for (let s = A; s < end && !nose; s++) if (gap(s) > .5) nose = s;
      for (let s0 = A; s0 < end; s0 += 74) {
        const road = new Builder(), solid = new Builder(), marks = new Builder(), bulbs = new Builder();
        for (let s = s0; s < Math.min(end, s0 + 74); s += 2) {
          const t = Math.min(B - .01, s + 2), y = h(s), z = h(t), g = gap(s), g2 = gap(t), H = track.hw(s), H2 = track.hw(t), k = Math.round((s - A) / 2), kc = k % 2 ? 0xf4f2ea : 0x2b2d2f, n1 = near(s), n2 = near(t), f1 = far(s), f2 = far(t);
          const quad = (B0, x1, x2, u1, u2, y1, y2, z1, z2, c, uv) => B0.quad(at(s, -x2, y2), at(s, -x1, y1), at(t, -u1, z1), at(t, -u2, z2), c, uv);
          const grey = [0x4b4e51, 0x494c4f, 0x4d5053][k * 7 % 3]; quad(road, n1, f1, n2, f2, y + Y, y + Y, z + Y, z + Y, grey, [0, s / 5, HW * .4, t / 5]);
          const apart = g > .35 && g2 > .35;
          if (!apart) { if (g > 0 || g2 > 0) quad(road, H - .1, n1 + .1, H2 - .1, n2 + .1, Y, Y, Y, Y, grey, [0, s / 5, .2, t / 5]); }
          else {
            // black and white kerb, the painted wall and its railing
            const a = wall(s), b = wall(t); quad(solid, H, H + .02, H2, H2 + .02, 0, .2, 0, .2, kc); quad(solid, H + .02, a, H2 + .02, b, .2, .2, .2, .2, kc);
            two(solid, at(s, -a, .2), at(t, -b, .2), at(t, -b, z + .2), at(s, -a, y + .2), 0xcfc8b8); quad(solid, a, n1 - .02, b, n2 - .02, y + .2, y + .2, z + .2, z + .2, 0xe2dccd); quad(solid, n1 - .02, n1, n2 - .02, n2, y + .2, y + Y, z + .2, z + Y, kc);
            if (y > .7 && z > .7) { const m = Math.floor((s - A) / 8), base = PAINT[m % 7], alt = PAINT[(m * 3 + 2) % 7], third = PAINT[(m * 5 + 4) % 7], P = (u, v, e = 0) => { const n = track.pose(s + u, -(wall(s + u) - .02)); return [n.x - n.fz * e, .24 + v * (h(s + u) - .1), n.z + n.fx * e]; }, j = ((s - A) % 8) / 8;
              two(solid, P(0, 0), P(2, 0), P(2, 1), P(0, 1), base); const wave = u => .45 + .28 * Math.sin((j + u / 8) * Math.PI * 2 + m); two(solid, P(0, 0, .02), P(2, 0, .02), P(2, wave(2), .02), P(0, wave(0), .02), alt);
              if (j === .25) { const v = i => { const q = i / 9 * Math.PI * 2; return P(1 + Math.cos(q) * .62, .62 + Math.sin(q) * .315, .04); }; for (let i = 0; i < 9; i++) solid.tri(P(1, .62, .04), v(i), v(i + 1), third).tri(P(1, .62, .04), v(i + 1), v(i), third); }
              if (j === .75) solid.tri(P(0, .1, .04), P(2, .1, .04), P(1, .92, .04), third).tri(P(2, .1, .04), P(0, .1, .04), P(1, .92, .04), third); }
            if (g > .6 && g2 > .6) { for (const r of [.55, .95]) two(solid, at(s, -a - .15, y + r), at(t, -b - .15, z + r), at(t, -b - .15, z + r + .09), at(s, -a - .15, y + r + .09), 0x6f7674); if (k % 2 === 0) { const [X, , Z] = at(s, -a - .15, 0); solid.box(.2, 1.05, .2, X, y + .1, Z, 0xd9a43a); } }
          }
          // far side: kerb, pavement and a grass bank down to the ground, open where the ramps meet it
          const open = mouth(s) || mouth(t);
          if (open) quad(road, f1, f1 + 2.2, f2, f2 + 2.2, y + Y, y + Y, z + Y, z + Y, grey, [0, s / 5, .5, t / 5]);
          else { quad(solid, f1, f1 + .02, f2, f2 + .02, y + Y, y + .17, z + Y, z + .17, kc); quad(solid, f1 + .02, f1 + .3, f2 + .02, f2 + .3, y + .17, y + .17, z + .17, z + .17, kc); quad(solid, f1 + .3, f1 + 2.2, f2 + .3, f2 + 2.2, y + .17, y + .17, z + .17, z + .17, 0xb77d6b); const w = .1 + y * 1.1, w2 = .1 + z * 1.1; quad(solid, f1 + 2.2, f1 + 2.2 + w, f2 + 2.2, f2 + 2.2 + w2, y + .17, -.24, z + .17, -.24, y > .3 ? 0x79a853 : 0xa39885); }
          // lane lines, once clear of the loop's own road
          const c1 = (n1 + f1) / 2, c2 = (n2 + f2) / 2, line = x => marks.quad(at(s, -c1 - x - .07, y + .006), at(s, -c1 - x + .07, y + .006), at(t, -c2 - x + .07, z + .006), at(t, -c2 - x - .07, z + .006), 0xe8e6dc);
          line(HW - .28); if (g > -.2) { line(-HW + .28); if (k % 3 === 0) for (const x of [-2.83, 0, 2.83]) line(x); }
          if (g > 0 || g2 > 0) marks.quad(at(s, -H + .21, .006), at(s, -H + .35, .006), at(t, -H2 + .35, .006), at(t, -H2 + .21, .006), 0xe8e6dc);
          if (k % 12 === 4 && !open) { const [X, , Z] = at(s, -f1 - 1.2, 0); if (typeof __REAL__ !== 'undefined' && __REAL__) { const [ax, , az] = at(s, -f1 + 1, 0); solid.lamp(bulbs, X, Z, ax, az, y + .17); } else solid.cyl(.1, 7, X, y, Z, 0x6b7472, 6).cyl(.35, .3, X, y + 7, Z, 0x4f5856, 8, .5) && bulbs.box(.45, .1, .45, X, y + 6.92, Z, 0xffffff); }
          if (k % 9 === 2 && y > 1.4 && !(s > 1935 && s < 2050)) { const [X, , Z] = at(s, -f1 - 5, 0); solid.cyl(.24, 4.4, X, -.2, Z, 0x6d5a45, 7, .15).crown(2.1, X, 5, Z, 0x447a38, .8).crown(1.5, X + 1, 6, Z - .8, 0x5d8f45, .8); }
          // striped marker where the roads part
          if (nose >= s && nose < s + 2) { const q = track.pose(nose + 1, -(track.hw(nose + 1) + gap(nose + 1) / 2)); for (let i = 0; i < 4; i++) solid.cyl(.27, .3, q.x, .1 + i * .3, q.z, i % 2 ? 0x2b3032 : 0xf4c430, 10); }
        }
        add(road, roadM, true); solid.concrete = true; add(solid, plain); add(marks, markM); add(bulbs, bulbM);
      }
      // the ramps: deck, parapets, solid base while low and piers once high
      for (const { w, p } of paths) for (let c = 0; c < p.length - 1; c += 18) {
        const road = new Builder(), solid = new Builder(), marks = new Builder(), N = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, P = (i, x, y) => { const n = N(i); return [p[i][0] + n[0] * x, p[i][2] + y, p[i][1] + n[1] * x]; };
        for (let i = c; i < Math.min(p.length - 1, c + 18); i++) {
          const q = (B0, x1, x2, y1, y2, col, uv) => two2(B0, P(i, x1, y1), P(i, x2, y2), P(i + 1, x2, y2), P(i + 1, x1, y1), col, uv); road.quad(P(i, -w, .05), P(i, w, .05), P(i + 1, w, .05), P(i + 1, -w, .05), 0x4d5053, [0, i, w / 2.5, i + 1]);
          const joined = p[i][2] < 1.75 + .35; for (const d of [-1, 1]) { if (joined) continue; q(solid, d * w, d * w, -.9, .95, 0xc9c5b8); q(solid, d * (w + .25), d * (w + .25), -.9, .95, 0xd6d2c5); q(solid, d * w, d * (w + .25), .95, .95, 0xe6e2d6); }
          if (!joined) { q(solid, -w - .25, w + .25, -.9, -.9, 0x9d9a90); if (p[i][2] < 4.2) for (const d of [-1, 1]) { const a = P(i, d * w, 0), b = P(i + 1, d * w, 0); two(solid, [a[0], -.24, a[2]], [b[0], -.24, b[2]], [b[0], b[1] - .8, b[2]], [a[0], a[1] - .8, a[2]], 0xb9b4a6); } else if (i % 5 === 0 && track.station.far(p[i][0], p[i][1]) > 6.5) { const a = P(i, 0, 0); solid.cyl(.85, a[1] - 1, a[0], -.24, a[2], 0xbdb9ad, 10).box(w * 1.5, .7, 1.6, a[0], a[1] - 1.6, a[2], 0xaeaa9e); } }
          for (const x of [-w + .3, w - .3]) marks.quad(P(i, x - .07, .07), P(i, x + .07, .07), P(i + 1, x + .07, .07), P(i + 1, x - .07, .07), 0xe8e6dc);
        }
        add(road, roadM, true); solid.concrete = true; add(solid, plain); add(marks, markM);
      }
    },
  };
};
const two2 = (b, p, q, r, s, c) => b.quad(p, q, r, s, c).quad(q, p, s, r, c);
