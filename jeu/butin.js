/* Dernier Départ V24 : le butin posé au sol. Un coffre s'ouvre, tout saute autour, et le joueur choisit ce qu'il prend. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import * as FX from './effets.js';
import {objetF, feu} from './perso.js';
import {toon} from './kit.js';
const {scene, H, LX, LZ} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);

/* ---------- les modèles : une réserve par sorte, jamais rien à fabriquer en pleine partie ---------- */
const RES = {}, items = [], NB = {...Object.fromEntries(K.FEUX.flatMap((_, i) => [9, 7, 5, 4].map((n, k) => ['arme' + i + k, n]))), plaque: 18, mun: 26, vie: 14, val: 20, frag: 7, thermite: 7, colle: 7, fumi: 7, para: 7, flash: 7, ...Object.fromEntries(Object.keys(K.ATOUTS).map(k => ['at_' + k, 4]))};
/* la colonne de lumière, à la couleur du niveau */
const plan = new THREE.PlaneGeometry(.34, 2.6).translate(0, 1.3, 0), colonne = l => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {uTime: W.U.uTime, c: {value: V3(...l)}}, vertexShader: 'varying vec2 v;void main(){v=uv;vec4 w=modelMatrix*vec4(0.,position.y,0.,1.);vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-w.xyz));w.xyz+=r*position.x;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform vec3 c;uniform float uTime;varying vec2 v;' + K.jour('void main(){float x=abs(v.x-.5)*2.;float a=(smoothstep(.22,.1,x)*.75+smoothstep(1.,.1,x)*.3)*pow(clamp(1.-v.y,0.,1.),1.5)*smoothstep(0.,.03,v.y);gl_FragColor=vec4(c*a,1.);}')});
const COL = K.NIV.map(n => colonne(n.l)), mV = toon({color: 0x6b4526, roughness: .7, userData: {dust: .1, key: 'sacoche'}}), mL = toon({color: 0xb98c46, roughness: .3, metalness: .9, userData: {dust: .05, key: 'sacochel'}}), mP = toon({color: 0x5d7f98, roughness: .32, metalness: .8, userData: {dust: .05, key: 'plaqueb'}}), mS = toon({color: 0x2c3029, roughness: .95, userData: {dust: .1, key: 'plaques'}});
const bte = (g, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
/* un atout : une seringue de combat dans son étui, à la couleur de son effet */
const cylG = (r, h) => new THREE.CylinderGeometry(r, r, h, 20), mN = toon({color: 0x1b1d22, roughness: .5, metalness: .2, userData: {dust: .03, key: 'etui'}}), mB = toon({color: 0xd7dcdd, roughness: .35, userData: {dust: .03, key: 'blanc'}}), mR = toon({color: 0xa3171b, roughness: .6, userData: {dust: .03, key: 'rougesoin'}});
const seringue = a => { const g = new THREE.Group(), e = new THREE.MeshBasicMaterial({color: new THREE.Color(...a.l.map(v => v * .8))}), add = (q, m, y) => { const o = new THREE.Mesh(q, m); o.position.y = y; g.add(o); }; add(cylG(.062, .3), mB, 0); add(cylG(.064, .13), e, .02); add(cylG(.07, .03), mN, .15); add(cylG(.02, .12), mB, .21); add(cylG(.055, .02), mN, .27); add(cylG(.04, .06), mN, -.18); add(cylG(.008, .1), mL, -.25); g.rotation.z = .5; const h = new THREE.Group(); h.add(g); return h; };
const MODELE = {
  plaque: async () => { const g = new THREE.Group(); bte(g, mP, .34, .42, .045, 0, .06, 0); bte(g, mP, .24, .06, .045, 0, .295, 0); bte(g, mS, .36, .05, .06, 0, .18, 0); bte(g, mS, .36, .05, .06, 0, -.06, 0); return g; },
  val: async () => { const g = new THREE.Group(); bte(g, mV, .42, .28, .15, 0, 0, 0); for (const s of [-1, 1]) { bte(g, mL, .035, .3, .17, s * .13, 0, 0); bte(g, mL, .03, .06, .03, s * .07, .165, 0); } bte(g, mL, .17, .025, .03, 0, .2, 0); bte(g, mL, .06, .05, .02, 0, .04, .08); return g; },
  mun: async () => { const o = await objetF('munitions'), g = new THREE.Group(), b = new THREE.Box3().setFromObject(o), c = b.getCenter(V3(0, 0, 0)), s = .42 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); o.position.copy(c.multiplyScalar(-s)); o.scale.setScalar(s); g.add(o); return g; },
  vie: async () => { const g = new THREE.Group(); bte(g, mR, .42, .28, .16, 0, 0, 0); bte(g, mN, .43, .018, .165, 0, .03, 0); bte(g, mB, .15, .05, .17, 0, -.055, 0); bte(g, mB, .05, .15, .17, 0, -.055, 0); bte(g, mN, .16, .02, .03, 0, .185, 0); for (const s of [-1, 1]) { bte(g, mN, .02, .05, .03, s * .07, .16, 0); bte(g, mL, .035, .04, .02, s * .13, .03, .085); } return g; }
};
export const pret = (async () => {
  for (const k in NB) { const m = k.startsWith('arme') ? await (async () => { const o = await feu(K.FEUX[+k[4]].id, +k[5]), b = new THREE.Box3().setFromObject(o), g = new THREE.Group(), q = new THREE.Group(); o.position.copy(b.getCenter(V3(0, 0, 0)).negate()); q.add(o); q.rotation.set(0, Math.PI / 2, .22, 'YXZ'); q.scale.setScalar(k[4] === '4' ? 1.5 : 1.15); g.add(q); return g; })() : k.startsWith('at_') ? seringue(K.ATOUTS[k.slice(3)]) : FX.GREN[k] ? await FX.grenadeG(k, 1.7) : await MODELE[k]();
    m.traverse(o => { o.castShadow = false; }); RES[k] = Array.from({length: NB[k]}, () => { const g = new THREE.Group(), o = m.clone(), h = W.glow(1, 1, 1, .9), c = new THREE.Mesh(plan, COL[0]); c.frustumCulled = false; c.renderOrder = 6; g.add(o, h, c); g.visible = false; g.matrixWorldAutoUpdate = false; scene.add(g); return {g, o, h, c}; }); }
})();

