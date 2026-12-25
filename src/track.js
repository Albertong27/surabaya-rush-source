import { makeFork, makeUpper } from './fork.js';
import { makeTurns } from './turns.js';
import { makeStation, makeNorth, makeKota } from './branch.js';
// Road frame: s = metres along the loop, x = metres right of the centre line.
export function makeTrack(m) {
  const { n, len } = m, ds = len / n;
  const wrap = s => ((s % len) + len) % len;
  const lerp = (a, s) => {
    const f = wrap(s) / ds, i = Math.floor(f) % n, t = f - Math.floor(f);
    return a[i] + (a[(i + 1) % n] - a[i]) * t;
  };
  const lanesAt = m.hw.map(h => Math.max(2, Math.floor((2 * h - 0.7) / 3.2)));
  // real zebra crossings, plus the ones at traffic lights
  const crossings = [];
  for (const s of [...(m.zebra || []), ...(m.lights || []).map(l => l + 5)].sort((a, b) => a - b))
    if (s > 40 && s < len - 40 && (!crossings.length || s - crossings.at(-1) > 60)) crossings.push(s);
  const track = {
    crossings, lights: m.lights || [],
    isOpen: (s, side) => m.open[side < 0 ? 0 : 1][Math.floor(wrap(s) / ds) % n] === '1',
    m, n, len, ds, wrap,
    hw: s => lerp(m.hw, s),
    curv: s => lerp(m.curv, s),
    idx: s => Math.floor(wrap(s) / ds) % n,
    lanes: s => lanesAt[Math.floor(wrap(s) / ds) % n],
    laneX(s, i) {
      const L = this.lanes(s), h = this.hw(s) - 0.35;
      return ((Math.min(i, L - 1) + 0.5) / L * 2 - 1) * h;
    },
    // position and forward direction in the world
    pose(s, x = 0) {
      const px = lerp(m.x, s), pz = lerp(m.z, s);
      let fx = lerp(m.x, s + ds) - lerp(m.x, s - ds), fz = lerp(m.z, s + ds) - lerp(m.z, s - ds);
      const l = Math.hypot(fx, fz); fx /= l; fz /= l;
      return { x: px - fz * x, z: pz + fx * x, fx, fz };
    },
    street(s) {
      const i = Math.floor(wrap(s) / ds); let r = m.sec[0][1];
      for (const [k, name] of m.sec) if (k <= i) r = name;
      return r;
    },
  };
  track.fork = makeFork(track); track.upper = makeUpper(track); track.turns = makeTurns(track); track.station = makeStation(track); track.north = makeNorth(track); track.kota = makeKota(track); track.drives = [track.station, track.north, track.kota];
  // every road that is not the loop, by its number (the loop is 0)
  track.roads = { 1: track.fork, 2: track.turns[0], 3: track.turns[1], 4: track.upper, 5: track.station, 6: track.north, 7: track.kota };
  track.on = (road, s, x) => (track.roads[road] || track).pose(s, x);
  return track;
}
