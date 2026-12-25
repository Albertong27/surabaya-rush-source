import * as THREE from 'three';
import { glowTex } from './world.js';
// Time of day and rain. Colours only; the rules live in sim.js.
const C = x => new THREE.Color(x), K = (haze, high, sky, ground, hemi, sun, sunI, night) => ({ haze: C(haze), high: C(high), sky: C(sky), ground: C(ground), hemi, sun: C(sun), sunI, night });
const DAY = K(0xdfe6dc, 0x6fb0d6, 0xeaf4ff, 0xb09a7c, 2.1, 0xfff0d2, 2.2, 0), DUSK = K(0xf0b489, 0x6d79a8, 0xffdcc4, 0x8a6a5c, 1.55, 0xff9a55, 2.3, .4), NIGHT = K(0x22314a, 0x0a1428, 0x9db4e0, 0x4a4a58, 1.15, 0x8fa6d8, .45, 1);
const KEYS = [[0, DAY], [.34, DAY], [.44, DUSK], [.5, DUSK], [.6, NIGHT], [.86, NIGHT], [.93, DUSK], [1, DAY]];
export function makeSky(scene, world, hemi, sun) {
  const now = K(0, 0, 0, 0, 0, 0, 0, 0), dome = scene.userData.sky, pos = dome.geometry.attributes.position, col = dome.geometry.attributes.color, t = new THREE.Color(), grey = new THREE.Color(), wetC = new THREE.Color();
  const N = 420, drops = Array.from({ length: N }, () => [Math.random() * 26 - 13, Math.random() * 14, Math.random() * 30 - 18, .8 + Math.random() * .5]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  const rainM = new THREE.LineBasicMaterial({ color: 0xd5e3ea, transparent: true, opacity: 0, fog: false }), rain = new THREE.LineSegments(g, rainM); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let n = 0;
  return {
    now, update(dt, clock, wet, raining, cam, yaw, speed, force) {
      if (force || n++ % 4 === 0) {
        let i = 0; while (KEYS[i + 1][0] < clock) i++; const [a, A] = KEYS[i], [b, B] = KEYS[i + 1], u = (clock - a) / (b - a), f = u * u * (3 - 2 * u);
        for (const k of ['haze', 'high', 'sky', 'ground', 'sun']) now[k].copy(A[k]).lerp(B[k], f); for (const k of ['hemi', 'sunI', 'night']) now[k] = A[k] + (B[k] - A[k]) * f;
        const w = wet * .85, dark = 1 - now.night * .72; now.haze.lerp(grey.setRGB(.34 * dark, .4 * dark, .43 * dark), w); now.high.lerp(grey.setRGB(.17 * dark, .22 * dark, .26 * dark), w); now.sunI *= 1 - w * .75; now.hemi *= 1 - w * .2; const glow = Math.max(now.night, w * .45);
        scene.background.copy(now.haze); scene.fog.color.copy(now.haze); scene.fog.near = 90 - w * 45; scene.fog.far = 290 - w * 85; hemi.color.copy(now.sky); hemi.groundColor.copy(now.ground); hemi.intensity = now.hemi; sun.color.copy(now.sun); sun.intensity = now.sunI; now.glow = glow;
        for (let k = 0; k < pos.count; k++) { t.copy(now.haze).lerp(now.high, Math.min(1, Math.max(0, pos.getY(k) / 320 * 1.9 - .08))); col.setXYZ(k, t.r, t.g, t.b); } col.needsUpdate = true;
        world.roadM.color.setScalar(1).lerp(wetC.setRGB(.56, .62, .68), wet); world.walkM.color.copy(world.roadM.color); world.markM.color.setScalar(1 - now.night * .45); world.wallM.emissive.setScalar(glow * .85); world.glassM.emissive.setScalar(glow * .8); world.shopM.emissive.setScalar(glow * .9);
        world.bulbM.color.setRGB(1, .93, .78).multiplyScalar(.75 + glow * .25); world.poolM.opacity = glow * .5; for (const p of world.pools) p.material.visible = glow > .03;
      }
      rain.visible = wet > .25; rainM.opacity = Math.max(0, (raining ? wet : wet - .5)) * .5;
      if (rain.visible) { const a = g.attributes.position.array, c = Math.cos(yaw), s = Math.sin(yaw), lean = speed * .035; drops.forEach((d, i) => { d[1] -= 26 * dt * d[3]; if (d[1] < 0) d[1] += 14; const x = d[0], y = d[1] - 6, z = d[2]; const X = (u, v) => cam.x + c * u + s * v, Z = (u, v) => cam.z - s * u + c * v; a[i * 6] = X(x, z); a[i * 6 + 1] = cam.y + y; a[i * 6 + 2] = Z(x, z); a[i * 6 + 3] = X(x, z - lean); a[i * 6 + 4] = cam.y + y + .75; a[i * 6 + 5] = Z(x, z - lean); }); g.attributes.position.needsUpdate = true; }
    },
  };
}
// One instanced mesh draws every tail light and headlight glow.
export function makeGlows(scene) {
  const MAX = 220, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), MAX); m.frustumCulled = false; m.renderOrder = 3; m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m);
  const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
  return { begin() { n = 0; }, add(mesh, x, y, z, size, hex, k) { if (n >= MAX) return; o.position.set(x, y, z).applyEuler(mesh.rotation).add(mesh.position); o.rotation.copy(mesh.rotation); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n++, c.set(hex).multiplyScalar(k)); }, end() { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
}
