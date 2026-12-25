import * as THREE from 'three';
import { Builder, MODELS, park, CUTS } from './models.js';
import { LANDMARKS, SIGNS, landmarkPose, landmarkBuilder } from './landmarks.js';
import { buildMall, inMall } from './mall.js';
import { buildPlazas } from './plazas.js';
import { flyover } from './flyover.js';
import { makeGubeng } from './gubeng.js';
import { makeTugu } from './tugu.js';
import { makeKotaLama } from './kota.js';
import { makeSplit } from './split.js';
import { makeJunction, choices } from './junction.js';
import { surfaces, groundLook, inStreet, kerbSpot, cleared, buildReal, rowWalls, addRows } from './real.js';
import { picMark } from './real-marks.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic sample, see real.js
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function canvasTexture(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const windowsTex = () => canvasTexture(512, 512, (g, w) => { // 2 x 2 different windows
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(i % 2 * 256, (i >> 1) * 256); g.scale(2, 2);
    g.fillStyle = '#d6d3cb'; g.fillRect(0, 116, 128, 12); g.fillStyle = '#c4c0b5'; g.fillRect(0, 126, 128, 2); g.fillStyle = '#e4e0d6'; g.fillRect(20, 24, 88, 78);
    const r = g.createLinearGradient(28, 32, 100, 94); r.addColorStop(0, '#87a3b0'); r.addColorStop(.45, '#5a7482'); r.addColorStop(1, '#3f5561'); g.fillStyle = r; g.fillRect(28, 32, 72, 62);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(36, 94); g.lineTo(66, 32); g.lineTo(80, 32); g.lineTo(50, 94); g.fill();
    if (i % 3 === 0) { g.fillStyle = '#d9cdb4'; g.fillRect(29, 33, 15, 60); g.fillStyle = '#c4b698'; for (let k = 0; k < 4; k++) g.fillRect(31 + k * 4, 33, 1.2, 60); }
    g.fillStyle = '#f0ede4'; g.fillRect(62, 32, 4, 62); g.fillRect(28, 50, 72, 2.5); g.fillStyle = '#b1ac9f'; g.fillRect(18, 100, 92, 4); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(28, 32, 72, 5);
    if (i === 1) { g.fillStyle = '#ccd0cf'; g.fillRect(74, 98, 26, 16); g.fillStyle = '#737b7d'; g.beginPath(); g.arc(83, 106, 6, 0, 7); g.fill(); g.fillStyle = '#9ba2a3'; for (let k = 0; k < 4; k++) g.fillRect(91, 101 + k * 3, 7, 1); }
    g.restore(); } });
const glassTex = () => canvasTexture(512, 512, (g, w) => { // curtain wall: 4 bays by 4 floors
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const X = x * 64, Y = y * 128, k = (x * 7 + y * 5) % 6, r = g.createLinearGradient(X, Y, X + 64, Y + 128); r.addColorStop(0, ['#cfe2ec', '#b9d2e0', '#dcebf2', '#a9c6d6', '#c6dce8', '#b2ccda'][k]); r.addColorStop(1, ['#7fa3b8', '#6d94ab', '#8fb1c4', '#64899f', '#789db3', '#85a8bc'][k]); g.fillStyle = r; g.fillRect(X, Y, 64, 128); g.fillStyle = 'rgba(60,84,100,.55)'; g.fillRect(X, Y + 98, 64, 30); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(X, Y, 2.5, 128); }
  g.fillStyle = 'rgba(245,250,252,.85)'; for (let y = 0; y < 4; y++) { g.fillRect(0, y * 128 + 95, w, 4); g.fillRect(0, y * 128 + 125, w, 3); } });
