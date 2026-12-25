import { LANDMARKS, landmarkPose } from './landmarks.js';
import { mallRings } from './mall.js';
import { PLACES } from './plazas.js';
import { STATION } from './gubeng.js';
import { TUGU, SIOLA, BG } from './tugu.js';
import { INTERNATIO, MERAH } from './kota.js';
// Draws the same OpenStreetMap data as the 3D city, for the mini map and the full map.
export function makeMap(track) {
  const m = track.m, poly = (list, from) => { const p = new Path2D(); for (const f of list) { for (let i = from; i + 1 < f.length; i += 2) i === from ? p.moveTo(f[i] / 10, f[i + 1] / 10) : p.lineTo(f[i] / 10, f[i + 1] / 10); p.closePath(); } return p; };
  const parks = poly(m.parks, 0), water = poly(m.water, 0), houses = poly(m.bld, 1), mall = poly(mallRings.map(r => r.map(v => v * 10)), 0), roads = new Map(), loop = new Path2D();
  for (const s of m.streets) { const w = Math.round(s[0] / 10); let p = roads.get(w); if (!p) roads.set(w, p = new Path2D()); for (let i = 1; i + 1 < s.length; i += 2) i === 1 ? p.moveTo(s[i] / 10, s[i + 1] / 10) : p.lineTo(s[i] / 10, s[i + 1] / 10); }
  for (let i = 0; i < m.n; i++) i ? loop.lineTo(m.x[i], m.z[i]) : loop.moveTo(m.x[i], m.z[i]); loop.closePath();
  const twin = new Path2D(), where = p => track.on(p.road, p.s, p.x); for (const sp of [track.fork, track.upper]) for (let s = sp.s0; s <= sp.s1; s += 3) { const q = sp.pose(s); s === sp.s0 ? twin.moveTo(q.x, q.z) : twin.lineTo(q.x, q.z); }
  for (const r of [...track.turns, ...track.drives]) for (let u = 0; u <= r.L; u += 2) { const q = r.pose(r.s0 + u); u ? twin.lineTo(q.x, q.z) : twin.moveTo(q.x, q.z); }
  const north = [track.north, track.kota], far = north.flatMap(r => r.pts), x0 = Math.min(...m.x, ...far.map(p => p[0])), x1 = Math.max(...m.x), z0 = Math.min(...m.z, ...far.map(p => p[1]), TUGU.z - 60), z1 = Math.max(...m.z);
  const spots = LANDMARKS.map(l => { const q = landmarkPose(track, l), [x, z] = q.at(0, -l.d / 2); return { name: l.name, x, z }; }).concat(PLACES, STATION, TUGU, SIOLA, BG, INTERNATIO, MERAH); const rails = new Path2D(); for (const g of m.rails || []) g.forEach((p, i) => i ? rails.lineTo(...p) : rails.moveTo(...p));
  const names = m.sec.map(([i, name], k) => { const e = m.sec[k + 1]?.[0] ?? m.n, q = track.pose((i + e) / 2 * track.ds); return { name, x: q.x, z: q.z, n: e - i }; }).concat(north.flatMap(r => r.names.map(([u, name], k, a) => { const v = a[k + 1]?.[0] ?? r.L, q = r.pose(r.s0 + (u + v) / 2); return { name, r, x: q.x, z: q.z, n: (v - u) / track.ds, side: /Bubutan|Indrapura|Kebon/.test(name) ? -1 : 1 }; }).filter(o => o.r.id === 6 || !/Bubutan|Pahlawan|Merah/.test(o.name)))).sort((a, b) => b.n - a.n);
  // everything that never moves; `k` is pixels per metre
  function base(g, k) {
    g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#a9cb8b'; g.fill(parks); g.fillStyle = '#8dbbc9'; g.fill(water); g.fillStyle = '#d8d1bf'; g.fill(houses); g.fillStyle = '#cbbfd3'; g.fill(mall);
    g.strokeStyle = '#fff'; for (const [w, p] of roads) { g.lineWidth = Math.max(w, 1.4 / k); g.stroke(p); }
    g.strokeStyle = '#8f8b84'; g.lineWidth = Math.max(1.6, .8 / k); g.stroke(rails);
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(15, 5 / k); g.stroke(twin); g.strokeStyle = '#eb9a83'; g.lineWidth = Math.max(9, 2.6 / k); g.stroke(twin); g.strokeStyle = '#fff'; g.lineWidth = Math.max(17, 9 / k); g.stroke(loop); g.strokeStyle = '#eb9a83'; g.lineWidth = Math.max(9, 2.6 / k); g.stroke(twin); g.strokeStyle = '#d9482b'; g.lineWidth = Math.max(11, 5.5 / k); g.stroke(loop);
  }
  function diamond(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#0b6b4a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r / 3.5; g.stroke(); }
  function arrow(g, x, y, a, r) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .72, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .72, r * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .5; g.strokeStyle = '#14211c'; g.stroke(); g.fillStyle = '#ffc928'; g.fill(); g.restore(); }
  const heading = q => Math.atan2(q.fx, -q.fz);

  const K = .8, PAD = 170, tile = document.createElement('canvas'); tile.width = Math.ceil((x1 - x0 + PAD * 2) * K); tile.height = Math.ceil((z1 - z0 + PAD * 2) * K);
  { const g = tile.getContext('2d'); g.fillStyle = '#ece8dc'; g.fillRect(0, 0, tile.width, tile.height); g.setTransform(K, 0, 0, K, (PAD - x0) * K, (PAD - z0) * K); base(g, K); for (const s of spots) diamond(g, s.x, s.z, 11); }

  const mini = document.querySelector('#mini canvas'), mg = mini.getContext('2d'), big = document.querySelector('#bigmap'), bg = big.getContext('2d');
  const view = { x: 0, z: 0, k: 1, w: 1, h: 1, fit: 1 };
  function drawMini(p) { // road ahead is always up
    const S = mini.width, k = S / 270, q = where(p), a = heading(q);
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#ece8dc'; mg.fillRect(0, 0, S, S); mg.translate(S / 2, S * .7); mg.rotate(-a); mg.scale(k / K, k / K); mg.drawImage(tile, -(q.x - x0 + PAD) * K, -(q.z - z0 + PAD) * K);
    mg.setTransform(1, 0, 0, 1, 0, 0); arrow(mg, S / 2, S * .7, 0, S * .085);
  }
  function drawBig(p) {
    const d = Math.min(devicePixelRatio || 1, 3); view.w = big.clientWidth; view.h = big.clientHeight; const W = Math.round(view.w * d), H = Math.round(view.h * d); if (big.width !== W || big.height !== H) { big.width = W; big.height = H; }
    const { k } = view, X = x => (x - view.x) * k + view.w / 2, Y = z => (z - view.z) * k + view.h / 2, g = bg;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#ece8dc'; g.fillRect(0, 0, view.w, view.h); g.setTransform(d * k, 0, 0, d * k, d * X(0), d * Y(0)); base(g, k);
    g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = 'round';
    for (let s = 60; s < track.len; s += Math.max(90, 75 / k)) { const q = track.pose(s), r = 3.2; g.save(); g.translate(X(q.x), Y(q.z)); g.rotate(heading(q)); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-r, r * .6); g.lineTo(0, -r * .6); g.lineTo(r, r * .6); g.stroke(); g.restore(); }
    for (const q of [...track.lights.map(s => track.pose(s)), ...north.flatMap(r => r.lights.map(l => r.pose(r.s0 + l.u)))]) { g.beginPath(); g.arc(X(q.x), Y(q.z), 4.2, 0, 7); g.fillStyle = '#14211c'; g.fill(); g.beginPath(); g.arc(X(q.x), Y(q.z), 2, 0, 7); g.fillStyle = '#35e07a'; g.fill(); }
    for (const s of spots) diamond(g, X(s.x), Y(s.z), 7);
    // labels: skip any that would collide; zooming in reveals them
    const used = [], q = where(p), me = [X(q.x), Y(q.z)]; used.push([me[0] - 13, me[1] - 13, 26, 26]);
    const label = (t, x, y, col, size, off) => { g.font = `700 ${size}px system-ui,sans-serif`; const w = g.measureText(t).width; for (const [dx, dy] of off) { const L = x + (dx > 0 ? dx : dx < 0 ? dx - w : -w / 2), T = y + dy - size / 2, r = [L - 3, T - 2, w + 6, size + 5]; if (r[0] < 2 || r[1] < 2 || r[0] + r[2] > view.w - 2 || r[1] + r[3] > view.h - 2 || used.some(u => r[0] < u[0] + u[2] && u[0] < r[0] + r[2] && r[1] < u[1] + u[3] && u[1] < r[1] + r[3])) continue; used.push(r); g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#ece8dc'; g.strokeText(t, L, y + dy); g.fillStyle = col; g.fillText(t, L, y + dy); return; } };
    for (const s of spots) used.push([X(s.x) - 7, Y(s.z) - 7, 14, 14]);
    for (const s of spots) label(s.name, X(s.x), Y(s.z), '#07402f', 13, [[11, 0], [-11, 0], [0, -16], [0, 16]]);
    for (const s of names) label(s.name, X(s.x), Y(s.z), '#a3341a', 12, s.side ? [[12 * s.side, 0]] : [[12, 0], [-12, 0], [0, -16], [0, 16]]); // the two northern streets run side by side: their names stay on the outside
    arrow(g, me[0], me[1], heading(q), 11);
  }
  // places a drive can start: the loop and the longer side roads, clear of where two roads merge
  const starts = []; const addStarts = (road, a, b) => { for (let s = a; s < b; s += 4) { const q = track.on(road, s, 0); starts.push({ road, s, x: q.x, z: q.z }); } };
  addStarts(0, 0, track.len); for (const f of [track.fork, track.upper]) addStarts(f.id, f.s0 + f.in + 6, f.s1 - f.out - 20); for (const r of track.drives) { addStarts(r.id, r.s0 + 14, r.s0 + r.L - 70); }
  const asStart = o => o && { road: o.road, s: o.s, x: o.road ? track.roads[o.road].laneX(1) : track.laneX(o.s, 1) };
  const clampView = () => { view.k = Math.max(view.fit * .9, Math.min(4, view.k)); view.x = Math.max(x0, Math.min(x1, view.x)); view.z = Math.max(z0, Math.min(z1, view.z)); };
  return {
    drawMini, drawBig, view, starts,
    // the start nearest to a tap, or nothing when the tap is far from every road
    startAt(px, py) { const x = view.x + (px - view.w / 2) / view.k, z = view.z + (py - view.h / 2) / view.k; let best, m = Math.max(40 / view.k, 20); for (const o of starts) { const d = Math.hypot(o.x - x, o.z - z); if (d < m) { m = d; best = o; } } return asStart(best); },
    // a saved start, checked against the roads of this version
    startFrom(v) { let best, m = 60; if (v) for (const o of starts) if (o.road === v.road && Math.abs(o.s - v.s) < m) { m = Math.abs(o.s - v.s); best = o; } return asStart(best); },
    near(p) { const q = where(p); let n = '', m = 170; for (const l of spots) { const d = Math.hypot(l.x - q.x, l.z - q.z); if (d < m) { m = d; n = l.name; } } return n; },
    fit() { view.w = big.clientWidth; view.h = big.clientHeight; view.fit = Math.min(view.w / (x1 - x0 + 330), view.h / (z1 - z0 + 260)); view.k = view.fit; view.x = (x0 + x1) / 2; view.z = (z0 + z1) / 2; },
    zoom(f, px = view.w / 2, py = view.h / 2) { const wx = view.x + (px - view.w / 2) / view.k, wz = view.z + (py - view.h / 2) / view.k; view.k *= f; clampView(); view.x = wx - (px - view.w / 2) / view.k; view.z = wz - (py - view.h / 2) / view.k; clampView(); },
    pan(dx, dy) { view.x -= dx / view.k; view.z -= dy / view.k; clampView(); },
    centre(p) { const q = where(p); view.x = q.x; view.z = q.z; view.k = Math.max(view.k, view.fit * 2.6); clampView(); },
  };
}
