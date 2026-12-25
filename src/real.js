import * as THREE from 'three';
import ART from './real-art.json';
import { Builder, CUTS } from './models.js';
// The realistic look: photo-like pictures wrapped round simple vehicle shapes, cut-outs that turn to the camera, and picture
// fronts along Jl. Tunjungan at dusk. The drawn build (tools/build.mjs drawn) leaves this file out.
export const FROM = 6716, TO = 7534; // the part of the loop that is Jl. Tunjungan, running over the start line
const texes = new Map(); let waiting = 0, allHere; export const ready = new Promise(done => { allHere = done; });
// a picture that fails to arrive is asked for again until it is here, so nothing is missing on a weak connection
function fetchInto(t, n, go = 0) { const im = new Image(), again = () => setTimeout(fetchInto, Math.min(6000, 300 * 2 ** go), t, n, go + 1), slow = setTimeout(() => { im.onload = im.onerror = null; im.src = ''; again(); }, 45000); im.onload = () => { clearTimeout(slow); t.image = im; t.needsUpdate = true; waiting--; toChip.push(t); }; im.onerror = () => { clearTimeout(slow); again(); }; im.src = 'art/' + n + '.webp' + (go ? '?again=' + go : ''); }
// every picture goes to the graphics chip before the start, one a frame: doing that when it first comes into view makes the game stutter
const toChip = []; function sendAll(renderer, scene, cam) { const next = () => { if (toChip.length) renderer.initTexture(toChip.shift()); if (waiting || toChip.length) return void setTimeout(next, 4); renderer.compile(scene, cam); allHere(); }; next(); }
const tex = (n, repeat) => { if (!texes.has(n)) { const t = new THREE.Texture(); waiting++; fetchInto(t, n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; texes.set(n, t); } return texes.get(n); };
const HAZE = new THREE.Color(0xa98a80), TINT = 0xc4aeaa, CARS = 0xb5a4a4, mats = new Map();
export const photo = (n, o = {}) => { const k = n + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ map: tex(n, o.repeat), color: o.color ?? TINT, alphaTest: o.solid ? 0 : .42, alphaToCoverage: !o.solid, side: o.solid ? THREE.FrontSide : THREE.DoubleSide })); return mats.get(k); };

// distance haze that takes the colour the sky picture has at that height, so far buildings melt into it instead of being cut off
const SKY = [[0, .70, .51, .42], [.05, .747, .556, .446], [.1, .773, .615, .525], [.2, .728, .62, .588], [.3, .655, .581, .59], [.4, .619, .551, .572], [.5, .531, .493, .544], [.6, .464, .445, .51], [.8, .396, .386, .458]];
function haze() {
  const C = THREE.ShaderChunk, on = s => `#ifdef USE_FOG\n${s}\n#endif\n`, col = a => `vec3(${a.slice(1).map(v => v.toFixed(3)).join(',')})`;
  C.fog_pars_vertex = on('varying vec3 vFogPos; varying float vFogUp;'); C.fog_vertex = on('vFogPos = mvPosition.xyz; vFogUp = dot(viewMatrix[1].xyz, mvPosition.xyz);');
  C.fog_pars_fragment = on(`uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec3 vFogPos; varying float vFogUp;
vec3 skyAt(float e) { vec3 c = ${col(SKY[0])}; ${SKY.slice(1).map((a, i) => `c = mix(c, ${col(a)}, clamp((e - ${SKY[i][0].toFixed(3)}) / ${(a[0] - SKY[i][0]).toFixed(3)}, 0., 1.));`).join(' ')} return c; }`);
  C.fog_fragment = on(`float fogD = length(vFogPos), fogFactor = smoothstep(fogNear, fogFar, fogD);
#ifdef GLOWS
gl_FragColor.rgb *= 1. - fogFactor;
#else
gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(asin(clamp(vFogUp / fogD, -1., 1.))), fogFactor);
#endif`);
}
const lightOnly = m => { m.defines = { ...m.defines, GLOWS: 1 }; return m; };

