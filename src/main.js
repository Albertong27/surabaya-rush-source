import * as THREE from 'three';
import map from './map.json';
import { makeTrack } from './track.js';
import { Sim, VEHICLES, MODES, DENSITY } from './sim.js';
import { MODELS, Builder } from './models.js';
import { DETAIL } from './vehicles.js';
import { makeParked } from './parked.js';
import { buildWorld, glowTex } from './world.js';
import { LANDMARKS } from './landmarks.js';
import { makeSky, makeGlows } from './sky.js';
import { Sound } from './sound.js';
import { makeMap } from './mapview.js';
import { choices } from './junction.js';
import { PLACES } from './plazas.js';
import { addDistrict } from './gubeng.js';
import { addNorth, tuguDrop } from './tugu.js';
import { addKota } from './kota.js';
import { makeReal, dressReal, face, ready } from './real.js';
const REAL = typeof __REAL__ !== 'undefined' && __REAL__; // the realistic look, see real.js
const SAMPLE = typeof __SAMPLE__ !== 'undefined' && __SAMPLE__; // the separate sample page: own scores, starts on Jl. Tunjungan, not saved for offline play

const $ = s => document.querySelector(s), track = makeTrack(addKota(addNorth(addDistrict(map, tuguDrop))));
const SAVE = SAMPLE ? 'sbyrush.sample.' : 'sbyrush.', store = { get(k, d) { try { return JSON.parse(localStorage.getItem(SAVE + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(SAVE + k, JSON.stringify(v)); } catch {} } };
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
const HAZE = 0xdfe6dc, scene = new THREE.Scene(); scene.background = new THREE.Color(HAZE); scene.fog = new THREE.Fog(HAZE, 90, 290);
const cam = new THREE.PerspectiveCamera(60, 1, .5, REAL ? 900 : 340);
const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb09a7c, 2.1); scene.add(hemi); const sun = new THREE.DirectionalLight(0xfff0d2, 2.2); sun.position.set(-60, 90, 35); scene.add(sun);
{ // sky
  const g = new THREE.SphereGeometry(320, 16, 10), p = g.attributes.position, c = [], lo = new THREE.Color(HAZE), hi = new THREE.Color(0x6fb0d6), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { t.copy(lo).lerp(hi, Math.min(1, Math.max(0, p.getY(i) / 320 * 1.9 - .08))); c.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky); scene.userData.sky = sky;
}
const world = buildWorld(scene, track), sky = makeSky(scene, world, hemi, sun), glows = makeGlows(scene), snd = new Sound(store.get('muted', false)), real = REAL ? makeReal(scene, world, hemi, sun, renderer, cam) : null;

// vehicle meshes
const geo = new Map(), geom = (type, tint, player) => { const v = player ? 'p' : Math.floor(tint * 12), k = type + v; if (!geo.has(k)) geo.set(k, MODELS[type](player ? 0 : (v + .5) / 12, player).geometry()); return geo.get(k); };
// close by a detailed vehicle with a slight gloss, further off the simple one; the detailed ones are made ahead of time, one per frame
const gloss = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x3a3a3a, shininess: 45 }), fine = new Map(), make = (type, v) => { const k = type + v; if (!fine.has(k)) fine.set(k, DETAIL[type](v === 'p' ? 0 : (v + .5) / 12, v === 'p').geometry()); return fine.get(k); };
let NEAR = 60; const todo = [], blank = new THREE.BufferGeometry(); if (!REAL) for (let v = 0; v < 12; v++) for (const type of ['moto', 'car', 'angkot', 'bus', 'becak']) todo.push([type, v]);
const dress = (o, type, tint, d) => { const v = Math.floor(tint * 12), near = d < (o.userData.near ? NEAR + 6 : NEAR) && (fine.has(type + v) || d < 25); if (near !== o.userData.near) { o.userData.near = near; o.geometry = near ? make(type, v) : geom(type, tint, false); o.material = near ? gloss : world.plain; } };
const blinkG = {}, blinkM = new THREE.MeshBasicMaterial({ color: 0xffa21f, visible: !REAL });
const blinkFor = c => blinkG[c.type + c.l] ??= (() => { const b = new Builder(), y = c.type === 'moto' ? .72 : c.type === 'bus' ? 1.35 : .82; for (const z of [-1, 1]) b.box(.2, .16, .08, c.w / 2 - .05, y, z * c.l / 2, 0xffffff); return b.geometry(); })();
const live = new Map();
function place(o, s, x, vx, v, lean, road = 0) { const q = track.on(road, s, x); o.position.set(q.x, q.y || 0, q.z); o.rotation.set(Math.atan(q.up || 0) * (v < 0 ? -1 : 1), Math.atan2(-q.fx, -q.fz) - Math.atan2(vx, Math.max(4, v)) * .8, -vx * lean, 'YXZ'); }
function syncTraffic() {
  const seen = new Set();
  for (const c of sim.cars) {
    seen.add(c.id); let o = live.get(c.id);
    if (!o) { o = new THREE.Mesh(REAL ? blank : geom(c.type, c.tint, false), world.plain); const b = new THREE.Mesh(blinkFor(c), blinkM); b.visible = false; o.add(b); scene.add(o); live.set(c.id, o); }
    place(o, c.s, c.x, c.vx, c.v, c.type === 'moto' ? .09 : 0, c.road);
    if (REAL) { if (!o.userData.done) { o.userData.done = true; dressReal(o, c.type, c.tint, c.l); } const yaw = o.userData.yaw = o.rotation.y, dx = cam.position.x - o.position.x, dz = cam.position.z - o.position.z; o.visible = Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > c.l / 2 + 1.3 || Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) > c.w / 2 + .5 || cam.position.y > o.position.y + 9; face(o, cam); } else dress(o, c.type, c.tint, Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z));
    const b = o.children[0]; b.visible = !!c.sig && sim.time * 5 % 1 < .55; b.scale.x = c.sig || 1; 
  }
  for (const [id, o] of live) if (!seen.has(id)) { scene.remove(o); live.delete(id); }
}
const me = new THREE.Mesh(make('car', 'p'), gloss), parked = makeParked(scene, world.plain, gloss); scene.add(me);
blinkM.side = THREE.DoubleSide;
const myBlink = new THREE.Mesh(blinkFor({ type: 'moto', w: .75, l: 2 }), blinkM); myBlink.visible = false; me.add(myBlink);
// headlight beam lying on the road
const beam = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.7, .05, 0, .7, .05, 0, 4.2, .05, -19, -4.2, .05, -19], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.2, .5, .8, .5, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffe9bd, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.renderOrder = 2; me.add(o); return o; })();
// hazards
const hzLive = new Map(), puddleM = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .8 }), step2 = {};
const pedGeo = (tint, k) => step2[Math.floor(tint * 5) + '.' + k] ??= MODELS.ped((Math.floor(tint * 5) + .5) / 5, k).geometry();
function syncHazards(dt) {
  const seen = new Set();
  for (const h of sim.hazards) {
    seen.add(h.id); let o = hzLive.get(h.id);
    if (!o) { o = new THREE.Mesh(REAL && /ped|wrong|cart/.test(h.type) ? blank : h.type === 'ped' ? pedGeo(h.tint, 0) : geom(h.type === 'wrong' ? 'moto' : h.type, h.tint, false), h.type === 'puddle' ? puddleM : world.plain); o.userData.t = 0; scene.add(o); hzLive.set(h.id, o); }
    place(o, h.s, h.x, 0, 9, 0, h.road);
    if (REAL && (h.type === 'cart' || h.type === 'ped' || h.type === 'wrong')) { if (!o.userData.done) { o.userData.done = true; dressReal(o, h.type, h.tint, h.l); } face(o, cam); if (h.type === 'ped') { o.scale.x = (h.walk ? Math.sign(h.vx) : -h.side * (h.done ? -1 : 1)) || 1; if (h.walk) o.position.y += Math.abs(Math.sin(sim.time * 8)) * .05; } if (h.hit && h.type !== 'ped') { o.userData.t = Math.min(1, o.userData.t + dt * 3); o.rotation.z = -h.side * 1.35 * o.userData.t; } continue; }
    if (h.type === 'wrong') { o.rotation.y += Math.PI; dress(o, 'moto', h.tint, Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z)); }
    if (h.type === 'ped') { o.geometry = pedGeo(h.tint, h.walk ? (sim.time * (h.hit ? 5 : 2.6) % 1 < .5 ? 1 : -1) : 0); o.rotation.y += h.walk ? -Math.sign(h.vx) * Math.PI / 2 : h.side * Math.PI / 2 * (h.done ? -1 : 1); }
    else if (h.hit && (h.type === 'cart' || h.type === 'wrong')) { o.userData.t = Math.min(1, o.userData.t + dt * 3); o.rotation.z = -h.side * 1.35 * o.userData.t; o.position.y += .25 * o.userData.t; }
  }
  for (const [id, o] of hzLive) if (!seen.has(id)) { scene.remove(o); hzLive.delete(id); }
}
// traffic lights, only shown in law mode
const lampGeo = new THREE.CircleGeometry(.2, 14), LAMP = { red: 0xff3324, yellow: 0xffb420, green: 0x35e07a };
const signals = [...track.lights.map((s, i) => ({ s, i, road: 0 })), ...[track.north, track.kota].flatMap(r => r.lights.map(l => ({ s: r.s0 + l.u, i: l.i, road: r.id })))].map(({ s, i, road }) => {
  const wide = road ? track.roads[road].hw : track.hw(s), g = new THREE.Group(), h = road ? wide : track.hw(s + 8), q = track.on(road, s + 8, 0), b = new Builder(), lamps = {};
  b.box(.2, 6.6, .2, -h - .5, 0, 0, 0x4e5a58).box(h + .9, .16, .16, -h / 2 - .1, 6.3, 0, 0x4e5a58);
  const heads = [[-h - .5, 2.6], [.2, 4.9]]; for (const [x, y] of heads) b.box(.66, 1.75, .3, x, y, .12, 0x1a1d1f);
  g.add(new THREE.Mesh(b.geometry(), world.plain)); ['red', 'yellow', 'green'].forEach((c, k) => { lamps[c] = heads.map(([x, y]) => { const o = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: LAMP[c] })); o.position.set(x, y + 1.42 - k * .53, .29); g.add(o); return o; }); });
  g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(-q.fx, -q.fz); const l = new Builder(), H = wide - .3, P = (e, x) => { const p = track.on(road, s + e, x); return [p.x, .016, p.z]; }; l.quad(P(0, -H), P(0, H), P(.45, H), P(.45, -H), 0xffffff); const line = new THREE.Mesh(l.geometry(), world.markM); scene.add(g, line); return { g, line, lamps, i, s, road };
});
function syncSignals() { const me = track.on(sim.p.road, sim.p.s, sim.p.x); for (const l of signals) { const d = (l.road >= 5 ? l.road : 0) === (sim.p.road >= 5 ? sim.p.road : 0) ? track.wrap(l.s - sim.p.s + 40) : Math.hypot(l.g.position.x - me.x, l.g.position.z - me.z) + 100; l.g.visible = l.line.visible = sim.law && d < 300; if (l.g.visible) { const c = sim.lightState(l.i)[0]; for (const k in l.lamps) for (const o of l.lamps[k]) o.material.color.set(LAMP[k]).multiplyScalar(k === c ? 1 : .13); } } }
// crash debris
const bits = Array.from({ length: 16 }, () => { const o = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshBasicMaterial({ color: 0xffc928 })); o.visible = false; scene.add(o); return { o, v: new THREE.Vector3(), t: 0 }; });
function burst(s, x, one, road = 0) { const q = track.on(road, s, x); for (const b of bits) { b.y0 = q.y || 0; b.o.position.set(q.x, b.y0 + .8, q.z); b.v.set((Math.random() - .5) * 7 + q.fx * sim.p.v * .6, 2 + Math.random() * 4, (Math.random() - .5) * 7 + q.fz * sim.p.v * .6); b.t = .7; b.o.visible = true; b.o.material.color.set(one || (Math.random() < .5 ? 0xffc928 : 0xf4f2ea)); } }

