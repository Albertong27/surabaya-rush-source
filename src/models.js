import * as THREE from 'three';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
// The sample shows trees, people, lamps and parked motorbikes as pictures. The places that build them stay the same: this file
// notes down where they stand (n: picture, k: size, yaw: fixed direction, otherwise it turns to the camera) and real.js draws them.
export const CUTS = [];
const TRUNK = new Set([0x6d5a45, 0x655442]), PEOPLE = ['person-woman', 'person-man', 'person-woman-2', 'person-man', 'person-vendor', 'person-woman', 'person-woman-2'], chance = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
// Collects coloured shapes into one geometry, so each vehicle is a single draw call.
export class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  cut(n, x, y, z, k = 1, yaw) { const c = { n, x, y, z, k, yaw }; (this.cuts || CUTS).push(c); return c; }
  // a street lamp at x, z with its arm towards ax, az; the light itself goes into bulbs
  lamp(bulbs, x, z, ax, az, y = .15) { const l = Math.hypot(ax - x, az - z) || 1, dx = (ax - x) / l, dz = (az - z) / l, c = this.cut('lamp-road', x, y, z, 1, Math.atan2(dz, -dx)); c.hx = x + dx * 1.95; c.hz = z + dz * 1.95; bulbs.box(.4, .05, .4, c.hx, y + 7.12, c.hz, 0xffffff); }
  tri(a, b, c, color, uvs) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    const k = col(color);
    for (const p of [a, b, c]) { this.pos.push(...p); this.nor.push(...n); this.col.push(k.r, k.g, k.b); }
    if (uvs) this.uv.push(...uvs); else this.uv.push(0, 0, 0, 0, 0, 0);
    return this;
  }
  quad(a, b, c, d, color, u) { // counter-clockwise from outside
    this.tri(a, b, c, color, u && [u[0], u[1], u[2], u[1], u[2], u[3]]);
    this.tri(a, c, d, color, u && [u[0], u[1], u[2], u[3], u[0], u[3]]); return this;
  }
  // box centred on x,z with its base at y; the top may be narrower (tw, tl) or shifted (tz)
  box(w, h, l, x, y, z, color, { tw = w, tl = l, tz = 0, top = color, rx = 0 } = {}) {
    const a = w / 2, b = l / 2, c = tw / 2, d = tl / 2, cr = Math.cos(rx), sr = Math.sin(rx);
    const f = (px, py, pz) => [x + px, y + py * cr - pz * sr, z + py * sr + pz * cr];
    const B = [f(-a, 0, b), f(a, 0, b), f(a, 0, -b), f(-a, 0, -b)], T = [f(-c, h, d + tz), f(c, h, d + tz), f(c, h, -d + tz), f(-c, h, -d + tz)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(B[i], B[j], T[j], T[i], color); }
    this.quad(T[0], T[1], T[2], T[3], top); this.quad(B[3], B[2], B[1], B[0], color);
    return this;
  }
  wheel(r, w, x, y, z, color = 0x1d1f21, hub = 0x9aa0a3, n = 10) {
    for (let i = 0; i < n; i++) {
      const p = i / n * Math.PI * 2, q = (i + 1) / n * Math.PI * 2, P = [Math.sin(p) * r, Math.cos(p) * r], Q = [Math.sin(q) * r, Math.cos(q) * r], h = w / 2;
      this.quad([x + h, y + P[1], z + P[0]], [x + h, y + Q[1], z + Q[0]], [x - h, y + Q[1], z + Q[0]], [x - h, y + P[1], z + P[0]], color);
      for (const s of [1, -1]) {
        const e = x + h * s, k = .55;
        const A = [e, y + P[1], z + P[0]], C = [e, y + Q[1], z + Q[0]], O = [e, y, z], A2 = [e + .005 * s, y + P[1] * k, z + P[0] * k], C2 = [e + .005 * s, y + Q[1] * k, z + Q[0] * k];
        if (s < 0) { this.tri(O, A, C, color); this.tri(O, A2, C2, hub); } else { this.tri(O, C, A, color); this.tri(O, C2, A2, hub); }
      }
    }
    return this;
  }
  blob(r, x, y, z, color, sy = 1) {
    const g = new THREE.IcosahedronGeometry(r, 0).attributes.position;
    for (let i = 0; i < g.count; i += 3) this.tri(...[0, 1, 2].map(k => [x + g.getX(i + k), y + g.getY(i + k) * sy, z + g.getZ(i + k)]), color);
    return this;
  }
  cyl(r, h, x, y, z, color, n = 8, r2 = r) {
    if (REAL && TRUNK.has(color)) { const t = chance(x, z), old = color === 0x655442 || (r > .25 && t < .45); this.tree = this.cut(old ? 'tree-shade' : t > .8 ? 'tree-tabebuya' : 'tree-street', x, old ? y - .4 : y, z, old ? (h + 3.2) / 10 : (h + 3.2) / 8.5 * (.92 + t * .2)); return this; }
    const P = (i, q, e) => { const a = i / n * Math.PI * 2; return [x + Math.sin(a) * q, e, z + Math.cos(a) * q]; };
    for (let i = 0; i < n; i++) { this.quad(P(i, r, y), P(i + 1, r, y), P(i + 1, r2, y + h), P(i, r2, y + h), color); this.tri([x, y + h, z], P(i, r2, y + h), P(i + 1, r2, y + h), color); }
    return this;
  }
  disc(rx, rz, y, color, n = 11, wob = 0) { const P = i => { const a = i / n * Math.PI * 2, k = 1 - wob * ((i * 7 % n) % 3) / 2; return [Math.sin(a) * rx * k, y, Math.cos(a) * rz * k]; }; for (let i = 0; i < n; i++) this.tri([0, y, 0], P(i), P((i + 1) % n), color); return this; }
  ball(r, x, y, z, color) {
    const N = 8, M = 5, P = (i, j) => { const a = i / N * Math.PI * 2, e = (j / M - .5) * Math.PI, c = Math.cos(e) * r; return [x + Math.cos(a) * c, y + Math.sin(e) * r, z - Math.sin(a) * c]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { if (j) this.tri(P(i, j), P(i + 1, j), P(i + 1, j + 1), color); if (j < M - 1) this.tri(P(i, j), P(i + 1, j + 1), P(i, j + 1), color); if (!j) this.tri(P(i, 0), P(i + 1, 1), P(i, 1), color); }
    return this;
  }
  shadow(w, l) { return this.quadFlat(w, l, .035, 0x34373a); }
  quadFlat(w, l, y, c) { const a = w / 2, b = l / 2; this.quad([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], c); return this; }
  // copy another builder in, turned by yaw
  append(o, x, y, z, yaw = 0) { if (REAL && o.who != null) { this.cut(PEOPLE[Math.floor(chance(x, z) * PEOPLE.length)], x, y, z, .95 + o.who * .08); return this; } const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < o.pos.length; i += 3) { const [a, b, d, e, f, g] = [o.pos[i], o.pos[i + 1], o.pos[i + 2], o.nor[i], o.nor[i + 1], o.nor[i + 2]]; this.pos.push(x + a * c + d * s, y + b, z - a * s + d * c); this.nor.push(e * c + g * s, f, -e * s + g * c); this.col.push(o.col[i], o.col[i + 1], o.col[i + 2]); this.uv.push(0, 0); } return this; }
  crown(r, x, y, z, color, sy = 1) {
    if (REAL) { const t = this.tree; if (t && Math.hypot(t.x - x, t.z - z) < 4 && y > t.y + 2) { if (color === 0xe9a3b4) t.n = 'tree-tabebuya'; return this; } if (y < 1.3) { this.cut('bush', x, Math.max(-.2, y - r * .75), z, r * 1.75); return this; } }
    const g = new THREE.IcosahedronGeometry(r, 1).attributes.position; for (let i = 0; i < g.count; i += 3) this.tri(...[0, 1, 2].map(k => { const X = g.getX(i + k), Y = g.getY(i + k), Z = g.getZ(i + k), w = 1 + .13 * Math.sin(X * 5.1 + Y * 3.7 + Z * 4.3 + x); return [x + X * w, y + Y * sy * w, z + Z * w]; }), color); return this; }
  get empty() { return !this.pos.length; }
  geometry(withUv = false, planar = 0) {
    if (planar) this.uv = this.pos.reduce((a, _, i) => (i % 3 === 0 && a.push(this.pos[i] / planar, this.pos[i + 2] / planar), a), []);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (withUv || planar) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere(); return g;
  }
}
const cache = new Map();
function col(c) { if (c?.isColor) return c; let k = cache.get(c); if (!k) cache.set(c, k = new THREE.Color(c)); return k; }

