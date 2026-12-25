// The drive to Stasiun Gubeng, all on real one-way streets (OpenStreetMap): left at the end of Jl. Gubeng Pojok, north up
// Jl. Stasiun Gubeng, under the Moestopo flyover, round the U-turn on Jl. Anggrek and back past the station to Jl. Pemuda.
// Like a turn, it leaves the loop at s = a and joins it at s = b, and on it s counts up to b. It is long enough to have its own
// traffic and hazards. The two carriageways are drawn 1 to 2 m further apart than mapped, to leave room for the fence between them.
const A = 2207, B = 2276, HW = 4;
const WAY = [[1003.5, 168], [1011, 179.5], [1024, 187.5], [1040, 189], [1052.5, 184.5], [1061, 173.5], [1066.5, 162.5], [1071.5, 150], [1074.5, 138], [1077, 112], [1081.6, 23.2], [1083.4, 3], [1084.2, -7.5], [1085.2, -48.3], [1086.3, -110], [1086.4, -152],
  [1087.6, -160.5], [1090.4, -165.4], [1094.6, -167.3], [1098.8, -165.4], [1101.6, -160.5], [1102.6, -152], [1101.6, -112], [1101.2, -52.7], [1098.7, -6.5], [1096.8, 23.3], [1085.6, 142], [1083.2, 157.5], [1075, 176.5], [1066.5, 188.5], [1059.5, 193.6], [1050, 197.2], [1034.5, 202.4], [1021, 204.6], [1006, 204.4]];
