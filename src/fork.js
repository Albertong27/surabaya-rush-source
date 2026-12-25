// Geometry of the roads that part from the loop, run beside it and rejoin. No graphics here, so the rules and the tests can use it.
// RIGHT: the second road on Jl. Panglima Sudirman, which passes Bambu Runcing on the other side.
// UPPER: the raised main road on Jl. Gubeng Pojok, left of the loop's lower road along the river.
// s is shared with the loop; positions on such a road are measured from its own centre line, c(s) metres right of the loop's
// (negative when it runs on the left).
// [s, metres right of the loop's centre line] from OpenStreetMap
const LINE = [[2956, 1], [2969, 10], [3188, 9.5], [3205, 13], [3214, 16], [3221, 23], [3228, 29], [3243, 35], [3266, 33], [3277, 27], [3284, 21], [3291, 15], [3299, 11], [3514, 9], [3549, 2]];
const raw = s => { if (s <= 2956) return LINE[0][1]; for (let i = 1; i < LINE.length; i++) if (s <= LINE[i][0]) { const [a, x] = LINE[i - 1], [b, y] = LINE[i]; return x + (y - x) * (s - a) / (b - a); } return LINE.at(-1)[1]; };
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const RIGHT = { id: 1, side: 1, S0: 2956, S1: 3549, HW: 4.6, MEDIAN: .7, IN: 90, OUT: 60, LANES: 3, raw, meet: () => 2.2, laneX: i => (Math.min(i, 2) - 1) * 2.9 };
// heights are estimated from Street View; the climb starts once the two roads have parted and ends before they meet
const TOP = 1.75, UP = 1893, DOWN = 2146;
const UPPER = { id: 4, side: -1, S0: 1838, S1: 2205, HW: 6, MEDIAN: .9, IN: 62, OUT: 60, LANES: 4, raw: () => 0, meet: (track, s) => track.hw(s) - 6, laneX: i => ((Math.min(i, 3) + .5) / 2 - 1) * 5.65, y: s => TOP * Math.min(ease((s - UP) / 55), ease((DOWN - s) / 50)) };
export const makeUpper = track => makeFork(track, UPPER);
export function makeFork(track, { id, side, S0, S1, HW, MEDIAN, IN, OUT, LANES, raw, meet, laneX, y } = RIGHT) {
  const A = S0 - 40, N = S1 + 40 - A, C = [], M = [], K = [], F = [];
  const base = s => { let a = 0, n = 0; for (let k = -18; k <= 18; k += 2) { const w = 19 - Math.abs(k); a += Math.max(raw(s + k), track.hw(s) + MEDIAN + HW) * w; n += w; } const f = Math.min(ease((s - S0) / IN), ease((S1 - s) / OUT)); return side * (a / n * f + meet(track, s) * (1 - f)); };
  for (let i = 0; i <= N; i++) C[i] = base(A + i);
  const at = (a, s) => { const f = Math.max(0, Math.min(N - 1e-6, track.wrap(s) - A)), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
  const c = s => at(C, s), P = Array.from({ length: N + 1 }, (_, i) => track.pose(A + i, C[i]));
  for (let i = 0; i <= N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); M[i] = l / (Math.min(N, i + 1) - Math.max(0, i - 1)); F[i] = [(b.x - a.x) / l, (b.z - a.z) / l]; }
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 7), b = Math.min(N, i + 7), [ax, az] = F[a], [bx, bz] = F[b]; let len = 0; for (let k = a; k < b; k++) len += M[k]; K[i] = Math.asin(Math.max(-1, Math.min(1, ax * bz - az * bx))) / len; }
  const Q = [0]; for (let i = 1; i <= N; i++) Q[i] = Q[i - 1] + (M[i - 1] + M[i]) / 2; // real metres along this road
  const has = s => (s = track.wrap(s)) > S0 && s < S1, gap = s => side * c(s) - HW - track.hw(s), high = y ? s => y(track.wrap(s)) : () => 0;
  return {
    id, side, s0: S0, s1: S1, in: IN, out: OUT, y: high, hw: HW, lanes: LANES, has, c, gap,
    // room for a vehicle this wide to be on either road: the choice is still open
    open: (s, w) => has(s) && gap(s) <= -(w + .2),
    laneX,
    curv: s => at(K, s), along: s => at(Q, s), scale: s => at(M, s), // scale = real metres per metre of s
    pose(s, x = 0) { const p = track.pose(s, c(s) + x), a = track.pose(s - 1, c(s - 1) + x), b = track.pose(s + 1, c(s + 1) + x), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x, y: high(s), z: p.z, up: (high(s + 1) - high(s - 1)) / 2, fx: (b.x - a.x) / l, fz: (b.z - a.z) / l }; },
  };
}