// Every vehicle points towards -z with its wheels on y = 0.
function rider(b, { seat, z, lean = .18, shirt, pants = 0x2b3442, head, hat = false, reach = .5, foot = .3 }) {
  b.box(.42, .56, .26, 0, seat, z, shirt, { tw: .46, tl: .24, tz: -lean });
  const hz = z - lean - .03, hy = seat + .6;
  b.box(.12, .1, .12, 0, hy - .05, hz, 0x9a6a48).ball(hat ? .15 : .19, 0, hy + .16, hz, head);
  if (hat) b.box(.62, .16, .62, 0, hy + .2, hz, 0xd9b876, { tw: .05, tl: .05 });
  else b.box(.26, .11, .05, 0, hy + .11, hz - .17, 0x20262c);
  for (const s of [-1, 1]) {
    b.box(.11, .12, reach, s * .27, seat + .3, z - lean * .6 - reach / 2, shirt, { rx: .22 });
    b.box(.16, .16, .46, s * .15, seat - .07, z - .22, pants);
    b.box(.14, seat - foot, .16, s * .17, foot, z - .4, pants);
    b.box(.13, .09, .28, s * .17, foot - .06, z - .44, 0x24211f);
  }
}
const pick = (a, t) => a[Math.floor(t * a.length) % a.length];
const PAINT = [0xf2f2ee, 0x2a2d31, 0xaeb4b8, 0xa8322b, 0x24476e, 0x7d6a55];

