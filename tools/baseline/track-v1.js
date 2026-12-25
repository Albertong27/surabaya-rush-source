// Road frame: s = metres along the loop, x = metres right of the centre line.
export function makeTrack(m) {
  const { n, len } = m, ds = len / n;
  const wrap = s => ((s % len) + len) % len;
  const lerp = (a, s) => {
    const f = wrap(s) / ds, i = Math.floor(f) % n, t = f - Math.floor(f);
    return a[i] + (a[(i + 1) % n] - a[i]) * t;
  };
  const lanesAt = m.hw.map(h => Math.max(2, Math.floor((2 * h - 0.7) / 3.2)));
  return {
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
}