export const glow = (n, repeat) => mats.get('g' + n) || (mats.set('g' + n, lightOnly(new THREE.MeshBasicMaterial({ map: tex(n, repeat), color: 0xffd9a8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))), mats.get('g' + n));

// ordinary buildings outside Jl. Tunjungan. All their pictures sit in two sheets; low buildings get plain plaster on the walls
// that face no road, tall ones have windows all round. `f` in a kind: height of the ground floor, of the roof edge, and floors between
const KINDS = ART.kinds, some = (r, ...a) => a[Math.floor(r() * a.length)];
const oldKind = (H, r) => H < 5.4 ? some(r, 'old-3', 'old-3', 'old-4') : H < 9.4 ? some(r, 'old-4', 'old-1', 'old-2') : some(r, 'old-1', 'old-2');
const kindFor = (H, l, r) => H < 5.4 ? (l > 8 && l < 17 && r() < .25 ? 'minimarket-1' : l > 9 && r() < .4 ? 'house-1' : some(r, 'warung-1', 'warung-1', 'ruko-1', 'ruko-2', 'ruko-1b', 'ruko-2b')) : H < 9.4 ? (l > 17 && l < 44 && r() < .4 ? 'gov-1' : some(r, 'ruko-1', 'ruko-2', 'ruko-1b', 'ruko-2b', 'ruko-2')) : H < 13 ? some(r, 'ruko-3', 'ruko-3', 'ruko-3', 'ruko-1', 'ruko-2b') : H < 24 ? some(r, 'office-1', 'hotel-1', 'apartment-1', 'office-2') : H < 42 ? some(r, 'office-2', 'hotel-1', 'apartment-1', 'tower-2') : 'tower-2';
// a wall that faces no road: stained plaster with a row of barred windows on every floor. put(u1, u2, y1, y2, uv), u from 0 to 1
function sideWall(l, H, y0, seed, put) {
  const k = KINDS['ruko-2'], [U, V, DU, DV] = k.r, n = Math.max(1, Math.round(l / 4.6)), F = Math.max(1, Math.round((H - .8) / 3.3)), h = (H - y0) / (F + .3);
  for (let u = 0, o = seed % 4; u < n; o = 0) { const w = Math.min(4 - o, n - u); for (let f = 0; f < F; f++) { const top = f === F - 1; put(u / n, (u + w) / n, y0 + f * h, top ? H : y0 + (f + 1) * h, [U + DU * o / 4, V + DV * .53, U + DU * (o + w) / 4, V + DV * (top ? .995 : .86)]); } u += w; }
}
export function rowWalls(c, p, H, r, faces, kind) { // returns whether the building has a tiled roof
  c.rows ??= { p: [new Builder(), new Builder()], lit: [new Builder(), new Builder()], bare: new Builder() }; const y0 = -.1, E = p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, on: l > 2.6 && faces(a, b, l) }; });
  const k = KINDS[kind || (H < 13 && p[0][1] < -2790 && p[0][0] > -820 && p[0][0] < -380 && oldKind(H, r)) || kindFor(H, Math.max(0, ...E.map(e => e.on ? e.l : 0)), r)], unit = k.m[0] / k.n, [U, V, DU, DV] = k.r, rows = []; // rows: [height from, to, picture from, to]
  if (k.f) { const [g, t, F] = k.f, n = Math.max(1, Math.round((H - k.m[1] * (g + 1 - t)) / (k.m[1] * (t - g) / F))), q = H / (k.m[1] * (g + 1 - t + (t - g) * n / F)) * k.m[1]; let y = g * q; rows.push([y0, y, 0, g]); for (let i = 0; i < n; i += F) { const m = Math.min(F, n - i), h = m * (t - g) / F; rows.push([y, y + h * q, g, g + h]); y += h * q; } rows.push([y, H, t, 1]); }
  else rows.push([y0, H, 0, k.low && H < 5.4 ? k.low : 1]);
  for (const { a, b, l, on } of E) {
    if (!on && !k.f && l > 2.6 && H >= 5.4) { const at = (u, y) => [b[0] + (a[0] - b[0]) * u, y, b[1] + (a[1] - b[1]) * u]; sideWall(l, H, y0, Math.floor(r() * 4), (u1, u2, y1, y2, uv) => { for (const B of [c.rows.p[0], c.rows.lit[0]]) B.quad(at(u1, y1), at(u2, y1), at(u2, y2), at(u1, y2), 0xffffff, uv); }); continue; }
    if (!on && !(k.f && l > 2.6)) { c.rows.bare.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], H, a[1]], [b[0], H, b[1]], 0xffffff, [0, 0, l / 4, H / 4]); continue; }
    const n = Math.max(1, Math.round(l / unit)), at = (u, y) => [b[0] + (a[0] - b[0]) * u / n, y, b[1] + (a[1] - b[1]) * u / n]; let o = k.f || n >= k.n ? 0 : Math.floor(r() * k.n);
    for (let u = 0; u < n;) { const w = Math.min(k.n - o, n - u); for (const [y1, y2, v1, v2] of rows) { const uv = [U + DU * o / k.n, V + DV * v1, U + DU * (o + w) / k.n, V + DV * v2]; for (const B of [c.rows.p[k.s], c.rows.lit[k.s]]) B.quad(at(u, y1), at(u + w, y1), at(u + w, y2), at(u, y2), 0xffffff, uv); } u += w; o = 0; }
  }
  return !!k.roof;
}
export function addRows(c, add) { if (!c.rows) return; for (const s of [0, 1]) { add(c.rows.p[s], photo('city-' + s, { solid: 1, color: 0xb8a7a6 }), true); add(c.rows.lit[s], glow(`city-${s}-lit`), true); } add(c.rows.bare, photo('tex-wall', { solid: 1, repeat: 1, color: 0x8f7f7c }), true); }
// Gedung Internatio. The real front is longer than the pictured one, so both side wings are used twice
export function picInternatio(add, E, front, T) {
  const A = new Builder(), L = new Builder(), WING = [170, 528], top = 1 - 124 / 756, put = (e, segs, h, v) => { const sum = segs.reduce((n, s) => n + s[1] - s[0], 0); let u = 0; for (const [a, b] of segs) { const w = (b - a) / sum * e.l, k = [a / 1434, 0, b / 1434, v]; for (const B of [A, L]) B.quad(e.at(u, -.2, .03), e.at(u + w, -.2, .03), e.at(u + w, h, .03), e.at(u, h, .03), 0xffffff, k); u += w; } };
  for (const e of E) e === front ? put(e, [[0, 170], WING, WING, [528, 901], [901, 1263], [901, 1263], [1263, 1434]], T / top, 1) : put(e, e.l < 6 ? [[170, 290]] : Array(Math.max(1, Math.round(e.l / 10.5))).fill(WING), T, top);
  add(A, photo('lm-internatio', { color: 0xcdb8ae }), true); add(L, glow('lm-internatio-lit'), true);
}
// Tugu Pahlawan
export const picTugu = (x, y, z) => stand('lm-tugu', x, y, z, ...ART.tugu, [0, 0, 1, 1]);
// a picture w x h metres that always turns to the camera, `near` metres in front of its place. uv: its part of the sheet
const stands = []; export function stand(n, x, y, z, w, h, [a, b, c, d], near = 0) { const g = new THREE.PlaneGeometry(w, h), t = g.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, a + (c - a) * t.getX(i), b + (d - b) * t.getY(i)); g.translate(0, h / 2, near); const o = new THREE.Mesh(g, photo(n, { color: 0xe2cfc4 })); o.position.set(x, y, z); stands.push(o); }