/* ---------- poser, ranger ---------- */
const libre = k => { const L = RES[k]; if (!L) return null; let q = L.find(q => !q.it); if (!q) { /* tout est pris : on reprend le plus ancien, loin du joueur */ const P = W.player.position; let b = null, m = -1; for (const it of items) if (it.q && L.includes(it.q)) { const d = Math.hypot(it.x - P.x, it.z - P.z) + it.t * .1; if (d > m) { m = d; b = it; } } if (b) { ote(b); q = L.find(q => !q.it); } } return q; };
const ote = it => { if (it.q) { it.q.it = null; it.q.g.visible = it.q.g.matrixWorldAutoUpdate = false; it.q = null; } const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); };
export function vide() { for (const it of [...items]) ote(it); }
const SORTE = {atout: it => 'at_' + it.at, arme: it => 'arme' + it.i + it.niv, gren: it => it.g, plaque: () => 'plaque', mun: () => 'mun', vie: () => 'vie', val: () => 'val'};
/* de : d'où l'objet jaillit ; sinon il tombe sur place */
export function pose(k, x, z, o = {}) {
  const it = {k, x, z, t: 0, vol: 1, n: 1, ...o}; if (k === 'gren' && !it.g) it.g = ['frag', 'frag', 'thermite', 'colle', 'fumi', 'para', 'flash'][Math.random() * 7 | 0]; const q = libre(SORTE[k](it)); if (!q) return null;
  let u = x, v = z; if (!o.la) for (let e = 0; e < 24; e++) { const a = o.a !== undefined ? o.a + (e ? R(-.5, .5) : 0) : R(0, 6.283), r = (o.r || 1.1) * (e < 12 ? 1 : .6) * R(.85, 1.15), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (H(X, Z) > .5 && W.libre(X, Z, .35, true)) { u = X; v = Z; break; } }
  const y0 = (o.y ?? H(x, z)) + .7, y = W.appui(u, v, y0 + .6); Object.assign(it, {q, x0: x, z0: z, y0, x: u, z: v, y: Math.max(y, H(u, v)), d: o.la ? 0 : R(.42, .6), h: R(1, 1.7), ry: R(0, 6.28)}); q.it = it; q.g.visible = false; items.push(it);
  const N = it.k === 'arme' ? it.niv : it.k === 'atout' ? 2 : 0, l = it.k === 'atout' ? K.ATOUTS[it.at].l : it.k === 'arme' ? K.NIV[N].l : it.k === 'gren' ? FX.GREN[it.g].l.map(v => v * .5) : COULG[it.k]; q.h.material.color.setRGB(...l.map(v => v * .5)); q.c.material = COL[N]; q.c.visible = it.k === 'arme' || it.k === 'atout'; q.c.scale.set(1 + N * .18, .62 + N * .24, 1); return it;
}
const COULG = {plaque: [.35, .8, 1.5], mun: [.9, .7, .35], vie: [.4, 1.4, .35], val: [1.7, 1.2, .35]}, COULT = {plaque: '#7cc8ff', mun: '#e9d9b4', vie: '#8ff08a', val: '#ffd98a'};