// motorbikes parked at the kerb: only noted down here, drawn by parked.js when the player is near
export const PARKED = [], park = (t, x, y, z, yaw) => { if (!REAL) return PARKED.push({ k: Math.floor(t * 6) % 6, x, y, z, yaw }); if (last && Math.hypot(last.x - x, last.z - z) < 1.9) return; CUTS.push(last = { n: t < .55 ? 'bikes-3' : 'bikes-2', x, y, z, k: 1 }); };
let last;
export const MODELS = {
  bicycle(t, player) {
    const b = new Builder().shadow(.7, 1.8), f = player ? 0xffc928 : 0x3a7bbf;
    b.wheel(.34, .05, 0, .34, -.56, 0x22252a, 0xc8ccd0, 12).wheel(.34, .05, 0, .34, .56, 0x22252a, 0xc8ccd0, 12);
    b.box(.06, .06, .62, 0, .72, -.12, f).box(.06, .5, .07, 0, .36, .16, f, { tz: .08 }).box(.06, .06, .5, 0, .34, .36, f).box(.06, .6, .06, 0, .36, -.52, f, { tz: .12 });
    b.box(.56, .05, .06, 0, .98, -.42, 0x2b2e31).box(.2, .08, .28, 0, .84, .24, 0x2b2e31).box(.12, .08, .03, 0, .62, .72, 0xe0301e);
    rider(b, { seat: .92, z: .2, lean: .26, shirt: 0xe8503a, pants: 0x2d3a52, head: 0xf5f3ea, foot: .34 }); return b;
  },
  motorbike(t, player) {
    const b = new Builder().shadow(.85, 2);
    const body = player ? 0xd9372b : pick([0x1f2326, 0xb52a24, 0xe9e9e4, 0x23508a, 0x3a3f44, 0x8a1f2b], t);
    const ojek = !player && t * 7 % 1 < .4, shirt = player ? 0x1f5fa8 : ojek ? 0x1fa24a : pick([0x59616a, 0xc9b28a, 0x7a3b52, 0x2e5a68, 0xb9bcbd], t * 3 % 1);
    b.wheel(.28, .13, 0, .28, -.7).wheel(.28, .15, 0, .28, .68);
    b.box(.34, .3, .95, 0, .36, .42, body, { tw: .28, tl: .9 }).box(.3, .1, .8, 0, .68, .34, 0x1b1d1f);
    b.box(.4, .62, .12, 0, .34, -.42, body, { tz: .12 }).box(.3, .1, .5, 0, .3, -.12, 0x2a2d30);
    b.box(.12, .5, .1, 0, .4, -.62, 0x74797d, { tz: .16 }).box(.62, .06, .07, 0, 1.0, -.46, 0x202326).box(.24, .2, .16, 0, .86, -.52, body);
    b.box(.18, .1, .03, 0, .92, -.61, 0xfff4cf).box(.24, .1, .04, 0, .58, .9, 0xff3b28).box(.22, .15, .02, 0, .38, .93, 0xf1f1ee);
    for (const s of [-1, 1]) b.box(.12, .09, .02, s * .36, 1.12, -.42, 0x202326);
    rider(b, { seat: .78, z: .3, lean: .1, shirt, pants: 0x30343b, head: player ? 0xffc928 : ojek ? 0x1b8a3e : pick([0x25282b, 0xe8e8e4, 0xa62f2a], t * 5 % 1), reach: .6, foot: .4 });
    if (!player && t * 13 % 1 < .3) { b.box(.4, .54, .24, 0, .78, .66, pick([0xb87a94, 0x7c93a8, 0xd9c7a2], t * 11 % 1)).ball(.18, 0, 1.48, .62, 0xe6e6e2); }
    else if (ojek && t * 17 % 1 < .6) b.box(.5, .46, .44, 0, .8, .74, 0x1fa24a, { top: 0x1b8a3e });
    return b;
  },
  car(t, player) {
    const b = new Builder().shadow(2, 4.5), c = player ? 0xffc928 : pick(PAINT, t), g = 0x27343e, mpv = !player && t * 7 % 1 < .6;
    for (const x of [-.86, .86]) for (const z of [-1.35, 1.32]) b.wheel(.32, .22, x, .32, z);
    b.box(1.78, .5, 4.25, 0, .3, 0, c, { tw: 1.72, tl: 4.05 });
    if (mpv) { b.box(1.66, .62, 3.15, 0, .8, .42, g, { tw: 1.42, tl: 2.5, tz: .16 }).box(1.44, .09, 2.52, 0, 1.42, .58, c); b.box(1.6, .1, .06, 0, .82, 2.04, c); }
    else { b.box(1.62, .52, 2.35, 0, .8, .3, g, { tw: 1.3, tl: 1.45, tz: .06 }).box(1.32, .08, 1.48, 0, 1.32, .36, c); }
    b.box(1.76, .16, .1, 0, .34, 2.1, 0x33383c).box(1.76, .16, .1, 0, .34, -2.1, 0x33383c);
    for (const s of [-1, 1]) b.box(.34, .17, .05, s * .66, .58, 2.09, 0xe52d1f).box(.36, .15, .05, s * .64, .56, -2.09, 0xfff4cf).box(.16, .12, .1, s * .94, .86, -.75, c);
    b.box(.5, .14, .03, 0, .56, 2.09, 0xf1f1ee); return b;
  },
  angkot(t) {
    const b = new Builder().shadow(1.9, 4.1), c = pick([0x2f8f5b, 0xe2b32b, 0x3a78b5, 0xc7502f], t), g = 0x25323b;
    for (const x of [-.79, .79]) for (const z of [-1.3, 1.2]) b.wheel(.29, .2, x, .29, z);
    b.box(1.64, .72, 3.85, 0, .28, 0, c, { tw: 1.6, tl: 3.75 }).box(1.58, .56, 3.5, 0, 1, .12, g, { tw: 1.42, tl: 3.1, tz: .06 }).box(1.44, .1, 3.14, 0, 1.56, .18, c);
    b.box(1.62, .12, 3.86, 0, .62, 0, 0xf4f1e6);
    for (const z of [-.5, .55, 1.68]) b.box(1.56, .52, .1, 0, 1, z, c, { tw: 1.45 });
    b.box(.9, .2, .1, 0, 1.62, -1.1, 0xf4f1e6);
    for (const s of [-1, 1]) b.box(.2, .3, .04, s * .66, .62, 1.92, 0xe52d1f).box(.24, .2, .04, s * .6, .6, -1.92, 0xfff4cf);
    b.box(.5, .14, .03, 0, .42, 1.94, 0x22262a); return b;
  },
  bus(t, player) {
    const L = player ? 10 : 11, b = new Builder().shadow(2.7, L + .2), c = player || t < .5 ? 0xc92a27 : pick([0x2c62a3, 0xe9e7df, 0x2f8a6b], t * 5 % 1), g = 0x1f2b34;
    for (const x of [-1.14, 1.14]) for (const z of [-L * .29, L * .27]) b.wheel(.48, .3, x, .48, z);
    b.box(2.48, 1.02, L, 0, .36, 0, c).box(2.4, .95, L - .1, 0, 1.38, 0, g).box(2.48, .62, L, 0, 2.33, 0, c, { tw: 2.3, tl: L - .3 }).box(2.5, .12, L + .02, 0, 1.2, 0, 0xf6f3ea);
    for (let z = -L / 2 + 2; z < L / 2 - .4; z += 1.55) b.box(2.46, .95, .12, 0, 1.38, z, c);
    b.box(1.5, .5, 3.2, 0, 2.92, L * .1, 0xdfddd5).box(1.7, .3, .06, 0, 2.42, -L / 2 - .02, 0x111417).box(1.2, .14, .05, 0, 2.5, -L / 2 - .05, 0xffb52e);
    b.box(1.3, .26, .05, 0, 2.44, L / 2, 0x111417).box(.8, .13, .05, 0, 2.5, L / 2 + .03, 0xffb52e).box(1.5, .5, .04, 0, .62, L / 2, 0x33383c);
    for (const s of [-1, 1]) b.box(.22, .5, .05, s * 1.06, .72, L / 2, 0xe52d1f).box(.4, .22, .05, s * .92, .6, -L / 2, 0xfff4cf).box(.12, .42, .2, s * 1.38, 1.75, -L / 2 - .1, 0x22262a);
    return b;
  },
  becak(t) {
    const b = new Builder().shadow(1.3, 2.6), c = pick([0xd8432f, 0x2d72a8, 0x2f9a62], t), k = pick([0xf0c23b, 0xe9e4d4, 0xe0703a], t * 3 % 1);
    for (const x of [-.52, .52]) b.wheel(.36, .06, x, .36, -.72, 0x22252a, 0xc8ccd0, 12);
    b.wheel(.36, .06, 0, .36, .92, 0x22252a, 0xc8ccd0, 12);
    b.box(.92, .42, .95, 0, .42, -.62, c).box(.92, .62, .12, 0, .84, -.16, c).box(1.0, .1, 1.0, 0, 1.72, -.55, k, { tw: .8, tl: .8 });
    for (const s of [-1, 1]) b.box(.05, .9, .05, s * .44, .84, -.14, 0x2a2d30).box(.05, .9, .05, s * .44, .84, -.98, 0x2a2d30).box(.06, .28, .8, s * .46, .82, -.6, k);
    b.box(.07, .07, 1, 0, .5, .4, 0x2a2d30).box(.18, .08, .26, 0, .92, .66, 0x2a2d30);
    rider(b, { seat: .98, z: .62, lean: .12, shirt: pick([0xefe9da, 0x4c6b8a, 0x8a4a3b], t * 5 % 1), pants: 0x3c3a36, head: 0x9a6a48, hat: true, reach: .55, foot: .4 }); return b;
  },
};
MODELS.moto = MODELS.motorbike;
MODELS.pothole = () => new Builder().disc(.86, .92, .02, 0x6a6c6b, 11, .25).disc(.66, .72, .026, 0x232527, 11, .3).disc(.34, .36, .03, 0x15171a, 9, .2);
MODELS.puddle = () => new Builder().disc(1.9, 6, .02, 0x6f8a99, 13, .16).disc(1.5, 5, .026, 0x89a5b3, 13, .22);
MODELS.cart = t => { // food cart with an umbrella and its seller on the kerb side
  const b = new Builder().shadow(1.3, 2), c = pick([0x2d8a5f, 0xc8402f, 0x2d6ea3], t), u = pick([0xf0c23b, 0xe0503a, 0x3f9ad0], t * 3 % 1);
  for (const x of [-.55, .55]) b.wheel(.3, .07, x, .3, .3, 0x22252a, 0xc8ccd0);
  b.box(1.05, .62, 1.75, 0, .38, 0, c).box(1, .5, 1.1, 0, 1, -.25, 0xbfd3d8).box(1.1, .07, 1.8, 0, 1.5, 0, 0xf4f1e6).box(.5, .22, .4, 0, 1, .6, 0x9a9fa1).cyl(.035, 1.2, 0, 1.5, 0, 0x555b5e, 5).cyl(1.35, .5, 0, 2.55, 0, u, 8, .05).box(.8, .3, .03, 0, .55, .9, 0xf4f1e6);
  person(b, -1.05, 0, 0xefe9da, false, 0); return b; };
