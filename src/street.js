import { Builder, MODELS, park } from './models.js';
// Draws a side drive: road, kerbs, pavements or planted strips, side streets left open, trees, lamps, parked motorbikes, people, zebras.
// o.y: height of the asphalt; o.edge(x, z): metres to the nearest other drivable road; o.park(u): no parked motorbikes; o.old(u): old-town pavement
export function drawStreet(add, { plain, roadM, walkM, markM, bulbM }, m, r, o) {
  const H = r.hw, n = Math.round(r.L);
  const P = (u, x, y) => { const q = r.pose(r.s0 + u, x); return [q.x, y, q.z]; }, Y = o.y, two = (b, p, q, s, t, c) => b.quad(p, q, s, t, c).quad(q, p, t, s, c);
  // streets near the route, as straight pieces, sorted into squares of 60 m
  const X0 = Math.min(...r.pts.map(p => p[0])) - 60, X1 = Math.max(...r.pts.map(p => p[0])) + 60, Z0 = Math.min(...r.pts.map(p => p[1])) - 60, Z1 = Math.max(...r.pts.map(p => p[1])) + 60, G = 60, near = new Map(), none = [];
  for (const g of m.streets) for (let i = 1; i + 3 < g.length; i += 2) { const [a, b, c, e] = [g[i], g[i + 1], g[i + 2], g[i + 3]].map(v => v / 10), x0 = Math.min(a, c), x1 = Math.max(a, c), z0 = Math.min(b, e), z1 = Math.max(b, e); if (x1 < X0 || x0 > X1 || z1 < Z0 || z0 > Z1) continue; const v = [a, b, c, e, g[0] / 20]; for (let x = Math.floor((x0 - 22) / G); x <= Math.floor((x1 + 22) / G); x++) for (let z = Math.floor((z0 - 22) / G); z <= Math.floor((z1 + 22) / G); z++) { const k = x + ',' + z; near.has(k) ? near.get(k).push(v) : near.set(k, [v]); } }
  // beside the road at u, side d: metres to the next carriageway going the same way, and whether a side street opens here
  const look = (u, d) => { const q = r.pose(r.s0 + u, d * H), g = r.pose(r.s0 + u, d * (H + 1.6)); let room = 99, gate = false; for (const [a, b, c, e, w] of near.get(Math.floor(q.x / G) + ',' + Math.floor(q.z / G)) || none) { const l2 = (c - a) ** 2 + (e - b) ** 2 || 1, along = Math.abs(((c - a) * q.fx + (e - b) * q.fz) / Math.sqrt(l2)), D = p => { const t = Math.max(0, Math.min(1, ((p.x - a) * (c - a) + (p.z - b) * (e - b)) / l2)); return Math.hypot(p.x - a - (c - a) * t, p.z - b - (e - b) * t) - w; }; if (along > .8) room = Math.min(room, D(q)); else if (D(g) < 0) gate = true; } return { room, gate }; };
  const E = { [-1]: [], 1: [] }, side = { [-1]: [], 1: [] };
  for (let i = 0; i <= n; i++) for (const d of [-1, 1]) { const u = i * r.L / n, [x, , z] = P(u, d * (H + .3), 0), [a, , b] = P(u, d * (H + 2.6), 0), le = o.edge(x, z), s = look(u, d); E[d][i] = le > .2; side[d][i] = { gate: s.gate, strip: s.room < 8.5 && s.room > .5 ? s.room : 0, w: Math.max(.25, Math.min(2.7, o.edge(a, b) < .3 ? le - .1 : 2.7)), shut: s.room <= .5 }; }
  // no short patches: a few metres of pavement between two lawns become lawn, and a few metres of lawn become pavement
  for (const d of [-1, 1]) for (const lawn of [false, true]) { const L = side[d]; for (let i = 1; i < n; i++) { if (!!L[i].strip !== lawn || !!L[i - 1].strip === lawn) continue; let j = i; while (j < n && !!L[j].strip === lawn && !L[j].gate && !L[j].shut) j++; if (j - i < 14 && !L[j].gate && !L[j].shut && !L[i - 1].gate && !L[i - 1].shut) for (let k = i; k < j; k++) L[k].strip = lawn ? 0 : L[i - 1].strip + (L[j].strip - L[i - 1].strip) * (k - i + 1) / (j - i + 1); i = j; } }
  const nearZebra = u => r.crossings.some(c => Math.abs(c - u) < 2.8), bend = u => Math.abs(r.curv(r.s0 + u)) > .015;
  for (let i0 = 0; i0 < n; i0 += 60) {
    const road = new Builder(), walk = new Builder(), marks = new Builder(), furn = new Builder(), bulbs = new Builder();
    for (let i = i0; i < Math.min(n, i0 + 60); i++) {
      const u = i * r.L / n, v = (i + 1) * r.L / n, kc = i % 4 < 2 ? 0xf4f2ea : 0x2b2d2f, q = r.pose(r.s0 + u), yaw = Math.atan2(-q.fx, -q.fz);
      road.quad(P(u, -H, Y), P(u, H, Y), P(v, H, Y), P(v, -H, Y), [0x4b4e51, 0x494c4f, 0x4d5053][i * 7 % 3], [0, u / 5, H * .4, v / 5]);
      for (const d of [-1, 1]) {
        if (!E[d][i] || !E[d][i + 1]) continue; const A = side[d][i], B = side[d][i + 1];
        const Q = (b, a1, b1, a2, b2, y1, y2, c, uv) => d > 0 ? b.quad(P(u, a1, y1), P(u, b1, y2), P(v, b2, y2), P(v, a2, y1), c, uv) : b.quad(P(u, -b1, y2), P(u, -a1, y1), P(v, -a2, y1), P(v, -b2, y2), c, uv && [uv[2], uv[1], uv[0], uv[3]]);
        if (A.gate || B.gate || A.shut || B.shut) { Q(road, H, H + 2.7, H, H + 2.7, Y, -.08, 0x55585a); continue; }
        Q(road, H, H + .02, H, H + .02, Y, .17, kc); Q(road, H + .02, H + .3, H + .02, H + .3, .17, .17, kc); const T = i * 7 % 5;
        if (A.strip && B.strip) { // the strip with old trees between the two directions
          const w = A.strip, w2 = B.strip; Q(road, H + .3, H + w - .3, H + .3, H + w2 - .3, .17, .17, i % 2 ? 0x7f9c58 : 0x768f50); Q(road, H + w - .3, H + w, H + w2 - .3, H + w2, .17, .17, kc); Q(road, H + w, H + w + .02, H + w2, H + w2 + .02, .17, -.12, kc);
          if (nearZebra(u) || bend(u)) continue; const mid = d * (H + w / 2);
          if (i % 10 === 4) { const [x, , z] = P(u, mid, 0), h = 5 + T * .35, R = 2.2 + T * .16; furn.cyl(.42, h, x, .1, z, 0x655442, 8, .26); furn.crown(R, x, h + 1.1, z, 0x4b7a3b, .72).crown(R * .75, x + q.fx * 1.9, h + 1.9, z + q.fz * 1.9, 0x5d8f45, .75).crown(R * .72, x - q.fx * 1.8, h + 2.1, z - q.fz * 1.8, 0x41703a, .75).crown(R * .6, x, h + 3, z, 0x6a9a4c, .8); }
          else if (i % 2 === 0 && w > 1.8) { const [x, , z] = P(u, mid + (T - 2) * .16 * w * .5, 0); furn.crown(.45 + T * .05, x, .42, z, i % 14 === 0 ? 0xd9566a : i % 6 ? 0x5c9446 : 0x86a94f, .8); }
          if (i % 40 === 20) lamp(furn, bulbs, u, d * (H + .7), d * (H - .9)); continue;
        }
        const w = A.w, w2 = B.w, old = o.old?.(u); Q(walk, H + .3, H + w, H + .3, H + w2, .17, .17, 0xf2ece4, [0, u / 3.2, 1, v / 3.2]); Q(road, H + w, H + w + .02, H + w2, H + w2 + .02, .17, -.24, 0xa39885);
        if (w < 2.5 || nearZebra(u) || bend(u)) continue; const k = (i + (d > 0 ? 6 : 0)) % 13, hash = (i * 29 + (d > 0 ? 41 : 0)) % 100;
        if (old && i % 4 === 2) { const [x, , z] = P(u, d * (H + .75), 0); furn.ball(.34, x, .42, z, i % 8 === 2 ? 0xb5332c : 0x8b8f8c); }
        if (k === 4 && hash < (old ? 40 : 78)) { const [x, , z] = P(u, d * (H + 2), 0), h = 3.9 + T * .3; furn.cyl(.2, h, x, .15, z, 0x6d5a45, 7, .13).crown(1.6, x, h + .9, z, 0x4f8240, .75).crown(1.15, x + .9, h + 1.6, z + .7, 0x5d8f45, .75).crown(1.1, x - .8, h + 1.4, z - .8, 0x6d9a4c, .75); }
        else if (k === 10 && i % 26 > 12) lamp(furn, bulbs, u, d * (H + .7), d * (H - .9));
        else if (k === 7 && hash < 45 && !o.park?.(u)) for (let j = 0; j < 2 + T % 3; j++) { const [x, , z] = P(u + j * .8, d * (H + 1.75), 0); park(((i * 13 + j * 37) % 100 / 100), x, .17, z, yaw - d * 1.35); }
        else if (k === 1 && hash < 60) { const [x, , z] = P(u, d * (H + 1.2), 0); furn.append(MODELS.stander(hash / 100, i % 2 ? .7 : 0), x, .17, z, yaw + (i % 2 ? 0 : Math.PI)); }
      }
      const line = x => marks.quad(P(u, x - .07, .006), P(u, x + .07, .006), P(v, x + .07, .006), P(v, x - .07, .006), 0xe8e6dc); if (E[-1][i]) line(-H + .28); if (E[1][i]) line(H - .28); if (i % 6 < 3 && (E[1][i] || E[-1][i])) for (const x of [-1.55, 1.55]) line(x);
    }
    add(road, roadM, true); add(walk, walkM, true); add(marks, markM); add(furn, plain); add(bulbs, bulbM);
  }
  function lamp(f, b, u, from, to) { const [x, , z] = P(u, from, 0), [a, , c] = P(u, to, 0); if (typeof __REAL__ !== 'undefined' && __REAL__) return f.lamp(b, x, z, a, c); f.box(.14, 7, .14, x, .15, z, 0x5a6b66); two(f, [x, 7.1, z], [a, 7.35, c], [a, 7.45, c], [x, 7.25, z], 0x5a6b66); b.box(.5, .12, .5, a, 7.3, c, 0xffffff); }
  { const z = new Builder(); for (const c of r.crossings) for (let x = -H + .5; x < H - .3; x += 1.1) z.quad(P(c - 1.7, x - .28, .008), P(c - 1.7, x + .28, .008), P(c + 1.7, x + .28, .008), P(c + 1.7, x - .28, .008), 0xf1efe6); add(z, markM); }
}
// a function that measures how far a point is outside a set of road pieces: [x, z, half width]
export function edgeOf(pts) {
  const x0 = Math.min(...pts.map(p => p[0])) - 30, x1 = Math.max(...pts.map(p => p[0])) + 30, z0 = Math.min(...pts.map(p => p[1])) - 30, z1 = Math.max(...pts.map(p => p[1])) + 30;
  return (x, z) => { if (x < x0 || x > x1 || z < z0 || z > z1) return 99; let d = 99; for (const q of pts) { const e = Math.hypot(q[0] - x, q[1] - z) - q[2]; if (e < d) d = e; } return d; };
}
export const piece = (r, from, to) => { const o = []; for (let u = Math.max(0, from); u <= Math.min(r.L, to); u += 1.5) { const q = r.pose(r.s0 + u); o.push([q.x, q.z, r.hw]); } return o; };