/* ---------- ce qu'il y a dans un coffre ---------- */
const TIRAGE = [[64, 30, 6, 0], [38, 42, 17, 3], [0, 8, 58, 34], [0, 0, 42, 58]]; /* chances de gris, vert, bleu, violet selon la qualité */
export const niveau = q => { const T = TIRAGE[q]; let u = Math.random() * 100; for (let i = 0; i < 4; i++) if ((u -= T[i]) < 0) return i; return 0; };
const GUN = q => { const L = q > 1 ? [0, 0, 1, 2, 2, 3] : [0, 0, 1, 1, 2, 2, 3, 4, 4]; return L[Math.random() * L.length | 0]; };
export function jaillit(x, z, q, valeur, bleu) {
  const L = [], add = (k, o) => L.push([k, o || {}]); if (bleu) { /* coffre bleu : trois atouts au choix, on n'en garde que deux ; le reste est léger */
    const A = Object.keys(K.ATOUTS).filter(a => !C.at[a]).sort(() => Math.random() - .5).slice(0, 3), lot = {n: 2}; for (const a of A) add('atout', {at: a, lot}); for (const g of ['fumi', 'para', 'flash', ['frag', 'thermite', 'colle'][Math.random() * 3 | 0]].sort(() => Math.random() - .5).slice(0, 3)) add('gren', {g}); add('plaque', {n: 2}); if (A.length < 2) add('arme', {i: GUN(2), niv: niveau(2)}); add('val', {v: valeur(1)});
  } else { const i = GUN(q); add('arme', {i, niv: niveau(q)}); if (q > 1 || q && Math.random() < .5) { let j = GUN(q); if (j === i) j = (j + 1) % 5; add('arme', {i: j, niv: niveau(q > 1 ? q : 0)}); }
  add('mun'); if (q > 0 || Math.random() < .5) add('mun'); add('plaque', {n: q > 1 ? 2 : 1}); if (Math.random() < .35 + q * .2) add('plaque'); add('gren'); if (Math.random() < .25 + q * .2) add('gren'); if (Math.random() < .4 + q * .1) add('vie'); for (let v = 0; v < 1 + (q > 1); v++) add('val', {v: valeur(q)}); }
  const a0 = R(0, 6.28); L.forEach(([k, o], n) => { const it = pose(k, x, z, {...o, a: a0 + n / L.length * 6.283, r: 1.75 + (n % 2) * .75}); if (it) it.retard = n * .07; }); W.burst(V3(x, H(x, z) + .8, z), 34); return L.length;
}
/* des armes attendent déjà un peu partout dans la ville */
export function seme(L) { for (const [x, z, q] of L) { const a = R(0, 6.28); pose('arme', x, z, {i: GUN(q), niv: niveau(q), a, r: .7}); pose('mun', x, z, {a: a + 2.1, r: .9}); if (Math.random() < .5) pose(Math.random() < .5 ? 'plaque' : 'gren', x, z, {a: a + 4.2, r: .9}); for (const it of items.slice(-3)) it.t = 9, it.vol = 0; } }