MODELS.ped = (t, step) => person(new Builder().shadow(.6, .6), 0, 0, pick([0xe0503a, 0x2f7fa8, 0xf0c23b, 0x8a5aa0, 0x3f9a62], t), true, step);
MODELS.parked = t => { // riderless motorbike for the kerbside
  const b = new Builder(), c = pick([0x1f2326, 0xb52a24, 0xe9e9e4, 0x23508a, 0x3a3f44, 0x8a1f2b], t); b.wheel(.28, .13, 0, .28, -.65, 0x1d1f21, 0x9aa0a3, 8).wheel(.28, .15, 0, .28, .62, 0x1d1f21, 0x9aa0a3, 8);
  return b.box(.32, .3, .95, 0, .36, .38, c, { tw: .26, tl: .9 }).box(.3, .1, .8, 0, .68, .32, 0x1b1d1f).box(.38, .62, .12, 0, .34, -.4, c, { tz: .12 }).box(.3, .1, .5, 0, .3, -.12, 0x2a2d30).box(.62, .06, .07, 0, 1, -.44, 0x202326).box(.24, .2, .16, 0, .86, -.48, c).box(.24, .1, .04, 0, .58, .86, 0xc92f22); };
MODELS.stander = (t, step = 0) => { const b = person(new Builder(), 0, 0, pick([0xe0503a, 0x2f7fa8, 0xf0c23b, 0x8a5aa0, 0x3f9a62, 0xefe9da], t), false, step); b.who = t; return b; };
function person(b, x, z, shirt, raise, step) {
  for (const s of [-1, 1]) { const k = step * s * .24; b.box(.16, .8, .17, x + s * .11, 0, z + k, 0x2e3644, { tz: -k }); }
  b.box(.42, .58, .25, x, .8, z, shirt, { tw: .46 }).box(.12, .1, .12, x, 1.38, z, 0x9a6a48).ball(.16, x, 1.6, z, 0x2a211c).box(.2, .2, .05, x, 1.48, z - .14, 0x9a6a48).box(.11, .55, .12, x - .29, .82, z, shirt);
  if (raise) b.box(.11, .6, .12, x + .29, 1.28, z, shirt).box(.12, .14, .13, x + .29, 1.88, z, 0x9a6a48); else b.box(.11, .55, .12, x + .29, .82, z, shirt); return b;
}