// vehicles
const shapes = {}, shape = (n, l) => shapes[n + l] ??= (() => { const a = ART.cars[n], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos.map((v, i) => i % 3 === 2 ? v + l / 2 : v), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); g.setIndex(a.idx); g.computeBoundingSphere(); return g; })();
const flats = {}, flat = n => flats[n] ??= (() => { const [w, h, x = 0] = ART.cuts[n], g = new THREE.PlaneGeometry(w, h); g.translate(x, h / 2, 0); return g; })();
const pick = (a, t) => a[Math.min(a.length - 1, Math.floor(t * a.length))], W = ART.cars['car-white'].tex;
const LOOK = { moto: ['moto-ojek', 'moto-commuter', 'moto-delivery', 'moto-ojek', 'moto-commuter'], becak: ['becak'], cart: ['food-cart'], ped: ['person-cross'], wrong: ['moto-wrong'], bicycle: ['bicycle'], motorbike: ['moto-player'] };
const BODY = { car: [['car-white', W[0]], ['car-black'], ['car-white', W[1]], ['pickup'], ['car-white', W[4]], ['car-white', W[2]], ['car-black'], ['car-white', W[3]]], angkot: [['angkot']], bus: [['bus-red'], ['truck-box'], ['truck-box']], mycar: [['car-hatch']], mybus: [['bus-red']] };
const LAMP = { 'car-white': .98, 'car-black': .82, 'car-hatch': .92, angkot: .62, pickup: .66, 'truck-box': .8, 'bus-red': 1.02 }; // height of the tail lights
export function dressReal(o, type, tint, l) {
  if (LOOK[type]) { const n = pick(LOOK[type], tint); o.geometry = flat(n); o.material = photo(n, { color: CARS }); o.userData.flat = true; o.userData.lamp = 0; }
  else { const [n, t] = pick(BODY[type], tint); o.geometry = shape(n, l); o.material = photo(t || n, { color: CARS }); o.userData.flat = false; o.userData.lamp = LAMP[n]; }
}
export const face = (o, cam) => { if (o.userData.flat) { o.rotation.x = 0; o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); } };