/* ---------- prendre ---------- */
export const nomArme = K.nomArme;
export const nom = it => it.k === 'atout' ? 'Atout : ' + K.ATOUTS[it.at].n : it.k === 'arme' ? nomArme(it.i, it.niv) : it.k === 'gren' ? FX.GREN[it.g].n : it.k === 'plaque' ? it.n > 1 ? it.n + ' plaques' : 'Plaque' : it.k === 'mun' ? 'Munitions' : it.k === 'vie' ? 'Trousse de soin' : it.v[0] + ', ' + it.v[1];
export const teinte = it => it.k === 'atout' ? K.ATOUTS[it.at].c : it.k === 'arme' ? K.NIV[it.niv].c : it.k === 'gren' ? FX.GREN[it.g].c : COULT[it.k];
const poche = it => C[FX.GREN[it.g].sorte], MAXG = 4;
/* seulement = ce qui se ramasse en marchant dessus : ce dont on a besoin et qui ne remplace rien */
const tout = it => it.k === 'mun' ? C.sacs.some(s => s && C.res[s.i] < K.FEUX[s.i].res) : it.k === 'plaque' ? C.plq < K.RESERVE : it.k === 'vie' ? C.vie < .8 : it.k === 'val' ? true : it.k === 'gren' ? !poche(it).n || poche(it).k === it.g && poche(it).n < MAXG : false;
let quand = null; export const branche = f => { quand = f; };
const dit = (t, c) => quand?.recu(t, c);
export function prends(it) {
  const {x, z} = it, k = it.k;
  /* deux armes sur soi : la main libre d'abord, sinon l'arme tenue tombe par terre et celle-ci prend sa place */
  if (k === 'arme') { const i = it.i, A = K.FEUX[i], c = K.cap(i, it.niv), pareil = C.sacs.some(s => s && s.i === i && s.k === it.niv);
    if (pareil) { if (C.res[i] >= A.res) { note('Tu portes déjà cette arme'); return; } C.res[i] = Math.min(A.res, C.res[i] + Math.ceil(A.res * .25)); ote(it); S.munitions(); dit('Balles pour ' + nomArme(i, it.niv), COULT.mun); return; }
    const vide = C.sacs.findIndex(s => !s), j = vide >= 0 ? vide : C.arme, a = C.sacs[j], m = Math.min(c, it.m ?? c); ote(it); if (a) pose('arme', x, z, {i: a.i, niv: a.k, m: a.m, la: 1}); C.sacs[j] = {i, k: it.niv, m}; if (it.m === undefined) C.res[i] = Math.min(A.res, C.res[i] + Math.ceil(A.res * .3));
    C.rech = C.poseT = 0; C.atk = null; C.sort = 1; C.arme = j; C.cad = .32; S.prend(it.niv); W.burst(V3(x, it.y + .6, z), 6 + it.niv * 5); dit(nomArme(i, it.niv), K.NIV[it.niv].c); return; }
  if (k === 'atout') { const a = K.ATOUTS[it.at]; if (C.at[it.at]) { note('Tu as déjà cet atout'); return; } C.at[it.at] = 1; const lot = it.lot; ote(it); W.burst(V3(x, it.y + .6, z), 26); S.prend(3); dit(a.n, a.c); quand?.atout?.(a); if (lot && --lot.n <= 0) for (const o of items.filter(o => o.lot === lot)) { W.burst(V3(o.x, o.y + .5, o.z), 8); ote(o); } return; }
  if (k === 'gren') { const s = FX.GREN[it.g].sorte, p = C[s]; if (p.k === it.g || !p.n) { const m = p.k === it.g ? p.n : 0; if (m >= MAXG) { note('Tu en portes déjà quatre'); return; } p.k = it.g; p.n = m + 1; ote(it); } else { const a = {g: p.k, n: p.n}; ote(it); for (let i = 0; i < a.n; i++) pose('gren', x, z, {g: a.g, r: .5}); p.k = it.g; p.n = 1; } S.prend(0); dit(FX.GREN[it.g].n, FX.GREN[it.g].c); return; }
  if (k === 'plaque') { if (C.plq >= K.RESERVE) { note('Tu portes déjà six plaques'); return; } C.plq = Math.min(K.RESERVE, C.plq + it.n); S.prend(0); dit(nom(it), COULT.plaque); }
  if (k === 'mun') { K.remplir(.25); S.munitions(); dit('Munitions', COULT.mun); }
  if (k === 'vie') { if (C.vie > .995) { note('Ta vie est déjà pleine'); return; } C.vie = Math.min(1, C.vie + .5); S.soin(); dit('Vie plus 50', COULT.vie); }
  if (k === 'val') { quand?.tresor(it.v); S.prend(1); dit(nom(it), COULT.val); }
  ote(it);
}
const note = t => { C.note = t; C.noteT = 1.8; };
/* l'objet visé : le plus proche de soi et du centre de l'écran */
/* rien à en faire pour l'instant : on ne propose pas de le prendre */
const refuse = it => it.k === 'arme' ? C.res[it.i] >= K.FEUX[it.i].res && C.sacs.some(s => s && s.i === it.i && s.k === it.niv) : it.k === 'plaque' ? C.plq >= K.RESERVE : it.k === 'vie' ? C.vie > .995 : it.k === 'atout' ? !!C.at[it.at] : it.k === 'gren' ? poche(it).k === it.g && poche(it).n >= MAXG : it.k === 'mun' ? !tout(it) : false;
let vise = null; export const choisi = () => vise;
export function action(p, d) {
  vise = null; let m = 9; for (const it of items) { if (it.vol > 0 || Math.abs(it.y - p.y) > 1.7 || refuse(it)) continue; const dx = it.x - p.x, dz = it.z - p.z, l = Math.hypot(dx, dz); if (l > 2.7) continue; const c = l > .3 ? (dx * d.x + dz * d.z) / l / (Math.hypot(d.x, d.z) || 1) : 1, s = l * .6 + (1 - c) * 1.5; if (s < m) { m = s; vise = it; } } if (!vise) return null;
  const it = vise, label = it.k === 'arme' ? C.sacs.some(s => s && s.i === it.i && s.k === it.niv) ? 'Prendre les balles' : (C.sacs.every(s => s) ? 'Échanger contre ' : 'Prendre ') + nom(it) : it.k === 'gren' && poche(it).n && poche(it).k !== it.g ? 'Échanger : ' + nom(it) : nom(it);
  return {m: Math.hypot(it.x - p.x, it.z - p.z), label, c: teinte(it), act: () => { if (it.q) prends(it); }};
}
/* les noms au-dessus des objets proches */
export function points(p) { return items.filter(it => it.vol <= 0).map(it => ({it, d: Math.hypot(it.x - p.x, it.z - p.z)})).filter(q => q.d < (q.it.k === 'arme' || q.it.k === 'atout' ? 11 : 4.4)).sort((a, b) => a.d - b.d).slice(0, 9).map(({it, d}) => ({x: it.x, y: it.y + (it.k === 'arme' ? 1.05 : .8), z: it.z, t: nom(it), c: teinte(it), vis: it === vise ? 1 : W.sm(it.k === 'arme' || it.k === 'atout' ? 11 : 4.4, 3, d) * .85, sel: it === vise})); }
export const liste = items;