const SHOPS = [['WARUNG', '#c0392b', 0], ['BATIK', '#7a3f1d', 1], ['TOKO JAYA', '#1f6f8b', 2], ['APOTEK', '#2f8f5b', 1], ['KOPI', '#3a2a22', 1], ['SOTO AYAM', '#e0a526', 0], ['FOTOKOPI', '#28508c', 2], ['OPTIK', '#d4582f', 1]];
const shopPaint = lit => canvasTexture(2048, 512, (g, W, H) => { // eight fronts, each 4 m wide
  g.fillStyle = lit ? '#000' : '#ddd8cc'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  SHOPS.forEach(([name, col, kind], i) => { g.save(); g.translate(i * 256, 0); g.scale(1, 512 / 230);
    if (!lit) { g.fillStyle = '#cfc9bb'; g.fillRect(0, 0, 5, 230); g.fillRect(251, 0, 5, 230); g.fillStyle = '#b8b1a1'; g.fillRect(0, 218, 256, 12); }
    g.fillStyle = col; g.fillRect(8, 8, 240, 48); g.strokeStyle = lit ? '#665' : 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(12, 12, 232, 40); g.fillStyle = '#fff'; g.font = `800 ${name.length > 7 ? 31 : 36}px system-ui,sans-serif`; g.fillText(name, 128, 33);
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (kind === 2) { if (!lit) { box(16, 64, 224, 156, '#8b979c'); for (let y = 66; y < 218; y += 7) { box(16, y, 224, 2.4, '#69757a'); box(16, y + 2.4, 224, 1.2, '#a9b4b8'); } box(112, 206, 32, 5, '#444c50'); } }
    else if (kind === 1) { // glazed front with goods and a door
      if (!lit) box(14, 62, 228, 158, '#ece8dd'); box(20, 68, 138, 126, lit ? '#e8b878' : '#5e7680'); box(168, 68, 66, 150, lit ? '#d79f5c' : '#546a73'); const G = ['#c94f3f', '#e4b54a', '#4f93a8', '#f0ece0', '#6ba05c']; for (let y = 0; y < 3; y++) { box(24, 106 + y * 34, 130, 3, lit ? '#8a5c30' : '#d8d2c2'); for (let k = 0; k < 9; k++) { const h = 12 + (k * 7 + y * 5 + i * 3) % 13; if (!lit) box(27 + k * 14, 106 + y * 34 - h, 10, h, G[(k + y * 2 + i) % 5]); } }
      if (!lit) { box(87, 68, 3, 126, '#ece8dd'); box(199, 68, 3, 150, '#ece8dd'); box(194, 140, 3, 20, '#d8a83c'); g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.moveTo(30, 194); g.lineTo(76, 68); g.lineTo(104, 68); g.lineTo(58, 194); g.fill(); } }
    else { box(16, 62, 224, 158, lit ? '#b87c3e' : '#4a3f36'); if (!lit) { box(16, 62, 224, 14, '#322a24'); box(26, 150, 128, 64, '#d9cfb8'); box(26, 150, 128, 7, '#a8763f'); box(34, 104, 112, 44, '#b9cdd2'); for (let k = 0; k < 6; k++) box(40 + k * 17, 126, 12, 20, ['#d9a441', '#b5482f', '#e8dcc0'][k % 3]); box(172, 176, 50, 5, '#c0392b'); box(176, 181, 4, 34, '#7e2a20'); box(214, 181, 4, 34, '#7e2a20'); box(172, 84, 54, 40, '#f0e6cc'); for (let k = 0; k < 4; k++) box(178, 91 + k * 8, 34 - k * 4, 3, '#8a4a2c'); } else box(34, 104, 112, 44, '#ffe2ae'); }
    g.restore(); }); });
// subtle asphalt grain, and paving with a yellow guide strip
const speck = (g, w, n, cols, r) => { const R = rng(4711); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; const q = r * (.5 + R()); g.fillRect(R() * w, R() * w, q, q); } };
const asphaltTex = () => canvasTexture(512, 512, (g, w) => { g.fillStyle = '#eeeeee'; g.fillRect(0, 0, w, w); speck(g, w, 9000, ['#ffffff', '#d2d2d2', '#dedede', '#c4c4c4'], 2.6); g.strokeStyle = 'rgba(120,120,120,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(70, 90); g.lineTo(104, 150); g.lineTo(98, 214); g.lineTo(136, 270); g.moveTo(330, 360); g.lineTo(372, 392); g.lineTo(440, 398); g.stroke(); });
const walkTex = () => canvasTexture(512, 512, (g, w) => { // across the pavement: kerb side on the left
  const T = 64; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const guide = x === 4, warm = x < 2 || x > 6 || (y % 4 === 0 && x > 1); g.fillStyle = guide ? '#d9ae3c' : warm ? ['#b77d6b', '#ae7362', '#bd8573'][(x * 3 + y) % 3] : ['#d8cdb8', '#cfc3ad', '#ded4c1'][(x + y * 2) % 3]; g.fillRect(x * T, y * T, T, T); g.fillStyle = 'rgba(70,55,45,.4)'; g.fillRect(x * T, y * T, T, 2.5); g.fillRect(x * T, y * T, 2.5, T); if (guide) { g.fillStyle = '#efc95c'; for (let k = 0; k < 3; k++) g.fillRect(x * T + 11 + k * 17, y * T + 6, 8, T - 10); } } speck(g, w, 2600, ['rgba(255,255,255,.2)', 'rgba(60,40,30,.16)'], 4); });
// night windows: a 4 x 4 block with some rooms lit
const litTex = () => canvasTexture(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) if ((i * 7 + 3) % 5 < 2) { g.fillStyle = ['#ffcf87', '#ffe2ae', '#cfe4ff'][i % 3]; g.fillRect((i % 4) * 64 + 14, (i >> 2) * 64 + 16, 36, 31); } });
const signTex = (text, w, h, fg, bg, font = '700 {}px system-ui,sans-serif') => canvasTexture(1024, Math.round(1024 * h / w), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = Math.round(H * .86); do g.font = font.replace('{}', z); while (g.measureText(text).width > W * .95 && (z -= 2) > 8); g.fillText(text, W / 2, H / 2 + z * .05); }, false);
const signMesh = (text, w, h, [x, y, z], yaw, fg, bg, font) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, w, h, fg, bg, font), transparent: !bg, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.position.set(x, y, z); o.rotation.y = yaw; return o; };
export const glowTex = () => canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#8a8a8a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false);
const WALL = [0xf3ead8, 0xe8dcc2, 0xf6f4ee, 0xd9e2df, 0xe9cdb4, 0xdcd6c8, 0xf0dfb0, 0xcfdbe2, 0xe6bfae];
const GLASS = [0xaecbd6, 0xc6d6da, 0x9fb9c6, 0xd8dcd6];
const ROOF = [0xb5573a, 0xa34a33, 0xc06c48, 0x8f4a3a];

