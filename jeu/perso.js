/* Dernier Départ V25 : le héros, les habitants, leur équipement et les armes. Tenue, tête et cheveux sur un seul squelette, mouvements mélangés. */
import * as THREE from 'three';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {G, V3, toon, lueur, load, parts, sm} from './kit.js';
const DOIGT = /^(thumb|index|middle|ring|pinky)_/, HAUT = /^(spine_0[23]|neck|Head|clavicle|upperarm|lowerarm|hand)/, wp = b => b.getWorldPosition(V3(0, 0, 0)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
/* mouvements : la version « haut » n'anime que le buste et les bras, pour frapper ou parer en marchant */
let CL = null; export const clips = async () => CL ||= await Promise.all(['ual1', 'ual2', 'ual3', 'ual4'].map(load)).then(L => { const o = {}; for (const a of L.flatMap(g => g.animations)) { const bone = t => t.name.split('.')[0]; o.doigts ||= {}; o.doigts[a.name] = a.tracks.filter(t => DOIGT.test(bone(t))); const T = a.tracks.filter(t => !DOIGT.test(bone(t)) && !(bone(t) === 'root')); o[a.name] = new THREE.AnimationClip(a.name, a.duration, T); o[a.name + '^'] = new THREE.AnimationClip(a.name + '^', a.duration, T.filter(t => HAUT.test(bone(t)))); } return o; });
/* un vrai corps habillé : un seul maillage, une seule matière, posé sur le squelette des mouvements */
export const chair = o => toon({roughness: .82, metalness: 0, alphaTest: .4, side: THREE.DoubleSide, ...o, userData: {dust: .1, key: 'chair'}}, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '{float bo=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.6);totalEmissiveRadiance+=diffuseColor.rgb*(.075+.3*bo)+vec3(.022,.024,.026)*bo;}'); });
export async function corps({f, mat = chair}) {
  const g = await load('h-' + f), base = skClone(g.scene), bones = {}; let peau = null; base.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) peau = o; });
  peau.material = mat({map: peau.material.map, normalMap: peau.material.normalMap}); peau.castShadow = peau.receiveShadow = true; peau.frustumCulled = false; const root = new THREE.Group(); root.add(base); return {root, base, bones, peau, k: g.k || 1};
}
/* tout l'équipement tient dans une matière : la couleur est portée par les sommets */
const blanc = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
const toile = toon({vertexColors: true, map: blanc, roughness: .92, userData: {dust: .16, key: 'toile'}}), mecano = toon({vertexColors: true, map: blanc, roughness: .42, metalness: .6, userData: {dust: .06, key: 'mecano'}});
const rgb = c => Array.isArray(c) ? c : new THREE.Color(c).toArray(), e9 = new THREE.Euler(), m9 = new THREE.Matrix4(), q9 = new THREE.Quaternion();
/* une pièce peinte, prête à être fondue avec les autres */
export function piece(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); const n = g.attributes.position.count, C = rgb(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.applyMatrix4(m9.compose(V3(x, y, z), q9.setFromEuler(e9.set(rx, ry, rz)), V3(1, 1, 1))); }
export const fondu = (L, m = toile) => { const o = new THREE.Mesh(mergeGeometries(L), m); o.castShadow = o.receiveShadow = true; return o; };
export const rbt = (x, y, z, r = .02, n = 2) => new RoundedBoxGeometry(x, y, z, n, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), bte = (x, y, z) => new THREE.BoxGeometry(x, y, z), tore = (r, t, n = 28, a = 6.2832) => new THREE.TorusGeometry(r, t, 8, n, a);
const poseur = g => (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = !m.isMeshBasicMaterial; g.add(o); return o; };
/* armes à feu : de vraies armes de notre époque. La poignée est à l'origine, le canon part vers +z. [bouche y, bouche z, main gauche, rail y, rail z] */
const ARS = {m16: [.092, .722, .35], ak74: [.088, .663, .36, .129, .12], hk416: [.091, .583, .34, .129, .108], pompe: [.084, .684, .36, .096, .145], tpm: [.107, .226, .16, .132, .036], ump: [.082, .393, .25, .133, .1], longue: [.09, .891, .3], beretta: [.059, .183, .1, .08, .02]};
/* le modèle change avec le niveau, et les accessoires s'ajoutent : viseur, poignée avant, silencieux */
export const TYPES = ['fusil', 'pompe', 'mitra', 'sniper', 'pistolet'];
export const FEU = {fusil: ['m16', 'ak74', 'hk416', 'hk416'], pompe: ['pompe', 'pompe', 'pompe', 'pompe'], mitra: ['tpm', 'tpm', 'ump', 'ump'], sniper: ['longue', 'longue', 'longue', 'longue'], pistolet: ['beretta', 'beretta', 'beretta', 'beretta']}, TEINTE = [[.8, .74, .68], [.95, .96, .9], [1, 1, 1], [.72, .74, .78]];
const ars = {}, ars1 = n => ars[n] ||= parts('arsenal', n).then(L => ({g: L[0].g, m: L[0].m, M: []}));
const matA = (a, k) => a.M[k] ||= toon({map: a.m.map, normalMap: a.m.normalMap, roughnessMap: a.m.roughnessMap, metalnessMap: a.m.metalnessMap, roughness: a.m.roughnessMap ? 1 : .5, metalness: a.m.metalnessMap ? 1 : .5, color: new THREE.Color(...TEINTE[k]), userData: {dust: .05, key: 'feu'}}), accG = {};
const NOIR = [.018, .019, .02], GRIS = [.06, .062, .065], ACC = [[.16, .165, .165], [.1, .15, .08], [.09, .14, .2], [.15, .11, .2]], H2 = Math.PI / 2;
function accessoires(n, id, k) {
  const [by, bz, gz, ry, rz] = ARS[n], L = [], a = (g, c, ...o) => L.push(piece(g, c, ...o)); if (!k) return null;
  if (ry && id !== 'pistolet') { a(rbt(.036, .012, .07, .003), NOIR, 0, ry + .006, rz); for (const s of [-1, 1]) a(rbt(.005, .036, .034, .002), NOIR, s * .018, ry + .03, rz + .012); a(rbt(.04, .005, .034, .002), NOIR, 0, ry + .049, rz + .012); a(rbt(.03, .014, .03, .003), GRIS, 0, ry + .017, rz - .018); a(new THREE.BoxGeometry(.004, .004, .002), [5, .15, .08], 0, ry + .032, rz + .012); }
  if (id === 'pistolet' && k > 1) { a(rbt(.024, .022, .055, .003), NOIR, 0, by - .042, bz - .05); a(new THREE.CylinderGeometry(.007, .007, .004, 12), [.9, .95, 1], 0, by - .042, bz - .021, H2); }
  if (k > 1 && (id === 'fusil' || id === 'mitra')) { a(new THREE.CylinderGeometry(.014, .017, .075, 14), NOIR, 0, by - .078, gz - .015, .12); a(rbt(.03, .012, .04, .003), NOIR, 0, by - .038, gz - .015); }
  if (id === 'pompe') { for (let i = 0; i < 3 + k; i++) a(new THREE.CylinderGeometry(.0095, .0095, .052, 10), [.5, .05, .03], .031, by - .012, .02 + i * .022); a(rbt(.006, .03, .15, .002), NOIR, .022, by - .012, .07); }
  if (k > 2 && id !== 'pompe') { a(new THREE.CylinderGeometry(.019, .019, id === 'pistolet' ? .11 : .17, 18), NOIR, 0, by, bz + (id === 'pistolet' ? .045 : .07), H2); for (let i = 0; i < 3; i++) a(new THREE.CylinderGeometry(.0197, .0197, .006, 18), GRIS, 0, by, bz + .02 + i * .03, H2); }
  if (k > 2 && id === 'pompe') a(new THREE.CylinderGeometry(.018, .016, .05, 16), NOIR, 0, by, bz + .01, H2);
  /* une fine bande de couleur sur le côté rappelle le niveau de l'arme */
  for (const s of [-1, 1]) a(new THREE.BoxGeometry(.003, .007, .05), ACC[k].map(v => v * 1.6), s * (id === 'pistolet' ? .0165 : .024), by - (id === 'pistolet' ? .012 : .024), id === 'pistolet' ? .07 : .06);
  return mergeGeometries(L);
}
export async function feu(id, k = 0) {
  const n = FEU[id][k], a = await ars1(n), g = new THREE.Group(), o = new THREE.Mesh(a.g, matA(a, k)); o.castShadow = true; g.add(o); const q = accG[id + k] ??= accessoires(n, id, k); if (q) { const p = new THREE.Mesh(q, mecano); p.castShadow = true; g.add(p); }
  const [by, bz, gz] = ARS[n], sil = k > 2 && id !== 'pompe' ? id === 'pistolet' ? .1 : .155 : 0; g.userData = {bout: V3(0, by, bz + sil), garde: gz, id, k, sil: !!sil}; return g;
}
/* armes de fortune des rôdeurs : la batte cloutée et la barre de fer */
export function batte(i) { const L = [], a = (g, c, ...o) => L.push(piece(g, c, ...o)); if (i % 2) { a(new THREE.CylinderGeometry(.016, .016, .8, 10), [.16, .13, .11], 0, .02, .24, H2); a(new THREE.CylinderGeometry(.03, .03, .08, 12), [.2, .15, .12], 0, .02, .62, H2); a(new THREE.CylinderGeometry(.021, .021, .16, 10), [.05, .05, .05], 0, .02, 0, H2); } else { a(new THREE.CylinderGeometry(.036, .017, .78, 14), [.32, .19, .1], 0, .02, .27, H2); a(new THREE.SphereGeometry(.036, 14, 8), [.32, .19, .1], 0, .02, .66); a(new THREE.CylinderGeometry(.02, .02, .2, 10), [.08, .07, .07], 0, .02, 0, H2); for (let j = 0; j < 9; j++) { const t = j * 2.4; a(new THREE.CylinderGeometry(.002, .003, .1, 5), [.4, .38, .36], 0, .02, .44 + j * .022, 0, 0, t); } } const g = new THREE.Group(); g.add(fondu(L, toile)); return g; }
export const objetF = async n => { const g = new THREE.Group(), a = await ars1(n), o = new THREE.Mesh(a.g, matA(a, 0)); o.castShadow = true; g.add(o); return g; };