// The drive to Tugu Pahlawan: straight on at the end of Jl. Blauran, north up Jl. Bubutan, right on Jl. Tembaan in front of
// the monument, and back down Jl. Pahlawan and Jl. Gemblongan to Jl. Tunjungan beside Siola.
const NORTH = [[-858.6, -944], [-858.4, -956], [-860.4, -977.8], [-866, -1008], [-867.4, -1030], [-866.6, -1050], [-866.6, -1068], [-863.5, -1084], [-856, -1099], [-826.6, -1169.9], [-820.4, -1186.2], [-805.9, -1226.8], [-788.1, -1281.3], [-768.7, -1334.5], [-753.7, -1384.8], [-739.2, -1426.3], [-718.5, -1477.4], [-693, -1540.1], [-679.6, -1583.9], [-658, -1655], [-645, -1705.1], [-637, -1735], [-626, -1758], [-616, -1771], [-609, -1782], [-600.7, -1806.3], [-587, -1854.5], [-577.3, -1887.7], [-571.5, -1911], [-566, -1928], [-555, -1938], [-540, -1939], [-521.3, -1936.1], [-479, -1930.7], [-443.1, -1924.8], [-413.4, -1919.2], [-396, -1914.5], [-384.5, -1907], [-379.5, -1895], [-379.6, -1883], [-384.2, -1862.9], [-396, -1821.9], [-403.7, -1795.9], [-415.9, -1764.7], [-439, -1723.2], [-473.2, -1666.5], [-502.8, -1613.1], [-522, -1579.5], [-546.9, -1548.8], [-562.4, -1526.8], [-575.7, -1497.3], [-583.7, -1472.6], [-585.8, -1450.3], [-584.7, -1427.7], [-580.1, -1399.5], [-576.7, -1370], [-574.4, -1325], [-576.6, -1252.3], [-578.3, -1217.4], [-578.4, -1164.5], [-576.7, -1138], [-572.6, -1100.6], [-569.3, -1056.2], [-565.7, -1023.3], [-561.2, -999.1], [-551.8, -965.4], [-545, -946]];
export function makeNorth(track) {
  const A = 6331, B = 6682, d = makeDrive(track, { A, B, way: NORTH, ca: 0, cb: 0 }), { uAt, L, into } = d, light = uAt(-571.5, -1911), last = uAt(-561.2, -999.1), t1 = uAt(-548, -1939), t2 = uAt(-380, -1890), gem = uAt(-576, -1262);
  return {
    ...d, id: 6, side: -1, over: 0, hw: 4.9, lanes: 3, name: 'Jl. Bubutan', left: 'Tugu Pahlawan', right: 'Jl. Praban', laneX: i => (Math.max(0, Math.min(2, i)) - 1) * 3.05,
    crossings: [uAt(-739.2, -1426.3), uAt(-668.9, -1619), light + 5, uAt(-384, -1863), last + 5], // real zebras
    lights: [{ u: light, i: 20 }, { u: last, i: 17 }], // `i` sets the moment each light changes; the last one takes turns with Jl. Praban
    names: [[60, 'Jl. Bubutan'], [t1 + 30, 'Jl. Tembaan'], [t2 + 45, 'Jl. Pahlawan'], [gem + 30, 'Jl. Gemblongan']], corner: t1, turn: t2,
    street(s) { const u = into(s); return u < t1 ? 'Jl. Bubutan' : u < t2 ? 'Jl. Tembaan' : u < gem ? 'Jl. Pahlawan' : 'Jl. Gemblongan'; },
    sight(s) { const u = into(s); return u < 150 ? 'BG Junction on the left' : u > t1 - 230 && u < t1 - 12 ? 'Tugu Pahlawan ahead' : u >= t1 - 12 && u < t2 - 10 ? 'Tugu Pahlawan on the left' : u > L - 150 ? 'Siola on the left' : ''; },
  };
}
export function makeStation(track) {
  const d = makeDrive(track, { A, B, way: WAY, ca: -1.4, cb: (track.laneX(B, 0) + track.laneX(B, 1)) / 2 }), { uAt, into } = d;
  const north = uAt(1062, 172), turn = uAt(1094.6, -167.3), south = uAt(1098.7, -6.5), end = uAt(1050, 197);
  return {
    ...d, id: 5, side: -1, over: 1.65, hw: HW, lanes: 2, name: 'Jl. Stasiun Gubeng', left: 'Stasiun Gubeng', right: 'Jl. Pemuda',
    crossings: [uAt(1081.6, 23.2), uAt(1096.8, 23.3)], // real zebras in front of the station
    street(s) { const u = into(s); return u > end ? 'Jl. Pemuda' : u > north + 195 && u < south ? 'Jl. Anggrek' : 'Jl. Stasiun Gubeng'; },
    // which side the station is on, or 0 when it is not in view
    station(s) { const u = into(s); return u > north - 10 && u < north + 150 ? 1 : u > south - 40 && u < end - 45 ? -1 : 0; }, turn,
    sight(s) { const d = this.station(s); return d ? `Stasiun Gubeng on the ${d < 0 ? 'left' : 'right'}` : ''; },
    laneX: i => i < 1 ? -1.9 : 1.9,
  };
}
// a side drive: leaves the loop at s = A and joins it again at s = B, with s counting up to B
function makeDrive(track, { A, B, way: WAY, ca, cb }) {
  const P0 = track.pose(A, ca), P1 = track.pose(B, cb), back = (q, d) => [q.x + q.fx * d, q.z + q.fz * d];
  const C = [back(P0, -6), [P0.x, P0.z], ...WAY, [P1.x, P1.z], back(P1, 6)], raw = [];
  for (let i = 1; i < C.length - 2; i++) { const [a, b, c, d] = [C[i - 1], C[i], C[i + 1], C[i + 2]], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 4); for (let k = 0; k < n; k++) { const t = k / n; raw.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } raw.push(C.at(-2));
  const even = p => { const q = [0]; for (let i = 1; i < p.length; i++) q[i] = q[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const L = q.at(-1), n = Math.round(L), o = []; for (let i = 0, j = 0; i <= n; i++) { const w = L * i / n; while (j < p.length - 2 && q[j + 1] < w) j++; const f = (w - q[j]) / (q[j + 1] - q[j] || 1); o.push([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]); } return { o, L, n }; };
  let { o: pts } = even(raw); for (let r = 0; r < 14; r++) pts = pts.map((p, i) => i < 1 || i >= pts.length - 1 ? p : [0, 1].map(e => (pts[i - 1][e] + 2 * p[e] + pts[i + 1][e]) / 4)); // round off the corners
  const g = even(pts), { L, n } = g; pts = g.o;
  const h = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), K = h.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(n, i + 3), v = h[b] - h[a]; return Math.atan2(Math.sin(v), Math.cos(v)) / ((b - a) * L / n); });
  const s0 = B - L, into = s => track.wrap(s - s0 + track.len / 2) - track.len / 2, X = pts.map(p => p[0]), Z = pts.map(p => p[1]), at = (a, u) => { const f = Math.max(0, Math.min(n - 1e-6, u / L * n)), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
  const centre = u => u < 0 ? track.pose(A + u, ca) : u > L ? track.pose(B + u - L, cb) : { x: at(X, u), z: at(Z, u) };
  const uAt = (x, z) => { let m = 1e9, k = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } }); return k * L / n; };
  return {
    a: A, b: B, ca, cb, L, s0, into, uAt, pts,
    worst: Math.max(...K.map(Math.abs)), skip: s0 - A, // s jumps back on entering: the drive is longer than the piece of loop it replaces
    curv: s => { const u = into(s); return u < 0 || u > L ? 0 : at(K, u); }, scale: () => 1,
    pose(s, x = 0) { const u = into(s), p = centre(u), a = centre(u - 1), b = centre(u + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l; return { x: p.x - fz * x, z: p.z + fx * x, fx, fz }; },
    far(x, z, from = 0, to = L) { let m = 1e9; for (let i = Math.max(0, Math.round(from * n / L)); i <= Math.min(n, to * n / L); i++) m = Math.min(m, Math.hypot(X[i] - x, Z[i] - z)); return m; },
  };
}
