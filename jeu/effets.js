/* Dernier Départ V24 : explosions, fumées, fûts de carburant, grenades et cocktails Molotov. Tout le monde passe par un seul dessin de particules. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import {load, toon, FB, uNt, rnd} from './kit.js';
import {objetF} from './perso.js';
const {scene, H, U, sm} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);

/* ---------- particules : feu qui refroidit et fumée éclairée par le ciel ---------- */
const N = 760, L = [], g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aP = A('aP', 4), aC = A('aC', 4), aT = A('aT', 4);
const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {uNt, uCiel: {value: new THREE.Color()}, uSol: {value: new THREE.Color()}},
  vertexShader: 'attribute vec4 aP,aC,aT;varying vec2 v;varying vec4 c,t;void main(){v=uv;c=aC;t=aT;vec4 p=viewMatrix*vec4(aP.xyz,1.);float a=aT.x*6.28+aT.y*aT.z*.5,s=sin(a),k=cos(a);p.xy+=mat2(k,s,-s,k)*position.xy*aP.w;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 v;varying vec4 c,t;uniform vec3 uCiel,uSol;${FB}
void main(){vec2 p=v-.5;float r=length(p)*2.;vec2 o=vec2(t.x*17.,t.x*9.);float n=fb(p*7.+o+t.z*.25)*.62+fb(p*17.+o*2.-t.z*.4)*.38;float d=smoothstep(1.,.25,r+(n-.5)*1.1);if(d<.01)discard;
if(t.w>.5){float h=clamp(1.25-t.y*1.5+(n-.5)*1.5-r*.35,0.,1.);vec3 f=mix(vec3(.9,.10,.012),vec3(2.6,.85,.13),smoothstep(.15,.6,h));f=mix(f,vec3(5.,2.9,1.),smoothstep(.6,1.,h));vec3 s=(uCiel*.5+uSol*.12)*.09;float a=d*c.a;gl_FragColor=vec4(mix(s*a,f*a*1.1,smoothstep(.03,.3,h)),a*mix(.9,.35,h));}
else{vec3 n3=normalize(vec3(p*2.+(n-.5)*1.4,.55));float l=.45+.55*clamp(n3.y*.7+.3,0.,1.);vec3 s=c.rgb*(uCiel*l+uSol*.55*pow(clamp(n3.y*.6+n3.x*.3+.2,0.,1.),1.5))*(.65+.7*n);float a=d*d*c.a;gl_FragColor=vec4(s*a,a);}}`});
const nuage = new THREE.Mesh(g, mat); nuage.frustumCulled = false; nuage.renderOrder = 5; g.instanceCount = 0; scene.add(nuage);
/* une bouffée : place, vitesse, taille de départ et de fin, durée, couleur, feu ou fumée */
export function bouffee(x, y, z, o) { if (L.length >= N) L.shift(); L.push({x, y, z, vx: 0, vy: 0, vz: 0, s0: 1, s1: 3, d: 2, c: [.3, .3, .3], a: .6, feu: 0, fr: 1.2, m: 0, r: Math.random(), t: 0, ...o}); }

/* ---------- morceaux qui volent et rebondissent ---------- */
const MN = 90, morc = [], mM = toon({color: 0x5d5148, roughness: .8, metalness: .2, userData: {rust: .8, key: 'morceau'}}), mI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mM, MN), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(); mI.count = 0; mI.frustumCulled = false; mI.castShadow = true; scene.add(mI);
function morceau(x, y, z, f, s) { if (morc.length >= MN) morc.shift(); const a = R(0, 6.28), v = R(.3, 1) * f; morc.push({x, y, z, vx: Math.cos(a) * v, vy: R(.5, 1.2) * f, vz: Math.sin(a) * v, r: [R(0, 6), R(0, 6), R(0, 6)], w: [R(-9, 9), R(-9, 9), R(-9, 9)], s: [R(.4, 1.4) * s, R(.1, .5) * s, R(.3, 1) * s], t: R(5, 9)}); }

let G = null, eclair = 0, eT = 0, lampe = null; const eP = V3(0, 0, 0), retard = [];
/* ---------- explosion ---------- */
export function boum(x, y, z, r = 5, dmg = 5, par = 'moi') {
  const P = W.player.position, d = Math.hypot(x - P.x, z - P.z), k = r / 5; S.explosion(d); C.shake = Math.max(C.shake, 1.25 * (1 - d / 45) * k); eclair = 420 * k; eT = 0; eP.set(x, y + 1.4, z);
  for (let i = 0; i < 20; i++) { const a = R(0, 6.28), e = R(-.2, 1), v = R(2, 9) * k; bouffee(x + Math.cos(a) * .4, y + .5 + e * .5, z + Math.sin(a) * .4, {vx: Math.cos(a) * v, vy: 1 + e * v, vz: Math.sin(a) * v, s0: R(.6, 1.2) * k, s1: R(2.4, 4.4) * k, d: R(.45, .95), feu: 1, a: .95, fr: 5}); }
  for (let i = 0; i < 16; i++) { const a = R(0, 6.28), v = R(.5, 3.5) * k; bouffee(x + Math.cos(a) * k, y + R(.3, 1.6), z + Math.sin(a) * k, {vx: Math.cos(a) * v, vy: R(1.4, 4.2), vz: Math.sin(a) * v, s0: R(1, 1.8) * k, s1: R(4, 7.5) * k, d: R(3, 5.6), c: [.16, .14, .13], a: .85, fr: 1.4, m: .1}); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; bouffee(x + Math.cos(a), y + .25, z + Math.sin(a), {vx: Math.cos(a) * 11 * k, vz: Math.sin(a) * 11 * k, s0: .8, s1: 4 * k, d: R(.8, 1.4), c: [.62, .5, .38], a: .4, fr: 4}); }
  for (let i = 0; i < 12; i++) morceau(x, y + .6, z, 8 * k, .3); W.burst(V3(x, y + .8, z), 60); K.ring(x, z, r * 1.15, [1.5, .7, .22]);
  const force = q => Math.max(0, 1 - Math.max(0, q - r * .25) / (r * .85));
  for (const f of K.foes) if (f.live && !f.dying) { const q = Math.hypot(f.x - x, f.z - z) - K.KIND[f.kind].k * .4, w = force(q); if (w > .05) par === 'moi' ? K.hit(f, dmg * w, 12 * w, .9, {balle: 1}) : K.blesse(f, dmg * w, par); }
  const w = force(d) * (Math.abs(P.y - y) < 4 ? 1 : 0); if (w > .05) K.souffle(.62 * w * (par === 'moi' ? .55 : 1), x, z);
  for (const c of casses) if (c.on && Math.hypot(c.x - x, c.z - z) < r * .85) { retard.push({c, t: R(.12, .3), par}); }
  G?.bruit?.(x, z, 60);
}

const pretG0 = () => pretG;
/* ---------- fûts de carburant ---------- */
export const casses = []; const MO = {}; const zero = new THREE.Matrix4().makeScale(0, 0, 0);
export const pret = (async () => {
  await W.ready; await pretG0(); const gl = await load('debris'), P = {baril: []}, bb = new THREE.Box3(); gl.scene.updateMatrixWorld(true); gl.scene.getObjectByName('fut1').traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); P.baril.push({g, m: o.material}); } });
  const L = {baril: []}, centres = [...W.LIEUX.map(l => [l.x, l.z, 30, 9, 9]), [W.SPOTS[0].x, W.SPOTS[0].z, 16, 3, 3], [W.SPOTS[1].x, W.SPOTS[1].z, 20, 5, 4], [W.GROVE.x, W.GROVE.z, 14, 3, 2], [0, 8, 26, 7, 7], [0, -40, 30, 7, 7], [W.LX, W.LZ + 14, 24, 5, 8]];
  for (const [x, z, r, nb] of centres) for (const [k, n] of [['baril', nb]]) for (let i = 0, e = 0; i < n && e < 260; e++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r, u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (H(u, v) < .8 || Math.hypot(u - W.LX, v - W.LZ) < 14 || Math.hypot(u - W.START.x, v - W.START.z) < 5 || !W.libre(u, v, .85) || W.pres(u, v, 3).length < (e < 160 ? 1 : 0)) continue; const c = {k, x: u, z: v, r: .36, h: 1, top: .95, on: true, ry: rnd() * 6.28, casse: true, pv: 1.4}; W.colliders.push(c); casses.push(c); L[k].push(c); i++; }
  for (const k in P) { bb.makeEmpty(); for (const p of P[k]) { p.g.computeBoundingBox(); bb.union(p.g.boundingBox); } const s = .92 / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2; MO[k] = P[k].map(p => { p.g.translate(-cx, -bb.min.y, -cz); p.g.scale(s, s, s); const m = new THREE.InstancedMesh(p.g, toon({map: p.m.map, normalMap: p.m.normalMap, color: new THREE.Color(1.5, .5, .4), roughness: .6, metalness: .35, userData: {dust: .3, key: 'casse' + k}}), L[k].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }); bb.makeEmpty(); for (const p of P[k]) { p.g.computeBoundingBox(); bb.union(p.g.boundingBox); } L[k].forEach((c, i) => { c.i = i; c.r = Math.max(bb.max.x, bb.max.z); c.top = bb.max.y + .02; pose(c); }); }
})();
const pose = c => { for (const m of MO[c.k] || []) { m.setMatrixAt(c.i, c.on ? m4.compose(V3(c.x, H(c.x, c.z) - .03, c.z), qt.setFromEuler(eu.set(0, c.ry, 0)), V3(1, 1, 1)) : zero); m.instanceMatrix.needsUpdate = true; } };
export function brise(c, par) { if (!c.on) return; c.on = false; c.mort = true; pose(c); boum(c.x, H(c.x, c.z), c.z, 5.2, 7, par); }
/* une balle a touché le décor */
export function touche(c, dmg, par) { if (!c?.casse || !c.on) return; c.pv -= dmg; if (c.pv <= 0) brise(c, par); }

/* ---------- grenades : trois qui blessent, trois qui aident ---------- */
/* c : couleur de la bague, t : retardement, colle : reste où elle touche */
export const GREN = {frag: {n: 'Grenade', un: 'une grenade', c: '#ff5a3c', l: [3, .5, .25], t: 1.9, sorte: 'leth'}, thermite: {n: 'Thermite', un: 'une thermite', c: '#ffb03c', l: [3, 1.5, .2], t: .25, sorte: 'leth', colle: 1}, colle: {n: 'Collante', un: 'une collante', c: '#7dff5a', l: [.6, 3, .4], t: 1.5, sorte: 'leth', colle: 1},
  fumi: {n: 'Fumigène', un: 'un fumigène', c: '#d5dde2', l: [1.8, 2, 2.1], t: 1.1, sorte: 'tact'}, para: {n: 'Paralysante', un: 'une paralysante', c: '#5fb8ff', l: [.4, 1.4, 3.4], t: 1, sorte: 'tact'}, flash: {n: 'Flash', un: 'une flash', c: '#fff3a0', l: [3, 2.8, 1.4], t: 1.2, sorte: 'tact'}};
/* les icônes du HUD, une silhouette par grenade */
export const ICONE = {
  frag: 'M9.500 2h5l4.200 2.600v5.200h-1.700V5.700L14.500 4.200v1.700c2.900 1.100 4.700 3.900 4.700 7.300 0 4.700-3.100 8.800-7.200 8.800s-7.200-4.100-7.200-8.800c0-3.400 1.800-6.200 4.700-7.300zM8 9.500v2.300h2.800V9.500zm5.200 0v2.300H16V9.500zM8 14.200v2.300h2.800v-2.300zm5.200 0v2.300H16v-2.300z',
  thermite: 'M9 1.500h4.500L17 4v4h-1.600V5H15v2.500H9zM7 8.500h10V22H7zm5 2c-.3 2-2.700 3-2.700 5.500a2.700 2.700 0 005.400 0c0-1.300-.6-2-1.100-2.700-.2.600-.5.900-.9 1 .3-1.500 0-2.800-.7-3.800z',
  colle: 'M8 2h8v3.500H8zM6.500 6.500h11v8h-11zM12 23l-2.200-3.400L6 21l.4-4.200L3 14.600 6.500 13v2.500h11V13l3.500 1.600-3.400 2.200L18 21l-3.800-1.400zM9 8.500v4h6v-4z',
  fumi: 'M9 1.500h4.500L17 4v3.500h-1.600V5H15v2H9zM7.500 8h9v14h-9zm1.500 3v1.700h6V11zm0 4v1.700h6V15zM4.500 9.500a1.700 1.700 0 110 3.400 1.700 1.700 0 010-3.400zM3 15a1.300 1.300 0 110 2.600A1.300 1.300 0 013 15zm16.500-5.500a1.700 1.700 0 110 3.400 1.700 1.700 0 010-3.400zM21 15a1.300 1.300 0 110 2.600 1.300 1.300 0 010-2.600z',
  para: 'M9 1.500h4.500L17 4v3.500h-1.600V5H15v2H9zM7 8h10v14H7zm6.300 1.800L9 15.600h2.500l-1 4.600 4.500-6h-2.600z',
  flash: 'M12 1l1.700 6L18 3.200 16.300 8.600 23 8l-5.600 4L23 16l-6.700-.6L18 20.800 13.700 17 12 23l-1.700-6L6 20.800l1.700-5.400L1 16l5.600-4L1 8l6.700.6L6 3.200 10.300 7z'};
const gren = [], tore = new THREE.TorusGeometry(.052, .017, 8, 20).rotateX(Math.PI / 2), bagues = {}; for (const k in GREN) bagues[k] = new THREE.MeshBasicMaterial({color: new THREE.Color(...GREN[k].l)});
let modele = null; const attente = objetF('grenade').then(o => { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V3(0, 0, 0)), h = b.max.y - b.min.y, g = new THREE.Group(); o.position.sub(c); g.add(o); g.scale.setScalar(.15 / h); modele = g; });
/* un exemplaire pour la main, le sol ou le vol, avec sa bague de couleur */
export const grenadeG = async (k, e = 1) => { await attente; const g = new THREE.Group(), m = modele.clone(), t = new THREE.Mesh(tore, bagues[k]); m.traverse(o => { o.castShadow = false; }); g.add(m, t); g.scale.setScalar(e); return g; };
const RES = {}; export const pretG = (async () => { for (const k in GREN) { RES[k] = []; for (let i = 0; i < 4; i++) { const g = await grenadeG(k, 1.35); g.visible = false; scene.add(g); RES[k].push(g); } } })();
export function lance(o, d, k = 'frag', par = 'moi') { const m = RES[k]?.find(g => !g.visible); if (!m) return; m.visible = true; gren.push({m, k, x: o.x, y: o.y, z: o.z, vx: d.x * 18, vy: d.y * 18 + 4.4, vz: d.z * 18, t: GREN[k].t, par, fixe: false, f: null, b: 0}); S.lance(); }
/* un Molotov : la bouteille éclate où elle touche et le feu s'étale */
export function molotov(o, d) { const m = RES.thermite.find(g => !g.visible); if (!m) return; m.visible = true; gren.push({m, k: 'thermite', x: o.x, y: o.y, z: o.z, vx: d.x * 17, vy: d.y * 17 + 4, vz: d.z * 17, t: .02, par: 'moi', fixe: false, f: null, b: 0, mol: 1}); S.lance(); }
/* une grenade ou un feu tout près de ce point ? les ennemis s'en écartent */
export function danger(x, z) { for (const n of gren) if (GREN[n.k].sorte === 'leth' && (n.fixe || n.y < H(n.x, n.z) + .6) && Math.hypot(n.x - x, n.z - z) < 5) return n; for (const q of feux) if (Math.hypot(q.n.x - x, q.n.z - z) < (q.n.mol ? 4.2 : 3.2)) return q.n; return null; }
/* un ennemi lance une grenade : la courbe est calculée pour tomber sur le dernier endroit où il a vu le joueur */
export function jetE(f) { const y0 = f.y + 1.7, dx = f.sait.x + R(-1.6, 1.6) - f.x, dz = f.sait.z + R(-1.6, 1.6) - f.z, l = Math.hypot(dx, dz) || 1, t = .75 + l / 26, dy = H(f.sait.x, f.sait.z) + .2 - y0, m = RES.frag.find(g => !g.visible); if (!m) return; m.visible = true; gren.push({m, k: 'frag', x: f.x + dx / l * .6, y: y0, z: f.z + dz / l * .6, vx: dx / t, vy: dy / t + 8.5 * t, vz: dz / t, t: t + 1.5, par: f, fixe: false, f: null, b: 0}); S.lance(); G?.grenadeE?.(f); }
/* fumée rouge qui marque un endroit */
export function signal(x, y, z) { colonnes.push({x, y, z, c: [.75, .1, .06], k: .55, on: true, fin: 75}); }
export const vivantes = gren;
/* la fumée cache : les ennemis perdent de vue ce qu'elle couvre */
const fumees = [], feux = []; export const nuages = fumees;
export function fumee(a, b) { for (const q of fumees) { if (q.r < 2) continue; const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); if (Math.hypot(a.x + dx * u - q.x, a.z + dz * u - q.z) < q.r * .82) return true; } return false; }
const voit = (x, y, z, f) => { const o = V3(x, y + .5, z), d = V3(f.x - x, H(f.x, f.z) + 1.3 - y - .5, f.z - z), l = d.length() || 1; return W.rayon(o, d.divideScalar(l), l) > l - .6; };
const eclaire = (x, y, z, v) => { eclair = v; eT = 0; eP.set(x, y + 1.2, z); };
const MANIERE = {
  frag: n => boum(n.x, n.y, n.z, 5.6, 6.5, n.par), colle: n => boum(n.x, n.y, n.z, 4.8, 8.5, n.par),
  thermite: n => { const d = Math.hypot(n.x - W.player.position.x, n.z - W.player.position.z); S.brule(d); if (n.mol) { S.casse(); for (let i = 0; i < 14; i++) { const a = R(0, 6.28), v = R(2, 6); bouffee(n.x, n.y + .3, n.z, {vx: Math.cos(a) * v, vy: R(.5, 2.5), vz: Math.sin(a) * v, s0: .7, s1: R(1.8, 3), d: R(.4, .8), feu: 1, a: 1, fr: 4}); } n.m.visible = false; } feux.push({n, t: n.mol ? 7 : 6, p: 0, c: 0, s: 0}); return true; },
  fumi: n => { S.fumee(Math.hypot(n.x - W.player.position.x, n.z - W.player.position.z)); fumees.push({x: n.x, y: H(n.x, n.z), z: n.z, r: .5, t: 15, c: 0}); },
  para: n => { const P = W.player.position, d = Math.hypot(n.x - P.x, n.z - P.z); S.zappe(d); eclaire(n.x, n.y, n.z, 260); K.ring(n.x, n.z, 8, [.4, 1.5, 3.2]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; bouffee(n.x, n.y + .4, n.z, {vx: Math.cos(a) * 12, vz: Math.sin(a) * 12, s0: .5, s1: 2.6, d: .7, c: [.35, .6, .95], a: .5, fr: 4}); } W.burst(V3(n.x, n.y + .5, n.z), 50); for (const f of K.foes) if (f.live && !f.dying && Math.hypot(f.x - n.x, f.z - n.z) < 7.5) { K.hit(f, .3, 0, 4, {balle: 1}); f.stun = Math.max(f.stun, f.kind === 'chef' || f.kind === 'lourd' ? 2 : 4.2); C.sonnes = (C.sonnes || 0) + 1; } if (d < 5.5 && Math.abs(P.y - n.y) < 4) { C.para = 1.8; C.hurt = Math.max(C.hurt, .5); } },
  flash: n => { const P = W.player.position, d = Math.hypot(n.x - P.x, n.z - P.z); S.eclat(d); eclaire(n.x, n.y, n.z, 1500); W.burst(V3(n.x, n.y + .4, n.z), 24); for (const f of K.foes) if (f.live && !f.dying && Math.hypot(f.x - n.x, f.z - n.z) < 17 && voit(n.x, n.y, n.z, f)) { f.aveugle = f.kind === 'chef' ? 2.2 : 5; C.sonnes = (C.sonnes || 0) + 1; } G?.eblouit?.(n.x, n.y, n.z, d); }
};
export function reset(jeu) { G = jeu; L.length = morc.length = retard.length = 0; for (const n of gren) n.m.visible = false; for (const q of feux) q.n.m.visible = false; gren.length = fumees.length = feux.length = 0; colonnes.length = 0; eclair = 0; for (const c of casses) if (!c.on) { c.on = true; c.mort = false; c.pv = c.k === 'baril' ? 1.4 : 1; pose(c); } }

/* ---------- colonnes de fumée qu'on voit de loin ---------- */
export const colonnes = []; /* {x, y, z, c, k, on} */
const oG = V3(0, 0, 0), dG = V3(0, 0, 0);
export function update(dt, T, lum) {
  lampe = lum; const cam = W.camera.position; mat.uniforms.uCiel.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * 1.5); mat.uniforms.uSol.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * .5);
  for (let i = colonnes.length - 1; i >= 0; i--) { const c = colonnes[i]; if (c.fin !== undefined && (c.fin -= dt) <= 0) { colonnes.splice(i, 1); continue; } if (c.on === false) continue; const d = Math.hypot(c.x - cam.x, c.z - cam.z), k = c.k || 1; c.t = (c.t || 0) - dt * (d < 200 ? 1 : .4); if (c.t < 0) { c.t = .42 / k; bouffee(c.x + R(-.3, .3), c.y, c.z + R(-.3, .3), {vx: .6 + R(-.3, .3), vy: R(2.6, 3.6) * k, vz: R(-.3, .3), s0: 1 * k, s1: R(7, 10) * k, d: R(8, 11), c: c.c, a: .5, fr: .04, m: .06}); } }
  for (let i = retard.length - 1; i >= 0; i--) if ((retard[i].t -= dt) <= 0) { const [r] = retard.splice(i, 1); brise(r.c, r.par); }
  for (let i = gren.length - 1; i >= 0; i--) { const n = gren[i], M = GREN[n.k]; if (n.fixe || !M.colle) n.t -= dt;
    if (n.fixe) { if (n.f) { if (n.f.live) { n.x = n.f.x + n.ox; n.z = n.f.z + n.oz; n.y = H(n.x, n.z) + n.oy; } else n.f = null; } if (n.k === 'colle' && (n.b -= dt) < 0) { n.b = Math.max(.07, n.t * .22); S.bipe(Math.max(.2, 1 - Math.hypot(n.x - cam.x, n.z - cam.z) / 40)); } }
    else { n.vy -= 17 * dt; const nx = n.x + n.vx * dt, nz = n.z + n.vz * dt, v = Math.hypot(n.vx, n.vy, n.vz) || 1, cog = W.rayon(oG.set(n.x, n.y, n.z), dG.set(n.vx / v, n.vy / v, n.vz / v), v * dt + .12), mur = cog < v * dt + .1 && W.rayon.quoi === 1; n.vie = (n.vie || 0) + dt;
      const f = M.colle && K.foes.find(q => q.live && !q.dying && Math.hypot(q.x - nx, q.z - nz) < K.KIND[q.kind].r + .2 && n.y - H(q.x, q.z) < K.KIND[q.kind].h && n.y > H(q.x, q.z) + (K.KIND[q.kind].bas || 0)); if (f) { n.fixe = true; n.f = f; n.ox = n.x - f.x; n.oz = n.z - f.z; n.oy = n.y - H(f.x, f.z); S.colle(); }
      else if (mur && M.colle) { n.fixe = true; n.x += n.vx / v * Math.max(0, cog - .05); n.y += n.vy / v * Math.max(0, cog - .05); n.z += n.vz / v * Math.max(0, cog - .05); S.colle(); }
      else { if (mur) { if (Math.abs(n.vy) > Math.hypot(n.vx, n.vz) && n.vy < 0) { if (n.vy < -2) S.rebond(); n.vy *= -.35; n.vx *= .62; n.vz *= .62; } else { n.vx *= -.4; n.vz *= -.4; S.rebond(); } } else { n.x = nx; n.z = nz; n.y += n.vy * dt; } const h = H(n.x, n.z) + .08; if (n.y < h) { n.y = h; if (M.colle) { n.fixe = true; S.colle(); } else { if (n.vy < -2) S.rebond(); n.vy *= -.35; n.vx *= .62; n.vz *= .62; } } } if (n.vie > 8) { n.fixe = true; } n.m.rotation.x += dt * 9; n.m.rotation.z += dt * 5; }
    n.m.position.set(n.x, n.y, n.z); if (n.t <= 0) { gren.splice(i, 1); if (!MANIERE[n.k](n)) n.m.visible = false; } }
  /* thermite : un foyer blanc qui coule et brûle tout autour */
  for (let i = feux.length - 1; i >= 0; i--) { const q = feux[i], n = q.n; q.t -= dt; if (n.f) { if (n.f.live) { n.x = n.f.x + n.ox; n.z = n.f.z + n.oz; n.y = H(n.x, n.z) + n.oy; } else { n.f = null; n.y = H(n.x, n.z) + .08; } n.m.position.set(n.x, n.y, n.z); } if (q.t <= 0) { n.m.visible = false; feux.splice(i, 1); continue; }
    if ((q.p -= dt) < 0) { q.p = .05; bouffee(n.x + R(-.25, .25), n.y + .1, n.z + R(-.25, .25), {vx: R(-1, 1), vy: R(1.5, 3.5), vz: R(-1, 1), s0: R(.5, .9), s1: R(1.2, 2), d: R(.3, .6), feu: 1, a: 1, fr: 2}); W.burst(V3(n.x, n.y + .15, n.z), 2); if (Math.random() < .35) bouffee(n.x, n.y + 1, n.z, {vy: 2.4, s0: .7, s1: 3, d: 2.2, c: [.5, .48, .45], a: .4, fr: .6, m: .1}); } if ((q.s -= dt) < 0) { q.s = 1.1; S.brule(Math.hypot(n.x - cam.x, n.z - cam.z)); }
    if ((q.c -= dt) < 0) { q.c = .25; for (const f of K.foes) if (f.live && !f.dying && (f === n.f || Math.hypot(f.x - n.x, f.z - n.z) < 2.4 + K.KIND[f.kind].r)) n.par === 'moi' ? K.hit(f, f === n.f ? .85 : .55, 0, 0, {balle: 1}) : K.blesse(f, .5, n.par); const P = W.player.position; if (Math.hypot(P.x - n.x, P.z - n.z) < 2.2 && Math.abs(P.y - n.y) < 2.5) K.souffle(.07, n.x, n.z); for (const c of casses) if (c.on && Math.hypot(c.x - n.x, c.z - n.z) < 1.8) touche(c, .3, n.par); }
    if (eclair < 60) { eclair = 60 + R(0, 30); eT = 0; eP.set(n.x, n.y + .7, n.z); } }
  /* fumigène : le nuage gonfle, tient quinze secondes, puis se déchire */
  for (let i = fumees.length - 1; i >= 0; i--) { const q = fumees[i]; q.t -= dt; q.r = q.t < 2.5 ? Math.max(0, 6.4 * q.t / 2.5) : Math.min(6.4, q.r + dt * 5); if (q.t <= 0) { fumees.splice(i, 1); continue; } if (q.t > 2 && (q.c -= dt) < 0) { q.c = q.r < 5 ? .035 : .075; const a = R(0, 6.283), d = Math.sqrt(Math.random()) * q.r * .8; bouffee(q.x + Math.cos(a) * d, q.y + R(.3, 2.2), q.z + Math.sin(a) * d, {vx: Math.cos(a) * .5, vy: R(.05, .35), vz: Math.sin(a) * .5, s0: 2.4, s1: R(4.4, 5.6), d: R(3.2, 4.4), c: [.62, .64, .66], a: .95, fr: .5}); } }
  let k = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.d) { L.splice(i, 1); continue; } const e = Math.exp(-p.fr * dt); p.vx *= e; p.vy *= e; p.vz *= e; p.vx += p.m * dt * 2.4; p.x += p.vx * dt; p.y += (p.vy + (p.feu ? .8 : .25)) * dt; p.z += p.vz * dt; p.q = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; }
  L.sort((a, b) => b.q - a.q); for (const p of L) { const u = p.t / p.d, f = p.a * Math.min(1, p.t / (p.feu ? .04 : .25)) * (1 - u) ** (p.feu ? .5 : 1.1) * sm(.6, 2.5, Math.sqrt(p.q)); aP.setXYZW(k, p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * (1 - (1 - u) ** 2)); aC.setXYZW(k, p.c[0], p.c[1], p.c[2], f); aT.setXYZW(k++, p.r, u, p.t, p.feu); }
  g.instanceCount = k; nuage.visible = k > 0; aP.needsUpdate = aC.needsUpdate = aT.needsUpdate = true;
  let n = 0; for (let i = morc.length - 1; i >= 0; i--) { const p = morc[i]; p.t -= dt; if (p.t <= 0) { morc.splice(i, 1); continue; } p.vy -= 17 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const h = H(p.x, p.z) + p.s[1] * .5; if (p.y < h) { p.y = h; p.vy *= -.3; p.vx *= .55; p.vz *= .55; p.w = p.w.map(v => v * .5); if (Math.abs(p.vy) < .6) p.vy = 0; } for (let j = 0; j < 3; j++) p.r[j] += p.w[j] * dt; const s = Math.min(1, p.t); mI.setMatrixAt(n++, m4.compose(V3(p.x, p.y, p.z), qt.setFromEuler(eu.set(...p.r)), V3(p.s[0] * s, p.s[1] * s, p.s[2] * s))); } mI.count = n; mI.visible = n > 0; if (n) mI.instanceMatrix.needsUpdate = true;
  if (eclair > 1 && lum) { eT += dt; eclair *= Math.exp(-dt * 7); lum.position.copy(eP); lum.distance = 34; lum.intensity = eclair; }
}