export function buildWorld(scene, track) {
  const m = track.m, plain = new THREE.MeshLambertMaterial({ vertexColors: true }), chunks = [];
  const wallM = new THREE.MeshLambertMaterial({ vertexColors: true, map: windowsTex(), emissiveMap: litTex(), emissive: 0x000000 }), glassM = new THREE.MeshLambertMaterial({ vertexColors: true, map: glassTex(), emissiveMap: litTex(), emissive: 0x000000 }), shopM = new THREE.MeshLambertMaterial({ vertexColors: true, map: shopPaint(false), emissiveMap: shopPaint(true), emissive: 0x000000 }); for (const [t, k] of [[wallM.map, .5], [wallM.emissiveMap, .25], [glassM.map, .25], [glassM.emissiveMap, .25]]) t.repeat.set(k, k);
  const roadM = new THREE.MeshLambertMaterial({ vertexColors: true, map: asphaltTex() }), walkM = new THREE.MeshLambertMaterial({ vertexColors: true, map: walkTex() }), bulbM = new THREE.MeshBasicMaterial({ color: 0xfdf3d0 }), poolM = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffc779, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), pools = [];
  const spots = LANDMARKS.map(l => ({ l, q: landmarkPose(track, l) }));
  const taken = f => spots.some(({ l, q }) => { const inR = (x, z) => { const dx = x - q.x, dz = z - q.z, v = dx * q.zx + dz * q.zz, u = dx * q.zz - dz * q.zx; return Math.abs(u) < l.w / 2 + 2 && v < l.back && v > -l.d - 2; }; for (let i = 1; i < f.length; i += 2) { const j = i + 2 < f.length ? i + 2 : 1; for (let k = 0; k < 6; k++) if (inR((f[i] + (f[j] - f[i]) * k / 6) / 10, (f[i + 1] + (f[j + 1] - f[i + 1]) * k / 6) / 10)) return true; } return false; });
  const markM = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const add = (b, mat, uv) => { if (REAL && mat === plain) for (const s of surfaces(b)) add(s.b, s.mat, true); if (b.empty) return; const o = new THREE.Mesh(b.geometry(uv), mat); o.matrixAutoUpdate = false; scene.add(o); chunks.push(o); };
  const flatPoly = (b, f, y, c) => {
    const pts = []; for (let i = 0; i < f.length; i += 2) pts.push(new THREE.Vector2(f[i] / 10, f[i + 1] / 10));
    const v = pts.map(p => [p.x, y, p.y]);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const A = pts[i], B = pts[j], C = pts[k], cr = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      cr > 0 ? b.tri(v[i], v[k], v[j], c) : b.tri(v[i], v[j], v[k], c);
    }
  };
  // ground, parks, rivers, side streets
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb8b7a0 })); ground.position.y = -.24; if (REAL) groundLook(ground); scene.add(ground);
  const land = new Builder();
  for (const p of m.parks) flatPoly(land, p, -.19, 0x7fa95c);
  for (const p of m.water) flatPoly(land, p, -.16, 0x6f9296);
  add(land, plain);
  const cells = new Map(), cell = (x, z) => { const k = Math.floor(x / 110) + ',' + Math.floor(z / 110); let c = cells.get(k); if (!c) cells.set(k, c = { plain: new Builder(), wall: new Builder(), shop: new Builder(), glass: new Builder() }); return c; };
  for (const s of m.streets) {
    const w = s[0] / 20;
    for (let i = 1; i + 3 < s.length; i += 2) {
      const [ax, az, bx, bz] = [s[i], s[i + 1], s[i + 2], s[i + 3]].map(v => v / 10), l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l, e = w * .35;
      const A = [ax - dx * e, az - dz * e], B = [bx + dx * e, bz + dz * e], q = (p, k) => [p[0] - dz * w * k, -.1, p[1] + dx * w * k];
      cell(ax, az).plain.quad(q(A, -1), q(A, 1), q(B, 1), q(B, -1), 0x5b5d5e);
    }
  }
  // the loop itself
  const split = makeSplit(track), junction = makeJunction(track), fly = flyover(track), gub = makeGubeng(track), tug = makeTugu(track), kot = makeKotaLama(track), open = (s, pad) => gub.open(s, pad) || tug.open(s, pad), covers = (x, z, pad) => gub.covers(x, z, pad) || tug.covers(x, z, pad);
  const R = rng(99), at = (i, x, y) => { const k = (i + m.n) % m.n, s = k * track.ds, p = track.pose(s, x); return [p.x, y, p.z]; };
  const SEG = 55;
  for (let c0 = 0; c0 < m.n; c0 += SEG) {
    const road = new Builder(), walk = new Builder(), furn = new Builder(), bulbs = new Builder(), pool = new Builder(), marks = new Builder(), end = Math.min(m.n, c0 + SEG);
    for (let i = c0; i < end; i++) {
      const j = (i + 1) % m.n, h = m.hw[i], h2 = m.hw[j], shade = [0x4b4e51, 0x494c4f, 0x4d5053][i * 7 % 3];
      road.quad(at(i, -h, 0), at(i, h, 0), at(j, h2, 0), at(j, -h2, 0), shade, [0, i * track.ds / 5, h * .4, (i + 1) * track.ds / 5]);
      for (const s of [-1, 1]) {
        const S = s < 0 ? m.sl : m.sr, o = m.open[s < 0 ? 0 : 1][i] === '1', w = S[i], w2 = S[j];
        const Q = (a, b, a2, b2, y1, y2, c) => s > 0 ? road.quad(at(i, a, y1), at(i, b, y2), at(j, b2, y2), at(j, a2, y1), c) : road.quad(at(i, -b, y2), at(i, -a, y1), at(j, -a2, y1), at(j, -b2, y2), c);
        if (s < 0 && fly.has(i * track.ds)) continue;
        if (s < 0 && (open(i * track.ds) || open(j * track.ds) || open(i * track.ds, w * .6) || open(i * track.ds, w))) { if (!open(i * track.ds, .9)) Q(h, h + w, h2, h2 + w2, -.02, -.03, 0x4b4e51); continue; }
        const jn = s > 0 ? junction.side(i * track.ds) : 0; if (jn === 1) continue;
        if (jn === 2) { const kc = i % 2 ? 0xf4f2ea : 0x2b2d2f; Q(h, h + .02, h2, h2 + .02, 0, .17, kc); Q(h + .02, h + .3, h2 + .02, h2 + .3, .17, .17, kc); continue; }
        const twin = s > 0 && split.has(i * track.ds); if (twin && !split.kerb(i * track.ds)) continue;
        if (o && !twin) { Q(h, h + w, h2, h2 + w2, 0, -.06, 0x55585a); continue; }
        const kc = i % 2 ? 0xf4f2ea : 0x2b2d2f, G = twin ? split.gap(i * track.ds) : w, G2 = twin ? split.gap(j * track.ds) : w2, e = Math.min(.3, G * .4), e2 = Math.min(.3, G2 * .4);
        Q(h, h + .02, h2, h2 + .02, 0, .17, kc); Q(h + .02, h + e, h2 + .02, h2 + e2, .17, .17, kc);
        if (twin) continue;
        if (w < 1.5) Q(h + e, h + w, h2 + e2, h2 + w2, .17, .17, 0x8f9a6d); else { const v = i * track.ds / 3.2, v2 = (i + 1) * track.ds / 3.2; s > 0 ? walk.quad(at(i, h + e, .17), at(i, h + w, .17), at(j, h2 + w2, .17), at(j, h2 + e2, .17), 0xf2ece4, [0, v, 1, v2]) : walk.quad(at(i, -h - w, .17), at(i, -h - e, .17), at(j, -h2 - e2, .17), at(j, -h2 - w2, .17), 0xf2ece4, [1, v, 0, v2]); }
        Q(h + w, h + w + .02, h2 + w2, h2 + w2 + .02, .17, -.24, 0xa39885);
        // street trees and lamps
        const front = LANDMARKS.some(l => l.side === s && Math.abs(i * track.ds - l.s) < l.w / 2 + 14 + (i * track.ds < l.s ? 22 : 0));
        if (REAL && inStreet(track, i * track.ds)) { kerbSpot(track, i, s, h, w, front, R); continue; }
        if (!front && w > 2.7 && i % 5 === (s > 0 ? 0 : 2) && R() < .82) {
          const [x, , z] = at(i, s * (h + w - .9), 0), H = 2.6 + R() * 1.2, r = R(), leaf = r < .1 ? 0xe9a3b4 : r < .17 ? 0xeecb52 : [0x5d8f45, 0x4f8240, 0x6d9a4c][Math.floor(R() * 3)];
          const T = H + 1.6, a = r * 40; furn.cyl(.2, T, x, .15, z, 0x6d5a45, 7, .13).box(1, .06, 1, x, .17, z, 0x5d4c3b);
          for (const [d, k] of [[a, 1], [a + 2.3, .8], [a + 4.2, .9]]) { const X = Math.cos(d) * 1.15 * k, Z = Math.sin(d) * 1.15 * k; furn.quad([x - .07, T - .9, z], [x + .07, T - .9, z], [x + X + .04, T + .7, z + Z], [x + X - .04, T + .7, z + Z], 0x6d5a45).quad([x + X - .04, T + .7, z + Z], [x + X + .04, T + .7, z + Z], [x + .07, T - .9, z], [x - .07, T - .9, z], 0x6d5a45).crown(1.25 * k, x + X, T + .9 + k * .4, z + Z, leaf, .72); } furn.crown(1.35, x, T + 1.9, z, leaf, .75);
        } else if (!front && w > 2.4 && i % 5 === 3 && R() < .4) { // parked motorbikes against the shop fronts
          for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) { const q = track.pose((i + .3 * k) * track.ds, s * (h + w - 1.05)); park((R()), q.x, .17, q.z, Math.atan2(-q.fx, -q.fz) - s * 1.35); }
        } else if (!front && w > 2.4 && i % 5 === 1 && R() < .34) { const q = track.pose((i + R()) * track.ds, s * (h + 1 + R() * (w - 1.6))); furn.append(MODELS.stander(R(), R() < .6 ? .7 : 0), q.x, .17, q.z, Math.atan2(-q.fx, -q.fz) + (R() < .5 ? 0 : Math.PI));
        } else if (!front && w > 2.4 && i % 15 === 4) { const [x, , z] = at(i, s * (h + .75), 0); if (REAL) furn.cut(R() < .7 ? 'planter' : 'bin', x, .17, z); else if (R() < .5) { furn.cyl(.48, .55, x, .17, z, 0xd8d2c4, 10, .6).crown(.55, x, .95, z, 0x5c9446, .8); for (let k = 0; k < 4; k++) furn.box(.16, .16, .16, x + Math.cos(k * 1.7) * .4, 1.1 + k % 2 * .15, z + Math.sin(k * 1.7) * .4, [0xe0503a, 0xf0c23b][k % 2]); } else furn.box(.5, .85, .5, x, .17, z, 0x2f7d54, { tw: .56, tl: .56 }).box(.6, .12, .6, x, 1.02, z, 0x24613f);
        } else if (w > 2.2 && i % 14 === (s > 0 ? 7 : 0)) {
          const [x, , z] = at(i, s * (h + .7), 0), [a, , b] = at(i, s * (h - .8), 0);
          if (REAL) furn.lamp(bulbs, x, z, a, b); else { furn.box(.14, 7, .14, x, .15, z, 0x5a6b66).quad([x, 7.1, z], [a, 7.35, b], [a, 7.45, b], [x, 7.25, z], 0x5a6b66).quad([x, 7.25, z], [a, 7.45, b], [a, 7.35, b], [x, 7.1, z], 0x5a6b66); bulbs.box(.5, .12, .5, a, 7.3, b, 0xffffff); } const [px, , pz] = at(i, s * (h - 2.4), 0); furn.cyl(.17, .7, x, .15, z, 0x3f4e4a, 8, .12); pool.quad([px - 6, .03, pz + 6], [px + 6, .03, pz + 6], [px + 6, .03, pz - 6], [px - 6, .03, pz - 6], 0xffffff, [0, 0, 1, 1]);
        }
      }
      // lane lines
      const L = track.lanes(i * track.ds + .01), strip = (x, x2, c) => marks.quad(at(i, x - .07, .012), at(i, x + .07, .012), at(j, x2 + .07, .012), at(j, x2 - .07, .012), c);
      for (const s of [-1, 1]) if (s < 0 ? !fly.has(i * track.ds) && !open(i * track.ds, 0) : junction.side(i * track.ds) !== 1 && (!split.has(i * track.ds) || split.kerb(i * track.ds))) strip(s * (h - .28), s * (h2 - .28), 0xe8e6dc);
      if (i % 3 === 0 && track.lanes(j * track.ds + .01) === L) for (let k = 1; k < L; k++) { const f = k / L * 2 - 1; strip(f * (h - .35), f * (h2 - .35), 0xe8e6dc); }
    }
    add(road, roadM, true); add(walk, walkM, true); add(furn, plain); add(bulbs, bulbM); add(marks, markM); const n0 = chunks.length; add(pool, poolM, true); if (chunks.length > n0) { pools.push(chunks.at(-1)); chunks.at(-1).renderOrder = 2; }
  }
  split.build(add, { plain, roadM, walkM, markM, bulbM }); junction.build(add, { plain, roadM, walkM, markM }); fly.build(add, { plain, roadM, markM, bulbM }); gub.build(add, { plain, roadM, walkM, markM, bulbM, wallM, sign: signMesh, scene, chunks }); for (const d of [tug, kot]) d.build(add, { plain, roadM, walkM, markM, bulbM, wallM, glassM, sign: signMesh, scene, chunks });
  // zebra crossings
  { const b = new Builder(); for (const s of track.crossings) { const L = Math.floor(track.hw(s) * 2 / 1.1); for (let k = 0; k < L; k++) { const x = -track.hw(s) + .55 + k * 1.1, P = (e, u) => { const q = track.pose(s + e, x + u); return [q.x, .014, q.z]; }; b.quad(P(-1.7, -.28), P(-1.7, .28), P(1.7, .28), P(1.7, -.28), 0xf1efe6); } } add(b, markM); }
  // straight-ahead arrows before the traffic lights, and corner bollards
  { const b = new Builder(), c = new Builder(); for (const s of track.lights) { const n = track.lanes(s - 14); for (let k = 0; k < n; k++) for (const back of track.turns.some(r => track.wrap(s - r.a) < 40) ? [] : [12, 34]) { const X = track.laneX(s - back, k), P = (u, e) => { const q = track.pose(s - back + e, X + u); return [q.x, .014, q.z]; }; b.quad(P(-.09, 0), P(.09, 0), P(.09, 2.2), P(-.09, 2.2), 0xf1efe6).tri(P(-.38, 2.2), P(.38, 2.2), P(0, 3.5), 0xf1efe6); }
      for (const e of [1, 8.6]) for (const d of [-1, 1]) if (!track.isOpen(s + e, d)) for (let k = 0; k < 3; k++) { const q = track.pose(s + e + (e < 5 ? -k : k) * 1.3, d * (track.hw(s + e) + .55)); if (d > 0 ? junction.side(s + e) : fly.has(s + e) || covers(q.x, q.z)) continue; c.cyl(.12, .75, q.x, .15, q.z, 0x2b3032, 8).cyl(.125, .14, q.x, .66, q.z, 0xf4c430, 8).ball(.13, q.x, .93, q.z, 0x2b3032); } }
    add(b, markM); add(c, plain); }
  // the Tunjungan Plaza complex
  for (const make of [buildMall, ...buildPlazas(track)]) { const g = new Builder(), w = new Builder(), { b, signs, centre, radius } = make({ wall: w, glass: g, sign: signMesh, add }); const n0 = chunks.length; add(b, plain); add(w, wallM, true); add(g, glassM, true); for (const o of signs) { scene.add(o); chunks.push(o); } for (const o of chunks.slice(n0)) { o.userData.c = new THREE.Vector3(centre[0], 0, centre[1]); o.userData.r = radius; } }
  // landmarks
  for (const { l, q } of spots) { const lb = landmarkBuilder(l), looks = REAL ? surfaces(lb) : [], o = new THREE.Mesh(lb.geometry(), plain); for (const s of looks) o.add(new THREE.Mesh(s.b.geometry(true), s.mat)); for (const c of lb.cuts || []) { const [x, z] = q.at(c.x, c.z); CUTS.push({ ...c, x, z }); } o.position.set(q.x, 0, q.z); o.rotation.y = q.yaw; scene.add(o); chunks.push(o); o.userData.c = new THREE.Vector3(q.x, 0, q.z); o.userData.r = l.w; if (REAL) picMark(l.name, q, add); for (const [t, x, y, z, w, h, fg, bg] of SIGNS[l.name] || []) o.add(signMesh(t, w, h, [x, y, z], 0, fg, bg)); }
  // chevron boards on the outside of sharp bends
  { const b = new Builder(); let lastS = -99;
    for (let i = 0; i < m.n; i++) {
      const k = m.curv[i]; if (Math.abs(k) < .022 || i * track.ds - lastS < 6) continue; lastS = i * track.ds;
      const out = k > 0 ? -1 : 1, q = track.pose(lastS, out * (m.hw[i] + .9)), t = track.pose(lastS - 16, 0); if (junction.inTurn(q.x, q.z, 1.2) || covers(q.x, q.z, 1.4)) continue;
      let nx = t.x - q.x, nz = t.z - q.z; const l = Math.hypot(nx, nz); nx /= l; nz /= l; const rx = nz, rz = -nx; // rx,rz = viewer's right
      const P = (u, y, e) => [q.x + rx * u + nx * e, y, q.z + rz * u + nz * e], d = -out;
      b.box(.12, 1.2, .12, q.x, 0, q.z, 0x7d8784); b.quad(P(-.8, 1, .1), P(.8, 1, .1), P(.8, 2.5, .1), P(-.8, 2.5, .1), 0xffc928); b.quad(P(.8, 1, .06), P(-.8, 1, .06), P(-.8, 2.5, .06), P(.8, 2.5, .06), 0x5c6462);
      const F = (A, B, C, D) => d > 0 ? b.quad(A, B, C, D, 0x1b1d1f) : b.quad(B, A, D, C, 0x1b1d1f);
      F(P(-.45 * d, 1.1, .14), P(-.05 * d, 1.1, .14), P(.5 * d, 1.75, .14), P(.1 * d, 1.75, .14)); F(P(.1 * d, 1.75, .14), P(.5 * d, 1.75, .14), P(-.05 * d, 2.4, .14), P(-.45 * d, 2.4, .14));
    } add(b, plain); }
  // awnings, hanging signs, air conditioners and a cornice on fronts that face the road
  const streetPts = []; for (let i = 0; i < m.n; i += 3) streetPts.push([m.x[i], m.z[i], m.hw[i]]); for (const r of [track.north, track.kota]) for (let u = 0; u < r.L; u += 4) { const q = r.pose(r.s0 + u); streetPts.push([q.x, q.z, r.hw]); }
  const facing = (a, b, l) => { const nx = (a[1] - b[1]) / -l, nz = (a[0] - b[0]) / l, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return streetPts.some(v => { const x = v[0] - mx, z = v[1] - mz, d = Math.hypot(x, z); return d < v[2] + 26 && (x * nx + z * nz) / d > .5; }); };
  const dress = (B, a, b, l, H, g, r) => {
    const tx = (a[0] - b[0]) / l, tz = (a[1] - b[1]) / l, nx = -tz, nz = tx, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let d = 1e9, k; for (const v of streetPts) { const q = (v[0] - mx) ** 2 + (v[1] - mz) ** 2; if (q < d) { d = q; k = v; } }
    d = Math.sqrt(d); const gap = d - k[2]; if (gap < 2.2 || gap > 16 || ((k[0] - mx) * nx + (k[1] - mz) * nz) / d < .55) return;
    const P = (u, y, e) => [b[0] + tx * u + nx * e, y, b[1] + tz * u + nz * e], n = Math.max(1, Math.round(l / 4)), W = l / n, two = (p, q, s, t, c) => B.quad(p, q, s, t, c).quad(t, s, q, p, c);
    if (H > g - .1) { B.quad(P(0, H - .35, .28), P(l, H - .35, .28), P(l, H + .25, .28), P(0, H + .25, .28), 0xe9e4d8).quad(P(0, H + .25, .28), P(l, H + .25, .28), P(l, H + .25, 0), P(0, H + .25, 0), 0xf4f0e6); }
    for (let i = 0; i < n; i++) { const u = i * W, t = r();
      if (t < .5 && gap > 2.8) { const c = [0xc0392b, 0x2f8f5b, 0x2c6f9e, 0xe0a526][Math.floor(r() * 4)], S = 6; for (let q = 0; q < S; q++) { const A = u + .15 + (W - .3) * q / S, C = u + .15 + (W - .3) * (q + 1) / S, k = q % 2 ? 0xf6f2e6 : c; two(P(A, 2.45, 1.3), P(C, 2.45, 1.3), P(C, 2.8, .05), P(A, 2.8, .05), k); two(P(A, 2.2, 1.3), P(C, 2.2, 1.3), P(C, 2.45, 1.3), P(A, 2.45, 1.3), k); } }
      if (H > 6.5 && t > .45 && t < .72) { const x = u + W * .5, c = [0xc0392b, 0x1f6f8b, 0xe0a526, 0x2f8f5b][Math.floor(r() * 4)], y = Math.min(H - 2.6, 4.1); two(P(x, y, .15), P(x, y, 1.1), P(x, y + 2.3, 1.1), P(x, y + 2.3, .15), c); for (let q = 0; q < 3; q++) for (const o of [-.02, .02]) two(P(x + o, y + .3 + q * .65, .35), P(x + o, y + .3 + q * .65, .9), P(x + o, y + .7 + q * .65, .9), P(x + o, y + .7 + q * .65, .35), 0xf8f4ea); }
      if (H > 7.5 && t > .7) { const [x, , z] = P(u + W * .7, 0, .3); B.box(.75, .55, .55, x, 4.1, z, 0xd9dcd9); } }
  };
  // real building outlines, raised to their mapped or estimated height
  for (const f of m.bld) {
    if (taken(f) || (REAL && cleared(track, LANDMARKS, f))) continue; { let x = 0, z = 0, n = 0; for (let i = 1; i < f.length; i += 2, n++) { x += f[i] / 10; z += f[i + 1] / 10; } if (inMall(x / n, z / n)) continue; }
    const H = fly.under(f) ? Math.min(3.9, f[0] / 10) : f[0] / 10, p = []; let cx = 0, cz = 0; for (let i = 1; i < f.length; i += 2) { p.push([f[i] / 10, f[i + 1] / 10]); cx += f[i] / 10; cz += f[i + 1] / 10; }
    cx /= p.length; cz /= p.length; const c = cell(cx, cz), r = rng(Math.abs(Math.round(cx * 31 + cz * 17)) + 7), tint = H > 24 ? GLASS[Math.floor(r() * 4)] : WALL[Math.floor(r() * WALL.length)], off = Math.floor(r() * 8) / 8, g = Math.min(3.6, H);
    const floors = Math.max(1, Math.round((H - g) / 3.4)); let tiled;
    if (REAL) tiled = rowWalls(c, p, H, r, facing); else p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), bays = Math.max(1, Math.round(l / 3.4));
      c.shop.quad([b[0], -.24, b[1]], [a[0], -.24, a[1]], [a[0], g, a[1]], [b[0], g, b[1]], tint, [off, 0, off + Math.max(1, Math.round(l / 4)) / 8, 1]); if (H < 26 && l > 5) dress(c.plain, a, b, l, H, g, r);
      if (H > g + .5) (H > 24 ? c.glass : c.wall).quad([b[0], g, b[1]], [a[0], g, a[1]], [a[0], H, a[1]], [b[0], H, b[1]], tint, [0, 0, bays, floors]);
    });
    const tile = REAL ? tiled : H < 10 && r() < .7;
    if (tile && p.length === 4) { const top = [cx, H + 1.8 + r(), cz], rc = ROOF[Math.floor(r() * 4)]; p.forEach((a, i) => { const b = p[(i + 1) % 4]; c.plain.tri([b[0], H, b[1]], [a[0], H, a[1]], top, rc); }); }
    else {
      const before = c.plain, pts = p.map(q => new THREE.Vector2(...q)), rc = tile ? ROOF[Math.floor(r() * 4)] : 0xa9a79f;
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) { const A = p[i], B = p[j], C = p[k], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), v = q => [q[0], H, q[1]]; cr > 0 ? before.tri(v(A), v(C), v(B), rc) : before.tri(v(A), v(B), v(C), rc); }
      if (H > 12) before.box(3, 1.8, 3, cx, H, cz, 0xc9c6bb);
    }
  }
  for (const c of cells.values()) { add(c.plain, plain); add(c.wall, wallM, true); add(c.glass, glassM, true); add(c.shop, shopM, true); if (REAL) addRows(c, add); }
  if (REAL) buildReal(scene, track, LANDMARKS, (g, mat) => { const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; if (mat.blending === THREE.AdditiveBlending) o.renderOrder = 1; scene.add(o); chunks.push(o); });
  // green street-name signs over the road
  for (const [q, w, name] of [...m.sec.map(([i, name]) => [track.pose(i * track.ds + 34), track.hw(i * track.ds + 34), name]), ...[track.north, track.kota].flatMap(N => N.names.map(([u, name]) => [N.pose(N.s0 + u), N.hw, name]))]) {
    const h = w + .5, b = new Builder();
    for (const k of [-1, 1]) b.box(.22, 6.9, .22, k * h, 0, 0, 0x7d8784); b.box(h * 2, .2, .2, 0, 6.7, 0, 0x7d8784);
    const g = new THREE.Group(); g.add(new THREE.Mesh(b.geometry(), plain));
    const tex = canvasTexture(1024, 224, (x, w, H) => { x.fillStyle = '#0b6b4a'; x.fillRect(0, 0, w, H); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, H - 28); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 118; do x.font = `700 ${z}px system-ui,sans-serif`; while (x.measureText(name).width > w - 110 && (z -= 4)); x.fillText(name, w / 2, H / 2 + 6); }, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.4), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 6.5, .16); g.add(sign);
    g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(-q.fx, -q.fz); scene.add(g); chunks.push(g); g.userData.c = new THREE.Vector3(q.x, 0, q.z);
  }
  // overhead signs before each choice
  for (const c of choices(track)) {
    for (const rd of c.roads || [0]) { const base = track.on(rd, c.sign, 0), q = base, h = (rd ? track.roads[rd].hw : track.hw(c.sign)) + .5, b = new Builder(), g = new THREE.Group(), W = Math.min(6.6, h - .3); for (const k of [-1, 1]) b.box(.26, 8.1, .26, k * h, 0, 0, 0x7d8784); b.box(h * 2, .24, .24, 0, 7.95, 0, 0x7d8784); g.add(new THREE.Mesh(b.geometry(), plain));
    for (const d of [-1, 1]) { const tex = canvasTexture(1024, 360, (x, w, H) => { x.fillStyle = '#0b6b4a'; x.fillRect(0, 0, w, H); x.strokeStyle = '#fff'; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, H - 28); const ax = d < 0 ? 140 : w - 140; x.save(); x.translate(ax, H / 2); x.scale(d, 1); x.lineWidth = 34; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-34, 100); x.lineTo(-34, 10); x.lineTo(50, -74); x.stroke(); x.beginPath(); x.moveTo(-22, -84); x.lineTo(58, -84); x.lineTo(58, -4); x.stroke(); x.restore();
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const name = d < 0 ? c.left : c.right; let z = 132; do x.font = `700 ${z}px system-ui,sans-serif`; while (x.measureText(name).width > w - 330 && (z -= 4)); x.fillText(name, w / 2 - d * 105, H / 2 + 6); }, false);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(W, W * .352), new THREE.MeshBasicMaterial({ map: tex })); o.position.set(d * h / 2, 6.6, .18); g.add(o); }
    g.position.set(q.x, q.y || 0, q.z); g.rotation.y = Math.atan2(-q.fx, -q.fz); scene.add(g); chunks.push(g); g.userData.c = new THREE.Vector3(q.x, 0, q.z); }
  }
  const v = new THREE.Vector3();
  let still; // the city never moves: in the sample it is only looked through again after 4 metres
  return { split, plain, roadM, walkM, glassM, markM, wallM, shopM, bulbM, poolM, pools, cull(cam) { if (REAL) { if (!still) for (const o of chunks) { o.updateMatrixWorld(true); o.updateMatrixWorld = () => {}; } if (still && still.distanceToSquared(cam) < 16) return; still = (still || new THREE.Vector3()).copy(cam); } for (const o of chunks) { const c = o.userData.c || o.geometry.boundingSphere.center, r = o.userData.c ? o.userData.r || 12 : o.geometry.boundingSphere.radius; o.visible = v.copy(c).sub(cam).length() - r < 300; } } };
}
