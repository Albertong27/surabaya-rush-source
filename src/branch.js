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
// The drive to Kota Lama leaves the drive to Tugu Pahlawan, straight on at Jl. Tembaan: Jl. Kebon Rojo, Jl. Indrapura, Jl. Rajawali,
// past Gedung Internatio and Jembatan Merah, down Jl. Veteran and back onto Jl. Pahlawan behind the monument.
const KOTA = [[-564, -1941], [-561.5, -1953], [-556.1, -1975.3], [-543.2, -2040.5], [-538.2, -2063.8], [-531.6, -2093.4], [-529.4, -2112.9], [-529.6, -2134.2], [-531, -2153.9], [-541.3, -2209.5], [-554, -2278], [-560, -2296], [-571.7, -2310], [-588, -2316], [-604.4, -2315.4], [-629.4, -2313.4], [-648.7, -2314.5], [-679.1, -2320.5], [-705.2, -2325.4], [-728.4, -2331.6], [-761, -2341], [-781.6, -2347.9], [-795, -2355], [-819, -2375.6], [-844.8, -2400.2], [-862.9, -2419], [-952.5, -2498.9], [-1044.8, -2579.3], [-1060, -2594], [-1088.1, -2628.6], [-1118.2, -2665], [-1127.9, -2679.3], [-1141.7, -2702.4], [-1156.1, -2733.7], [-1166.8, -2763.5], [-1174.6, -2788.8], [-1194.8, -2887.5], [-1216.8, -2993.6], [-1229.5, -3103.5], [-1234, -3152.8], [-1235.5, -3186.8], [-1237.3, -3236], [-1240, -3275], [-1241, -3294], [-1238, -3310], [-1228, -3321.5], [-1213, -3325], [-1192, -3321], [-1123.2, -3304.7], [-1055.8, -3288.8], [-999.8, -3276.2], [-953.9, -3262.5], [-889.4, -3240.3], [-814.3, -3211.8], [-744.7, -3186.5], [-699.7, -3168.5], [-653.6, -3150.4], [-626, -3140.3], [-545.2, -3111.6], [-508.1, -3100], [-481, -3092.8], [-465, -3088.5], [-452.5, -3082], [-445.5, -3071], [-444.6, -3058], [-449, -3041], [-455.5, -3027.5], [-470.2, -2981.6], [-486.7, -2936.9], [-498, -2903.4], [-504.4, -2880], [-506, -2858], [-505.8, -2820.3], [-502.2, -2793.7], [-493.4, -2732.2], [-485.2, -2676], [-478.9, -2639.7], [-471.7, -2598.1], [-451.2, -2495.9], [-438.6, -2433.1], [-429.9, -2387.7], [-422.2, -2347.6], [-413.4, -2294.5], [-404.7, -2239.5], [-398.7, -2191.3], [-386.1, -2107.9], [-376.8, -2050], [-372.6, -2014], [-371.4, -1975], [-372.6, -1940], [-375.6, -1913]];
export function makeKota(track) {
  const N = track.north, nu = (x, z) => N.s0 + N.uAt(x, z), A = N.s0 + N.lights[0].u + 7, B = nu(-379.6, -1882), d = makeDrive(track, { A, B, way: KOTA, ca: 0, cb: 0, base: N }), { uAt, L, into } = d;
  const kebon = uAt(-565, -2303), indra = uAt(-670, -2319), raja = uAt(-1230, -3320), jem = uAt(-455, -3078), vet = uAt(-506, -2862), pah = uAt(-418, -2322), l1 = uAt(-426.5, -2370), l2 = uAt(-373.4, -1935), within = (u, x1, z1, x2, z2) => u > uAt(x1, z1) && u < uAt(x2, z2);
  return {
    ...d, id: 7, from: 6, side: -1, over: .3, hw: 4.9, lanes: 3, name: 'Jl. Bubutan', left: 'Kota Lama', right: 'Jl. Tembaan', laneX: N.laneX,
    crossings: [uAt(-649, -2314), uAt(-560, -3117), uAt(-452, -3042), l1 + 5],
    lights: [{ u: l1, i: 23 }, { u: l2, i: 26 }],
    names: [[60, 'Jl. Bubutan'], [kebon + 25, 'Jl. Kebon Rojo'], [indra + 40, 'Jl. Indrapura'], [raja + 40, 'Jl. Rajawali'], [jem + 30, 'Jl. Jembatan Merah'], [vet + 30, 'Jl. Veteran'], [pah + 40, 'Jl. Pahlawan']], bridge: jem,
    street(s) { const u = into(s); return u < kebon ? 'Jl. Bubutan' : u < indra ? 'Jl. Kebon Rojo' : u < raja ? 'Jl. Indrapura' : u < jem ? 'Jl. Rajawali' : u < vet ? 'Jl. Jembatan Merah' : u < pah ? 'Jl. Veteran' : 'Jl. Pahlawan'; },
    sight(s) {
      const u = into(s), t = [[-560, -1950, -529.6, -2134, 'Tugu Pahlawan on the right'], [-690, -3165, -610, -3135, 'De Javasche Bank, one street to the left'], [-610, -3135, -550, -3113, 'Gedung Internatio on the left'], [-550, -3113, -500, -3097, 'Gedung Cerutu on the right'], [-500, -3097, -450, -3050, 'Jembatan Merah ahead'], [-450, -3050, -462, -3006, 'Gedung Singa on the right'], [-462, -3006, -498, -2903, 'Kalimas river on the left'], [-404, -2235, -374, -2026, 'Tugu Pahlawan on the right']].find(q => within(u, q[0], q[1], q[2], q[3])); return t ? t[4] : '';
    },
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
// a side drive: leaves the loop (or `base`, another drive) at s = A and joins it again at s = B, with s counting up to B
function makeDrive(track, { A, B, way: WAY, ca, cb, base = track }) {
  const P0 = base.pose(A, ca), P1 = base.pose(B, cb), back = (q, d) => [q.x + q.fx * d, q.z + q.fz * d];
  const C = [back(P0, -6), [P0.x, P0.z], ...WAY, [P1.x, P1.z], back(P1, 6)], raw = [];
  for (let i = 1; i < C.length - 2; i++) { const [a, b, c, d] = [C[i - 1], C[i], C[i + 1], C[i + 2]], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 4); for (let k = 0; k < n; k++) { const t = k / n; raw.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } raw.push(C.at(-2));
  const even = p => { const q = [0]; for (let i = 1; i < p.length; i++) q[i] = q[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const L = q.at(-1), n = Math.round(L), o = []; for (let i = 0, j = 0; i <= n; i++) { const w = L * i / n; while (j < p.length - 2 && q[j + 1] < w) j++; const f = (w - q[j]) / (q[j + 1] - q[j] || 1); o.push([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]); } return { o, L, n }; };
  let { o: pts } = even(raw); for (let r = 0; r < 14; r++) pts = pts.map((p, i) => i < 1 || i >= pts.length - 1 ? p : [0, 1].map(e => (pts[i - 1][e] + 2 * p[e] + pts[i + 1][e]) / 4)); // round off the corners
  const g = even(pts), { L, n } = g; pts = g.o;
  const h = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), K = h.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(n, i + 3), v = h[b] - h[a]; return Math.atan2(Math.sin(v), Math.cos(v)) / ((b - a) * L / n); });
  const s0 = B - L, before = Math.min(track.len / 2, (track.len - L) / 2), into = s => track.wrap(s - s0 + before) - before, X = pts.map(p => p[0]), Z = pts.map(p => p[1]), at = (a, u) => { const f = Math.max(0, Math.min(n - 1e-6, u / L * n)), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
  const centre = u => u < 0 ? base.pose(A + u, ca) : u > L ? base.pose(B + u - L, cb) : { x: at(X, u), z: at(Z, u) };
  const uAt = (x, z) => { let m = 1e9, k = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } }); return k * L / n; };
  return {
    a: A, b: B, ca, cb, L, s0, into, uAt, pts,
    worst: Math.max(...K.map(Math.abs)), skip: s0 - A, // s jumps back on entering: the drive is longer than the piece of loop it replaces
    curv: s => { const u = into(s); return u < 0 || u > L ? 0 : at(K, u); }, scale: () => 1,
    pose(s, x = 0) { const u = into(s), p = centre(u), a = centre(u - 1), b = centre(u + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l; return { x: p.x - fz * x, z: p.z + fx * x, fx, fz }; },
    far(x, z, from = 0, to = L) { let m = 1e9; for (let i = Math.max(0, Math.round(from * n / L)); i <= Math.min(n, to * n / L); i++) m = Math.min(m, Math.hypot(X[i] - x, Z[i] - z)); return m; },
  };
}