/* ---------- une image ---------- */
export function update(dt, T, p, play) {
  const cam = W.camera.position; for (let n = items.length - 1; n >= 0; n--) { const it = items[n], q = it.q; if (it.retard > 0) { it.retard -= dt; continue; } it.t += dt;
    let x = it.x, y = it.y, z = it.z; if (it.vol > 0) { const u = it.d ? Math.min(1, it.t / it.d) : 1; x = it.x0 + (it.x - it.x0) * u; z = it.z0 + (it.z - it.z0) * u; y = it.y0 + (it.y - it.y0) * u + it.h * 4 * u * (1 - u); if (u >= 1) { it.vol = 0; it.t = 0; if (it.d && Math.hypot(x - p.x, z - p.z) < 20) S.tombe(); } }
    const d = Math.hypot(x - cam.x, z - cam.z); q.g.visible = q.g.matrixWorldAutoUpdate = d < (it.k === 'arme' || it.k === 'atout' ? 58 : 34); if (!q.g.visible) continue; const b = it.vol > 0 ? 0 : Math.max(0, .22 * Math.abs(Math.cos(it.t * 9)) * Math.exp(-it.t * 5)), h = it.k === 'arme' ? .5 : it.k === 'atout' ? .55 : it.k === 'gren' ? .3 : .34; q.g.position.set(x, y + b, z); q.o.position.y = h + .05 * Math.sin(T * 2.2 + it.ry); q.o.rotation.y = it.vol > 0 ? it.ry + it.t * 9 : it.ry + T * .8; q.h.position.y = h; q.h.scale.setScalar((it === vise ? 1.35 : .95) + .1 * Math.sin(T * 3 + it.ry)); q.c.visible = (it.k === 'arme' || it.k === 'atout') && it.vol <= 0; }
  if (!play || C.auto) return; for (const it of [...items]) if (it.vol <= 0 && it.t > .55 && Math.hypot(it.x - p.x, it.z - p.z) < 1.05 && Math.abs(it.y - p.y) < 1.5 && tout(it)) prends(it);
}
/* les ennemis et les caisses déposent ici */
K.depot.pose = (k, x, z, o = {}) => pose(k, x, z, k === 'arme' ? {i: o.i, niv: o.k, r: .9} : {...o, r: .9}); K.depot.vide = vide;
