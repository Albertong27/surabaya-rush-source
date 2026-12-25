import * as THREE from 'three';
import { MODELS, PARKED } from './models.js';
import { DETAIL } from './vehicles.js';
// The motorbikes parked along the kerbs, sorted into squares of 80 m. Only those near the camera are drawn, all of one colour at once.
export function makeParked(scene, plain, gloss) {
  const G = 80, grid = new Map(), NEAR = 45, FAR = 190, m = new THREE.Matrix4(), dir = new THREE.Vector3(); for (const p of PARKED) { const k = Math.floor(p.x / G) + ',' + Math.floor(p.z / G); grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]); }
  const make = (g, mat, n) => { const o = new THREE.InstancedMesh(g, mat, n); o.frustumCulled = false; o.count = 0; scene.add(o); return o; };
  const sets = Array.from({ length: 6 }, (_, k) => ({ near: make(DETAIL.parked((k + .5) / 6).geometry(), gloss, 40), far: make(MODELS.parked((k + .5) / 6).geometry(), plain, 120) })); let lx = 1e9, lz = 0, la = 0;
  return { sets, update(cam) {
    const { x, z } = cam.position; cam.getWorldDirection(dir); const a = Math.atan2(dir.x, dir.z); if (Math.hypot(x - lx, z - lz) < 4 && Math.abs(Math.atan2(Math.sin(a - la), Math.cos(a - la))) < .15) return; lx = x; lz = z; la = a;
    for (const s of sets) s.near.count = s.far.count = 0; const R = Math.ceil(FAR / G), i0 = Math.floor(x / G), j0 = Math.floor(z / G);
    for (let i = i0 - R; i <= i0 + R; i++) for (let j = j0 - R; j <= j0 + R; j++) for (const p of grid.get(i + ',' + j) || []) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > FAR || (d > 12 && dx * dir.x + dz * dir.z < d * .2)) continue; const s = sets[p.k], o = d < NEAR && s.near.count < 40 ? s.near : s.far; if (o === s.far && o.count >= 120) continue;
      m.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z); o.setMatrixAt(o.count++, m);
    }
    for (const s of sets) for (const o of [s.near, s.far]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }
  } };
}