// Ground, roofs, water and side streets inside the plain coloured shapes: found by colour and slope, taken out and given a picture
const LOOKS = { grass: [3.5, { solid: 1, repeat: 1, color: 0xa8a294 }], 'roof-tile': [4, { solid: 1, repeat: 1, color: 0xc0a49c }], 'roof-flat': [6, { solid: 1, repeat: 1, color: 0x9c8f8e }], concrete: [6, { solid: 1, repeat: 1, color: 0xb4a5a0 }], water: [9, { solid: 1, repeat: 1, color: 0xb0a4a4 }], hoarding: [3.8, { solid: 1, repeat: 1, color: 0xc4b2ac }], asphalt: [5, { solid: 1, repeat: 1, color: 0x8a8488 }] };
export function surfaces(b) {
  const out = {}, keep = new Builder(), srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, near = (c, h) => Math.abs(c[0] - (h >> 16) / 255) + Math.abs(c[1] - (h >> 8 & 255) / 255) + Math.abs(c[2] - (h & 255) / 255) < .006;
  for (let i = 0; i < b.pos.length; i += 9) {
    const c = [0, 1, 2].map(k => srgb(b.col[i + k])), [r, g, l] = c, hi = Math.max(r, g, l), sat = hi - Math.min(r, g, l), up = Math.abs(b.nor[i + 1]), y = (b.pos[i + 1] + b.pos[i + 4] + b.pos[i + 7]) / 3; let n;
    if (near(c, 0xfefdfc)) n = 'hoarding'; else if (near(c, 0x6f9296)) n = 'water'; else if (g > r * 1.04 && g > l * 1.3 && r > l * .9 && sat > .12) n = 'grass';
    else if (up > .3 && up < .985 && r > g * 1.3 && r > l * 1.45 && r > .42 && y > 3) n = 'roof-tile'; else if (up > .97 && y > 3.4 && sat < .13 && hi > .3) n = 'roof-flat'; else if (up > .97 && y < .1 && sat < .05 && hi > .28 && hi < .45) n = 'asphalt'; else if (near(c, 0xb9b2a2) || (b.concrete && sat < .14 && hi > .5 && hi < .9)) n = 'concrete';
    const o = n ? out[n] ??= new Builder() : keep; for (const [a, d] of [[b.pos, o.pos], [b.nor, o.nor], [b.col, o.col]]) for (let k = 0; k < 9; k++) d.push(a[i + k]); if (!n) { for (let k = 0; k < 6; k++) o.uv.push(b.uv[i / 3 * 2 + k] || 0); continue; }
    const m = LOOKS[n][0], [nx, ny, nz] = [b.nor[i], b.nor[i + 1], b.nor[i + 2]], h = Math.hypot(nx, nz), flat = up > .97, tx = flat ? 1 : nz / h, tz = flat ? 0 : -nx / h;
    for (let k = 0; k < 9; k += 3) { const [x, Y, z] = [b.pos[i + k], b.pos[i + k + 1], b.pos[i + k + 2]]; o.uv.push((x * tx + z * tz) / m, n === 'hoarding' ? (Y + .2) / 1.72 : flat ? -z / m : Y / Math.max(.2, h) / m); }
  }
  if (!Object.keys(out).length) return []; b.pos = keep.pos; b.nor = keep.nor; b.col = keep.col; b.uv = keep.uv; return Object.entries(out).map(([n, o]) => ({ b: o, mat: photo('tex-' + n, LOOKS[n][1]) }));
}
export function groundLook(o) { const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1200, uv.getY(i) * 1200); o.material = photo('tex-concrete', { solid: 1, repeat: 1, color: 0x94847c }); }