/* ---------- le coffre : une caisse militaire étanche, couvercle bien fermé, charnière à l'arrière ---------- */
/* trois couleurs : gris de base, bleu pour les atouts, rouge pour le meilleur matériel */
const TC = {gris: [[.115, .13, .07], [.62, .68, .74]], bleu: [[.045, .17, .5], [.12, .5, 1.3]], rouge: [[.46, .035, .025], [1.4, .2, .1]]}, coG = {};
let matC = null; const matCaisse = () => { if (matC) return matC; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(12,13,15,.9)'; g.textAlign = 'center'; g.font = '700 84px "Barlow Condensed",sans-serif'; g.fillText('SURVIE', 256, 96); g.fillRect(96, 118, 320, 8); g.font = '600 40px "Saira Condensed",Jost,sans-serif'; g.fillText('RÉSERVE CIVILE  07', 256, 168);
  g.font = '700 70px "Barlow Condensed",sans-serif'; g.fillText('07', 80, 300); g.lineWidth = 10; g.strokeStyle = 'rgba(12,13,15,.9)'; g.beginPath(); g.moveTo(256, 226); g.lineTo(306, 310); g.lineTo(206, 310); g.closePath(); g.stroke(); g.fillRect(250, 252, 12, 30); g.fillRect(250, 290, 12, 11); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return matC = toon({vertexColors: true, map: t, roughness: .46, metalness: .08, userData: {dust: .1, key: 'caisse'}}); };
