/* Dernier Départ V32 : la physique du joueur. Les murs, les voitures, les épaves et les caisses sont touchés sur leur vraie forme,
   celle qu'on voit : rien d'invisible, et on tient debout sur tout ce qui est plat. */
import * as THREE from 'three';
import {MeshBVH, CENTER} from './bvh.js';
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), n3 = V(), boite = new THREE.Box3(), seg = new THREE.Line3(), ray = new THREE.Ray(), DEUX = THREE.DoubleSide;
let bvh = null, geo = null; const tas = [];
export const pret = () => !!bvh;
/* une pièce du décor déjà placée dans le monde ; les câbles et les miettes ne gênent personne */
export function ajoute(g, m4 = null, tout = false) {
  if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(v1), L = [s.x, s.y, s.z].sort((a, b) => a - b); if (!tout && !m4 && (L[2] < .5 || L[1] < .07)) return;
  tas.push([g, m4]);
}
/* tout ranger dans un arbre, pour ne tester que ce qui est à côté */
export function construis() {
  if (window.__audit) window.__pieces = tas.slice(); let n = 0, q = 0; for (const [g] of tas) { n += g.attributes.position.count; q += g.index ? g.index.count : g.attributes.position.count; } const a = new Float32Array(n * 3), ix = new Uint32Array(q); let v = 0, w = 0;
  for (const [g, m] of tas) { const p = g.attributes.position, N = p.count, I = g.index?.array, e = I ? I.length : N; if (m) for (let i = 0; i < N; i++) { v1.fromBufferAttribute(p, i).applyMatrix4(m); a[(v + i) * 3] = v1.x; a[(v + i) * 3 + 1] = v1.y; a[(v + i) * 3 + 2] = v1.z; } else a.set(p.array, v * 3); for (let i = 0; i < e; i++) ix[w++] = v + (I ? I[i] : i); v += N; }
  tas.length = 0; geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); bvh = new MeshBVH(geo, {strategy: CENTER, maxLeafTris: 8, maxDepth: 60}); return q / 3;
}
/* premier obstacle sur une ligne : distance, ou l'infini */
export function touche(o, d, max = Infinity) { if (!bvh) return Infinity; ray.origin.copy(o); ray.direction.copy(d); const h = bvh.raycastFirst(ray, DEUX); if (!h || h.distance > max) return Infinity; touche.n = h.face?.normal; return h.distance; }
/* le sol le plus haut sous y, en cinq points sous les pieds ; -Infinity s'il n'y a que la terre */
const BAS = new THREE.Vector3(0, -1, 0), CINQ = [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]];
export function appuiSous(x, z, y, creux = 60) { let h = -Infinity; if (!bvh) return h; for (const [a, b] of CINQ) { ray.origin.set(x + a, y, z + b); ray.direction.copy(BAS); const t = bvh.raycastFirst(ray, DEUX); if (t && t.distance < creux && Math.abs(t.face.normal.y) > .55) h = Math.max(h, y - t.distance); } return h; }
/* repousse une capsule debout (rayon r, du bas b au haut c) hors du décor, à l'horizontale ; vrai si elle touchait */
export function pousse(p, b, c, r) {
  if (!bvh) return false; let t = false; seg.start.set(p.x, b + r, p.z); seg.end.set(p.x, Math.max(b + r + .01, c - r), p.z); boite.min.set(p.x - r - .2, b, p.z - r - .2); boite.max.set(p.x + r + .2, c, p.z + r + .2);
  bvh.shapecast({intersectsBounds: q => q.intersectsBox(boite), intersectsTriangle: q => {
    const d = q.closestPointToSegment(seg, v1, v2); if (d >= r) return; v3.subVectors(v2, v1); q.getNormal(n3); let x = v3.x, z = v3.z, l = Math.hypot(x, z); if (l < .01) { x = n3.x; z = n3.z; l = Math.hypot(x, z); if (l < .3) return; }
    const s = Math.min(r - d, .25) / l; p.x += x * s; p.z += z * s; seg.start.x = seg.end.x = p.x; seg.start.z = seg.end.z = p.z; t = true; }}); return t;
}
/* y a-t-il la place de se tenir debout ici ? */
export function place(x, z, y, h = 1.75, r = .3) { if (!bvh) return true; seg.start.set(x, y + .5 + r, z); seg.end.set(x, y + h - r, z); boite.min.set(x - r, y + .5, z - r); boite.max.set(x + r, y + h, z + r); return !bvh.shapecast({intersectsBounds: q => q.intersectsBox(boite), intersectsTriangle: q => q.closestPointToSegment(seg, v1, v2) < r}); }
/* un collisionneur simple recouvre-t-il une vraie forme ? alors la vraie forme suffit */
export function couvert(x, y, z, r) { if (!bvh) return false; v1.set(x, y, z); const h = bvh.closestPointToPoint(v1, {}, 0, r); return !!h && h.distance < r; }
