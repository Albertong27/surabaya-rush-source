// The two right turns at the Balai Pemuda junction, either side of Taman Air Mancur. OpenStreetMap ways 35193120
// (Gubernur Suryo to Panglima Sudirman) and 35193122 (Pemuda to Yos Sudarso), both one way in this direction.
// A turn leaves the loop at s = a and joins it again at s = b. On a turn, s counts up to b, so it runs on into the loop.
const DEF = [
  { id: 2, a: 943, b: 2916, hw: 4.2, over: 1.6, name: 'Jl. Panglima Sudirman', left: 'Yos Sudarso', right: 'Bambu Runcing' },
  { id: 3, a: 2838, b: 1018, hw: 4.2, over: 0, name: 'Jl. Yos Sudarso', left: 'Bambu Runcing', right: 'Yos Sudarso', light: true },
];
export function makeTurns(track) {
  return DEF.map(d => {
    const ca = track.hw(d.a) - d.hw, cb = track.hw(d.b) - d.hw, A = track.pose(d.a, ca), B = track.pose(d.b, cb), D = Math.hypot(B.x - A.x, B.z - A.z);
    const curve = (k, j) => { const p = []; for (let i = 0; i <= 400; i++) { const t = i / 400, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; p.push(['x', 'z'].map(e => w[0] * A[e] + w[1] * (A[e] + A['f' + e] * D * k) + w[2] * (B[e] - B['f' + e] * D * j) + w[3] * B[e])); }
      const cum = [0]; for (let i = 1; i < p.length; i++) cum[i] = cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      const L = cum.at(-1), n = Math.round(L), pts = []; for (let i = 0, q = 0; i <= n; i++) { const w = L * i / n; while (q < 399 && cum[q + 1] < w) q++; const f = (w - cum[q]) / (cum[q + 1] - cum[q]); pts.push([p[q][0] + (p[q + 1][0] - p[q][0]) * f, p[q][1] + (p[q + 1][1] - p[q][1]) * f]); }
      const h = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), K = h.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(n, i + 3); let v = h[b] - h[a]; v = Math.atan2(Math.sin(v), Math.cos(v)); return v / ((b - a) * L / n); });
      return { pts, L, n, K, worst: Math.max(...K.map(Math.abs)) }; };
    // the gentlest curve that leaves and arrives along the road
    let g; for (let k = .2; k < .8; k += .05) for (let j = .2; j < .8; j += .05) { const c = curve(k, j); if (!g || c.worst < g.worst) g = c; }
    const s0 = d.b - g.L, near = s => { const v = track.wrap(s - s0 + track.len / 2) - track.len / 2; return v; }; // metres into the turn
    const at = (a, u) => { const f = Math.max(0, Math.min(g.n - 1e-6, u / g.L * g.n)), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); }, X = g.pts.map(p => p[0]), Z = g.pts.map(p => p[1]);
    const centre = u => u < 0 ? track.pose(d.a + u, ca) : u > g.L ? track.pose(d.b + u - g.L, cb) : { x: at(X, u), z: at(Z, u) };
    return {
      ...d, ca, cb, L: g.L, s0, lanes: 2, into: near, worst: g.worst,
      skip: track.wrap(s0 - d.a), // how far s jumps when a vehicle takes the turn
      laneX: i => i < 1 ? -1.05 : 2.2, // in line with the loop's two right-hand lanes at both ends
      curv: s => { const u = near(s); return u < 0 || u > g.L ? 0 : at(g.K, u); }, scale: () => 1,
      pose(s, x = 0) { const u = near(s), p = centre(u), a = centre(u - 1), b = centre(u + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l; return { x: p.x - fz * x, z: p.z + fx * x, fx, fz }; },
      // how far a point is from this turn's centre line
      far(x, z) { let m = 1e9; for (const p of g.pts) m = Math.min(m, Math.hypot(p[0] - x, p[1] - z)); return m; },
    };
  });
}
