/* Dernier Départ V29 : le parachute de l'arrivée, une aile de secours à neuf caissons */
import * as THREE from 'three';
import {toon} from './kit.js';
const CAISSONS = 9, ENV = 7.4, CORDE = 2.7, RAYON = 5.6, HAUT = 6.2;
/* un point de l'aile : u le long de l'envergure, c le long de la corde, dessus ou dessous */
const pt = (u, c, s, gonfle) => { const a = (u - .5) * ENV / RAYON, prof = 4 * (c * (1 - c)) ** .7 * .16, g = Math.abs(Math.sin(u * CAISSONS * Math.PI)) ** .5 * .16 * gonfle, r = RAYON + (s > 0 ? prof * 1.5 + g : -prof * .25 - g * .4); return new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r - RAYON + HAUT, (.42 - c) * CORDE * (1 - .22 * Math.abs(u - .5) * 2)); };
function toile() {
  const pos = [], uv = [], col = [], idx = [], nu = CAISSONS * 6, nc = 10, A = new THREE.Color(0x4d5540), B = new THREE.Color(0xb7561f), k = new THREE.Color();
  for (const s of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nc; j++) { const p = pt(i / nu, j / nc, s, 1); pos.push(p.x, p.y, p.z); uv.push(i / nu * CAISSONS, j / nc * 3); const n = Math.min(CAISSONS - 1, Math.floor(i / nu * CAISSONS)); k.copy(n % 4 === 0 ? B : A); const l = s > 0 ? 1 : .72; col.push(k.r * l, k.g * l, k.b * l); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nc; j++) { const a = o + i * (nc + 1) + j, b = a + nc + 1; if (s > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function suspentes() { const p = []; for (let i = 0; i <= CAISSONS; i++) for (const c of [.08, .38, .72]) { const h = pt(i / CAISSONS, c, -1, 0), d = i < CAISSONS / 2 ? -1 : 1; p.push(h.x, h.y, h.z, d * .2, 1.62 + .55, .02); } for (const d of [-1, 1]) for (const z of [-.05, .06]) p.push(d * .2, 2.17, .02, d * .15, 1.42, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }
export function parachute(W) {
  const m = toon({vertexColors: true, roughness: .78, side: THREE.DoubleSide, userData: {dust: .1, rust: 0, moss: 0, see: 0, key: 'voile'}}), g = new THREE.Group(), T = toile(), aile = new THREE.Mesh(T, m), fils = new THREE.LineSegments(suspentes(), new THREE.LineBasicMaterial({color: 0x1a1c1c, transparent: true, opacity: .8}));
  aile.castShadow = true; aile.frustumCulled = fils.frustumCulled = false; g.add(aile, fils); g.visible = false; const chute = new THREE.Group(), tombe = new THREE.Mesh(T, m); tombe.castShadow = true; chute.add(tombe); chute.visible = false; let k = 0, tc = 0, inc = 0;
  return {g, chute,
    range() { g.visible = chute.visible = false; k = 0; tc = 0; }, ouvre() { k = 0; chute.visible = false; g.visible = true; },
    /* au sol, la toile se détache et retombe derrière soi */
    lache(p, ry) { if (k > .3) { chute.visible = true; chute.position.copy(p); chute.rotation.y = ry; tc = 2.6; } g.visible = false; k = 0; },
    maj(dt, t, but, vire) {
      if (tc > 0) { tc -= dt; const q = Math.max(0, tc / 2.6); tombe.scale.set(1, .06 + q, .5 + .5 * q); tombe.rotation.x = -(1 - q) * .55; tombe.position.set(0, -HAUT * (1 - q) * .02, -(1 - q) * 3.4); if (tc <= 0) chute.visible = false; }
      if (!but && k < .02) { if (g.visible) g.visible = false; return; } k += ((but > .5 ? 1 : 0) - k) * Math.min(1, dt * (but > .5 ? 2.6 : 6)); g.visible = k > .02; inc += ((vire || 0) - inc) * Math.min(1, dt * 2.5);
      const v = 1 + Math.sin(t * 5.3) * .012; g.scale.set(.12 + .88 * k * v, .35 + .65 * k, .2 + .8 * k); g.rotation.set(.06 + Math.sin(t * 1.1) * .03, 0, inc * .28 + Math.sin(t * .8) * .035); }};
}
