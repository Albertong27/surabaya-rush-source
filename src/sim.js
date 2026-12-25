// Game rules only: no graphics, so tools/sim-test.mjs can run them.
export const VEHICLES = {
  bicycle: { name: 'Bicycle', w: .6, l: 1.8, vmax: 12, acc: 3.4, brake: 9, steer: 4.4, resp: 11, grip: 7, hp: 1.7, mass: .5, blurb: 'Slips through anything. Breaks easily.' },
  motorbike: { name: 'Motorbike', w: .75, l: 2.0, vmax: 22, acc: 5.5, brake: 13, steer: 6.4, resp: 9, grip: 9, hp: 2.6, mass: .8, blurb: 'Fast and nimble. Two or three knocks at most.' },
  car: { name: 'Car', w: 1.8, l: 4.3, vmax: 21, acc: 4.2, brake: 12, steer: 5.4, resp: 6.5, grip: 9, hp: 4.5, mass: 1, blurb: 'Quick and forgiving. Needs a proper gap.' },
  bus: { name: 'Bus', w: 2.5, l: 10, vmax: 16, acc: 2.4, brake: 8.5, steer: 3.7, resp: 3.6, grip: 6.5, hp: 6.5, mass: 1.6, blurb: 'Wide and slow to turn. Takes a beating.' },
};
export const TRAFFIC = {
  moto: { w: .75, l: 2.0, mass: .7, share: .52, sp: [.45, .72] },
  car: { w: 1.8, l: 4.3, mass: 1, share: .22, sp: [.38, .6] },
  angkot: { w: 1.7, l: 3.9, mass: 1, share: .13, sp: [.32, .52] },
  becak: { w: 1.2, l: 2.6, mass: .6, share: .07, sp: [.22, .3] },
  bus: { w: 2.5, l: 11, mass: 1.5, share: .06, sp: [.32, .45] },
};
const AHEAD = 235, BEHIND = 55;
const turning = r => r === 2 || r === 3 || r >= 5, forked = r => r === 1 || r === 4, drive = r => r >= 5, fam = r => r >= 5 ? r : 0; // fam: traffic on a side drive is kept apart from that of the loop
// how deep two outlines cut into each other seen from above, 0 when apart
const cut = (p, a, q, b) => {
  const X = q.x - p.x, Z = q.z - p.z, k = Math.abs(p.fx * q.fx + p.fz * q.fz), n = Math.abs(p.fx * q.fz - p.fz * q.fx); let m = 9;
  const T = (d, r) => { const o = r - Math.abs(d); if (o < m) m = o; return o > 0; };
  return T(X * p.fx + Z * p.fz, (a.l + b.l * k + b.w * n) / 2) && T(Z * p.fx - X * p.fz, (a.w + b.w * k + b.l * n) / 2) && T(X * q.fx + Z * q.fz, (b.l + a.l * k + a.w * n) / 2) && T(Z * q.fx - X * q.fz, (b.w + a.w * k + a.l * n) / 2) ? m : 0;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Hazards sit in the same road frame as traffic.
export const HAZARD = { pothole: { w: 1.2, l: 1.3 }, puddle: { w: 3.4, l: 11 }, cart: { w: 1.15, l: 1.9 }, wrong: { w: .75, l: 2 }, ped: { w: .5, l: .5 } };
export const MODES = {
  rush: { name: 'Traffic rush', blurb: 'Dodge traffic. Too many knocks end the run.' },
  law: { name: 'Obey the law', blurb: 'Stop at red, keep to the limit, signal before changing lanes.' },
  invincible: { name: 'Invincible', blurb: 'Crash all you like. Finish when you want.' },
};
const FINE = { red: [25, 'Ran a red light'], speed: [8, 'Over the limit'], signal: [8, 'No signal'], ped: [25, 'Give way to people crossing'], crash: [20, 'Crash'] };
const LIGHT = { green: 15, yellow: 3, red: 9 }, CYCLE = 27;

// how full the roads are, chosen in the menu; `most` keeps gaps a vehicle can still use
export const DENSITY = { none: { name: 'None', k: 0 }, light: { name: 'Light', k: .5 }, normal: { name: 'Normal', k: 1 }, crowded: { name: 'Crowded', k: 1.6 } };
const MOST = 6.4;
export class Sim {
  // opts.plain turns hazards and rain off, leaving only the original driving rules
  constructor(track, key, rng = Math.random, startS = 12, opts = {}) {
    this.mode = opts.mode || 'rush'; this.law = this.mode === 'law'; this.plain = !!opts.plain; this.r2 = opts.rng2 || Math.random;
    this.hazards = []; this.wet = 0; this.raining = false; this.rainAt = 22 + this.r2() * 40; this.rainEnd = 0; this.clock0 = opts.clock ?? this.r2();
    this.licence = 100; this.signal = 0; this.signalT = 0; this.overT = 0; this.limitGrace = 0; this.waited = -1; this.faults = 0;
    this.t = track; this.rng = rng; this.key = key; this.spec = VEHICLES[key];
    this.fk = !this.plain; this.turns = this.plain ? [] : [...track.turns, ...track.drives]; this.st = null; this.lit = {}; this.skipped = 0; // a vehicle's `road` is 0 (the loop), 1 (right road at Bambu Runcing), 2-3 (a right turn), 4 (upper road at Gubeng Pojok) 5 (the drive to Stasiun Gubeng) 6 (the drive to Tugu Pahlawan) or 7 (the drive to Kota Lama, which leaves road 6)
    this.p = { road: 0, s: startS, x: track.laneX(startS, 1), vx: 0, v: 0, w: this.spec.w, l: this.spec.l, hp: this.spec.hp };
    this.k = (DENSITY[opts.traffic] || DENSITY.normal).k; const on = !this.plain && track.roads[opts.road]; if (on) { this.p.road = on.id; this.p.x = on.laneX(1); } // may start on a side road
    this.pick(); this.start = startS; this.time = 0; this.score = 0; this.bonus = 0; this.near = 0; this.combo = 0; this.comboT = 0;
    this.inv = 0; this.over = false; this.events = []; this.cars = []; this.nextId = 1;
    this.nextHz = startS + this.spec.vmax * 14; this.crossed = new Set(); this.lane = track.lanes(startS) > 1 ? 1 : 0; this.laneL = track.lanes(startS); this.limit = this.limitAt(startS);
    if (on) { this.laneL = on.lanes; this.lane = on.lanes > 1 ? 1 : 0; }
    if (on && drive(on.id)) { const end = startS - on.into(startS) + on.L - 6, a = startS + 24, b = Math.min(end, startS + AHEAD), n = Math.round(this.dense(this.law ? 1.7 : 2.7) * Math.max(0, b - a) / 100 * on.lanes); for (let i = 0; i < n * 3 && this.cars.length < n; i++) this.spawn(a + this.r2() * (b - a), on.id); this.lit.on = true; return; }
    const N = this.targetCount();
    for (let i = 0; i < N * 3 && this.cars.length < N; i++) this.spawn(this.p.s + 24 + rng() * (AHEAD - 24));
    if (this.fk) for (let i = 0; i < 24 && this.count(this.fkAt(startS).id) < this.targetCount1(); i++) { const s = this.fkSpan(this.r2()); if (!on || s > startS + 24) this.spawn(s, this.fkAt(startS).id); }
  }
  // the side drive that matters now: the one the player is on, or the nearest
  pick() { if (this.plain) return; const t = this.t, p = this.p, gap = s => { const d = t.wrap(s - p.s); return Math.min(d, t.len - d); }; this.st = drive(p.road) ? t.roads[p.road] : t.drives.filter(d => !d.from).reduce((a, b) => Math.min(gap(b.a), gap(b.b)) < Math.min(gap(a.a), gap(a.b)) ? b : a); }
  // the second road nearest to s; the two lie far enough apart that only one ever matters
  fkAt(s) { return this.t.wrap(s) < 2580 ? this.t.upper : this.t.fork; }
  // road frame helpers: the same questions, answered for whichever road a vehicle is on
  hw(o, s = o.s) { return o.road ? this.t.roads[o.road].hw : this.t.hw(s); }
  curv(o, s) { return o.road ? this.t.roads[o.road].curv(s) : this.t.curv(s); }
  lanes(o) { return o.road ? this.t.roads[o.road].lanes : this.t.lanes(o.s); }
  laneX(o, i, s = o.s) { return o.road ? this.t.roads[o.road].laneX(i) : this.t.laneX(s, i); }
  // metres of road covered by one metre of s
  m(o) { return forked(o.road) ? this.t.roads[o.road].scale(o.s) : 1; }
  abs(o) { return o.road ? o.x + this.t.roads[o.road].c(o.s) : o.x; }
  // outer edge on the second road's side: runs on over that road while the two are still one wide surface
  edge(o) { const h = this.hw(o), f = this.fk && this.fkAt(o.s); return !o.road && f && (o.free || f.open(o.s, o.w)) ? Math.max(h, f.side * f.c(o.s) + f.hw) : h; }
  sd(o) { return this.fkAt(o.s).side; }
  // a turn meets the loop at an angle, so there the two are compared by where they really are
  spot(o) { if (o.qs !== o.s || o.qx !== o.x || o.qr !== o.road) { o.q = this.t.on(o.road, o.s, o.x); o.qs = o.s; o.qx = o.x; o.qr = o.road; } return o.q; }
  seen(a, b, side) { const p = this.spot(a), q = this.spot(b), x = p.x - q.x, z = p.z - q.z; if (x * x + z * z > 2500 || p.fx * q.fx + p.fz * q.fz < .5) return side ? 99 : 1e3; return side ? z * q.fx - x * q.fz : x * q.fx + z * q.fz; }
  ds(a, b) { return a.road !== b.road && (turning(a.road) || turning(b.road)) ? this.seen(a, b, false) : a.road && a.road === b.road ? (forked(a.road) && Math.abs(a.s - b.s) < 80 ? this.t.roads[a.road].along(a.s) - this.t.roads[a.road].along(b.s) : a.s - b.s) : a.s - b.s; }
  // sideways distance; vehicles on different roads only meet where the roads are one surface
  dx(a, b) { return a.road === b.road ? a.x - b.x : turning(a.road) || turning(b.road) ? this.seen(a, b, true) : a.road && b.road || this.t.roads[a.road || b.road].gap((a.s + b.s) / 2) > -.3 ? 99 : this.abs(a) - this.abs(b); }
  // called after every move: settles which road a vehicle is on
  choose(o) {
    if (!this.fk) return false; const f = this.fkAt(o.s), was = o.road;
    if (turning(was)) { const r = this.t.roads[was]; if (r.into(o.s) >= r.L) { o.x += r.cb; o.road = r.from || 0; return true; } }
    if (!was || drive(was)) for (const r of this.turns) { if ((r.from || 0) !== was) continue; // the lanes on that side turn off
      const d = this.t.wrap(o.s - r.a); if (d > 5) { if (o.at === r.id) o.at = 0; continue; } if (o.at === r.id) continue; o.at = r.id; if (d > 1.5 || (r.side || 1) * o.x < r.over || (drive(r.id) && o !== this.p && o.id % 2)) continue; // half the traffic in that lane takes a side drive
      o.at = 0; o.s += r.skip; o.x -= r.ca; o.road = r.id; if (o === this.p) { this.pick(); this.skipped += r.skip; this.nextHz += r.skip; for (const c of [...this.cars, ...this.hazards]) this.place(c); } else this.place(o); return true;
    }
    if (turning(was)) return false;
    const open = f.open(o.s, o.w);
    if (o.road) { if (open || !f.has(o.s)) { o.x += f.c(o.s); o.road = 0; o.free = open; } }
    else if (open) o.free = true;
    else if (o.free) { o.free = false; if (f.has(o.s) && f.side * o.x > (this.t.hw(o.s) + f.side * f.c(o.s) - f.hw) / 2) { o.x -= f.c(o.s); o.road = f.id; } }
    return was !== o.road;
  }
  // The junction is passed twice in a lap, so near it the traffic of the other pass is kept alive too.
  other() {
    const t = this.t, p = this.p; if (!this.turns.length) return null; const u = t.wrap(p.s + 300) - 300, J = [965, 2872];
    for (const i of [0, 1]) { const d = u - J[i]; if (d > -200 && d < 75) return [p.s - d + t.wrap(J[1 - i] - J[i]) - 110, p.s - d + t.wrap(J[1 - i] - J[i]) + Math.max(90, Math.min(AHEAD, AHEAD + d))]; }
    return null;
  }
  // Stretches kept alive besides the one around the player: where the side drive begins and ends, and the loop as seen from it.
  windows() {
    const p = this.p, t = this.t, len = t.len, o = [], near = s => p.s + t.wrap(s - p.s + len / 2) - len / 2; if (!this.st) return o; const on = drive(p.road);
    if (on) { const r = this.st, road = r.from || 0, u = r.into(p.s), end = p.s - u + r.L; if (u < 240) o.push({ road, lo: end - (r.b - r.a) - 60, hi: Math.min(end + 60, end - (r.b - r.a) + 130) }); if (end - p.s < AHEAD) o.push({ road, lo: end - 180, hi: p.s + AHEAD, fill: true, far: this.r2() < .6 }); }
    for (const r of on ? t.drives.filter(d => d.from === p.road) : [this.st]) {
      const a = near(r.a), b = near(r.b), d = a - p.s; if (d > -60 && d < AHEAD) o.push({ road: r.id, at: 'start', lo: a + r.skip, hi: a + r.skip + Math.max(50, AHEAD - d), fill: true, far: true });
      if (b - p.s > -BEHIND && b - p.s < AHEAD) o.push({ road: r.id, lo: b - 170, hi: b, fill: true });
    } return o;
  }
  // 1: around the player, 2: on a stretch kept alive elsewhere, 0: gone. Also puts s on the same lap as the player's.
  place(o) {
    const len = this.t.len, k = Math.round((this.p.s - o.s) / len) * len, on = fam(o.road); if (on === fam(this.p.road) && o.s + k > this.p.s - BEHIND && o.s + k < this.p.s + AHEAD + 30) { o.s += k; return 1; }
    for (const z of this.windows()) if (z.road === on) { const u = this.t.wrap(o.s - z.lo); if (u < z.hi - z.lo + 20) { o.s = z.lo + u; return 2; } }
    if (on) return 0; const w = this.other(); if (w) { const u = this.t.wrap(o.s - w[0]); if (u < w[1] - w[0] + 30) { o.s = w[0] + u; return 2; } } return 0;
  }
  count(road) { let n = 0; for (const c of this.cars) if (c.road === road) n++; return n; }
  countMain() { let n = 0; for (const c of this.cars) if (!forked(c.road) && c.s > this.p.s - BEHIND && c.s < this.p.s + AHEAD + 30) n++; return n; }
  // stretch of the second road in view, for its own traffic
  fkRange() { const f = this.fkAt(this.p.s), lap = this.p.s - this.t.wrap(this.p.s); return [Math.max(lap + f.s0 + f.in + 5, this.p.s - BEHIND + 4), Math.min(lap + f.s1 - f.out - 15, this.p.s + AHEAD)]; }
  fkSpan(u) { const [a, b] = this.fkRange(); return a + Math.max(0, b - a) * u; }
  dense(perLane) { return this.k > 1 ? Math.max(perLane, Math.min(MOST, perLane * this.k)) : perLane * this.k; }
  targetCount1() { const [a, b] = this.fkRange(), per = this.law ? 1.7 : Math.min(4.6, 2.8 + .45 * this.level); return b > a ? Math.round(this.dense(per) * this.fkAt(this.p.s).lanes * (b - a) / 100) : 0; }
  get dist() { return this.p.s - this.start - this.skipped; }
  // difficulty: +1 for every ~50 s at top speed (about 1 km by motorbike or car)
  get level() { return this.dist / (this.spec.vmax * 50); }
  get clock() { return (this.clock0 + this.time / 230) % 1; }
  get state() { return this.law ? this.licence / 100 : this.p.hp / this.spec.hp; }
  limitAt(s) { return drive(this.p.road) || this.t.lanes(s) <= 3 ? 40 : 50; }
  lightState(i) { const u = (this.time + i * 11) % CYCLE; return u < LIGHT.green ? ['green', LIGHT.green - u] : u < LIGHT.green + LIGHT.yellow ? ['yellow', LIGHT.green + LIGHT.yellow - u] : ['red', CYCLE - u]; }
  nextLight(s, road = 0) {
    if (turning(road)) { const r = this.t.roads[road], u = 14 - r.into(s), i = this.t.lights.findIndex(l => this.t.wrap(l - r.a) < 40); if (r.light && u > 0) return { d: u, i }; for (const l of r.lights || []) if (l.u > r.into(s)) return { d: l.u - r.into(s), i: l.i }; const left = r.L - r.into(s); if (left > 0) { const n = this.nextLight(r.b, r.from); return { d: n.d + left, i: n.i }; } } // lights beside the turn are not for it
    let d = 1e9, i = -1; this.t.lights.forEach((l, k) => { const e = this.t.wrap(l - s); if (e < d) { d = e; i = k; } }); return { d, i }; }
  targetCount() {
    const perLane = this.law ? Math.min(3, 1.7 + .15 * this.level) : Math.min(5.4, 3 + .55 * this.level);
    return Math.round(this.dense(perLane) * (AHEAD + BEHIND) / 100 * this.t.lanes(this.p.s + 80));
  }
  bendLimit(s, grip, o) { return Math.sqrt(grip / Math.max(1e-4, Math.abs(this.curv(o, s)))); }
  overlapsAny(s, x, w, l, pad, padX = .25, self = null, road = 0) {
    const q = { s, x, road };
    for (const o of this.cars) if (o !== self && Math.abs(this.ds(o, q)) < (o.l + l) / 2 + pad && Math.abs(this.dx(o, q)) < (o.w + w) / 2 + padX) return true;
    const p = this.p;
    return Math.abs(this.ds(p, q)) < (p.l + l) / 2 + pad + 3 && Math.abs(this.dx(p, q)) < (p.w + w) / 2 + padX;
  }
  spawn(s, road = 0, aside = false) {
    const r = road || aside ? this.r2 : this.rng, at = { road, s }; let k = r(), type = 'moto';
    for (const n in TRAFFIC) { if ((k -= TRAFFIC[n].share) < 0) { type = n; break; } }
    const L = this.lanes(at), T = TRAFFIC[type];
    if (type === 'bus' && this.cars.some(o => o.type === 'bus' && o.road === road && Math.abs(o.s - s) < 45)) type = 'car';
    const D = TRAFFIC[type];
    // slow vehicles keep left, as they do in Indonesia
    let lane = type === 'becak' ? 0 : type === 'bus' || type === 'angkot' ? Math.floor(r() * Math.min(2, L)) : Math.floor(r() * L);
    let off = type === 'moto' ? (r() - .5) * 2.6 : (r() - .5) * .3;
    const h = this.hw(at) - D.w / 2 - .3, x = clamp(this.laneX(at, lane) + off, -h, h);
    if (this.overlapsAny(s, x, D.w, D.l, 5, .25, null, road)) return null;
    if (this.fk) { const q = this.t.on(road, s, x); if (this.cars.some(o => o.road !== road && cut(q, { w: D.w + .6, l: D.l + 4 }, this.spot(o), o))) return null; }
    const f = D.sp[0] + r() * (D.sp[1] - D.sp[0]) + lane / L * .06, v0 = this.spec.vmax * f;
    const c = { id: this.nextId++, type, road, s, x, lane, off, v0, v: v0 * .9, vx: 0, w: D.w, l: D.l, mass: D.mass, sig: 0, sigT: 0, think: 1 + r() * 4, passed: s < this.p.s, hit: false, tint: r() };
    this.cars.push(c); return c;
  }
  step(dt, input) {
    if (this.over) return;
    const front = this.p.s + this.p.l / 2, road = this.p.road; this.pick();
    this.time += dt; if (!this.plain) this.weather(dt);
    this.drive(dt, input); this.traffic(dt); this.collide(dt); this.populate();
    if (!this.plain && !this.over) this.stepHazards(dt);
    if (this.law && !this.over) this.police(dt, front, road);
    if ((this.comboT -= dt) < 0) this.combo = 0;
    this.score = Math.floor(this.dist) + this.bonus;
  }
  drive(dt, { steer = 0, brake = false, gas = false }) {
    // a wet road means longer braking, slower steering and more drift; a dry one changes nothing
    const p = this.p, t = this.t, W = this.wet, c = W ? { ...this.spec, brake: this.spec.brake * (1 - .3 * W), resp: this.spec.resp * (1 - .45 * W), grip: this.spec.grip * (1 - .15 * W) } : this.spec;
    let vt = c.vmax * (this.law ? 1 : Math.min(1.45, .8 + .13 * this.level));
    for (let d = 0; d <= 36; d += 6) vt = Math.min(vt, Math.sqrt(this.bendLimit(p.s + d, c.grip, p) ** 2 + 2 * c.brake * .5 * d));
    if (brake) p.v = Math.max(0, p.v - c.brake * dt);
    else if (this.law && !gas && p.v <= vt) p.v = Math.max(0, p.v - 1.3 * dt);
    else if (p.v < vt) p.v = Math.min(vt, p.v + c.acc * (1.25 - .6 * p.v / c.vmax) * dt);
    else p.v = Math.max(vt, p.v - c.brake * .6 * dt);
    const drift = -this.curv(p, p.s) * p.v * p.v * .13 * (1 + W);
    const want = steer * c.steer * clamp(p.v / 5, 0, 1) + drift;
    p.vx += (want - p.vx) * Math.min(1, c.resp * dt);
    if (p.v < .3) p.vx *= .5;
    p.x += p.vx * dt; p.s += p.v * dt / this.m(p);
    if (this.choose(p)) this.events.push({ type: 'road', road: p.road });
    const h = this.hw(p) - p.w / 2 - .1; this.scrape = false;
    if (p.free && this.sd(p) * p.x > h) p.x = this.sd(p) * Math.min(Math.abs(p.x), this.edge(p) - p.w / 2 - .1); // still on the shared surface
    else if (Math.abs(p.x) > h) { p.x = Math.sign(p.x) * h; p.vx = 0; if (p.v > c.vmax * .45) { p.v -= c.brake * .55 * dt; this.scrape = true; } }
    this.inv = Math.max(0, this.inv - dt);
  }
  // neighbours that touch make room, unless that pushes them into a third
  part(a, b, sx, ox, dt) {
    const d = Math.min(ox / 2, .8 * dt) * (sx < 0 ? -1 : 1), back = a.s < b.s ? a : b, over = Math.abs(a.s - b.s) < (a.l + b.l) / 2; back.v = Math.max(0, back.v - (over ? 3 : 9) * dt);
    for (const [c, e] of [[a, d], [b, -d]]) { const h = this.hw(c) - c.w / 2 - .1; if (!c.free && Math.abs(c.x + e) > h) continue; const q = this.t.on(c.road, c.s, c.x + e); let ok = true; for (const o of this.withMe) { if (o === a || o === b || Math.abs(o.s - c.s) > 14 && o.road === c.road) continue; const w = this.spot(o); if (Math.abs(w.x - q.x) + Math.abs(w.z - q.z) < 14 && cut(q, c, w, o) > cut(this.spot(c), c, w, o)) { ok = false; break; } } if (ok) c.x += e; }
  }
  // Ahead of a place where two roads join, each stream keeps to its own side. Returns [first lane, last lane, metres to go], or null.
  side(c) {
    const t = this.t; this.joins ??= this.turns.map(r => {
      const B = r.from ? t.roads[r.from] : t, q = B.pose(r.b - 18), o = r.pose(r.s0 + r.L - 18), L = r.from ? B.lanes : t.lanes(r.b + 12), left = (o.x - q.x) * -q.fz + (o.z - q.z) * q.fx < 0;
      return { r, L, left, n: Math.max(1, Math.floor(L / 2)) };
    });
    for (const j of this.joins) { const { r, left, n } = j; if (!j.busy && c.road !== r.id) continue; // nobody is coming: no need to move over
      const mine = c.road === r.id, d = mine ? r.L - r.into(c.s) : c.road === (r.from || 0) ? t.wrap(r.b - c.s) : 999; if (d > 130) continue;
      const L = this.lanes(c); return mine === left ? [0, Math.min(L, mine ? n : L - n) - 1, d] : [Math.max(0, mine ? L - n : n), L - 1, d];
    } return null;
  }
  // Two roads that join: how far o is ahead of c on the way to the point where they meet (or away from where they part),
  // when both are heading for the same strip of road. 0 = they do not concern each other.
  zip(o, c) {
    const t = this.t; for (const r of [t.roads[c.road], t.roads[o.road]]) {
      if (!r || !turning(r.id)) continue; const a = r.id === c.road ? c : o, b = a === c ? o : c; if (b.road !== (r.from || 0)) continue;
      const near = (x, y) => Math.abs(x) < (o.w + c.w) / 2 + .35 ? y : 0, half = t.len / 2;
      const da = r.L - r.into(a.s), db = t.wrap(r.b - b.s + half) - half; if (da < 32 && db < 32 && db > -14) return near(a.x + r.cb - b.x, a === c ? da - db : db - da);
      const ua = r.into(a.s), ub = t.wrap(b.s - r.a + half) - half; if (ua < 13 && ub > -26 && ub < 13) return near(a.x + r.ca - b.x, a === c ? ub - ua : ua - ub);
    } return 0;
  }
  // moves nobody into somebody else: what would deepen an overlap is undone, sideways first, then forwards
  guard(c, was, s0, x0, road0, dt) {
    if (c.road !== road0) return; const all = this.withMe, now = this.spot(c), P = (s, x) => this.t.on(c.road, s, x); let worst = null;
    const hit = (q, ahead) => { for (const o of all) { if (o === c) continue; const b = this.spot(o), R = (c.l + o.l) / 2 + 1; if (Math.abs(b.x - q.x) > R || Math.abs(b.z - q.z) > R || (ahead && (b.x - was.x) * was.fx + (b.z - was.z) * was.fz < 0)) continue; const d = cut(q, c, b, o); if (d > .01 && d > cut(was, c, b, o) + 1e-5) return o; } return null; };
    if (!(worst = hit(now))) { c.held = 0; return; }
    if (c.push > 0 && worst !== this.p && !(worst.push > 0)) { worst.dir = c.dir; worst.speed = c.speed * .8; worst.push = .35; worst.sig = 0; worst.turn = 0; } // hand the shove on
    if (c.x !== x0 && !hit(P(c.s, x0), true)) {
      c.x = x0; c.vx = 0; const end = q => Math.abs(x0) + c.w / 2 - this.edge({ road: c.road, free: true, s: q, w: c.w });
      if (c.free && !c.turn && end(c.s + 14) > 0) { // two roads close up into one and somebody is alongside: drop back and slot in behind
        const out = end(c.s) > 0; if (out) c.held = (c.held || 0) + dt;
        if (out && c.held > 1.5) { c.v = Math.min(c.v, 2.5); return; } // the neighbour may be waiting for this one: creep on until there is room
        c.v = Math.min(c.v, Math.max(1.5, c.v - 9 * dt)); if (out) { c.s = s0; return; }
      }
      c.held = 0; return;
    }
    if (!(worst = hit(now, true))) { c.held = 0; return; } // only what is in front can stop a vehicle
    if ((c.held = (c.held || 0) + dt) > 4 && (this.zip(worst, c) || c.id - worst.id) < 0) return; // two that wait for each other: the one in front goes
    if (hit(P(s0, c.x))) { c.x = x0; c.vx = 0; } c.s = s0; c.v = Math.min(c.v, Math.max(0, worst.v * .8));
  }
  // The player hit c: shove it to the side that has room, heavy ones slower. In a packed crowd it pushes its neighbours along.
  shove(c, dx) {
    if (c.push > 0) return; const p = this.p, h = this.hw(c) - c.w / 2 - .1, need = d => (c.w + p.w) / 2 + .3 - d * dx, fits = d => Math.abs(c.x + d * need(d)) <= h || c.x * d < 0;
    const free = d => fits(d) && !this.cars.some(o => o !== c && Math.abs(this.ds(o, c)) < (o.l + c.l) / 2 + .3 && this.dx(o, c) * d > 0 && Math.abs(this.dx(o, c)) < (o.w + c.w) / 2 + need(d));
    const a = dx < 0 || (!dx && c.x < 0) ? -1 : 1, d = free(a) ? a : free(-a) ? -a : fits(a) ? a : -a;
    c.dir = d; c.speed = clamp(2.4 * Math.sqrt(this.spec.mass / c.mass), 1.5, 4); c.push = clamp(need(d) / c.speed, .1, 1.8); c.sig = 0; c.turn = 0;
  }
  traffic(dt) {
    const t = this.t, p = this.p, all = this.cars;
    this.withMe = [...all, p];
    if (this.joins) for (const j of this.joins) { const near = c => c.road === j.r.id && j.r.L - j.r.into(c.s) < 110; j.busy = near(p) || all.some(near); }
    for (const c of all) {
      const was = this.fk && this.spot(c), s0 = c.s, x0 = c.x, road0 = c.road;
      let vt = Math.min(c.v0, this.bendLimit(c.s + 8, 5, c)), blocked = false;
      const lead = o => {
        if (this.fk && o.road !== c.road && (turning(o.road) || turning(c.road))) {
          const A = this.spot(o); if (Math.abs(A.x - was.x) > 60 || Math.abs(A.z - was.z) > 60) return;
          const z = this.zip(o, c); if (z) { if (z > 0) { const f = Math.max(0, o.v + (z - (o.l + c.l) / 2 - 2) * .7); if (f < vt) { vt = f; blocked = true; } } return; }
        }
        if ((!turning(o.road) && !turning(c.road) || o.road === c.road) && Math.abs(o.s - c.s) > 45) return;
        const d = this.ds(o, c), g = d - (o.l + c.l) / 2;
        if (d <= 0 || g > 26 || Math.abs(this.dx(o, c)) > (o.w + c.w) / 2 + .15) return;
        if (o.road !== c.road && o.id < c.id && (turning(o.road) || turning(c.road)) && this.ds(c, o) > 0) return; // roads at an angle: each sees the other ahead, so one of them has to go first
        const f = Math.max(0, o.v + (g - 2.5) * .7);
        if (f < vt) { vt = f; blocked = true; }
      };
      for (const o of all) if (o !== c) lead(o);
      lead(p);
      let dodgeL = -99, dodgeR = 99;
      for (const o of this.hazards) {
        if (o.hit || o.road !== c.road) continue; const g = this.ds(o, c) - (o.l + c.l) / 2;
        if (o.type === 'ped' && o.walk && g > -1 && g < 22 && Math.abs(o.x - c.x) < c.w / 2 + 1.4) vt = Math.min(vt, Math.max(0, g - 2) * .7);
        else if ((o.type === 'cart' || o.type === 'wrong') && g > -c.l - 2 && g < (o.type === 'wrong' ? 34 : 24)) { const e = (o.w + c.w) / 2 + .35; if (o.side < 0) dodgeL = Math.max(dodgeL, o.x + e); else dodgeR = Math.min(dodgeR, o.x - e); }
      }
      if (this.law) { const n = this.nextLight(c.s + c.l / 2, c.road); if (n.d < 34 && this.lightState(n.i)[0] !== 'green' && n.d > (c.v * c.v) / 18) vt = Math.min(vt, Math.max(0, n.d - 1.2) * .7); }
      if (c.late) vt = Math.min(vt, 5); // still on the wrong side close to the join: slow down and find a gap
      c.v += clamp(vt - c.v, -10 * dt, 2.6 * dt); if (c.v < 0) c.v = 0;
      c.s += c.v * dt / this.m(c);
      if (this.fk) { // some of the traffic on that side takes the second road
        const f = this.fkAt(c.s); if (!c.road && !c.free && t.wrap(c.s) < f.s0 + f.in / 3 && f.open(c.s, c.w)) c.turn = f.side * c.x > .5 && this.r2() < .6 ? 1 + Math.floor(this.r2() * f.lanes) : 0;
        if (this.choose(c)) { c.sig = 0; c.think = 2; if (turning(c.road)) { const L = this.lanes(c); c.lane = clamp(Math.floor((c.x / this.hw(c) + 1) / 2 * L), 0, L - 1); c.off = clamp(c.off, -.5, .5); } else if (c.road) { c.lane = (c.turn || 1) - 1; c.turn = 0; } else { const L = t.lanes(c.s); c.lane = clamp(Math.floor((c.x / t.hw(c.s) + 1) / 2 * L), 0, L - 1); } }
        else if (!c.free) c.turn = 0;
      }
      // change lanes only after signalling, and never into someone
      const L = this.lanes(c), K = this.fk && !c.turn ? this.side(c) : null, over = K && (c.lane < K[0] ? 1 : c.lane > K[1] ? -1 : 0);
      if (over && c.sig !== over) { c.sig = over; c.sigT = .5; }
      c.late = over && K[2] < 45;
      if (c.turn) { c.sig = 0; c.think = 2; }
      if (c.sig) {
        if ((c.sigT -= dt) <= 0) {
          const nl = clamp(c.lane + c.sig, 0, L - 1), nx = this.laneX(c, nl);
          if (nl !== c.lane && !this.overlapsAny(c.s, nx, c.w, c.l, over ? 1.5 : 5, .2, c, c.road)) c.lane = nl;
          c.sig = 0; c.think = (2.5 + this.rng() * 6) / (1 + .25 * this.level);
        }
      } else if ((c.think -= dt * (blocked ? 3 : 1)) < 0 && (c.type !== 'becak' || (this.fk && c.lane && !K))) { // a becak only goes back to the slow lane
        const dir = c.type === 'becak' || this.rng() < .5 ? -1 : 1, nl = c.lane + dir;
        if (nl >= (K ? K[0] : 0) && nl <= (K ? K[1] : L - 1)) { c.sig = dir; c.sigT = c.type === 'moto' ? .7 : 1.1; } else c.think = 1.5;
      }
      const h = this.hw(c) - c.w / 2 - .25;
      const tx = c.turn ? this.fkAt(c.s).c(c.s) + this.fkAt(c.s).laneX(c.turn - 1) : clamp(clamp(this.laneX(c, c.lane) + (K ? clamp(c.off, -.6, .6) : c.off), dodgeL, Math.max(dodgeL, dodgeR)), -h, h), lat = c.type === 'moto' ? 1.9 : 1.35;
      const want = clamp((tx - c.x) * 1.6, -lat, lat) * clamp(c.v / 2, K && K[2] < 60 && Math.abs(tx - c.x) > .3 ? .3 : 0, 1); // near a join even a waiting vehicle edges over
      if (c.push > 0) { // shoved by the player: slide aside, then carry on in the lane it ends up in
        c.push -= dt; c.vx += (c.dir * c.speed - c.vx) * Math.min(1, 14 * dt); c.sig = 0; c.think = 3;
        c.lane = clamp(Math.floor((c.x / this.hw(c) + 1) / 2 * L), 0, L - 1); c.off = clamp(c.x - this.laneX(c, c.lane), -.9, .9);
      } else c.vx += (want - c.vx) * Math.min(1, 6 * dt);
      c.x += c.vx * dt;
      if (c.free && this.sd(c) * c.x > h) c.x = this.sd(c) * Math.min(Math.abs(c.x), this.edge(c) - c.w / 2 - .25);
      else if (Math.abs(c.x) > h) c.x = Math.sign(c.x) * h;
      if (this.fk) this.guard(c, was, s0, x0, road0, dt);
    }
    // keep traffic from overlapping itself where lanes merge
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (this.fk && (a.road === b.road ? Math.abs(a.s - b.s) > 12 : turning(a.road) || turning(b.road))) continue; if ((!turning(a.road) && !turning(b.road) || a.road === b.road) && Math.abs(a.s - b.s) > 30) continue; const ov = (a.l + b.l) / 2 + .3 - Math.abs(this.ds(a, b)), sx = this.dx(a, b), ox = (a.w + b.w) / 2 + .1 - Math.abs(sx);
      if (ov > 0 && ox > 0) {
        if (this.fk) { this.part(a, b, sx, ox, dt); continue; }
        const back = (a.road !== b.road && (turning(a.road) || turning(b.road)) ? this.ds(a, b) < 0 : a.s < b.s) ? a : b; back.v = Math.max(0, back.v - 9 * dt);
        const d = Math.min(ox / 2, .8 * dt) * (sx < 0 ? -1 : 1); a.x += d; b.x -= d;
      }
    }
  }
  collide(dt) {
    const p = this.p;
    for (const c of this.cars) {
      const ds = this.ds(c, p), dx = this.dx(c, p);
      const os = (c.l + p.l) / 2 * (this.fk ? 1 : .95) - Math.abs(ds), ox = (c.w + p.w) / 2 * .92 - Math.abs(dx);
      if (os > 0 && ox > 0) {
        const rel = p.v - c.v, front = ox > .28 && ds > 0 && os < Math.max(.9, rel * .12 + .5);
        const behind = ds < 0 && os < 1.2 && ox > .28;
        let dmg = 0;
        if (behind && (c.road || p.road)) { c.s -= os / this.m(c); c.v = Math.min(c.v, p.v * .8); }
        else if (behind && this.fk) { c.s -= os; c.v = Math.min(c.v, p.v * .8); }
        else if (behind) { c.s = p.s - (c.l + p.l) / 2 * .95; c.v = Math.min(c.v, p.v * .8); }
        else if (front) {
          p.s = this.fk || c.road || p.road ? p.s - (os + .02) / this.m(p) : c.s - (c.l + p.l) / 2 * .95 - .02; dmg = (.35 + Math.max(0, rel) / 11) * c.mass;
          const m = p.w > 2 ? .6 : .25; p.v = Math.max(0, Math.min(p.v, c.v * .7 + p.v * m)); c.v += Math.max(0, rel) * .5 * Math.min(1.5, this.spec.mass / c.mass); if (this.fk) this.shove(c, dx);
        } else {
          // where the two roads close up into one, neighbours make room: being squeezed is not a crash
          if (this.fk && (p.free || c.free) && this.t.wrap(p.s) > this.fkAt(p.s).s1 - 120) { c.x += (Math.sign(dx) || 1) * Math.min(ox, 3 * dt); if (ds < 0) c.v = Math.max(0, c.v - 8 * dt); continue; }
          const dir = Math.sign(dx) || 1, share = c.mass / (c.mass + this.spec.mass);
          p.x -= dir * ox * share; c.x += dir * ox * (1 - share); p.vx = -dir * 1.6; dmg = .4 * c.mass; p.v *= .86;
        }
        if (dmg && this.inv <= 0) {
          c.hit = true; this.hurt(dmg, p.x + dx / 2, (p.s + c.s) / 2);
          if (this.over) return;
        }
        if (dmg) c.hit = true;
      }
      if (!c.passed && ds < 0) {
        c.passed = true; if (ds < -40) continue;
        const gap = Math.abs(dx) - (c.w + p.w) / 2;
        if (!c.hit && !this.law && gap < .85 && p.v - c.v > 1.5) {
          this.near++; this.combo = Math.min(5, this.combo + 1); this.comboT = 4;
          const pts = 20 * this.combo; this.bonus += pts;
          this.events.push({ type: 'near', pts, combo: this.combo, side: Math.sign(dx) });
        }
      }
    }
    const h = this.hw(p) - p.w / 2 - .1, e = p.free ? this.edge(p) - p.w / 2 - .1 : h, left = p.free && this.sd(p) < 0; p.x = clamp(p.x, left ? -e : -h, left ? h : e);
  }
  hurt(dmg, x, s, inv = 1.3, kind = 'crash') {
    const p = this.p; this.inv = inv; this.combo = 0;
    if (this.mode === 'rush') p.hp = Math.max(0, p.hp - dmg);
    this.events.push({ type: kind, power: dmg, x, s, road: p.road });
    if (this.law) { if (kind === 'crash') this.fine('crash'); }
    else if (p.hp <= .001) this.end();
  }
  end() { if (!this.over) { this.over = true; this.events.push({ type: 'over' }); } }
  fine(k) {
    const [pts, text] = FINE[k]; this.licence = Math.max(0, this.licence - pts); this.faults++;
    this.events.push({ type: 'fine', pts, text }); if (!this.licence) this.end();
  }
  reward(pts, text) { this.bonus += pts; this.near++; this.events.push({ type: 'good', pts, text }); }

  weather(dt) {
    if (this.raining) { if (this.time > this.rainEnd) { this.raining = false; this.rainAt = this.time + 45 + this.r2() * 50; } }
    else if (this.time > this.rainAt) { this.raining = true; this.rainEnd = this.time + 32 + this.r2() * 20; }
    this.wet = clamp(this.wet + (this.raining ? .16 : -.07) * dt, 0, 1);
  }
  addHazard(type, s, x, extra = {}) { this.hazards.push({ id: this.nextId++, type, road: 0, s, x, v: 0, vx: 0, w: HAZARD[type].w, l: HAZARD[type].l, mass: .6, side: Math.sign(x) || 1, tint: this.r2(), hit: false, passed: false, ...extra }); }
  spawnHazard(s) {
    const r = this.r2, L = this.level, h = this.t.hw(s), bag = ['pothole', 'pothole', 'pothole'];
    if (L > .3 && !this.t.isOpen(s, -1) && Math.abs(this.t.curv(s)) < .01) bag.push('cart', 'cart');
    if (L > .7 && this.k) bag.push('wrong', 'wrong');
    if (this.wet > .4) bag.push('puddle', 'puddle', 'puddle', 'puddle');
    const type = bag[Math.floor(r() * bag.length)], W = HAZARD[type].w;
    if (type === 'pothole') this.addHazard(type, s, (r() * 2 - 1) * (h - 1.2));
    else if (type === 'puddle') { const e = r() < .7 ? -1 : 1; this.addHazard(type, s, e * (h - W / 2)); }
    else if (type === 'cart') this.addHazard(type, s, -(h - W / 2 - .1));
    else { const e = r() < .65 ? -1 : 1; this.addHazard(type, s, e * (h - .65), { v: -this.spec.vmax * .28 }); }
  }
  // a side drive: the same mix, on its own road
  spawnHazard5(s) {
    const r = this.r2, h = this.st.hw, L = this.level, bag = ['pothole', 'pothole', 'pothole']; if (Math.abs(this.st.curv(s)) < .01) { if (L > .3) bag.push('cart', 'cart'); if (L > .7 && this.k) bag.push('wrong'); } if (this.wet > .4) bag.push('puddle', 'puddle', 'puddle');
    const type = bag[Math.floor(r() * bag.length)], W = HAZARD[type].w, e = r() < .5 ? -1 : 1;
    this.addHazard(type, s, type === 'pothole' ? (r() * 2 - 1) * (h - 1.2) : type === 'cart' ? -(h - W / 2 - .1) : e * (h - (type === 'wrong' ? .65 : W / 2)), { road: this.st.id, ...(type === 'wrong' && { v: -this.spec.vmax * .28 }) });
  }
  // the second road gets its own share, so neither choice is the easy one
  spawnHazard1(s) {
    const r = this.r2, f = this.fkAt(s), h = f.hw, bag = ['pothole', 'pothole', 'pothole']; if (this.level > .7 && this.k) bag.push('wrong', 'wrong'); if (this.wet > .4) bag.push('puddle', 'puddle', 'puddle');
    const type = bag[Math.floor(r() * bag.length)], e = r() < .5 ? -1 : 1;
    this.addHazard(type, s, type === 'pothole' ? (r() * 2 - 1) * (h - 1.2) : e * (h - (type === 'wrong' ? .65 : HAZARD.puddle.w / 2)), { road: f.id, ...(type === 'wrong' && { v: -this.spec.vmax * .28 }) });
  }
  stepHazards(dt) {
    const p = this.p, t = this.t, c = this.spec;
    // steady trickle: one every 6-10 seconds, a little faster later on
    const five = drive(p.road), end = five ? p.s - this.st.into(p.s) + this.st.L : 0;
    while (p.s + AHEAD > this.nextHz) { if (five && this.nextHz < end) { if (this.nextHz < end - 40) this.spawnHazard5(this.nextHz); } else this.spawnHazard(this.nextHz); if (this.fk && !five) { const f = this.fkAt(this.nextHz), u = t.wrap(this.nextHz); if (u > f.s0 + f.in + 10 && u < f.s1 - f.out - 20) this.spawnHazard1(this.nextHz); } this.nextHz += c.vmax * (5.5 + this.r2() * 5) / (1 + .12 * this.level); }
    if (five && this.level > .35) for (const u of this.st.crossings) { const s = end - this.st.L + u, k = 's' + Math.round(s); if (s - p.s < AHEAD - 15 && s - p.s > 60 && !this.crossed.has(k)) { this.crossed.add(k); if (this.r2() < .8) { const e = this.r2() < .5 ? -1 : 1; this.addHazard('ped', s, e * (this.st.hw + .9), { walk: false, road: p.road }); } } }
    if (this.level > .35 && !five) for (const z of t.crossings) {
      const s = p.s + t.wrap(z - p.s), k = Math.round(s);
      if (s - p.s < AHEAD - 15 && s - p.s > 60 && !this.crossed.has(k)) {
        this.crossed.add(k);
        if (this.r2() < .75) { const e = this.r2() < .5 ? -1 : 1, n = this.r2() < .4 ? 2 : 1; for (let i = 0; i < n; i++) this.addHazard('ped', s + i * .9 - .4, e * (t.hw(s) + .9 + i * .3), { walk: false }); }
        const f = this.fk && this.fkAt(s); if (f && f.has(s) && this.r2() < .75) { const e = this.r2() < .5 ? -1 : 1; this.addHazard('ped', s, e * (f.hw + .9), { walk: false, road: f.id }); }
      }
    }
    for (const o of this.hazards) {
      if (o.type === 'ped') {
        // they step out early enough that one side of the road is always still free
        if (!o.walk && !o.done && o.s - p.s < Math.max(this.law ? 34 : 20, p.v * 3.6)) { o.walk = true; o.vx = -o.side * 1.45; }
        if (o.walk) { o.x += o.vx * dt; if (Math.abs(o.x) > this.hw(o) + 1.1 && Math.sign(o.x) === Math.sign(o.vx)) { o.walk = false; o.done = true; o.vx = 0; } }
      } else if (o.type === 'wrong' && !o.hit) { o.s += o.v * dt / this.m(o); if (forked(o.road) && this.t.roads[o.road].gap(o.s) < .2) o.s = -1e4; const h = this.hw(o) - .65; o.x += clamp(o.side * h - o.x, -2 * dt, 2 * dt); }
      const ds = this.ds(o, p), dx = this.dx(o, p);
      if (!o.hit && Math.abs(ds) < (o.l + p.l) / 2 * .92 && Math.abs(dx) < (o.w + p.w) / 2 * .88) {
        const fresh = this.inv <= 0;
        if (o.type === 'puddle') {
          if (p.v > c.vmax * .5) { p.v -= c.brake * .55 * dt; if ((o.t = (o.t || 0) - dt) < 0) { o.t = .22; this.events.push({ type: 'splash', x: p.x, s: p.s, road: p.road }); } }
        } else if (o.type === 'pothole') {
          o.hit = true; if (p.v > 3) { p.v *= .8; p.vx += (this.r2() < .5 ? -1 : 1) * 1.3; if (fresh) this.hurt(.25, o.x, o.s, .5, 'bump'); }
        } else {
          o.hit = true; const rel = p.v - o.v;
          p.v *= o.type === 'ped' ? .55 : p.w > 2 ? .6 : .35;
          if (o.type === 'ped') { o.walk = true; o.vx = (Math.sign(dx) || 1) * 4.5; }
          if (fresh) this.hurt(o.type === 'cart' ? .7 : o.type === 'ped' ? .5 : .45 + rel / 26, o.x, o.s);
          if (this.over) return;
        }
      }
      if (!o.passed && ds < -p.l / 2) {
        o.passed = true;
        if (o.road !== p.road || ds < -40) continue;
        if (this.law && o.type === 'ped' && !o.hit) {
          if (o.walk && Math.abs(o.x) < this.hw(o) && Math.abs(dx) < 3.2 && p.v > 1) this.fine('ped'); else if (this.gaveWay) { this.gaveWay = false; this.reward(50, 'Gave way'); }
        } else if (o.type === 'wrong' && !o.hit && !this.law && Math.abs(dx) - (o.w + p.w) / 2 < .85) {
          this.near++; this.combo = Math.min(5, this.combo + 1); this.comboT = 4; const pts = 20 * this.combo; this.bonus += pts; this.events.push({ type: 'near', pts, combo: this.combo, side: Math.sign(dx) });
        }
      }
      if (this.law && o.type === 'ped' && o.road === p.road && o.walk && ds > 0 && ds < 20 && p.v < 1.5) this.gaveWay = true;
    }
    this.hazards = this.hazards.filter(o => o.s > p.s - 30 && o.s < p.s + 400 || (o.s > 0 && this.place(o) === 2));
  }

  // law mode: limits, lights and signals
  police(dt, frontBefore, roadBefore) {
    const p = this.p, t = this.t;
    const lim = this.limitAt(p.s); if (lim !== this.limit) { this.limitGrace = lim < this.limit ? 4 : 0; this.limit = lim; }
    this.limitGrace -= dt;
    if (p.v * 3.6 > lim + 4 && this.limitGrace <= 0) { if ((this.overT += dt) > 1.2) { this.overT = -2.5; this.fine('speed'); } } else this.overT = Math.min(0, this.overT + dt * 2);
    const n = this.nextLight(p.road === roadBefore ? frontBefore : p.s + p.l / 2 - p.v * dt, p.road), col = n.i < 0 ? 'green' : this.lightState(n.i)[0];
    if (col === 'red' && n.d < 26 && p.v < .5) this.waited = n.i;
    if ((p.road === roadBefore ? p.s + p.l / 2 - frontBefore : p.v * dt) >= n.d && p.v > .3) { if (col === 'red') this.fine('red'); else if (this.waited === n.i) this.reward(50, 'Stopped at red'); this.waited = -1; }
    // lane changes; markings that split or merge do not count
    const L = this.lanes(p), wid = 2 * (this.hw(p) - .35) / L, u = (p.x + this.hw(p) - .35) / wid;
    if (L !== this.laneL || p.free || p.road !== roadBefore) { this.laneL = L; this.lane = clamp(Math.floor(u), 0, L - 1); }
    else if (u > this.lane + 1.2 || u < this.lane - .2) {
      const d = u > this.lane ? 1 : -1; this.lane = clamp(Math.floor(u), 0, L - 1);
      if (this.signal === d && this.signalT > .5) { if (this.time - (this.lastSig || -9) > 8) { this.lastSig = this.time; this.reward(10, 'Good signal'); } this.signalT = 0; this.signal = 0; }
      else if (Math.abs(this.curv(p, p.s)) < .02) this.fine('signal');
    }
    if (this.signal) this.signalT += dt;
  }
  setSignal(d) { this.signal = this.signal === d ? 0 : d; this.signalT = 0; }
  // Traffic for the side drives. Returns true while the player is on it: then the loop's usual filling rests.
  fillStation() {
    const p = this.p, r = this.st, on = drive(p.road), W = this.windows(), dense = this.dense(this.law ? 1.7 : Math.min(4.4, 2.7 + .4 * this.level)), seen = {};
    const fill = (key, road, lo, hi, far) => {
      seen[key] = true; let n = 0; for (const c of this.cars) if (fam(c.road) === fam(road) && c.s > lo && c.s < hi) n++; const want = Math.round(dense * (hi - lo) / 100 * (drive(road) ? this.t.roads[road].lanes : this.t.lanes(hi)));
      if (!this.lit[key]) { for (let i = 0; i < want * 2 && n < want; i++) if (this.spawn(lo + this.r2() * (hi - lo), road, true)) n++; }
      else if (n < want && far !== null) this.spawn(far ? hi - this.r2() * 12 : lo + 3, road, true);
    };
    for (const w of W) if (w.fill) fill(w.road + (w.at || 'end') + p.road, w.road, w.lo, w.hi, w.far);
    if (on) { if (this.lit[p.road + 'start' + (r.from || 0)]) this.lit.on = true; const end = p.s - r.into(p.s) + r.L, open = p.s + AHEAD < end, slow = p.v < this.spec.vmax * .4 && r.into(p.s) > BEHIND; fill('on', p.road, Math.max(end - r.L, p.s - BEHIND), Math.min(end - 6, p.s + AHEAD), slow && (!open || this.r2() < .5) ? false : open ? true : null); }
    this.lit = seen; return on;
  }
  populate() {
    const p = this.p; this.cars = this.cars.filter(c => c.s > p.s - BEHIND && c.s < p.s + AHEAD + 30 || (this.fk && this.place(c)));
    if (this.fk) this.cars = this.cars.filter(c => fam(c.road) === fam(p.road) && c.s > p.s - BEHIND && c.s < p.s + AHEAD + 30 || this.place(c));
    if (this.fk && this.fillStation()) return;
    const w = this.other(); if (w) {
      let n = 0; for (const c of this.cars) if (!forked(c.road) && c.s > w[0] && c.s < w[1] + 30) n++; const want = Math.round(this.dense(this.law ? 1.7 : Math.min(5, 2.8 + .5 * this.level)) * (w[1] - w[0]) / 100 * this.t.lanes(w[0] + 50));
      if (!this.wasNear) for (let i = 0; i < want * 2 && n < want; i++) { if (this.spawn(w[0] + this.r2() * (w[1] - w[0]), 0, true)) n++; }
      else if (n < want) this.spawn(this.r2() < .5 ? w[0] + 4 : w[1] - this.r2() * 12, 0, true);
    } this.wasNear = !!w;
    const f = this.fkAt(p.s); if (this.fk && this.count(f.id) < this.targetCount1()) { const [a, b] = this.fkRange(), lap = p.s - this.t.wrap(p.s), far = p.s + AHEAD <= lap + f.s1 - f.out - 15; if (far && b > a) this.spawn(b - this.r2() * 12, f.id); else if (b > a && a > lap + f.s0 + f.in + 6 && p.v < this.spec.vmax * .4) this.spawn(a, f.id); }
    if ((this.fk ? this.countMain() : this.cars.length) < this.targetCount()) {
      // when the player is slow, some traffic has to catch up from behind
      const slow = p.v < this.spec.vmax * .4 && this.rng() < .5;
      this.spawn(slow ? p.s - BEHIND + 4 : p.s + AHEAD - this.rng() * 12);
    }
  }
}