// what is left out of the ordinary city along this street, and noted down for the picture version
const kerb = CUTS;
export const inStreet = (track, s) => { const u = track.wrap(s); return u >= FROM || u <= TO - track.len; };
export function kerbSpot(track, i, side, h, w, front, r) {
  const s = i * track.ds, put = (n, x, k = 1, e = 0) => { const q = track.pose(s + e, side * x); kerb.push({ n, x: q.x, z: q.z, k, y: .16 }); }; if (w < 1.1) return;
  if (!front && w > 2.7 && i % 6 === (side > 0 ? 0 : 3) && r() < .75) put(r() < .2 ? 'tree-palm' : r() < .3 ? 'tree-tabebuya' : 'tree-street', h + w - 1, .8 + r() * .3);
  else if (i % 8 === (side > 0 ? 4 : 0)) put('lamp-tunjungan', h + .55);
  else if (r() < .2 && w > 2) put(some(r, 'person-woman', 'person-man', 'person-woman-2', 'person-man'), h + .9 + r() * (w - 1.6), .95 + r() * .1, r() * 2);
  else if (!front && r() < .035 && w > 2.6) { put('food-cart', h + w - 1.3); put('person-vendor', h + w - 1.2, 1, 1.5); } else if (!front && r() < .03) put('bin', h + .8);
}
// spans of street front: [side, from, to] between side streets and landmarks
let spans;
function frontSpans(track, landmarks) {
  if (spans) return spans; spans = []; const m = track.m;
  for (const d of [-1, 1]) { let a = null; for (let s = FROM; s <= TO; s += 2) { const i = track.idx(s) % m.n, w = (d < 0 ? m.sl : m.sr)[i], u = track.wrap(s), off = s >= TO - 2 || m.open[d < 0 ? 0 : 1][i] === '1' || w < .9 || landmarks.some(l => l.side === d && Math.abs(track.wrap(u - l.s + 3000) - 3000) < l.w / 2 + 4) || (d > 0 && s < FROM + 34);
    if (!off && a === null) a = s; if (off && a !== null) { if (s - a > 14) spans.push([d, a + 1, s - 1]); a = null; } } }
  return spans;
}
const back = (track, d, s) => { const i = track.idx(s) % track.m.n; return track.hw(s) + (d < 0 ? track.m.sl : track.m.sr)[i] + .12; };
let clearPts;
export function cleared(track, landmarks, f) { // does this ordinary building stand where a picture front goes?
  clearPts ??= frontSpans(track, landmarks).flatMap(([d, a, b]) => { const p = []; for (let s = a; s <= b; s += 4) for (const e of [3, 9]) { const q = track.pose(s, d * (back(track, d, s) + e)); p.push([q.x, q.z]); } return p; });
  let cx = 0, cz = 0, n = 0; const P = []; for (let i = 1; i < f.length; i += 2, n++) { P.push([f[i] / 10, f[i + 1] / 10]); cx += f[i] / 10; cz += f[i + 1] / 10; } P.push([cx / n, cz / n]); P.slice(0, n).forEach((a, i) => { const b = P[(i + 1) % n]; for (const k of [.25, .5, .75]) P.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); });
  return P.some(([x, z]) => clearPts.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 25));
}
export function buildReal(scene, track, landmarks, add) {
  const sets = new Map(), quad = (key, mat, A, B, C, D, u = [0, 0, 1, 1]) => { let s = sets.get(key); if (!s) sets.set(key, s = { mat, p: [], t: [], i: [] }); const o = s.p.length / 3; s.p.push(...A, ...B, ...C, ...D); s.t.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]); s.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const wall = photo('tex-wall', { solid: 1, repeat: 1, color: 0x8f7f7c }), roof = new THREE.MeshBasicMaterial({ color: 0x5a4f50 }), spill = lightOnly(new THREE.MeshBasicMaterial({ map: fade(), color: 0x4a2f17, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  // every road's centre line, so that no building reaches onto another street
  const lines = []; for (let u = 0; u < track.len; u += 3) { const q = track.pose(u, 0); lines.push([q.x, q.z, track.hw(u) + 2, u]); } for (const [k, R] of Object.entries(track.roads)) for (let u = 0; u < R.L; u += 3) { const q = track.on(+k, R.s0 + u, 0); lines.push([q.x, q.z, (R.hw || 7) + 2, null]); }
  const free = (x, z) => !lines.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < l[2] ** 2);
  const F = ART.fronts, ORDER = [['shop-1', 'cafe-1', 'shop-2', 'corner-deco', 'shop-1', 'shop-2'], ['cafe-1', 'shop-1', 'corner-deco', 'shop-1', 'shop-2']]; let n = 0;
  for (const [d, a, b] of frontSpans(track, landmarks)) {
    let s = a; while (b - s > 9) {
      const L = ORDER[d < 0 ? 0 : 1], left = b - s; let name = L[n % L.length]; if (F[name][0] > left * 1.12) name = Object.keys(F).filter(k => F[k][0] <= left * 1.12).sort((p, q) => F[q][0] - F[p][0])[0] || 'cafe-1';
      let w = F[name][0]; if (left - w < 9 && left / w < 1.35) w = left; w = Math.min(w, left); const v = n++ % 2, H = F[name][1] * (.96 + (n * 7 % 5) * .025), e = s + w, k = Math.floor(s / 110);
      const p = track.pose(s, d * back(track, d, s)), q = track.pose(e, d * back(track, d, e)), deep = track.pose(s, d * (back(track, d, s) + 1)), nx = deep.x - p.x, nz = deep.z - p.z; // from the street into the building
      // seen from the street, the left end comes first
      const [l, r] = d < 0 ? [p, q] : [q, p], A = [l.x, .1, l.z], B = [r.x, .1, r.z], up = (P, y) => [P[0], y, P[2]], depth = (() => { for (let m = 1; m <= 12; m++) for (const t of [0, .25, .5, .75, 1]) if (!free(l.x + (r.x - l.x) * t + nx * m, l.z + (r.z - l.z) * t + nz * m)) return Math.max(.4, m - 1.5); return 12; })(), inn = P => [P[0] + nx * depth, P[1], P[2] + nz * depth];
      quad(name + v + k, photo(`${name}-${v}`, { color: d < 0 ? 0xc2aaa4 : 0xb09ea2 }), A, B, up(B, H), up(A, H)); quad('lit' + name + k, glow(name + '-lit'), A, B, up(B, H), up(A, H));
      const IA = inn(A), IB = inn(B), T = H - .7; quad('w' + k, wall, IA, A, up(A, T), up(IA, T), [0, 0, 3, T / 4]); quad('w' + k, wall, B, IB, up(IB, T), up(B, T), [0, 0, 3, T / 4]); quad('r' + k, roof, up(A, T), up(B, T), up(IB, T), up(IA, T)); { const at = (u, y) => [IB[0] + (IA[0] - IB[0]) * u, y, IB[2] + (IA[2] - IB[2]) * u]; sideWall(w, T, .1, n, (u1, u2, y1, y2, uv) => quad('b' + k, photo('city-0', { solid: 1, color: 0xb8a7a6 }), at(u1, y1), at(u2, y1), at(u2, y2), at(u1, y2), uv)); }
      const out = (P, m) => [P[0] - nx * m, .19, P[2] - nz * m]; const pave = Math.min(4, back(track, d, s) - track.hw(s) - .3, back(track, d, e) - track.hw(e) - .3); if (name !== 'shop-2' && pave > .8) quad('s' + k, spill, out(A, pave), out(B, pave), out(B, 0), out(A, 0));
      if (n % 7 === 3 && [0, 7, 14, 21].every(m => [-1, 0, 1].every(t => free((l.x + r.x) / 2 + nx * (30 + m) + (r.x - l.x) / w * 13 * t, (l.z + r.z) / 2 + nz * (30 + m) + (r.z - l.z) / w * 13 * t)))) { const g = 30, tw = 26, th = 52, c = m => [(A[0] + B[0]) / 2 + nx * g + (B[0] - A[0]) / w * m, -1, (A[2] + B[2]) / 2 + nz * g + (B[2] - A[2]) / w * m], C = c(-tw / 2), D = c(tw / 2), bk = P => [P[0] + nx * 22, P[1], P[2] + nz * 22], m = photo('tower-glass', { solid: 1, color: 0x9d8f98 }); for (const [x, y] of [[C, D], [D, bk(D)], [bk(D), bk(C)], [bk(C), C]]) quad('t' + k, m, x, y, up(y, th), up(x, th)); quad('r' + k, roof, up(C, th), up(D, th), up(bk(D), th), up(bk(C), th)); }
      s = e + (n % 4 === 0 ? 1.4 : .05);
    }
  }
  for (const { mat, p, t, i } of sets.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(i); g.computeBoundingSphere(); mat.side = THREE.DoubleSide; add(g, mat); }
  // cables along the left pavement
  { const p = []; for (let s = FROM + 40; s < TO - 24; s += 22) for (const [x, y] of [[.5, 7.6], [.8, 7.9], [.65, 7.2]]) for (let k = 0; k < 6; k++) for (const e of [k, k + 1]) { const u = s + e * 22 / 6, q = track.pose(u, -(track.hw(u) + x)); p.push(q.x, y - 1.1 * (1 - (e / 3 - 1) ** 2) * (1 + x * .3), q.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2428 }))); }
}
function fade() { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); }
function soft(draw) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function makeReal(scene, world, hemi, sun, renderer, cam) {
  haze(); window.realReady = ready; for (const o of stands) scene.add(o); for (const c of Object.values(ART.cars)) c.tex.forEach(n => photo(n, { color: CARS })); Object.keys(ART.cuts).forEach(n => tex(n));
  // surfaces
  world.roadM.map = tex('tex-asphalt', 1); world.roadM.map.repeat.set(1, 1); world.walkM.map = tex('tex-tiles', 1);
  // sky picture all round, with the far city standing in front of it
  const dome = scene.userData.sky; dome.visible = false; const sky = new THREE.Group(); scene.add(sky);
  { const g = new THREE.SphereGeometry(330, 32, 12, 0, Math.PI * 2, 0, Math.PI * .56), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const el = Math.asin(p.getY(i) / 330); uv.setXY(i, uv.getX(i) * 2, Math.max(.02, Math.min(.98, .03 + el / 1.05))); } const t = tex('sky-dusk'); t.wrapS = THREE.MirroredRepeatWrapping; const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); o.renderOrder = -3; o.frustumCulled = false; sky.add(o); }
  { const R = 325, n = 6, h = R * 2 * Math.PI / n * ART.skyline * .8, g = new THREE.CylinderGeometry(R, R, h, 48, 1, true), t = tex('skyline-dusk'); t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(n, 1); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, transparent: true, opacity: .8, depthWrite: false })); o.position.y = h / 2 - 9; o.renderOrder = -2; o.frustumCulled = false; sky.add(o); }
  // cut-outs along the pavement, one instanced mesh per picture
  const G = 70, grid = new Map(), cuts = {}; for (const k of kerb) { const c = cuts[k.n] ??= { all: 0, n: 0 }; c.all++; const g = Math.floor(k.x / G) + ',' + Math.floor(k.z / G); grid.has(g) ? grid.get(g).push(k) : grid.set(g, [k]); k.flip = k.yaw == null && Math.sin(k.x * 7.3 + k.z * 3.1) > 0 ? -1 : 1; }
  for (const [n, c] of Object.entries(cuts)) { c.max = Math.min(420, c.all); c.o = new THREE.InstancedMesh(flat(n), photo(n, { color: /tree|bush|plant/.test(n) ? 0xa09694 : 0xb4a3a2 }), c.max); c.o.frustumCulled = false; scene.add(c.o); const [w, h] = ART.cuts[n]; c.far = h > 3 ? 270 : h > 1 ? 150 : 100; c.near = Math.max(8, w); }
  const flatOn = (map, color, blending, max) => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map, color, blending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), max); o.frustumCulled = false; o.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(o); return o; };
  const shade = flatOn(soft(g => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const r = Math.hypot(Math.max(0, Math.abs(x / 31.5 - 1) - .45) / .55, Math.max(0, Math.abs(y / 63.5 - 1) - .6) / .4), a = Math.max(0, 1 - r); im.data[(y * 64 + x) * 4 + 3] = 215 * a * a * (3 - 2 * a); } g.putImageData(im, 0, 0); }), 0xffffff, THREE.NormalBlending, 160); shade.renderOrder = 1;
  const streak = flatOn(soft(g => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const a = Math.max(0, 1 - Math.abs(x / 31.5 - 1)), v = 255 * a * a * (1 - y / 127) ** 1.5; im.data.set([v, v, v, 255], (y * 64 + x) * 4); } g.putImageData(im, 0, 0); }), 0xffffff, THREE.AdditiveBlending, 220); streak.renderOrder = 2;
  sendAll(renderer, scene, cam);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), dir = new THREE.Vector3(), lampAt = { position: new THREE.Vector3(), rotation: new THREE.Euler() }; let ns = 0, nr = 0;
  const lay = (o, i, x, y, z, yaw, w, l) => o.setMatrixAt(i, m.compose(pos.set(x, y, z), q.setFromAxisAngle(Y, yaw), sc.set(w, 1, l)));
  return {
    begin() { ns = nr = 0; },
    // shadow under a vehicle, and the red of its lights on the road behind it. k: how bright
    under(o, yaw, w, l, k, cam) {
      const c = Math.cos(yaw), s = Math.sin(yaw), y = o.position.y; if (ns < 160) lay(shade, ns++, o.position.x, y + .015, o.position.z, yaw, w * 1.22 + .12, l * 1.08 + .3); if (!k) return;
      const xs = w < 1.3 ? [0] : [-w / 2 + .28, w / 2 - .28], len = 2.4 + k * 3.2; for (const x of xs) if (nr < 220) { const z = l / 2 - .15, px = o.position.x + c * x + s * z, pz = o.position.z - s * x + c * z, to = Math.atan2(cam.position.x - px, cam.position.z - pz); lay(streak, nr, px + Math.sin(to) * len / 2, y + .02, pz + Math.cos(to) * len / 2, to, w < 1.3 ? .55 : .95, len); streak.setColorAt(nr++, col.setRGB(.6 * k, .05 * k, .03 * k)); }
    },
    end(cam, glows) {
      shade.count = ns; streak.count = nr; for (const o of [shade, streak]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
      cam.getWorldDirection(dir); const { x, z } = cam.position; sky.position.set(x, 0, z); for (const o of stands) { const dx = x - o.position.x, dz = z - o.position.z; o.visible = dx * dx + dz * dz < 122500; o.rotation.y = Math.atan2(dx, dz); }
      for (const c of Object.values(cuts)) c.n = 0; const i0 = Math.floor(x / G), j0 = Math.floor(z / G);
      for (let i = i0 - 4; i <= i0 + 4; i++) for (let j = j0 - 4; j <= j0 + 4; j++) { const cx = (i + .5) * G - x, cz = (j + .5) * G - z; if (cx * dir.x + cz * dir.z < -60) continue; for (const k of grid.get(i + ',' + j) || []) {
        const c = cuts[k.n], dx = k.x - x, dz = k.z - z, d = Math.hypot(dx, dz); if (d > c.far || (d > c.near && dx * dir.x + dz * dir.z < d * .1) || c.n >= c.max) continue; const yaw = k.yaw ?? Math.atan2(-dx, -dz); c.o.setMatrixAt(c.n++, m.compose(pos.set(k.x, k.y, k.z), q.setFromAxisAngle(Y, yaw), sc.set(k.k * k.flip, k.k, k.k)));
        if (d < 150) { if (k.n === 'lamp-tunjungan') { lampAt.position.set(k.x, k.y - .16, k.z); lampAt.rotation.set(0, yaw, 0); for (const e of [-.66, .66]) glows.add(lampAt, e * k.k, 4.36 * k.k, .1, 1.7, 0xffc98a, .85); } else if (k.hx) { lampAt.position.set(k.hx, k.y, k.hz); lampAt.rotation.set(0, Math.atan2(-dx, -dz), 0); glows.add(lampAt, 0, 7.1, .2, 1.5, 0xffd9a0, .6); } } } }
      for (const { o, n } of Object.values(cuts)) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; }
    },
    // always early evening in the sample
    light(now) { scene.background.copy(HAZE); scene.fog.color.copy(HAZE); scene.fog.near = 45; scene.fog.far = 325; hemi.color.set(0xd9c3c4); hemi.groundColor.set(0x6d5a58); hemi.intensity = 1.5; sun.color.set(0xffa873); sun.intensity = .9; now.glow = .8; world.roadM.color.setRGB(3.6, 3.45, 3.6); world.walkM.color.setRGB(.62, .62, .66); world.markM.color.setRGB(.62, .56, .55); world.wallM.emissive.setScalar(.5); world.glassM.emissive.setScalar(.45); world.shopM.emissive.setScalar(.6); world.poolM.opacity = .35; for (const p of world.pools) p.material.visible = true; world.bulbM.color.setRGB(1, .87, .66); },
  };
}