const uvB = (g, u0 = .97, v0 = .03, du = 0, dv = 0) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * du, v0 + a.getY(i) * dv); return g; };
function caisse(t) {
  const K = TC[t][0], S0 = K.map(v => v * .62), N1 = [.014, .015, .016], ME = [.17, .175, .18], bas = [], haut = [], b = (g, c, ...o) => bas.push(uvB(piece(g, c, ...o))), h = (g, c, ...o) => haut.push(uvB(piece(g, c, ...o)));
  /* la cuve : coque, nervures verticales, coins renforcés, joint noir, mousse à l'intérieur */
  for (const [x, z, w, d] of [[0, .27, 1.02, .05], [0, -.27, 1.02, .05], [.485, 0, .05, .56], [-.485, 0, .05, .56]]) b(rbt(w, .37, d, .022, 3), K, x, .205, z); b(rbt(1, .05, .56, .02), S0, 0, .035, 0); b(rbt(.92, .04, .48, .01), N1, 0, .3, 0);
  for (const s of [-1, 1]) for (const x of [-.36, -.12, .12, .36]) if (s < 0 || Math.abs(x) > .2) b(rbt(.05, .3, .03, .012), K, x, .19, s * .297); for (const x of [-1, 1]) for (const z of [-1, 1]) { b(rbt(.09, .36, .09, .03, 3), S0, x * .478, .2, z * .262); b(rbt(.12, .05, .12, .02), N1, x * .43, .012, z * .22); }
  b(rbt(1.03, .026, .6, .01), N1, 0, .392, 0); for (const s of [-1, 1]) { b(rbt(.035, .05, .26, .015), N1, s * .535, .25, 0); for (const z of [-.12, .12]) b(rbt(.05, .06, .04, .01), ME, s * .52, .25, z); }
  for (const x of [-.25, .25]) { b(rbt(.12, .1, .03, .01), N1, x, .32, .305); b(rbt(.085, .13, .022, .008), ME, x, .35, .323); } for (const x of [-.3, .3]) b(new THREE.CylinderGeometry(.017, .017, .16, 12), ME, x, .4, -.305, 0, 0, H2);
  bas.push(uvB(piece(new THREE.PlaneGeometry(.38, .16), K, 0, .19, .2958), .12, .64, .76, .34)); for (const s of [-1, 1]) bas.push(uvB(piece(new THREE.PlaneGeometry(.12, .1), K, s * .5115, .12, .13, 0, s * H2), .38, .38, .24, .2));
  /* le couvercle, posé à l'origine de sa charnière */
  const Y = -.4, Z = .305; h(rbt(1.03, .13, .6, .035, 3), K, 0, .475 + Y, Z); h(rbt(.8, .03, .4, .012), S0, 0, .545 + Y, Z); for (const x of [-.27, 0, .27]) h(rbt(.07, .034, .46, .014), K, x, .55 + Y, Z); for (const x of [-1, 1]) for (const z of [-1, 1]) h(rbt(.1, .12, .1, .03, 3), S0, x * .478, .478 + Y, Z + z * .262); for (const x of [-.25, .25]) h(rbt(.1, .05, .024, .008), ME, x, .44 + Y, Z + .306);
  h(rbt(.9, .03, .46, .01), N1, 0, .418 + Y, Z); haut.push(uvB(piece(new THREE.PlaneGeometry(.17, .15), K, -.135, .5615 + Y, Z, -H2), .04, .36, .24, .2));
  return {bas: mergeGeometries(bas), haut: mergeGeometries(haut)};
}
export const coffreF = async (t = 'gris') => { const {bas, haut} = coG[t] ||= caisse(t), g = new THREE.Group(), lid = new THREE.Group(), a = new THREE.Mesh(bas, matCaisse()), b = new THREE.Mesh(haut, matCaisse()); a.castShadow = b.castShadow = a.receiveShadow = b.receiveShadow = true; lid.position.set(0, .4, -.305); lid.add(b); g.add(a, lid); g.userData.lum = TC[t][1]; return {g, lid}; };
/* équipement porté : construit devant le personnage au repos, puis accroché à l'os */
const accroche = (bone, p, fn) => { const g = new THREE.Group(), r = bone.matrixWorld; g.position.copy(p); fn(poseur(g)); g.updateMatrixWorld(true); const L = r.clone().invert().multiply(g.matrixWorld); L.decompose(g.position, g.quaternion, g.scale); bone.add(g); return g; };
/* la trame des sangles cousues sur le gilet */
const sangle = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#efefef'; g.fillRect(0, 20, 128, 56); g.fillStyle = '#8a8a8a'; g.fillRect(0, 76, 128, 5); g.fillRect(0, 16, 128, 4); g.fillStyle = '#777'; for (const x of [0, 64]) g.fillRect(x, 20, 4, 56); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
export const PORTE = {
  /* gilet porte-plaques taillé dans le buste lui-même : il épouse le corps et bouge avec lui */
  gilet(p, c = 0x3c3a30) {
    const o = p.peau, G0 = o.geometry, B = o.skeleton.bones, si = G0.attributes.skinIndex, sw = G0.attributes.skinWeight, ps = G0.attributes.position, no = G0.attributes.normal, n = ps.count, inv = o.skeleton.boneInverses[0], esc = V3(inv.elements[0], inv.elements[1], inv.elements[2]).length() || 1;
    p.root.updateMatrixWorld(true); const yb = wp(p.bones.spine_01).y + .015, yh = wp(p.bones.neck_01).y - .035, buste = new Uint8Array(n), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), v = V3(0, 0, 0);
    for (let i = 0; i < n; i++) { let w = 0, br = 0; for (const e of ['getX', 'getY', 'getZ', 'getW']) { const b = B[si[e](i)].name, q = sw[e](i); if (/^(spine|clavicle|pelvis)/.test(b)) w += q; if (/^(upperarm|lowerarm)/.test(b)) br += q; } o.applyBoneTransform(i, v.fromBufferAttribute(ps, i)).applyMatrix4(o.matrixWorld); buste[i] = w > .72 && br < .28 && v.y > yb && v.y < yh ? 1 : 0; const d = .02 / esc; P[i * 3] = ps.getX(i) + no.getX(i) * d; P[i * 3 + 1] = ps.getY(i) + no.getY(i) * d; P[i * 3 + 2] = ps.getZ(i) + no.getZ(i) * d; N[i * 3] = no.getX(i); N[i * 3 + 1] = no.getY(i); N[i * 3 + 2] = no.getZ(i); U[i * 2] = v.x * 11; U[i * 2 + 1] = v.y * 17; }
    const I = G0.index, L = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), d = I.getX(i + 2); if (buste[a] && buste[b] && buste[d]) L.push(a, b, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('skinIndex', si); g.setAttribute('skinWeight', sw); g.setIndex(L); const m = new THREE.SkinnedMesh(g, toon({map: sangle, color: c, roughness: .95, side: THREE.DoubleSide, userData: {dust: .14, key: 'gilet'}})); m.bind(o.skeleton, o.bindMatrix); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; o.parent.add(m);
    /* trois porte-chargeurs devant, un par plaque : ils disparaissent quand la plaque casse */
    const K = rgb(c), S = K.map(q => q * .55), b = p.bones, z0 = .17; const po = accroche(b.spine_02, wp(b.spine_02).add(V3(0, .035, z0)), a => { for (let i = 0; i < 3; i++) { const x = (i - 1) * .088, q = fondu([piece(rbt(.078, .13, .036, .012), K, 0, 0, 0), piece(rbt(.08, .05, .042, .01), K.map(q => q * 1.25), 0, .045, .001), piece(rbt(.02, .07, .046, .004), S, 0, .03, .001), piece(rbt(.056, .05, .024, .004), [.02, .02, .022], 0, .085, -.002)]); a(q.geometry, toile, x, 0, -Math.abs(i - 1) * .012, 0, (i - 1) * .16); } });
    p.plaques = [po.children[1], po.children[0], po.children[2]];
  },
  /* petit sac à dos de randonnée, tapis roulé dessus, gourde sur le côté */
  sac(p, c = 0x4a4536) { const b = p.bones, K = rgb(c), D = K.map(q => q * .6), N = [.02, .02, .021], cy = (a, d, h, n = 18) => new THREE.CylinderGeometry(a, d, h, n); accroche(b.spine_03, wp(b.spine_03).add(V3(0, -.05, -.225)), a => { const o = fondu([piece(rbt(.29, .4, .15, .055, 4), K, 0, 0, 0), piece(rbt(.23, .2, .07, .03, 3), K.map(q => q * .88), 0, -.07, -.09), piece(rbt(.24, .012, .075, .005), N, 0, .025, -.088), piece(rbt(.27, .1, .17, .04, 3), D, 0, .185, -.005), piece(cy(.062, .062, .34, 20), [.16, .19, .2], 0, .262, -.02, 0, 0, H2), ...[-.1, .1].flatMap(x => [piece(cy(.065, .065, .022, 20), N, x, .262, -.02, 0, 0, H2), piece(rbt(.022, .4, .012, .004), N, x, .02, -.078)]), piece(cy(.034, .034, .17, 16), [.12, .2, .24], .17, -.09, -.01), piece(cy(.018, .018, .03, 12), N, .17, .008, -.01), piece(rbt(.045, .11, .09, .02), D, .165, -.13, -.01), piece(rbt(.05, .16, .1, .022), D, -.165, -.09, 0)]); a(o.geometry, toile); }); }
};
export function grip(bone, o, dir, face, pos) { const y = dir.clone().normalize(), z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), x = y.clone().cross(z), L = bone.matrixWorld.clone().invert().multiply(new THREE.Matrix4().makeBasis(x, y, z).setPosition(pos)); L.decompose(o.position, o.quaternion, o.scale); bone.add(o); }
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), va = V3(0, 0, 0), UP = V3(0, 1, 0), RX = V3(1, 0, 0);
/* tenir une arme à deux mains : le canon suit la visée, les bras suivent l'arme (deux articulations calculées exactement) */
const qd = new THREE.Quaternion(), qe = new THREE.Quaternion(), qf = new THREE.Quaternion(), qg = new THREE.Quaternion(), v1 = V3(0, 0, 0), v2 = V3(0, 0, 0), v3 = V3(0, 0, 0), v4 = V3(0, 0, 0), v5 = V3(0, 0, 0), v6 = V3(0, 0, 0), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), eu = new THREE.Euler();
export function tourne(b, q) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); b.quaternion.premultiply(qa.clone().invert().multiply(q).multiply(qa)); b.updateMatrixWorld(true); }
const pose = (b, q) => { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); b.quaternion.copy(qa.invert().multiply(q)); b.updateMatrixWorld(true); };
function bras(U, L, M, t, pole, q) {
  U.getWorldPosition(v1); L.getWorldPosition(v2); M.getWorldPosition(v3); const a = v1.distanceTo(v2), b = v2.distanceTo(v3), n = v4.copy(t).sub(v1), d = Math.min(a + b - .004, Math.max(.08, n.length())); n.normalize(); const c = clamp((a * a + d * d - b * b) / (2 * a * d), 1), p = v5.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(), e = v6.copy(v1).addScaledVector(n, c * a).addScaledVector(p, Math.sqrt(1 - c * c) * a), but = v1.clone().addScaledVector(n, d);
  tourne(U, qf.setFromUnitVectors(v2.sub(v1).normalize(), v3.copy(e).sub(v1).normalize())); L.getWorldPosition(v2); M.getWorldPosition(v3); tourne(L, qf.setFromUnitVectors(v3.sub(v2).normalize(), but.sub(v2).normalize())); pose(M, q);
}
/* repère de la main gauche au repos : axe index vers auriculaire, axe poignet vers doigts */
export function mains(p) { const b = p.bones, r = {}; for (const s of ['l', 'r']) { const i = wp(b['index_01_' + s]), k = wp(b['pinky_01_' + s]), h = wp(b['hand_' + s]), m = i.clone().add(k).multiplyScalar(.5), f = m.clone().sub(h), d = i.clone().sub(k); r[s] = {m, f, d}; } const y = r.l.d.clone().normalize(), z = r.l.f.clone(); r.lf = z.length(); z.addScaledVector(y, -z.dot(y)).normalize(); r.q = b.hand_l.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(y.clone().cross(z), y, z))).invert(); return p.mains = r; }
/* accroche une arme à feu dans la main droite */
export function empoigne(p, g) { const {d, f, m} = p.mains.r, h = new THREE.Group(); h.add(g); grip(p.bones.hand_r, h, d, f, m.clone().addScaledVector(f, -.1)); h.updateMatrix(); h.userData = g.userData; return h; }
/* le mélangeur ne réécrit pas un os dont la valeur n'a pas changé : on rend donc sa pose à chaque os avant l'image suivante */
const OSS = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
export const rend = p => { if (p.sv) OSS.forEach((n, i) => p.bones[n].quaternion.copy(p.sv[i])); }, garde = p => { p.sv ||= OSS.map(() => new THREE.Quaternion()); OSS.forEach((n, i) => p.sv[i].copy(p.bones[n].quaternion)); };
const GRP = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
export function tenir(p, h, o) { // o : k (poids), v (visée 0..1), pit, rec, rech (0..1)
  if (o.k < .01) return; const b = p.bones, U = h.userData, old = GRP.map(n => b[n].quaternion.clone()), pist = U.id === 'pistolet', s = p.taille || 1; p.root.updateWorldMatrix(true, false); p.root.getWorldQuaternion(qc); b.spine_03.updateWorldMatrix(true, false); b.spine_03.getWorldPosition(va);
  const v = o.v, w = 1 - v, c = Math.cos(o.pit * v), si = Math.sin(o.pit * v), ay = .13, az = (pist ? .46 : .3) - .055 * (o.rec || 0), rl = o.rech > 0 ? Math.sin(Math.min(1, o.rech) * Math.PI) : 0;
  const q = new THREE.Quaternion().copy(qc).multiply(qd.setFromEuler(eu.set((o.pit - .1 * (o.rec || 0)) * v + .5 * w - .3 * rl, .62 * w + .22 * rl, .25 * rl, 'YXZ'))), g = v1.set(-.125 * v - .15 * w, (ay + .05 * c - az * si) * v - .17 * w - .05 * rl, (az * c + .05 * si) * v + .25 * w).multiplyScalar(s).applyQuaternion(qc).add(va).clone();
  m1.compose(g, q, v2.set(1, 1, 1)).multiply(m2.copy(h.matrix).invert()); m1.decompose(v2, qe, v3); const pos = v2.clone(), hq = qe.clone(); bras(b.upperarm_r, b.lowerarm_r, b.hand_r, pos, v4.set(-.75, -1, -.1).applyQuaternion(qc).clone(), hq);
  const X = V3(1, 0, 0).applyQuaternion(q), Y = V3(0, 1, 0).applyQuaternion(q), Z = V3(0, 0, 1).applyQuaternion(q), F = X.clone().multiplyScalar(pist ? -.75 : -.8).addScaledVector(Y, pist ? .1 : .55).addScaledVector(Z, pist ? .6 : .12), y = Z.clone().multiplyScalar(pist ? .25 : 1).addScaledVector(Y, pist ? 1 : 0); F.normalize(); y.addScaledVector(F, -y.dot(F)).normalize();
  m1.makeBasis(y.clone().cross(F), y, F); const lq = new THREE.Quaternion().setFromRotationMatrix(m1).multiply(p.mains.q), T = g.clone().addScaledVector(Z, pist ? .015 : U.garde * s).addScaledVector(Y, pist ? -.035 : -.02).addScaledVector(F, -p.mains.lf * 1.05); if (rl) T.lerp(va.clone().add(V3(.16, -.3, .16).multiplyScalar(s).applyQuaternion(qc)), Math.min(1, rl * 1.3) * (.55 + .45 * Math.abs(Math.sin(o.rech * 9))));
  bras(b.upperarm_l, b.lowerarm_l, b.hand_l, T, v4.set(.5, -1, .1).applyQuaternion(qc).clone(), lq);
  if (o.k < .99) { GRP.forEach((n, i) => { b[n].quaternion.copy(old[i].slerp(b[n].quaternion, o.k)); }); b.spine_03.updateMatrixWorld(true); }
}
export class Perso {
  constructor(c, C, o) {
    Object.assign(this, c); this.C = C; this.goal = {}; this.talk = 0; this.t = Math.random() * 9; this.mx = new THREE.AnimationMixer(this.base); this.A = {}; this.W = {}; this.yaw = this.pit = 0; this.scale = (o.scale || 1) * (c.k || 1); this.root.scale.setScalar(this.scale);
    for (const t of C.doigts[o.armed ? 'Sword_Idle' : 'Idle_Loop']) { const b = this.bones[t.name.split('.')[0]], v = t.createInterpolant(new Float32Array(4)).evaluate(.1); if (b && /quaternion/.test(t.name)) b.quaternion.fromArray(v); }
    if (o.headScale) this.bones.Head.scale.setScalar(o.headScale); this.idleClip = o.idle || 'Idle_Loop'; this.solve({[this.idleClip]: [1, 0]}); this.eyeY = 1.62 * this.scale; this.b = {eyeL: new THREE.Object3D(), eyeR: new THREE.Object3D()}; for (const [k, s] of [['eyeL', 1], ['eyeR', -1]]) { const h = this.bones.Head, w = wp(h).add(V3(s * .03 * this.scale, .1 * this.scale, .09 * this.scale)); this.b[k].position.copy(h.worldToLocal(w)); h.add(this.b[k]); }
  }
  /* poids relatifs : un mouvement prioritaire pèse simplement beaucoup plus que la marche */
  solve(P) { rend(this); for (const k in this.A) if (!P[k]) { this.A[k].setEffectiveWeight(0); } for (const k in P) { const [w, t] = P[k]; let a = this.A[k]; if (!a) { a = this.A[k] = this.mx.clipAction(this.C[k]); a.play(); a.paused = false; a.timeScale = 0; a.setLoop(THREE.LoopRepeat); a.clampWhenFinished = true; } a.setEffectiveWeight(w); const d = this.C[k].duration; a.time = Math.min(d - 1e-3, Math.max(0, t)); } this.mx.update(0); garde(this); this.root.updateMatrixWorld(true); }
  look(dt, target, amp = 1) { let y = 0, p = 0; const h = this.bones.Head; if (target) { this.root.updateWorldMatrix(true, false); va.copy(target); this.root.worldToLocal(va); y = Math.atan2(va.x, va.z); p = -Math.atan2(va.y - 1.6, Math.hypot(va.x, va.z)); if (Math.abs(y) > 1.9) y = p = 0; } this.yaw += (clamp(y, 1.05) * amp - this.yaw) * Math.min(1, dt * 4); this.pit += (clamp(p, .5) * amp - this.pit) * Math.min(1, dt * 4); if (Math.abs(this.yaw) + Math.abs(this.pit) < .01) return;
    for (const [b, k] of [[this.bones.neck_01, .4], [h, .6]]) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); this.root.getWorldQuaternion(qc); qb.setFromAxisAngle(UP, this.yaw * k).multiply(new THREE.Quaternion().setFromAxisAngle(RX, this.pit * k)); qb.premultiply(qc).multiply(qc.invert()); b.quaternion.premultiply(qb.premultiply(qa.clone().invert()).multiply(qa)); } }
  /* un habitant : il respire, parle, regarde celui qui s'approche */
  live(dt, target) { if (this.hero) { this.tgt = target; return; } this.t += dt; const C = this.C, T = this.W.talk = (this.W.talk || 0) + ((this.talk ? 1 : 0) - (this.W.talk || 0)) * Math.min(1, dt * 4), i = this.idleClip, k = 'Idle_Talking_Loop', P = {[i]: [1 - T * .999, this.t % C[i].duration]}; if (T > .01) P[k] = [T, this.t % C[k].duration]; this.solve(P); this.look(dt, target); }
  gait() {}
  /* allure : la longueur du cycle suit la vitesse, les pieds ne glissent pas */
  stride(s) { return s < 3 ? 1.5 + .9 * sm(.8, 3, s) : 2.4 + (s - 3) * .42; }
  animate(dt, t, ph, speed, o) {
    const C = this.C, P = {}, W = this.W, s = this.sp = (this.sp || 0) + (speed - (this.sp || 0)) * Math.min(1, dt * 12), go = sm(.15, 1.3, s), kw = 1 - sm(2.2, 4.2, s), ks = sm(5.6, 7.8, s) * (o.back ? 0 : 1), f0 = ph - Math.floor(ph), f = o.back ? 1 - f0 : f0, add = (k, w, u, abs) => { if (w > .004) P[k] = [w >= .985 ? 70 : w / (1 - w), abs ? u : u * C[k].duration]; }, ease = (k, v, r) => W[k] = (W[k] || 0) + (v - (W[k] || 0)) * Math.min(1, dt * r);
    const i = o.combat ? 'Sword_Idle' : 'Idle_Loop', wi = ease('arm', o.combat ? 1 : 0, 3); if (go < 1) { P.Idle_Loop = [(1 - go) * (1 - wi) + 1e-3, t % C.Idle_Loop.duration]; P.Sword_Idle = [(1 - go) * wi + 1e-3, t % C.Sword_Idle.duration]; } if (go > 0) { P.Walk_Loop = [go * kw + 1e-4, f * C.Walk_Loop.duration]; P.Jog_Fwd_Loop = [go * (1 - kw) * (1 - ks) + 1e-4, f * C.Jog_Fwd_Loop.duration]; P.Sprint_Loop = [go * ks + 1e-4, f * C.Sprint_Loop.duration]; }
    const T = ease('talk', this.talk ? 1 : 0, 4); add('Idle_Talking_Loop', T * (1 - go), t % C.Idle_Talking_Loop.duration, 1);
    add('Spell_Simple_Shoot^', ease('l', Math.min(1, (o.lift || 0) * 1.6), 14), .55 - .3 * Math.min(1, o.lift || 0)); add('Hit_Chest^', ease('h', Math.min(1, (o.hit || 0) * 1.5), 20), .3);
    if (o.air > 0) { if (!this.wasAir) this.airT = 0; this.airT += dt; W.land = 1; } this.wasAir = o.air > 0; const j = ease('j', o.air > 0 ? 1 : 0, o.air > 0 ? 22 : 16); if (j > .01) { const u = this.airT / .22; if (u < 1) add('Jump_Start', j, .35 + .65 * u); else add('Jump_Loop', j, (this.airT * 1.2) % C.Jump_Loop.duration, 1); }
    if (!(o.air > 0) && W.land > 0) { W.land -= dt * 3.6; add('Jump_Land', Math.max(0, W.land) * (1 - go * .7), .12 + .5 * (1 - W.land)); }
    if (o.atk) { const [k, a, b] = {coup1: ['Sword_Regular_A', 0, 1]}[o.atk.clip], u = a + (b - a) * o.atk.u, m = Math.min(1, go * 1.1); add(k, o.atk.w * (1 - m * .5), u); add(k + '^', o.atk.w * .98, u); }
    if (o.dash > 0 && !this.wasDash) this.rollT = 0; this.wasDash = o.dash > 0; if (this.rollT < 1) { this.rollT += dt / .5; const u = Math.min(1, this.rollT); add('Roll', Math.min(1, u * 9) * Math.min(1, (1 - u) * 5), .08 + u * .62); }
    { const a = ease('acc', o.accroupi || o.fouille === 'bas' ? 1 : 0, 12); add('Crouch_Idle_Loop', a * (1 - go), t % C.Crouch_Idle_Loop.duration, 1); add('Crouch_Fwd_Loop', a * go * .98, f); }
    if (o.glisse && !this.wasG) this.gT = 0; this.wasG = o.glisse; this.gT = (this.gT || 0) + dt; const gl = ease('gl', o.glisse ? 1 : 0, o.glisse ? 20 : 9); if (gl > .01) { const u = this.gT / .3; if (u < 1) add('Slide_Start', gl, .25 + .74 * u); else add('Slide_Loop', gl, this.gT % C.Slide_Loop.duration, 1); }
    /* fouiller debout ou accroupi, se soigner : les mains travaillent, l'arme est rangée */
    { const h = ease('fh', o.fouille === 'haut' || o.fouille === 'bas' ? 1 : 0, 9), c = ease('fb', o.fouille === 'soin' ? 1 : 0, 9), a = (u, k) => .28 + .3 * (.5 + .5 * Math.sin(u * k)); add('Interact^', h * .98, a(t, 3.1)); add('Consume^', c * .98, a(t, 2.2)); }
    if (o.down) add('Death01', ease('d', 1, 8), Math.min(.98, (this.dT = (this.dT || 0) + dt) * .8)); else { this.dT = 0; W.d = 0; }
    this.solve(P); const lg = this.legs = (this.legs || 0) + Math.atan2(Math.sin((o.legs || 0) - (this.legs || 0)), Math.cos((o.legs || 0) - (this.legs || 0))) * Math.min(1, dt * 11); this.base.rotation.y = lg; this.base.updateMatrixWorld(true); this.root.getWorldQuaternion(qg);
    /* au volant : cuisses à plat, genoux pliés, les deux mains vers le volant */
    const as = ease('as', o.assis ? 1 : 0, 14); if (as > .01) { const pb = this.bones, ax = V3(1, 0, 0).applyQuaternion(qg), Q = new THREE.Quaternion(), av = V3(0, 0, 1).applyQuaternion(qg), t = (n, x, z = 0) => { if (pb[n]) tourne(pb[n], Q.setFromAxisAngle(ax, x * as)); if (z && pb[n]) tourne(pb[n], Q.setFromAxisAngle(av, z * as)); }; t('spine_01', -.16); for (const [s, k] of [['l', 1], ['r', -1]]) { t('thigh_' + s, -1.42, k * .1); t('calf_' + s, .72); t('upperarm_' + s, -.95 + k * o.assis * .22, -k * .1); t('lowerarm_' + s, -.55); } this.base.updateMatrixWorld(true); }
    { const pb = this.bones, v = o.gun ? o.visee : 0; if (Math.abs(lg) > .01 || v > .01) { const Q = new THREE.Quaternion(), ax = V3(1, 0, 0).applyQuaternion(qg), tw = clamp(lg, 1.6) + (o.gun && !o.glisse ? .0 : 0); for (const n of ['spine_01', 'spine_02', 'spine_03']) tourne(pb[n], Q.setFromAxisAngle(ax, o.pit * v * .2).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -tw / 3))); } }
    const kg = ease('gun', o.gun && !o.dash && !o.down && !o.atk && !this.talk && !(o.lift > .3) && !o.fouille ? 1 : 0, 14); if (this.gA !== o.arme || this.gV !== (o.gun && !o.lunette && !o.fouille)) { this.gA = o.arme; this.gV = o.gun && !o.lunette && !o.fouille; this.guns.forEach((g, i) => { g.visible = this.gV && i === o.arme; }); } if (o.gun && this.guns[o.arme]) tenir(this, this.guns[o.arme], {k: kg, v: o.visee, pit: o.pit, rec: o.rec, rech: o.rech}); if (this.plaques && o.plaques !== this.nPl) { this.nPl = o.plaques; this.plaques.forEach((q, i) => { q.visible = i < o.plaques; }); } this.look(dt, o.gun && o.visee > .4 ? null : this.tgt, o.atk || o.air > 0 ? 0 : 1);
  }
  /* position de la bouche du canon */
  bouche(i, o) { const g = this.guns[i]; g.updateWorldMatrix(true, false); return o.copy(g.userData.bout).applyMatrix4(g.matrixWorld); }
}
const LOOKS = {
  marcheur: {f: 'heros', armed: true, porte: p => { PORTE.gilet(p); PORTE.sac(p); }},
  pecheur: {f: 'yann'}, hanna: {f: 'nell'}, gardien: {f: 'vag3', porte: p => PORTE.sac(p, 0x3a4030)}
};
export async function charge(who) {
  const L = LOOKS[who], C = await clips(), p = new Perso(await corps(L), C, L); if (L.armed) { p.hero = true; p.solve({Sword_Idle: [1, .4]}); } L.porte?.(p);
  if (L.armed) { mains(p); p.guns = (await Promise.all(TYPES.flatMap(t => [0, 1, 2, 3].map(k => feu(t, k))))).map(g => { g = empoigne(p, g); g.visible = false; return g; }); }
  return p;
}