// state
let mode = 'menu', key = store.get('vehicle', 'motorbike'), rules = store.get('mode', 'rush'), sim, shake = 0, camX = 0, camV = 0, menuT = 0, endT = 0;
if (!VEHICLES[key]) key = 'motorbike'; if (!MODES[rules]) rules = 'rush';
let flow = store.get('traffic', 'normal'), from = null, picked = null; if (!DENSITY[flow]) flow = 'normal'; // traffic level, chosen start, start being picked on the map
const bestKey = () => (rules === 'rush' ? key : rules + ':' + key) + (flow === 'normal' ? '' : '|' + flow);
const best = store.get('best', {}), input = { left: false, right: false, brake: false, gas: false };
const CAM = REAL ? { bicycle: [4.8, 2.35], motorbike: [5.1, 2.4], car: [7.8, 3.3], bus: [14, 5.6] } : { bicycle: [6.8, 3.5], motorbike: [7.4, 3.7], car: [10.2, 5], bus: [15.5, 7.6] };
const START = { rush: 12, invincible: 12, law: 2050 };
function fresh() { sim = new Sim(track, key, Math.random, from ? from.s : SAMPLE ? 6726 : START[rules], { mode: rules, traffic: flow, road: from?.road, clock: [.04, .36, .56, .04][Math.floor(Math.random() * 4)] + Math.random() * .06 }); document.body.dataset.rules = rules; myBlink.geometry = blinkFor({ type: { motorbike: 'moto', bicycle: 'moto', car: 'car', bus: 'bus' }[key], w: sim.p.w, l: sim.p.l }); beam.position.z = -sim.p.l / 2; for (const o of hzLive.values()) scene.remove(o); hzLive.clear(); skyNow = true; if (REAL) dressReal(me, { car: 'mycar', bus: 'mybus' }[key] || key, 0, sim.p.l); else me.geometry = make(key, 'p'); me.visible = true; camX = sim.p.x; camV = 0; for (const o of live.values()) scene.remove(o); live.clear(); }
function show(m) { mode = m; document.body.dataset.mode = m; if (m !== 'play') { fingers.clear(); snd.quiet(); input.left = input.right = input.brake = input.gas = false; document.querySelectorAll('.pad').forEach(b => b.classList.remove('on')); } }
let skyNow = true;
function start() { snd.start(); fresh(); zoomNow = zoomOf(); show('play'); hud(true); toast(hints > 0 && matchMedia('(pointer: coarse)').matches ? 'Pinch to zoom' : ''); if (hints > 0) store.set('hints', --hints); }
// how far the camera stays back, by vehicle: 1 is the usual distance. Two fingers on the road, or the mouse wheel, change it
let hints = store.get('hints', 3), zoomNow = 1; const zooms = store.get('zoom', {}), zoomOf = () => zooms[key] || 1, fingers = new Map();
function zoomBy(k) { zooms[key] = Math.max(.72, Math.min(2.2, 7.4 / CAM[key][1], zoomOf() * k)); hints = 0; }
{ const c = $('#view'), keep = () => { store.set('zoom', zooms); store.set('hints', hints); }, spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  c.onpointerdown = e => { if (mode !== 'play' || fingers.size > 1 || (e.pointerType === 'mouse')) return; try { c.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, [e.clientX, e.clientY]); };
  c.onpointermove = e => { if (!fingers.has(e.pointerId)) return; const two = fingers.size === 2, d0 = two && spread(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (two && mode === 'play' && d0 > 20) zoomBy(d0 / Math.max(20, spread())); };
  c.onpointerup = c.onpointercancel = c.onlostpointercapture = e => { if (fingers.delete(e.pointerId) && fingers.size === 1) keep(); };
  let t; c.addEventListener('wheel', e => { if (mode !== 'play') return; e.preventDefault(); zoomBy(Math.exp(e.deltaY * .001)); clearTimeout(t); t = setTimeout(keep, 300); }, { passive: false }); }
function menu() { fresh(); show('menu'); drawMenu(); }
function finish() { const bk = bestKey(), old = best[bk] || 0, rec = sim.score > old; if (rec) { best[bk] = sim.score; store.set('best', best); }
  $('#end-title').textContent = rec && old ? 'New best score' : !sim.over ? 'Drive finished' : sim.law ? 'Licence revoked' : 'Too much damage'; $('#end-score').textContent = sim.score.toLocaleString('en');
  $('#end-near-l').textContent = sim.law ? 'Good moves' : 'Close passes'; $('#end-dist').textContent = (sim.dist / 1000).toFixed(2) + ' km'; $('#end-near').textContent = sim.near; $('#end-best').textContent = (best[bk] || 0).toLocaleString('en'); $('#end-where').textContent = `Stopped on ${streetAt(sim.p)} by ${VEHICLES[key].name.toLowerCase()}` + (sim.law ? `, ${sim.faults} ${sim.faults === 1 ? 'offence' : 'offences'}` : ''); show('end'); $('#again').focus({ preventScroll: true }); }

// menu
function streetAt(p) { return p.road >= 5 ? track.roads[p.road].street(p.s) : track.roads[p.road]?.name || track.street(p.s); }
function startName(p) { const n = maps.near(p); return streetAt(p) + (p.road === 4 ? ', upper road' : p.road === 1 ? ', right road' : '') + (n ? `, near ${n}` : ''); }
const bar = v => `<i style="transform:scaleX(${v})"></i>`;
function drawMenu() {
  $('#pick').innerHTML = Object.entries(VEHICLES).map(([k, v]) => `<button role="radio" aria-checked="${k === key}" data-k="${k}">${v.name}</button>`).join('');
  $('#rules').innerHTML = Object.entries(MODES).map(([k, v]) => `<button role="radio" aria-checked="${k === rules}" data-r="${k}">${v.name}</button>`).join('');
  $('#traffic').innerHTML = Object.entries(DENSITY).map(([k, v]) => `<button role="radio" aria-checked="${k === flow}" data-t="${k}">${v.name}</button>`).join('');
  $('#startname').textContent = from ? startName(from) : 'Usual start';
  const v = VEHICLES[key]; $('#blurb').textContent = MODES[rules].blurb;
  $('#stats').innerHTML = [['Speed', v.vmax / 23], ['Handling', v.steer * v.resp / 58 * .85 + .1], ['Strength', v.hp / 6.8]].map(([n, x]) => `<dt>${n}</dt><dd>${bar(Math.min(1, x).toFixed(2))}</dd>`).join('');
  $('#best').textContent = best[bestKey()] ? `Best score ${best[bestKey()].toLocaleString('en')}` : 'No score yet';
}
$('#pick').onclick = e => { const k = e.target.dataset.k; if (!k) return; key = k; store.set('vehicle', k); fresh(); drawMenu(); $(`[data-k=${k}]`).focus({ preventScroll: true }); };
$('#rules').onclick = e => { const k = e.target.dataset.r; if (!k) return; rules = k; store.set('mode', k); snd.click(); fresh(); drawMenu(); $(`[data-r=${k}]`).focus({ preventScroll: true }); };
$('#traffic').onclick = e => { const k = e.target.dataset.t; if (!k) return; flow = k; store.set('traffic', k); snd.click(); fresh(); drawMenu(); $(`[data-t=${k}]`).focus({ preventScroll: true }); };
$('#traffic').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.stopPropagation(); const K = Object.keys(DENSITY), k = K[(K.indexOf(flow) + d + K.length) % K.length]; $(`[data-t=${k}]`).click(); } };
$('#rules').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const K = Object.keys(MODES), k = K[(K.indexOf(rules) + d + 3) % 3]; $(`[data-r=${k}]`).click(); } };
function mute(m) { snd.setMuted(m); store.set('muted', m); document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', m); b.classList.toggle('off', m); }); $('#sound-row').textContent = m ? 'Turn sound on' : 'Turn sound off'; }
document.querySelectorAll('.mute').forEach(b => b.onclick = () => { snd.start(); mute(!snd.muted); });
$('#finish').onclick = finish;
for (const [id, d] of [['#sig-l', -1], ['#sig-r', 1]]) $(id).onpointerdown = e => { e.preventDefault(); if (mode === 'play') { sim.setSignal(d); snd.click(); } };
$('#pick').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.stopPropagation(); const K = Object.keys(VEHICLES), k = K[(K.indexOf(key) + d + 4) % 4]; $(`[data-k=${k}]`).click(); } };
$('#play').onclick = start; $('#again').onclick = start; $('#restart').onclick = start;
document.querySelectorAll('.to-menu').forEach(b => b.onclick = menu);
$('#pause').onclick = () => mode === 'play' && !sim.over && show('pause'); $('#resume').onclick = () => { last = performance.now(); snd.start(); show('play'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !sim.over) show('pause'); if (document.hidden) snd.ctx?.suspend(); });

