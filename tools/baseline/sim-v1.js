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
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  constructor(track, key, rng = Math.random, startS = 12) {
    this.t = track; this.rng = rng; this.key = key; this.spec = VEHICLES[key];
    this.p = { s: startS, x: track.laneX(startS, 1), vx: 0, v: 0, w: this.spec.w, l: this.spec.l, hp: this.spec.hp };
    this.start = startS; this.time = 0; this.score = 0; this.bonus = 0; this.near = 0; this.combo = 0; this.comboT = 0;
    this.inv = 0; this.over = false; this.events = []; this.cars = []; this.nextId = 1;
    const N = this.targetCount();
    for (let i = 0; i < N * 3 && this.cars.length < N; i++) this.spawn(this.p.s + 24 + rng() * (AHEAD - 24));
  }
  get dist() { return this.p.s - this.start; }
  // difficulty: +1 for every ~50 s at top speed (about 1 km by motorbike or car)
  get level() { return this.dist / (this.spec.vmax * 50); }
  targetCount() {
    const perLane = Math.min(5.4, 3 + .55 * this.level);
    return Math.round(perLane * (AHEAD + BEHIND) / 100 * this.t.lanes(this.p.s + 80));
  }
  bendLimit(s, grip) { return Math.sqrt(grip / Math.max(1e-4, Math.abs(this.t.curv(s)))); }
  overlapsAny(s, x, w, l, pad, padX = .25, self = null) {
    for (const o of this.cars) if (o !== self && Math.abs(o.s - s) < (o.l + l) / 2 + pad && Math.abs(o.x - x) < (o.w + w) / 2 + padX) return true;
    const p = this.p;
    return Math.abs(p.s - s) < (p.l + l) / 2 + pad + 3 && Math.abs(p.x - x) < (p.w + w) / 2 + padX;
  }
  spawn(s) {
    const r = this.rng; let k = r(), type = 'moto';
    for (const n in TRAFFIC) { if ((k -= TRAFFIC[n].share) < 0) { type = n; break; } }
    const L = this.t.lanes(s), T = TRAFFIC[type];
    if (type === 'bus' && this.cars.some(o => o.type === 'bus' && Math.abs(o.s - s) < 45)) type = 'car';
    const D = TRAFFIC[type];
    // slow vehicles keep left, as they do in Indonesia
    let lane = type === 'becak' ? 0 : type === 'bus' || type === 'angkot' ? Math.floor(r() * Math.min(2, L)) : Math.floor(r() * L);
    let off = type === 'moto' ? (r() - .5) * 2.6 : (r() - .5) * .3;
    const h = this.t.hw(s) - D.w / 2 - .3, x = clamp(this.t.laneX(s, lane) + off, -h, h);
    if (this.overlapsAny(s, x, D.w, D.l, 5)) return null;
    const f = D.sp[0] + r() * (D.sp[1] - D.sp[0]) + lane / L * .06, v0 = this.spec.vmax * f;
    const c = { id: this.nextId++, type, s, x, lane, off, v0, v: v0 * .9, vx: 0, w: D.w, l: D.l, mass: D.mass, sig: 0, sigT: 0, think: 1 + r() * 4, passed: s < this.p.s, hit: false, tint: r() };
    this.cars.push(c); return c;
  }
  step(dt, input) {
    if (this.over) return;
    this.time += dt; this.drive(dt, input); this.traffic(dt); this.collide(dt); this.populate();
    if ((this.comboT -= dt) < 0) this.combo = 0;
    this.score = Math.floor(this.dist) + this.bonus;
  }
  drive(dt, { steer = 0, brake = false }) {
    const p = this.p, c = this.spec, t = this.t;
    let vt = c.vmax * Math.min(1.45, .8 + .13 * this.level);
    for (let d = 0; d <= 36; d += 6) vt = Math.min(vt, Math.sqrt(this.bendLimit(p.s + d, c.grip) ** 2 + 2 * c.brake * .5 * d));
    if (brake) p.v = Math.max(0, p.v - c.brake * dt);
    else if (p.v < vt) p.v = Math.min(vt, p.v + c.acc * (1.25 - .6 * p.v / c.vmax) * dt);
    else p.v = Math.max(vt, p.v - c.brake * .6 * dt);
    const drift = -t.curv(p.s) * p.v * p.v * .13;
    const want = steer * c.steer * clamp(p.v / 5, 0, 1) + drift;
    p.vx += (want - p.vx) * Math.min(1, c.resp * dt);
    if (p.v < .3) p.vx *= .5;
    p.x += p.vx * dt; p.s += p.v * dt;
    const h = t.hw(p.s) - p.w / 2 - .1; this.scrape = false;
    if (Math.abs(p.x) > h) { p.x = Math.sign(p.x) * h; p.vx = 0; if (p.v > c.vmax * .45) { p.v -= c.brake * .55 * dt; this.scrape = true; } }
    this.inv = Math.max(0, this.inv - dt);
  }
  traffic(dt) {
    const t = this.t, p = this.p, all = this.cars;
    for (const c of all) {
      let vt = Math.min(c.v0, this.bendLimit(c.s + 8, 5)), blocked = false;
      const lead = o => {
        const g = o.s - c.s - (o.l + c.l) / 2;
        if (o.s <= c.s || g > 26 || Math.abs(o.x - c.x) > (o.w + c.w) / 2 + .15) return;
        const f = Math.max(0, o.v + (g - 2.5) * .7);
        if (f < vt) { vt = f; blocked = true; }
      };
      for (const o of all) if (o !== c) lead(o);
      lead(p);
      c.v += clamp(vt - c.v, -10 * dt, 2.6 * dt); if (c.v < 0) c.v = 0;
      c.s += c.v * dt;
      // change lanes only after signalling, and never into someone
      const L = t.lanes(c.s);
      if (c.sig) {
        if ((c.sigT -= dt) <= 0) {
          const nl = clamp(c.lane + c.sig, 0, L - 1), nx = t.laneX(c.s, nl);
          if (nl !== c.lane && !this.overlapsAny(c.s, nx, c.w, c.l, 5, .2, c)) c.lane = nl;
          c.sig = 0; c.think = (2.5 + this.rng() * 6) / (1 + .25 * this.level);
        }
      } else if ((c.think -= dt * (blocked ? 3 : 1)) < 0 && c.type !== 'becak') {
        const dir = this.rng() < .5 ? -1 : 1, nl = c.lane + dir;
        if (nl >= 0 && nl < L) { c.sig = dir; c.sigT = c.type === 'moto' ? .7 : 1.1; } else c.think = 1.5;
      }
      const h = t.hw(c.s) - c.w / 2 - .25;
      const tx = clamp(t.laneX(c.s, c.lane) + c.off, -h, h), lat = c.type === 'moto' ? 1.9 : 1.35;
      const want = clamp((tx - c.x) * 1.6, -lat, lat) * clamp(c.v / 2, 0, 1);
      c.vx += (want - c.vx) * Math.min(1, 6 * dt); c.x += c.vx * dt;
      if (Math.abs(c.x) > h) c.x = Math.sign(c.x) * h;
    }
    // keep traffic from overlapping itself where lanes merge
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], ov = (a.l + b.l) / 2 + .3 - Math.abs(a.s - b.s), ox = (a.w + b.w) / 2 + .1 - Math.abs(a.x - b.x);
      if (ov > 0 && ox > 0) {
        const back = a.s < b.s ? a : b; back.v = Math.max(0, back.v - 9 * dt);
        const d = Math.min(ox / 2, .8 * dt) * (a.x < b.x ? -1 : 1); a.x += d; b.x -= d;
      }
    }
  }
  collide() {
    const p = this.p;
    for (const c of this.cars) {
      const ds = c.s - p.s, dx = c.x - p.x;
      const os = (c.l + p.l) / 2 * .95 - Math.abs(ds), ox = (c.w + p.w) / 2 * .92 - Math.abs(dx);
      if (os > 0 && ox > 0) {
        const rel = p.v - c.v, front = ox > .28 && ds > 0 && os < Math.max(.9, rel * .12 + .5);
        const behind = ds < 0 && os < 1.2 && ox > .28;
        let dmg = 0;
        if (behind) { c.s = p.s - (c.l + p.l) / 2 * .95; c.v = Math.min(c.v, p.v * .8); }
        else if (front) {
          p.s = c.s - (c.l + p.l) / 2 * .95 - .02; dmg = (.35 + Math.max(0, rel) / 11) * c.mass;
          const m = p.w > 2 ? .6 : .25; p.v = Math.max(0, Math.min(p.v, c.v * .7 + p.v * m)); c.v += Math.max(0, rel) * .5 * Math.min(1.5, this.spec.mass / c.mass);
        } else {
          const dir = Math.sign(dx) || 1, share = c.mass / (c.mass + this.spec.mass);
          p.x -= dir * ox * share; c.x += dir * ox * (1 - share); p.vx = -dir * 1.6; dmg = .4 * c.mass; p.v *= .86;
        }
        if (dmg && this.inv <= 0) {
          p.hp = Math.max(0, p.hp - dmg); this.inv = 1.3; this.combo = 0; c.hit = true;
          this.events.push({ type: 'crash', power: dmg, x: (p.x + c.x) / 2, s: (p.s + c.s) / 2 });
          if (p.hp <= .001) { this.over = true; this.events.push({ type: 'over' }); return; }
        }
        if (dmg) c.hit = true;
      }
      if (!c.passed && c.s < p.s) {
        c.passed = true;
        const gap = Math.abs(dx) - (c.w + p.w) / 2;
        if (!c.hit && gap < .85 && p.v - c.v > 1.5) {
          this.near++; this.combo = Math.min(5, this.combo + 1); this.comboT = 4;
          const pts = 20 * this.combo; this.bonus += pts;
          this.events.push({ type: 'near', pts, combo: this.combo, side: Math.sign(dx) });
        }
      }
    }
    const h = this.t.hw(p.s) - p.w / 2 - .1; p.x = clamp(p.x, -h, h);
  }
  populate() {
    const p = this.p; this.cars = this.cars.filter(c => c.s > p.s - BEHIND && c.s < p.s + AHEAD + 30);
    if (this.cars.length < this.targetCount()) {
      // when the player is slow, some traffic has to catch up from behind
      const slow = p.v < this.spec.vmax * .4 && this.rng() < .5;
      this.spawn(slow ? p.s - BEHIND + 4 : p.s + AHEAD - this.rng() * 12);
    }
  }
}