// map
const maps = makeMap(track); let mapBack = 'menu', miniN = 0;
// from the menu the map also chooses where to start
const spot = () => picked || sim.p;
function pickText(far) { $('#picktext').textContent = far ? 'Tap closer to a red road' : picked ? startName(picked) : 'Usual start: ' + startName(sim.p); }
function setStart(p) { from = p; store.set('start', p && { road: p.road, s: p.s }); picked = null; snd.click(); menu(); $('#startpos').focus({ preventScroll: true }); }
function tapMap(x, y) { if (mapBack !== 'menu') return; const p = maps.startAt(x, y); if (p) { picked = p; snd.click(); } pickText(!p); maps.drawBig(spot()); }
$('#startpos').onclick = () => openMap(); $('#pickgo').onclick = () => picked ? setStart(picked) : closeMap(); $('#pickusual').onclick = () => setStart(null);
function openMap() { if (mode === 'play' && sim.over) return; mapBack = mode === 'menu' ? 'menu' : 'pause'; const choose = mapBack === 'menu'; picked = choose && from; $('#map').classList.toggle('choose', choose); $('#maptitle').textContent = choose ? 'Choose where to start' : 'The loop, 7.1 km'; $('#maphelp').textContent = choose ? 'Tap any red road. The arrow shows which way you will drive' : 'Diamond: landmark. Dot: traffic light. Pale red: other way'; $('#pickusual').hidden = !from; pickText(); show('map'); maps.fit(); maps.drawBig(spot()); $('#closemap').focus({ preventScroll: true }); }
function closeMap() { show(mapBack); }
for (const id of ['#mini', '#openmap', '#viewmap']) $(id).onclick = openMap; $('#closemap').onclick = closeMap;
$('#z-in').onclick = () => { maps.zoom(1.6); maps.drawBig(spot()); }; $('#z-out').onclick = () => { maps.zoom(1 / 1.6); maps.drawBig(spot()); }; $('#z-me').onclick = () => { maps.centre(spot()); maps.drawBig(spot()); };
{ const c = $('#bigmap'), pts = new Map(); let queued = false; const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (mode === 'map') maps.drawBig(spot()); }); } }; let tap = null;
  c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.offsetX, e.offsetY]); tap = pts.size === 1 ? [e.offsetX, e.offsetY] : null; };
  c.onpointermove = e => { const a = pts.get(e.pointerId); if (!a) return; if (tap) { if (Math.hypot(e.offsetX - tap[0], e.offsetY - tap[1]) < 9) return; tap = null; } // a tap, until the finger really moves
    const b = [e.offsetX, e.offsetY], o = [...pts].find(([id]) => id !== e.pointerId)?.[1];
    if (o) { const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); if (d0 > 5) maps.zoom(d1 / d0, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); maps.pan((b[0] - a[0]) / 2, (b[1] - a[1]) / 2); } else maps.pan(b[0] - a[0], b[1] - a[1]); pts.set(e.pointerId, b); redraw(); };
  c.onpointerup = e => { pts.delete(e.pointerId); if (tap) { const [x, y] = tap; tap = null; tapMap(x, y); } }; c.onpointercancel = e => { pts.delete(e.pointerId); tap = null; }; c.onwheel = e => { e.preventDefault(); maps.zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); redraw(); };
  addEventListener('resize', () => { if (mode === 'map') { maps.fit(); redraw(); } }); }

// controls
document.querySelectorAll('.pad').forEach(b => {
  const k = b.dataset.k, set = v => { input[k] = v; b.classList.toggle('on', v); };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(true); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => set(false);
});
addEventListener('contextmenu', e => e.preventDefault());
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowDown: 'brake', s: 'brake', ' ': 'brake', ArrowUp: 'gas', w: 'gas' };
addEventListener('keydown', e => { if (mode === 'play') { const k = KEYS[e.key]; if (k) { input[k] = true; e.preventDefault(); } if (sim.law && !e.repeat && (e.key === 'q' || e.key === 'e')) sim.setSignal(e.key === 'q' ? -1 : 1); } if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) mode === 'map' ? closeMap() : mode === 'play' ? $('#pause').click() : mode === 'pause' && $('#resume').click(); });
addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) input[k] = false; }); addEventListener('blur', () => { input.left = input.right = input.brake = input.gas = false; });

// head-up display
let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud(reset) { if (reset) shown = {}; put('#score', sim.score.toLocaleString('en')); put('#speed', Math.round(sim.p.v * 3.6) + ' km/h'); put('#street', streetAt(sim.p)); const h = Math.max(0, sim.state); notice(); if (shown.h !== h) { shown.h = h; $('#hp i').style.transform = `scaleX(${h})`; $('#hp').classList.toggle('low', h < .35); $('#hp').setAttribute('aria-valuenow', Math.round(h * 100)); } }
function notice() {
  let t = '', c = '';
  if (sim.law) {
    put('#limit', String(sim.limit)); $('#limit').classList.toggle('over', sim.p.v * 3.6 > sim.limit + 4); const on = sim.time * 3 % 1 < .6;
    $('#sig-l').classList.toggle('on', sim.signal < 0 && on); $('#sig-r').classList.toggle('on', sim.signal > 0 && on);
    const n = sim.nextLight(sim.p.s + sim.p.l / 2, sim.p.road); if (n.d < 120) { const [k, left] = sim.lightState(n.i); t = `${{ red: 'Red', yellow: 'Yellow', green: 'Green' }[k]} light, ${Math.round(n.d)} m, ${Math.ceil(left)} s`; c = k; }
  }
  if (!t && sim.p.road >= 5) t = track.roads[sim.p.road].sight(sim.p.s);
  else if (!t) for (const l of [...LANDMARKS, ...PLACES]) { const d = track.wrap(l.s - sim.p.s + 25); if (d < 95) t = `${l.name} on the ${l.side < 0 || (sim.p.road === 1 && l.name === 'Bambu Runcing') ? 'left' : 'right'}`; }
  if (c !== 'red' && c !== 'yellow') for (const o of CHOICES) { if ((o.on || 0) !== (sim.p.road === 4 ? 0 : sim.p.road)) continue; const d = track.wrap(o.s - sim.p.s); if (d > 0 && d < 130) { t = `← ${o.left}   |   ${o.right} →`; c = 'choose'; } }
  put('#notice', t); if (shown.nc !== t + c) { shown.nc = t + c; $('#notice').className = 'hud keep ' + (t ? 'show ' : '') + c; }
}
let toastT; function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = t ? (bad ? 'bad' : 'show') : ''; clearTimeout(toastT); if (t) toastT = setTimeout(() => e.className = '', bad ? 1300 : 900); }

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 50; cam.updateProjectionMatrix(); }
let ratio = Math.min(devicePixelRatio || 1, 2.5), slow = 0; addEventListener('resize', resize); resize();
const look = new THREE.Vector3(), CHOICES = choices(track), eye = { road: 0, x: 0, z: 0, fx: 0, fz: 0, set: false };
// sample only: shadows, and brake lights that flare up and shine on the road
function lightsOnRoad(p, dt) { real.begin(); const one = (o, v, w, l) => { const u = o.userData, a = (v - (u.v ?? v)) / Math.max(dt, .004); u.v = v; u.b = (u.b ?? .4) + (((a < -.6 || v < 1 ? 1 : .38) - (u.b ?? .4)) * Math.min(1, dt * 7)); if (o.visible) real.under(o, u.yaw, w, u.flat ? Math.min(l, .7) : l, u.b, cam); }; for (const c of sim.cars) { const o = live.get(c.id); if (o) one(o, c.v, c.w, c.l); } one(me, p.v, p.w, p.l); for (const h of sim.hazards) { const o = hzLive.get(h.id); if (o && h.type !== 'puddle' && h.type !== 'pothole') real.under(o, o.rotation.y, h.type === 'cart' ? 1.8 : .5, h.type === 'cart' ? 1 : .5, 0); } }
function draw(dt) {
  const p = sim.p; syncTraffic(); syncHazards(dt); syncSignals();
  place(me, p.s, p.x, p.vx, p.v, p.w < 1 ? .075 : .012, p.road);
  if (REAL) { me.userData.yaw = me.rotation.y; face(me, cam); beam.visible = false; }
  myBlink.visible = sim.law && !!sim.signal && sim.time * 5 % 1 < .55; myBlink.scale.x = sim.signal || 1;
  me.visible = sim.over || sim.inv <= 0 || sim.time * 9 % 1 < .62;
  if (sim.over) { endT += dt; if (p.w < 1 && !sim.law) me.rotation.z = Math.min(1.35, endT * 4); }
  for (const b of bits) if (b.t > 0) { b.t -= dt; b.v.y -= 14 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.x += 9 * dt; if (b.o.position.y < b.y0 + .08) { b.o.position.y = b.y0 + .08; b.v.multiplyScalar(.5); } b.o.visible = b.t > 0; }
  if (mode === 'menu') {
    menuT += dt; const q = track.on(p.road, p.s, p.x), a = Math.atan2(-q.fx, -q.fz) + .65 + Math.sin(menuT * .25) * .45, r = { bicycle: 4.6, motorbike: 4.8, car: 8, bus: 15 }[key] * (cam.aspect < 1 ? 1.12 : 1);
    cam.position.set(q.x + Math.sin(a) * r, r * .27 + .7, q.z + Math.cos(a) * r); cam.lookAt(q.x, cam.aspect < 1 ? -r * .2 : .8, q.z);
  } else {
    const near = zoomNow += (zoomOf() - zoomNow) * Math.min(1, 12 * dt), [back, up] = CAM[key].map(v => v * near);
    // The camera trails on the road the player came along. When that road changes, the view eases over instead of jumping.
    if (eye.sim !== sim) Object.assign(eye, { sim, set: false, road: p.road, x: 0, z: 0, fx: 0, fz: 0 });
    const from = eye.road, end = track.roads[from], road = p.road || (end?.into && end.into(p.s) < end.L + 34 && end.into(p.s) > 0 ? from : 0), off = road && !p.road ? track.roads[road].cb : 0, was = eye.set && road !== from;
    if (was) camX = p.x - off; eye.road = road;
    camX += (p.x - off - camX) * Math.min(1, 7 * dt); camV += (p.v - camV) * Math.min(1, 3 * dt);
    const b = back + camV * .06, c = track.on(road, p.s - b, camX * .9), f = track.on(road, p.s + 9 + camV * .25, camX * .8);
    if (was) { eye.x = eye.cx - c.x; eye.z = eye.cz - c.z; eye.fx = eye.tx - f.x; eye.fz = eye.tz - f.z; if (Math.hypot(eye.x, eye.z) > 25) eye.x = eye.z = eye.fx = eye.fz = 0; }
    const k = Math.exp(-3.2 * dt); eye.x *= k; eye.z *= k; eye.fx *= k; eye.fz *= k; c.x += eye.x; c.z += eye.z; f.x += eye.fx; f.z += eye.fz; eye.cx = c.x; eye.cz = c.z; eye.tx = f.x; eye.tz = f.z; eye.set = true; const cy = c.y || 0, fy = f.y || 0, lift = road === 5 ? Math.min(up, 4.5 + Math.max(0, -56 - c.z, c.z + 14) * .22) : up; // lift: duck under the flyover
    shake = Math.max(0, shake - dt * 2.2);
    cam.position.set(c.x + (Math.random() - .5) * shake * .5, cy + lift + (Math.random() - .5) * shake * .4, c.z); cam.lookAt(look.set(f.x, fy + .6, f.z));
  }
  sky.update(dt, sim.clock, sim.wet, sim.raining, cam.position, Math.atan2(cam.position.x - me.position.x, cam.position.z - me.position.z), p.v, skyNow); skyNow = false; if (REAL) real.light(sky.now);
  const gl = sky.now.glow; beam.material.opacity = gl * .55; beam.visible = gl > .05 && !REAL; glows.begin(); if (REAL) lightsOnRoad(p, dt);
  if (gl > .05) { const tail = (o, w, y, l) => { const xs = w < 1.3 ? [0] : [-w / 2 + .25, w / 2 - .25]; for (const x of xs) REAL ? o.visible && glows.add(o, x, o.userData.lamp || y, o.userData.flat ? .08 : l / 2 + .12, w < 1 ? .42 : .7, 0xff2a18, gl * (.3 + .7 * (o.userData.b ?? .4))) : glows.add(o, x, y, l / 2 + .12, w < 1 ? .8 : 1.1, 0xff2a18, gl); };
    for (const c of sim.cars) { const o = live.get(c.id); if (o && c.s > p.s - 12) { tail(o, c.w, c.type === 'moto' ? .62 : c.type === 'bus' ? 1 : .68, c.l); } } if (REAL) { const wink = (o, w, y, l) => { const b = o.children[0]; if (o.visible && b?.visible) glows.add(o, (w / 2 - .1) * b.scale.x, y, o.userData.flat ? .1 : l / 2 + .14, w < 1.3 ? .5 : .75, 0xff9a20, 1); }; for (const c of sim.cars) { const o = live.get(c.id); if (o) wink(o, c.w, c.type === 'bus' ? 1.1 : .8, c.l); } wink(me, p.w, p.w > 2 ? 1.1 : .8, p.l); }
    if (me.visible) tail(me, p.w, p.w < 1 ? .64 : p.w > 2 ? 1 : .68, p.l);
    for (const h of sim.hazards) if (h.type === 'wrong' && !h.hit) { const o = hzLive.get(h.id); if (o && REAL) glows.add(o, 0, .7, .12, .95, 0xfff1cc, gl * .7); else if (o) { const r = o.rotation.y; o.rotation.y -= Math.PI; glows.add(o, 0, .95, 1.1, 2.2, 0xfff1cc, gl); o.rotation.y = r; } } }
  if (REAL) real.end(cam, glows);
  glows.end();
  scene.userData.sky.position.copy(cam.position); world.cull(cam.position); parked.update(cam); if (todo.length) make(...todo.shift()); renderer.render(scene, cam);
}
function tick(dt) {
  sim.step(dt, { steer: (input.right ? 1 : 0) - (input.left ? 1 : 0), brake: input.brake, gas: input.gas });
  for (const e of sim.events.splice(0)) {
    if (e.type === 'near') snd.near(e.combo); if (e.type === 'near') toast(e.combo > 1 ? `Close! +${e.pts}  ×${e.combo}` : `Close! +${e.pts}`);
    if (e.type === 'good') { snd.good(); toast(`${e.text} +${e.pts}`); }
    if (e.type === 'fine') { snd.fine(); toast(`${e.text}, licence -${e.pts}`, true); }
    if (e.type === 'bump') { snd.bump(); shake = Math.min(1, shake + .35); toast('Pothole', true); }
    if (e.type === 'splash') { snd.splash(); burst(e.s, e.x, 0xb9d3de, e.road); }
    if (e.type === 'crash') { snd.crash(e.power); shake = Math.min(1, .35 + e.power * .4); burst(e.s, e.x, 0, e.road); if (!sim.law) toast('Crash', true); try { navigator.vibrate?.(e.power > .8 ? 120 : 50); } catch {} }
    if (e.type === 'over') { endT = 0; snd.quiet(); snd.over(); setTimeout(() => sim.over && mode === 'play' && finish(), 900); }
  }
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(.1, raw);
  if (mode === 'pause' || mode === 'end' || mode === 'map') return;
  if (mode === 'play') { acc += dt; while (acc >= 1 / 60) { tick(1 / 60); acc -= 1 / 60; } hud(); if (miniN++ % 3 === 0) maps.drawMini(sim.p); if (!sim.over) snd.update(dt, { key, v: sim.p.v, vmax: sim.spec.vmax, wet: sim.wet, brake: input.brake, scrape: sim.scrape, near: sim.cars.filter(c => Math.abs(sim.ds(c, sim.p)) < 45 && Math.abs(sim.dx(c, sim.p)) < 90).map(c => ({ type: c.type, d: Math.abs(sim.ds(c, sim.p)), pan: Math.max(-1, Math.min(1, sim.dx(c, sim.p) / 6)) })) });
    // drop resolution on phones that cannot keep up
    slow = raw > .024 && raw < .2 ? slow + 1 : Math.max(0, slow - .5); if (slow > 50 && (ratio > 1 || NEAR > 25)) { ratio = Math.max(1, ratio - .35); NEAR = Math.max(25, NEAR - 12); slow = 0; resize(); } }
  draw(dt);
}
from = maps.startFrom(store.get('start', null)); mute(snd.muted); menu(); requestAnimationFrame(frame);
// offline install
const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (REAL) { const b = $('#play'), t = b.textContent; b.disabled = true; b.textContent = 'Loading pictures'; ready.then(() => { b.disabled = false; b.textContent = t; }); }
if (!SAMPLE && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('#offline').textContent = 'Ready to play offline'; if (!alone && /iPhone|iPad/.test(navigator.userAgent)) $('#offline').textContent += '. To install: Share, then Add to Home Screen'; }).catch(() => {});
let prompt; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('#install').hidden = false; }); $('#install').onclick = async () => { prompt?.prompt(); await prompt?.userChoice; prompt = null; $('#install').hidden = true; }; addEventListener('appinstalled', () => $('#install').hidden = true);
 $('#loading').remove();
window.game = { camera: cam, get sim() { return sim; }, get mode() { return mode; }, input, renderer, tick, draw, start, hud, setStart, get from() { return from; }, track, setKey(k, r) { key = k; if (r) rules = r; menu(); }, jump(s, o) { sim = new Sim(track, key, Math.random, s, { mode: rules, traffic: flow, ...o }); skyNow = true; }, get snd() { return snd; }, scene, maps, openMap };
