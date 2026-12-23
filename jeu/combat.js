/* Dernier Départ V24 : le combat. Cinq familles d'armes en quatre niveaux, deux armes sur soi, recul, plaques, et des ennemis qui réfléchissent. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as N from './ennemis.js';
const {scene, H, R, U, sm} = W, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = {vie: 1, souffle: 1, burst: 0, hurt: 0, hunt: 0, inv: 0, dash: 0, dx: 0, dz: 0, atk: null, cd: [0, 0, 0], dons: 0, stop: 0, shake: 0, kills: 0, boss: null, down: 0, air: 0, arme: 0, sacs: [{i: 0, k: 0, m: 30}, null], res: [90, 0, 0, 0, 60], stat: {hit: 0, dodge: 0, burst: 0, jump: 0, tir: 0, rech: 0, glisse: 0, saut2: 0}, bouc: 1, calme: 9, cad: 0, rech: 0, visee: 0, veut: false, gach: false, neuf: false, sp: 0, rec: 0, recul: 0, reculH: 0, feuT: 9, nums: [], marque: null, coup: null, bas: 1.8, vite: 0, at: {}};
/* les armes à feu. dmg : 1 vaut 25 points ; sp : écart de base, spv : écart en visant ; loin : distance où les dégâts baissent, et ce qu'il en reste
   rec : montée du canon à chaque tir, recH : dérive sur le côté, suite : combien le recul grandit en rafale, kick : le coup reçu par l'épaule */
export const FEUX = [
  {n: 'Fusil d\'assaut', c: 'Fusil', id: 'fusil', noms: ['R16 Vétéran', 'Volk 74', 'Spectre 416', 'Spectre Noir'], dmg: 1, cad: .125, mag: 30, res: 150, auto: 1, sp: .016, spv: .004, rec: .0118, recH: .0042, suite: .55, kick: 1, zoom: 40, loin: [42, .7], tete: 1.7, rech: 1.9},
  {n: 'Fusil à pompe', c: 'Pompe', id: 'pompe', noms: ['Fermier 12', 'Brise-porte', 'Tonnerre 870', 'Jugement'], dmg: .56, pl: 9, cad: .82, mag: 6, res: 36, sp: .052, spv: .042, rec: .062, recH: .014, suite: .1, kick: 2.4, zoom: 47, loin: [9, .3], tete: 1.4, rech: 2.2, stun: .3, push: 7},
  {n: 'Mitraillette', c: 'Mitraillette', id: 'mitra', noms: ['Frelon 9', 'Frelon Court', 'Vipère 45', 'Vipère Fantôme'], dmg: .64, cad: .075, mag: 32, res: 180, auto: 1, sp: .026, spv: .012, rec: .0076, recH: .0056, suite: .8, kick: .7, zoom: 45, loin: [20, .55], tete: 1.5, rech: 1.6},
  {n: 'Fusil de précision', c: 'Précision', id: 'sniper', noms: ['Longue-vue 308', 'Traqueur', 'Faucon', 'Dernier Mot'], dmg: 4.6, cad: 1.2, mag: 5, res: 20, sp: .035, spv: 0, rec: .082, recH: .012, suite: 0, kick: 2.8, zoom: 15, loin: [300, 1], tete: 2.2, rech: 2.4, stun: .5, push: 8, lunette: 1},
  {n: 'Pistolet', c: 'Pistolet', id: 'pistolet', noms: ['Civil 9', 'Garde 9', 'Magistrat', 'Veuve Noire'], dmg: 1.02, cad: .17, mag: 15, res: 90, sp: .018, spv: .006, rec: .021, recH: .006, suite: .3, kick: 1.3, zoom: 48, loin: [24, .5], tete: 1.8, rech: 1.25}];
/* niveau des armes, du gris au violet : plus de dégâts, un recul plus doux, un tir plus serré, un chargeur plus grand, une recharge plus rapide */
export const NIV = [{n: 'commune', k: 1, r: 1, c: '#b6bec4', l: [.75, .8, .85]}, {n: 'renforcée', k: 1.14, r: .86, c: '#58d46a', l: [.25, 1.7, .35]}, {n: 'rare', k: 1.3, r: .72, c: '#3f9dff', l: [.2, .85, 2.5]}, {n: 'épique', k: 1.5, r: .58, c: '#b56bff', l: [1.3, .4, 2.6]}];
/* l'arme en main, et son modèle dans les mains du héros */
export const tenue = () => C.sacs[C.arme] || C.sacs[1 - C.arme], modele = s => s.i * 4 + s.k, nomArme = (i, k) => FEUX[i].noms[k], porte = i => C.sacs.some(s => s && s.i === i);
/* le coup de crosse, à bout portant ou quand il n'y a plus de balles */
const CROSSE = {clip: 'coup1', d: .46, at: .4, dmg: 1.9, r: 2.3, arc: 1.2};
/* plaques de protection : trois au plus sur le gilet, six en réserve, une seconde pour en poser une */
export const PLAQUES = 3, RESERVE = 6, POSE = .95;
export const MODES = {paisible: {dmg: .5, wind: 1.45, navire: false, foule: 0}, aventure: {dmg: 1.05, wind: 1.05, navire: true, foule: 1}}, MODE = Object.assign({}, MODES.paisible);
/* l'équipement spécial : rien de magique, du matériel de terrain */
export const DONS = [{n: 'Molotov', cost: .22, cd: 6}, {n: 'Kit de soin', cost: .3, cd: 24}, {n: 'Appui mortier', cost: .5, cd: 45}];

/* ---------- les ennemis : leurs forces (les corps sont dans ennemis.js) ---------- */
/* comment tirent les ennemis : n balles, une toutes les dt secondes, écart sp, distance préférée, ch : rafales avant de recharger, vise : temps de visée */
export const TIRE = {pistolet: {n: 2, dt: .26, sp: .034, dmg: .07, near: 11, ch: 5, vise: .4}, fusil: {n: 4, dt: .12, sp: .034, dmg: .058, near: 17, ch: 4, vise: .42}, mitra: {n: 6, dt: .085, sp: .054, dmg: .042, near: 11, ch: 3, vise: .34}, pompe: {n: 1, pl: 6, dt: .3, sp: .08, dmg: .05, near: 6.5, ch: 4, vise: .42}, sniper: {n: 1, dt: .4, sp: .01, dmg: .24, near: 34, ch: 2, vise: 1.05, fil: 1}, chef: {n: 11, dt: .095, sp: .058, dmg: .05, near: 13, ch: 2, vise: .55}};
export const KIND = {
  rival: {nom: 'Survivant', hp: 7.5, pl: 4, k: 1, h: 1.84, r: .4, tete: .82, v: 4.2, wind: .6, dmg: .15, near: 2.5, rush: 6.5, touch: 2.15},
  rodeur: {nom: 'Rôdeur', hp: 2.8, k: 1, h: 1.82, r: .4, tete: .82, v: 4.4, wind: .56, dmg: .15, near: 1.9, rush: 6.5, touch: 2.05},
  pillard: {nom: 'Homme de clan', hp: 4, k: 1, h: 1.84, r: .4, tete: .82, v: 3.9, wind: .6, dmg: .15, near: 2.5, rush: 6.5, touch: 2.15, gren: .45},
  soldat: {nom: 'Déserteur', hp: 5, pl: 2, k: 1, h: 1.86, r: .4, tete: .82, v: 4, wind: .6, dmg: .16, near: 2.5, rush: 6.5, touch: 2.15, gren: .8},
  guetteur: {nom: 'Guetteur', hp: 2.6, k: 1, h: 1.82, r: .4, tete: .82, v: 3.6, wind: .6, dmg: .13, near: 2.5, rush: 6, touch: 2.1},
  lourd: {nom: 'Brute blindée', hp: 8, pl: 9, k: 1.15, h: 1.98, r: .46, tete: .83, v: 3, wind: .8, dmg: .24, near: 2.8, rush: 7.5, touch: 2.4},
  chef: {nom: 'Silas', hp: 70, pl: 18, k: 1.2, h: 2.04, r: .48, tete: .83, v: 3.9, wind: .7, dmg: .24, near: 2.8, rush: 8, touch: 2.5, gren: 1}
}; const grand = f => f.kind === 'chef' || f.kind === 'lourd';
const barTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); barTex.needsUpdate = true;
function Foe() {
  const bar = [0x10131c, 0xffffff].map((c, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: barTex, color: c, transparent: true, opacity: i ? 1 : .65, depthTest: false, depthWrite: false, fog: false})); s.center.set(0, .5); s.renderOrder = 8 + i; s.visible = false; scene.add(s); return s; });
  return {g: null, body: null, ry: 0, bar, live: false, x: 0, z: 0, vx: 0, vz: 0, dying: 0, st: 'marche', t: 0, cd: 0, stun: 0, zone: null, id: Math.random() * 9, kind: 'rodeur', hp: 3, max: 3, seen: 0, hit: 0};
}
/* le chemin le plus court vers le joueur, calculé sur une grille d'un mètre : les ennemis contournent les murs au lieu de pousser dedans */
const VN = W.SIZE, VV = 44, VOIE = {g: null, d: new Uint16Array(VN * VN), q: new Int32Array(VN * VN), t: 9, x: 1e9, z: 1e9}, vi = v => Math.max(1, Math.min(VN - 2, Math.floor(v + VN / 2)));
function grille() { const g = VOIE.g = new Uint8Array(VN * VN); for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) if (H(i - VN / 2 + .5, j - VN / 2 + .5) < .3) g[j * VN + i] = 1; for (const c of W.colliders) { if (c.mou) continue; const R0 = (c.hx ? Math.hypot(c.hx, c.hz) : c.r) + 1; for (let j = vi(c.z - R0); j <= vi(c.z + R0); j++) for (let i = vi(c.x - R0); i <= vi(c.x + R0); i++) if (W.gap(c, i - VN / 2 + .5, j - VN / 2 + .5) < .42) g[j * VN + i] = 1; } }
export const sol = () => { if (!VOIE.g) grille(); return VOIE.g; };
export function voie(dt, p) {
  const V = VOIE; if ((V.t += dt) < .5 || Math.hypot(p.x - V.x, p.z - V.z) < .7) return; V.t = 0; V.x = p.x; V.z = p.z; if (!V.g) grille(); const {g, d, q} = V, ci = vi(p.x), cj = vi(p.z), i0 = Math.max(1, ci - VV), i1 = Math.min(VN - 2, ci + VV), j0 = Math.max(1, cj - VV), j1 = Math.min(VN - 2, cj + VV);
  d.fill(65535); let a = 0, b = 0; q[b++] = cj * VN + ci; d[q[0]] = 0; while (a < b) { const c = q[a++], i = c % VN, j = c / VN | 0, n = d[c] + 1; for (let k = 0; k < 4; k++) { const x = i + (k === 0) - (k === 1), y = j + (k === 2) - (k === 3); if (x < i0 || x > i1 || y < j0 || y > j1) continue; const e = y * VN + x; if (d[e] <= n || (g[e] && n > 3)) continue; d[e] = n; q[b++] = e; } }
}
const pas_ = {x: 0, z: 0, ok: false};
function suis(f) { const {d, g} = VOIE; let i = vi(f.x), j = vi(f.z), m = d[j * VN + i]; pas_.ok = false; for (let s = 0; s < 3; s++) { let bi = i, bj = j; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const v = d[(j + b) * VN + i + a]; if (v >= m || (a && b && (g?.[j * VN + i + a] || g?.[(j + b) * VN + i]))) continue; m = v; bi = i + a; bj = j + b; } if (bi === i && bj === j) break; i = bi; j = bj; pas_.ok = true; } const x = i - VN / 2 + .5 - f.x, z = j - VN / 2 + .5 - f.z, l = Math.hypot(x, z) || 1; pas_.x = x / l; pas_.z = z / l; return pas_.ok; }
export const foes = Array.from({length: 22}, Foe);
/* jamais dans un mur : la place libre la plus proche */
export function place(x, z, m = .8) { for (let r = 0; r < 14; r += .7) for (let k = 0; k < (r ? 12 : 1); k++) { const a = k / 12 * 6.283 + r, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (H(u, v) > .4 && W.libre(u, v, m, true)) return [u, v]; } return [x, z]; }
export function spawn(kind, x, z, zone = null, v) {
  [x, z] = place(x, z, .4 + KIND[kind].k * .5); const f = foes.find(q => !q.live), body = f && N.take(kind, v); if (!body) return null; const K = KIND[kind];
  Object.assign(f, {body, g: body.g, sp: 0, px: x, pz: z, ry: R(0, 6.283), x, z, kind, zone, live: true, dying: 0, st: 'marche', t: 0, cd: R(.6, 1.5), stun: 0, vx: 0, vz: 0, hp: K.hp, max: K.hp, seen: 0, hit: 0, n: 0, alerte: 0, vue: false, vueT: Math.random() * .2, vuA: 99, flair: 0, expo: 0, tir: kind === 'chef' ? TIRE.chef : TIRE[body.tir], pl: K.pl || 0, plM: K.pl || 1, aveugle: 0, nb: 0, tuto: false, home: null, camp: 'c_' + (zone || 'libre'), cb: null, cbT: 0, hostile: true, mene: null, qui: null, doux: 0, fache: 0, y: H(x, z), nom: null, r: null, flash: 0, rec: 0, vise: null,
    plan: '', planT: 0, cv: null, sorti: false, bas: 0, basV: 0, role: '', sait: null, bal: 9, rech: 0, fui: false, bx: x, bz: z, colle: 0, gr: Math.random() < (K.gren || 0) ? kind === 'chef' ? 9 : 1 : 0, rond: 0, tape: 0});
  if (f.tir) f.bal = f.tir.ch; f.g.scale.setScalar(1); if (kind === 'chef') C.boss = f; return f;
}
export const alive = z => foes.filter(f => f.live && !f.dying && (z === undefined || f.zone === z)).length;
export const rends = f => { gone(f); f.bar.forEach(b => { b.visible = false; }); };
const gone = f => { f.live = false; if (f.body) { N.give(f.body); f.body = null; } };
export function clear() { foes.forEach(f => { gone(f); f.bar.forEach(b => { b.visible = false; }); }); C.boss = null; balles.length = 0; obus.length = 0; depot.vide(); C.nums.length = 0; }
/* qui vise qui : chaque camp se bat contre les autres, et le plus proche est la cible */
function quiVise(f, dt, p) {
  if (f.cb && (f.cb === p || f.cb.live && !f.cb.dying) && (f.cbT -= dt) > 0) return f.cb;
  f.cbT = .45 + f.id * .03; const dp = Math.hypot(p.x - f.x, p.z - f.z), dur = f.doux && !(f.fache > 0) && dp > 9; let b = p, m = dur || f.tuto === 1 ? 1e9 : dp * (f.fache > 0 ? .5 : .85), ok = !dur; f.fache = Math.max(0, (f.fache || 0) - .5);
  if (MELEE) for (const o of foes) if (o !== f && o.live && !o.dying && o.camp !== f.camp) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < 34 && d < m) { m = d; b = o; ok = true; } }
  if (b !== f.cb) { f.vue = false; f.vueT = 0; } f.hostile = ok; return f.cb = b;
}
let MELEE = false; export const melee = v => { MELEE = v; };
/* un coup donné par quelqu'un d'autre que le joueur */
export function blesse(f, dmg, par) { if (!f.live || f.dying) return 'rate'; if (f.kind === 'rival') dmg *= .42; /* un survivant sait encaisser, il ne tombe pas au premier barrage */ const a = Math.min(f.pl, dmg); f.pl -= a; f.hp -= dmg - a; f.hit = Math.max(f.hit, .5); f.seen = 2; touche(f); if (f.hp <= 0) meurt(f, par); return 'touche'; }
/* touché : il sait d'où ça vient, et change de place */
function touche(f) { f.alerte = Math.max(f.alerte, 8); f.flair = 1; if (f.cv && f.st === 'marche' && !f.sorti && Math.random() < .5) f.planT = 0; }
function meurt(f, par) { f.dying = .01; f.bas = 0; const loin = P ? Math.hypot(f.x - P.x, f.z - P.z) : 0; if (loin < 60) S.vanish(loin); if (par === 'moi') { C.kills++; C.elim = {n: f.nom || KIND[f.kind].nom, t: 0}; S.elimine(); C.souffle = Math.min(1, C.souffle + .15); if (C.at.soif && !C.down) C.vie = Math.min(1, C.vie + .2); } for (const q of foes) if (q !== f && q.live && !q.dying && q.camp === f.camp && Math.hypot(q.x - f.x, q.z - f.z) < 22) { q.alerte = Math.max(q.alerte, 9); q.planT = Math.min(q.planT, .3); } if (par === 'moi' || loin < 40) lache(f); G?.mort?.(f, par); }
/* les atouts des coffres bleus : ils durent jusqu'à la fin de la partie */
export const ATOUTS = {vif: {n: 'Pied léger', d: 'Tu cours douze pour cent plus vite', l: [.4, 1.7, .6]}, main: {n: 'Mains rapides', d: 'Recharges et plaques bien plus rapides', l: [1.7, 1.25, .3]}, lourd: {n: 'Balles lourdes', d: 'Tes tirs font dix-huit pour cent de dégâts en plus', l: [1.9, .65, .2]}, cuir: {n: 'Peau dure', d: 'Tu encaisses vingt pour cent de mieux', l: [.75, 1, 1.3]}, soif: {n: 'Second souffle', d: 'Chaque élimination te rend vingt de vie', l: [1.9, .3, .45]}, vent: {n: 'Grands poumons', d: 'Ton endurance revient deux fois plus vite', l: [.3, 1.4, 1.9]}, radar: {n: 'Radar', d: 'Les ennemis proches apparaissent sur la mini carte', l: [1.2, .55, 1.9]}};
for (const a of Object.values(ATOUTS)) a.c = '#' + a.l.map(v => Math.round(Math.min(1, .38 + v * .33) * 255).toString(16).padStart(2, '0')).join('');
export function banish() { foes.forEach(f => { if (f.live && !f.dying) f.dying = .01; }); C.boss = null; }

/* ---------- effets ---------- */
/* en plein jour, un effet additif disparaît : on rend la couleur opaque là où elle est forte */
export const jour = f => f.replace('void main(){', 'void eclat(){') + 'void main(){eclat();float k=clamp(max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)),0.,1.);gl_FragColor=vec4(gl_FragColor.rgb/max(k,.001),k);}';
const fx = (geo, frag, u = {}, o = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial(Object.assign({uniforms: Object.assign({uTime: U.uTime, uA: {value: 0}}, u), transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 v;varying vec3 vN,vV;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform float uTime,uA;varying vec2 v;varying vec3 vN,vV;${W.NOISE}${jour(frag)}`}, o))); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; };
const plate = new THREE.CircleGeometry(1, 64); plate.rotateX(-Math.PI / 2);
const wave = Array.from({length: 4}, () => fx(plate, 'uniform vec3 uC;void main(){float r=length(v-.5)*2.;float a=smoothstep(.72,.96,r)*smoothstep(1.,.97,r);gl_FragColor=vec4(uC*a*uA*(.7+.6*ns(v*30.)),1.);}', {uC: {value: V3(1, 1, 1)}}, {depthTest: false}));
export function ring(x, z, r, c) { const w = wave.find(q => !q.visible) || wave[0]; w.visible = true; w.position.set(x, H(x, z) + .25, z); w.R = r; w.t = 0; w.material.uniforms.uC.value.set(...c); }

/* ---------- le joueur ---------- */
let P = null, face = 0, G = null;
const near = (r, cone = 9) => { let b = null, m = 1e9; for (const f of foes) if (f.live && !f.dying) { const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz) - KIND[f.kind].k * .45; if (d > r) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - face), Math.cos(Math.atan2(dx, dz) - face))); if (a > cone) continue; const s = d + a * 1.3; if (s < m) { m = s; b = f; } } return b; };
export function hit(f, dmg, push = 5, stun = .28, o = {}) {
  if (!f.live || f.dying) return; alerte(f); touche(f);
  C.nums.push({x: f.x, y: H(f.x, f.z) + (o.y || KIND[f.kind].h * .8), z: f.z, v: Math.max(1, Math.round(dmg * 25)), c: !!o.crit, p: f.pl > 0, t: 0, f}); if (f.pl > 0) { const a = Math.min(f.pl, dmg); f.pl -= a; dmg -= a; S.plaque(); if (f.pl <= 0) { S.brise(); C.casse = {t: 0}; W.burst(V3(f.x, H(f.x, f.z) + 1.3, f.z), 10); } } C.marque = {t: 0, c: !!o.crit, k: f.hp - dmg <= 0}; if (f.tuto && C.lock) dmg = Math.min(dmg, f.hp - .5); f.hp -= dmg; f.fache = 14; f.hit = o.balle ? Math.max(f.hit, .6) : 1; f.seen = 4; const big = grand(f), dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz) || 1; f.vx += dx / d * push * (big ? .25 : 1); f.vz += dz / d * push * (big ? .25 : 1); if (stun > 0 && (!big || stun > 1)) { f.stun = Math.max(f.stun, big ? stun * .6 : stun); if (f.st === 'arme' && !big) { f.st = 'marche'; f.cd = R(.7, 1.3); } }
  if (!o.balle) { C.stop = Math.max(C.stop, dmg > 2 ? .09 : .05); C.shake = Math.max(C.shake, dmg > 2 ? .5 : .22); S.impact(dmg); } C.stat.hit++;
  if (f.hp <= 0) { meurt(f, 'moi'); if (f.kind === 'chef') { C.boss = null; C.bossDone = true; for (const q of foes) if (q !== f && q.live && !q.dying && q.zone === f.zone) { q.plan = 'fuite'; q.planT = 9; q.fui = true; } C.stop = .3; C.shake = 1; } }
}
export function frappe() { if (C.atk || C.dash > 0 || C.down) return; C.rech = C.poseT = 0; C.atk = {c: CROSSE, d: CROSSE.d, t: 0, done: false}; const f = near(CROSSE.r + 1.4, 1.6); if (f) face = Math.atan2(f.x - P.x, f.z - P.z); C.face = face; S.swing(0); }
/* poser une plaque : on garde la touche, une seconde par plaque, tirer ou esquiver interrompt */
export function plaque(v) { C.poseV = v; if (!v || C.poseT > 0 || C.down) return; if (C.bouc > .995) { C.note = 'Ton gilet est déjà plein'; C.noteT = 1.4; return; } if (!C.plq) { C.note = 'Plus de plaques'; C.noteT = 1.4; S.sec(); return; } C.poseT = POSE * (C.at.main ? .65 : 1); C.rech = 0; C.atk = null; S.garde(); }
export function dodge(dx, dz) { if (C.dash > 0 || C.souffle < .14 || C.down) return; C.souffle -= .14; const l = Math.hypot(dx, dz); if (l < .1) { dx = -Math.sin(face); dz = -Math.cos(face); } else { dx /= l; dz /= l; } C.dash = .32; C.dx = dx; C.dz = dz; C.inv = .36; C.atk = null; C.poseT = 0; C.stat.dodge++; S.dodge(); }
export function don(i) {
  const D = DONS[i]; if (C.dons <= i || C.cd[i] > 0 || C.souffle < D.cost || C.down) return; C.souffle -= D.cost; C.cd[i] = D.cd; C.lift = 1; C.rech = C.poseT = 0;
  if (i === 0) G.molotov?.();
  if (i === 1) { C.soin = 5; C.bouc = Math.min(1, C.bouc + 1 / PLAQUES); S.soin(); C.note = 'Bandage en cours'; C.noteT = 2; }
  if (i === 2) { const {o, d} = G.mire(), t = Math.min(70, W.rayon(o, d, 70)), q = o.clone().addScaledVector(d, t - .5), y = H(q.x, q.z); G.signal?.(q.x, y, q.z); for (let k = 0; k < 7; k++) obus.push({t: 2.4 + k * .42 + R(0, .2), x: q.x + R(-5, 5), z: q.z + R(-5, 5), s: 0}); C.note = 'Tir de mortier demandé, éloigne-toi'; C.noteT = 2.4; S.radio(0); }
}
const obus = [];
function hurt(dmg, fx0, fz0, balle) { // un coup arrive : les plaques prennent d'abord, la vie ensuite
  if (C.inv > 0 || C.down) return 'rate'; const a = Math.atan2(fx0 - P.x, fz0 - P.z);
  let q = dmg * MODE.dmg / (C.pv || 1) * (C.auto ? .55 : 1) * (C.at.cuir ? .8 : 1); const n0 = Math.ceil(C.bouc * PLAQUES - .02), b = Math.min(C.bouc, q); C.bouc -= b; q -= b; C.vie -= q; if (b && Math.ceil(C.bouc * PLAQUES - .02) < n0) S.brise(); C.calme = 0; C.hurt = Math.max(C.hurt, balle ? .6 : 1); C.inv = balle ? .05 : .6; C.shake = Math.max(C.shake, balle ? .28 : .7); C.coup = {a, t: 0}; if (!balle) C.atk = null; b ? S.plaque() : S.hurt(); return 'touche';
}

/* souffle d'une explosion sur le joueur */
export const souffle = (dmg, x, z) => { C.inv = Math.min(C.inv, 0); return hurt(dmg, x, z); };

/* ---------- tirer ---------- */
const flash = W.glow(3, 1.7, .6, .001), feuL = new THREE.PointLight(0xffb060, 0, 12, 1.6); flash.visible = true; scene.add(flash, feuL); let flashT = 0;
/* balles et traçantes : un seul dessin pour toutes */
const NT = 96, trait = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}), NT), balles = [], traces = [], mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), va = V3(0, 0, 0), vb = V3(0, 0, 0), vc = V3(0, 0, 0), Z1 = V3(0, 0, 1), col = new THREE.Color(); trait.frustumCulled = false; trait.renderOrder = 6; for (let i = 0; i < NT; i++) trait.setColorAt(i, col.setRGB(1, 1, 1)); trait.count = 0; scene.add(trait);
const segment = (a, b, e, r, g, bl) => { if (trait.count >= NT) return; vc.copy(b).sub(a); const l = vc.length(); if (l < .01) return; qt.setFromUnitVectors(Z1, vc.divideScalar(l)); mt.compose(vb.copy(a).addScaledVector(vc, l / 2).clone(), qt, V3(e, e, l)); trait.setMatrixAt(trait.count, mt); trait.setColorAt(trait.count++, col.setRGB(r, g, bl)); };
/* un membre du groupe est touché ou a vu quelqu'un : il prévient ceux qui l'entendent et chacun prend un rôle */
const alerte = (f, cb = P) => { let k = 0; for (const q of foes) if (q.live && !q.dying && (q === f || q.camp === f.camp && Math.hypot(q.x - f.x, q.z - f.z) < 26)) { if (q.alerte <= 0 || !q.role) { q.role = ['appui', 'flanc', 'assaut', 'appui', 'flanc'][k % 5]; q.planT = Math.min(q.planT, R(.1, .7)); } k++; q.alerte = Math.max(q.alerte, 9); q.flair = 1; if (cb) { q.sait ||= {x: 0, z: 0}; if (q.vuA > .5) { q.sait.x = cb.x; q.sait.z = cb.z; } } } };
/* un bruit : ceux qui l'entendent viennent voir */
export const bruit = (x, z, r) => { for (const f of foes) if (f.live && !f.dying && Math.hypot(f.x - x, f.z - z) < r) { f.sait ||= {x: 0, z: 0}; if (f.vuA > 1) { f.sait.x = x + R(-3, 3); f.sait.z = z + R(-3, 3); } if (f.alerte <= 0) { f.alerte = 7; f.planT = R(.2, .8); } } };
/* quel ennemi se trouve sur cette ligne ? */
export function cible(o, d, max, min = 0) { let b = null; const l2 = d.x * d.x + d.z * d.z; if (l2 < 1e-6) return null; for (const f of foes) { if (!f.live || f.dying) continue; const K = KIND[f.kind], ex = o.x - f.x, ez = o.z - f.z, q = ex * d.x + ez * d.z, D = q * q - l2 * (ex * ex + ez * ez - K.r * K.r); if (D < 0) continue; const t = Math.max(0, (-q - Math.sqrt(D)) / l2); if (t < min || t > max || (b && t > b.t)) continue; const g = H(f.x, f.z), y = o.y + d.y * (t + (K.r * .5)), lo = g + (K.bas || 0), hi = g + K.h; if (y < lo || y > hi + .08) continue; b = {f, t, y: y - g, tete: !!K.tete && y > g + K.h * K.tete}; } return b; }
/* changer d'arme : une des deux qu'on porte */
export const arme = s => { if (s === C.arme || !C.sacs[s] || C.atk || C.down) return false; C.arme = s; C.rech = C.poseT = 0; C.cad = Math.max(C.cad, .32); C.sort = 1; S.garde(); return true; };
export const cap = (i, k = 0) => Math.round(FEUX[i].mag * (C.chargeur || 1) * (1 + .1 * k));
export function recharge() { const s = tenue(), A = FEUX[s.i]; if (C.rech > 0 || s.m >= cap(s.i, s.k) || C.res[s.i] <= 0 || C.down) return; C.poseT = 0; C.rech = C.rechM = A.rech * (1 - .07 * s.k) * (C.at.main ? .65 : 1); C.stat.rech++; S.recharge(s.i); }
export const remplir = k => FEUX.forEach((A, i) => { C.res[i] = Math.min(A.res, C.res[i] + Math.ceil(A.res * k)); });
function tirer() {
  const s = tenue(), i = s.i, A = FEUX[i]; if (s.m <= 0) { C.gach = false; if (C.res[i] > 0) recharge(); else { const j = 1 - C.arme, q = C.sacs[j]; if (q && q.m + C.res[q.i] > 0) { S.sec(); arme(j); } else { C.note = 'Plus de balles, frappe ou cherche des munitions'; C.noteT = 2; frappe(); } } return; }
  s.m--; C.cad = A.cad; C.stat.tir++; C.feuT = 0; const v = C.visee, e = ecart(A); C.sp = Math.min(1, C.sp + (A.pl ? .8 : .16)); C.rec = Math.min(2, A.kick * (1 - .1 * s.k)); C.kick = A.kick;
  /* le recul : le canon monte, dérive d'un côté puis de l'autre, et grandit tant qu'on garde le doigt sur la détente ; viser, s'accroupir et une meilleure arme le calment */
  C.raf = (C.raf || 0) + 1; { const k = NIV[s.k].r * (1 - v * .3) * (C.bas < 1.5 ? .78 : 1) * (1 + A.suite * Math.min(1, C.raf / 9)); C.recul += A.rec * k * R(.88, 1.12); C.reculH += A.recH * k * (Math.sin(C.raf * .9 + (C.derive || 0)) + R(-.45, .45)); }
  S.tir(i, s.k > 2 && i !== 1); C.shake = Math.max(C.shake, A.pl || A.lunette ? .34 : .1); flashT = .05;
  const {o, d} = G.mire(), m = G.bouche(modele(s), V3(0, 0, 0)), t0 = Math.max(0, (P.x - o.x) * d.x + (P.z - o.z) * d.z) * .85, vus = new Map(); flash.position.copy(m).addScaledVector(d, .12);
  for (let k = 0; k < (A.pl || 1); k++) { const a = R(0, 6.283), r = Math.sqrt(R(0, 1)) * e, u = va.set(-d.z, 0, d.x).normalize().clone(), w = u.clone().cross(d), q = d.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).normalize(), o2 = o.clone().addScaledVector(q, t0), mur = W.rayon(o2, q, 170), sur = W.rayon.sur, h = cible(o2, q, mur), L = h ? h.t : mur, fin = o2.clone().addScaledVector(q, L);
    if (!A.pl || k % 2 === 0) traces.push({a: m, b: fin, t: 0, l: m.distanceTo(fin)}); if (h) { const D = L + t0; let g = A.dmg * NIV[s.k].k * (C.at.lourd ? 1.18 : 1) * (h.tete ? A.tete : 1) * (D > A.loin[0] ? Math.max(A.loin[1], 1 - (D - A.loin[0]) / A.loin[0]) : 1); const z = vus.get(h.f) || {g: 0, tete: false, y: h.y}; z.g += g; z.tete ||= h.tete; vus.set(h.f, z); W.burst(fin, 3); } else if (mur < 169) { if (sur?.casse) G.casse?.(sur, A.dmg, 'moi'); W.burst(fin, A.pl ? 2 : 4); if (k === 0) S.ricochet(L); } }
  for (const [f, z] of vus) { hit(f, z.g, A.push || .8, A.stun && z.g > 1.6 ? A.stun : 0, {balle: 1, crit: z.tete, y: z.y + .25}); S.touche(z.tete); } bruit(P.x, P.z, s.k > 2 && i !== 1 ? 15 : A.lunette || A.pl ? 46 : 38);
}
/* écart du tir : bouger, sauter et tirer longtemps ouvrent le viseur ; viser, s'accroupir le ferment */
export const ecart = (A = FEUX[tenue().i]) => (A.sp + (A.spv - A.sp) * C.visee) * (1 - .08 * tenue().k) * (1 + C.sp * 1.3 + (C.air > .1 ? 1.1 : 0) + Math.min(1, C.vite / 8) * .7) * (C.bas < 1.5 ? .75 : 1);
/* une balle ennemie : les premières passent à côté, et une cible qui court ou glisse est bien plus dure à toucher */
function balle(f, m, T, moi) { const a = f.vise, d = V3(a.x - m.x, a.y - m.y, a.z - m.z).normalize(), e = T.sp * (MODE.foule ? 1 : 1.4) * (1 + 1.5 * Math.exp(-f.expo * .9)) * (moi ? 1 + Math.min(1, C.vite / 9) * .6 : 1); d.x += R(-e, e); d.y += R(-e, e) * .6; d.z += R(-e, e); d.normalize(); const mur = W.rayon(m, d, 90); balles.push({sur: W.rayon.sur, p: m.clone(), d, v: T.fil ? 150 : MODE.foule ? 84 : 66, t: 0, max: mur, dmg: T.dmg, ox: f.x, oz: f.z, camp: f.camp, de: f}); f.flash = .06; }
const touchent = (b, a, L) => { for (const o of foes) { if (!o.live || o.dying || o.camp === b.camp) continue; const K = KIND[o.kind], ex = o.x - a.x, ez = o.z - a.z, u = Math.max(0, Math.min(L, ex * b.d.x + ez * b.d.z)), y = a.y + b.d.y * u - H(o.x, o.z); if (Math.hypot(a.x + b.d.x * u - o.x, a.z + b.d.z * u - o.z) < K.r && y > (K.bas || 0) && y < K.h) { blesse(o, b.dmg * 5, b.de); return true; } } return false; };
const bouche = (f, o) => f.body.bouche(o);
const pano = f => { const a = Math.atan2(f.x - P.x, f.z - P.z) - G.cap(); return Math.max(-.8, Math.min(.8, -Math.sin(a + Math.PI))); };
/* ---------- ce que laissent les ennemis ---------- */
/* le butin lui-même est dans butin.js, qui se branche ici */
export const depot = {pose() {}, vide() {}}; export const pose = (k, x, z, o) => depot.pose(k, x, z, o);
const TYPE = {fusil: 0, pompe: 1, mitra: 2, sniper: 3, pistolet: 4};
function lache(f) {
  const j = (k, o) => pose(k, f.x, f.z, o), u = R(0, 1), t = TYPE[f.body?.tir], riv = f.kind === 'rival'; if (f.kind === 'chef') { j('arme', {i: 0, k: 3}); j('mun'); j('plaque', {n: 2}); return; } if (t !== undefined || Math.random() < .5) j('mun');
  if (u < (riv || grand(f) ? 1 : MODE.foule ? .4 : .32)) j('plaque', {n: riv || grand(f) ? 2 : 1}); if (C.vie < .75 ? R(0, 1) < .5 : R(0, 1) < .1) j('vie'); if (R(0, 1) < (f.kind === 'soldat' ? .3 : .13)) j('gren');
  /* il laisse l'arme qu'il tenait */
  if (t !== undefined && (riv || f.kind === 'soldat' || grand(f) || R(0, 1) < .3)) j('arme', {i: t, k: f.body.niv});
}

/* ---------- la tête des ennemis ---------- */
/* chercher un abri : derrière un obstacle proche, hors de vue de la cible, avec un endroit d'où tirer juste à côté */
const tc = V3(0, 0, 0), td = V3(0, 0, 0), voit = (x0, y0, z0, x1, y1, z1) => { tc.set(x0, y0, z0); td.set(x1 - x0, y1 - y0, z1 - z0); const l = td.length(); return l < .5 || W.rayon(tc, td.divideScalar(l), l) > l - .5; };
function abri(f, t, loin) {
  const L = [], pr = f.tir?.near || 10, add = (x, z) => { const a = Math.hypot(x - f.x, z - f.z), b = Math.hypot(x - t.x, z - t.z); if (a > 15 || b < 4.5 || b > 48) return; L.push([a + (loin ? -b * .9 : Math.abs(b - pr) * .55) + (f.role === 'flanc' ? 2.5 * Math.abs(Math.cos(Math.atan2(x - t.x, z - t.z) - Math.atan2(f.x - t.x, f.z - t.z))) * 2 : 0), x, z]); };
  for (const c of W.pres(f.x, f.z, 13)) { if (c.mou || c.arbre || (c.r && c.r < .32)) continue; const ux = c.x - t.x, uz = c.z - t.z, l = Math.hypot(ux, uz) || 1; if (!c.hx) { add(c.x + ux / l * (c.r + .6), c.z + uz / l * (c.r + .6)); continue; }
    if (Math.max(c.hx, c.hz) < 4) { const lx = (ux * c.c - uz * c.s) / l, lz = (ux * c.s + uz * c.c) / l, k = Math.min(c.hx / Math.max(.01, Math.abs(lx)), c.hz / Math.max(.01, Math.abs(lz))) + .62; add(c.x + ux / l * k, c.z + uz / l * k); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = sx * (c.hx + .35), b = sz * (c.hz + .35); if (Math.hypot(a, b) > 1.2) { const e = Math.max(.7, 1), qx = c.hx > c.hz ? a - sx * e : a, qz = c.hx > c.hz ? b + sz * .2 : b - sz * e; add(c.x + qx * c.c + qz * c.s, c.z - qx * c.s + qz * c.c); } } }
  L.sort((a, b) => a[0] - b[0]); let n = 0; const ty = H(t.x, t.z) + 1.55; for (const [, x, z] of L) { if (H(x, z) < .5 || !W.libre(x, z, .4) || foes.some(q => q !== f && q.live && q.cv && Math.hypot(q.cv.x - x, q.cv.z - z) < 1.4)) continue; if (++n > 4) break; const y = H(x, z); if (voit(t.x, ty, t.z, x, y + .85, z)) continue;
    if (voit(t.x, ty, t.z, x, y + 1.5, z)) return {x, z, px: x, pz: z, debout: 1}; const ax = t.x - x, az = t.z - z, l = Math.hypot(ax, az) || 1; for (const s of f.id > 4.5 ? [1, -1] : [-1, 1]) { const px = x - az / l * 1.35 * s, pz = z + ax / l * 1.35 * s; if (W.libre(px, pz, .38) && voit(t.x, ty, t.z, px, y + 1.45, pz)) return {x, z, px, pz}; } if (loin) return {x, z, px: x, pz: z}; }
  return null;
}
let budget = 0; /* une seule recherche d'abri par image, pour rester fluide */
/* que faire maintenant ? */
function reflechit(f, d, cb, moi) {
  const TI = f.tir, u = f.hp / f.max; f.planT = R(1.1, 2.1); if (f.plan === 'fuite') { f.planT = 3; return; }
  if (!TI) { if (u < .35 && !f.fui && Math.random() < .6) { f.fui = true; f.plan = 'fuite'; f.planT = 5; return; } f.plan = 'charge'; return; }
  const chef = f.kind === 'chef', court = TI.near < 8, veut = u < .42 && !f.fui && !grand(f) ? 'repli' : f.bal <= 0 ? 'abri' : f.vuA > 4 ? 'fouille' : f.kind === 'lourd' ? 'charge' : chef ? (f.n % 3 === 2 ? 'charge' : 'abri') : court || f.role === 'assaut' ? (d > TI.near + 2 ? 'charge' : 'pas') : f.role === 'flanc' && !f.aFlanc && d < 32 ? 'flanc' : 'abri';
  if (veut === 'flanc') { f.aFlanc = true; const a = Math.atan2(f.x - cb.x, f.z - cb.z) + (f.id > 4.5 ? 1 : -1) * R(1.1, 1.7), r = Math.min(d, TI.near + 1); let ok = false; for (const e of [r, r * .75, r * .5]) { const x = cb.x + Math.sin(a) * e, z = cb.z + Math.cos(a) * e; if (H(x, z) > .5 && W.libre(x, z, .5)) { f.bx = x; f.bz = z; ok = true; break; } } if (ok) { f.plan = 'flanc'; f.cv = null; f.planT = 5; return; } }
  if (veut === 'repli' || veut === 'abri' || veut === 'flanc') { if (budget > 0) { f.planT = .08; return; } budget++; const c = abri(f, cb, veut === 'repli'); if (veut === 'repli') f.fui = true; if (c) { f.cv = c; f.plan = veut === 'repli' ? 'repli' : 'abri'; f.sorti = false; f.planT = veut === 'repli' ? 7 : R(5, 9); return; } f.cv = null; f.plan = d > TI.near + 3 ? 'charge' : 'pas'; return; }
  f.cv = null; f.plan = veut;
}
/* aller quelque part : tout droit si c'est près, sinon par le chemin calculé ; un blocage fait changer d'avis */
const but = {x: 0, z: 0, d: 0}; function vers(f, x, z, v, dt, moi, cb) { let dx = x - f.x, dz = z - f.z; const l = Math.hypot(dx, dz) || 1; but.d = l; if (moi && l > 5 && Math.hypot(x - cb.x, z - cb.z) < 6 && suis(f)) { dx = pas_.x; dz = pas_.z; } else { dx /= l; dz /= l; } const k = Math.min(1, l / .5) * v; but.x = dx * k; but.z = dz * k; if (l > .8 && f.sp < v * .22) { if ((f.colle += dt) > .9) { f.colle = 0; f.planT = 0; f.cv = null; f.plan = 'pas'; f.role = f.role === 'flanc' ? 'appui' : f.role; } } else f.colle = Math.max(0, f.colle - dt); return but; }

/* ---------- une image ---------- */
export function update(dt, T, p, f0, play, safe, game) {
  if (play) voie(dt, p); budget = 0;
  P = p; G = game; face = f0; C.face = null; for (const k of ['burst', 'hurt', 'inv', 'dash']) C[k] = Math.max(0, C[k] - dt * (k === 'burst' ? 1.9 : k === 'hurt' ? 1.4 : 1)); C.lift = Math.max(0, (C.lift || 0) - dt * 2.2); C.sort = Math.max(0, (C.sort || 0) - dt * 3.2); C.para = Math.max(0, (C.para || 0) - dt); for (let i = 0; i < 3; i++) C.cd[i] = Math.max(0, C.cd[i] - dt); C.shake = Math.max(0, C.shake - dt * 2.2);
  const arm = tenue(), arm0 = FEUX[arm.i]; C.cad -= dt; C.feuT += dt; C.calme += dt; if (C.feuT > .3) { C.raf = 0; C.derive = T % 6.283; } C.sp = Math.max(0, C.sp - dt * 2.6); C.rec = Math.max(0, C.rec - dt * 9 * Math.max(.5, C.rec)); C.noteT = Math.max(0, (C.noteT || 0) - dt); const libre = play && !C.down && C.dash <= 0; { const w = libre && C.veut && !(C.poseT > 0) && C.rech <= 0 ? 1 : 0; C.visee += (w - C.visee) * Math.min(1, dt * 14); if (Math.abs(w - C.visee) < .01) C.visee = w; }
  if (C.rech > 0) { C.rech -= dt; if (C.rech <= 0) { const q = Math.min(cap(arm.i, arm.k) - arm.m, C.res[arm.i]); arm.m += q; C.res[arm.i] -= q; C.rech = 0; } }
  if (C.poseT > 0) { if (!libre || C.neuf) { C.poseT = 0; } else if ((C.poseT -= dt) <= 0) { C.poseT = 0; C.plq--; C.bouc = Math.min(1, (Math.floor(C.bouc * PLAQUES + .02) + 1) / PLAQUES); C.stat.plaque++; S.pose(); if (C.poseV && C.plq && C.bouc < .995) { C.poseT = POSE * (C.at.main ? .65 : 1); S.garde(); } } }
  if (libre && !(C.poseT > 0) && !C.atk) { if (C.gach && C.cad <= 0 && C.rech <= 0 && (arm0.auto || C.neuf)) { C.neuf = false; tirer(); } else if (tenue() === arm && arm.m <= 0 && C.res[arm.i] > 0 && C.rech <= 0 && C.cad <= -.1) recharge(); }
  if (play) { C.souffle = Math.min(1, C.souffle + dt * (C.at.vent ? .26 : .12)); if (C.soin > 0) { C.soin -= dt; C.vie = Math.min(1, C.vie + dt * .11); } C.vie = Math.min(1, C.vie + dt * (C.hunt < .08 && C.calme > 6 && !MODE.foule ? .03 : 0)); }
  for (let i = obus.length - 1; i >= 0; i--) { const q = obus[i]; q.t -= dt; if (!q.s && q.t < .7) { q.s = 1; S.siffle(); } if (q.t <= 0) { obus.splice(i, 1); G.boum?.(q.x, H(q.x, q.z), q.z, 5.4, 5.5, 'moi'); } }
  // coup de crosse
  if (C.atk) { const A = C.atk, c = A.c; A.t += dt; const u = A.t / A.d; if (!A.done && u >= c.at) { A.done = true; let b = null, m = 9; for (const f of foes) if (f.live && !f.dying) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz) - KIND[f.kind].k * .45, a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - f0), Math.cos(Math.atan2(dx, dz) - f0))); if (d < c.r && (a < c.arc || d < .5) && d < m) { m = d; b = f; } } if (b) hit(b, c.dmg, 7, .6); } if (u >= 1) C.atk = null; }
  // ennemis
  trait.count = 0; let hunt = 0, busy = 0; for (const f of foes) if (f.live && f.cb === p && (f.st === 'arme' || f.st === 'frappe')) busy++; const maxi = MODE.foule ? 4 : 3;
  for (const f of foes) {
    if (!f.live) continue; const K = KIND[f.kind], ph = f.id * 7, TI = f.tir; f.hit *= Math.exp(-dt * 9); f.seen -= dt; f.t += dt; f.alerte -= dt; f.flash = Math.max(0, f.flash - dt); f.vuA += dt; const cb = quiVise(f, dt, p), moi = cb === p, dx = cb.x - f.x, dz = cb.z - f.z, d = Math.hypot(dx, dz) || 1, dj = moi ? d : Math.hypot(p.x - f.x, p.z - f.z), boss = f.kind === 'chef', cH = moi ? C.bas * .6 : KIND[cb.kind].h * .55; let vRaise = 0, vStrike = 0, tx = 0, tz = 0, bas = 0;
    if (f.aveugle > 0) { f.aveugle -= dt; f.vue = false; f.vueT = .3; f.alerte = 0; f.hostile = false; if (f.st === 'arme') f.st = 'marche'; if (f.aveugle <= 0) f.cbT = 0; }
    if (f.dying) { f.dying += dt; f.vx *= Math.exp(-dt * 5); f.vz *= Math.exp(-dt * 5); if (f.dying >= 3.6) { gone(f); for (const b of f.bar) b.visible = false; continue; } }
    else {
      f.cd -= dt; f.stun -= dt; f.planT -= dt; const eveil = f.alerte > 0 || f.tuto;
      /* les yeux : un champ de vision, une distance, un temps de réaction ; accroupi ou dans la fumée, on passe inaperçu */
      if (f.hostile && (f.vueT -= dt) < 0) { f.vueT = dj < 45 ? .16 : .32; const max = eveil ? 58 : (moi && C.bas < 1.5 ? 17 : TI?.fil ? 46 : 30); let v = false; if (d < max) { const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - f.ry), Math.cos(Math.atan2(dx, dz) - f.ry))); if (eveil || a < 1.15 || d < (moi && C.bas < 1.5 ? 2.2 : 5)) { const y = H(f.x, f.z); v = voit(f.x, y + (f.basV > .5 ? 1.05 : 1.55), f.z, cb.x, cb.y + (moi ? C.bas * .8 : 1.45), cb.z) && !G.fumee?.(f, cb); } }
        f.vue = v; if (v) { f.vuA = 0; f.sait ||= {x: 0, z: 0}; f.sait.x = cb.x; f.sait.z = cb.z; if (f.flair < 1) { f.flair += .16 / (.22 + d / 38) * (MODE.foule ? 1.3 : .9); if (f.flair >= 1) alerte(f, cb); } else f.alerte = Math.max(f.alerte, 9); } else f.flair = eveil ? 1 : Math.max(0, f.flair - .06); }
      f.expo = f.vue ? Math.min(3, f.expo + dt) : Math.max(0, f.expo - dt * .8); if (moi && eveil && f.hostile && d < 40) hunt = Math.max(hunt, boss ? 1 : 1 - d / 40);
      const rage = boss && f.hp < f.max * .5 ? 1.35 : 1, v = K.v * rage; if (f.rech > 0) { f.rech -= dt; if (f.rech <= 0) f.bal = TI.ch; }
      if (f.stun > 0) f.st = f.st === 'frappe' ? 'marche' : f.st;
      else if (f.st === 'arme' && f.tirM) { /* il épaule : c'est le moment de bouger ; seul le tireur d'élite laisse voir son point rouge */
        const w = TI.vise * MODE.wind / rage; f.vise ||= V3(cb.x, cb.y + 1, cb.z); if (f.vue) f.vise.lerp(vb.set(cb.x, cb.y + cH, cb.z), Math.min(1, dt * (TI.fil ? 3.2 : 7))); if (TI.fil) { const m = bouche(f, V3(0, 0, 0)), L = m.distanceTo(f.vise), q = vc.copy(f.vise).sub(m).divideScalar(L).clone(); segment(m, V3(0, 0, 0).copy(m).addScaledVector(q, Math.min(W.rayon(m, q, L), L)), .008 + .006 * f.t / w, 3 + 3 * f.t / w, .15, .1); } if (f.t > w) { f.st = 'frappe'; f.t = 0; f.nb = 0; } }
      else if (f.st === 'frappe' && f.tirM) { if (f.vue) f.vise.lerp(vb.set(cb.x, cb.y + cH, cb.z), Math.min(1, dt * (MODE.foule ? 5 : 3))); while (f.nb < TI.n && f.t > f.nb * TI.dt) { const m = bouche(f, V3(0, 0, 0)); for (let k = 0; k < (TI.pl || 1); k++) balle(f, m, TI, moi); f.nb++; f.rec = 1; if (dj < 90) S.tirE(TI, dj, pano(f), f.body.tir); } if (f.t > TI.n * TI.dt + .15) { f.st = 'marche'; f.t = 0; f.bal--; f.n++; f.sorti = false; f.cd = R(.8, 1.9) * MODE.wind / rage; if (f.bal <= 0) { f.rech = 2.1; f.planT = Math.min(f.planT, .1); } } }
      else if (f.st === 'arme') { const w = K.wind * MODE.wind / rage; if (f.t > w) { f.st = 'frappe'; f.t = 0; f.touch = false; f.vx = dx / d * K.rush; f.vz = dz / d * K.rush; S.lunge(K.k); } }
      else if (f.st === 'frappe') { if (!f.touch && d < K.touch && f.t > .1 && (!moi || Math.max(C.air, C.haut || 0) < 1.3)) { f.touch = true; const r = moi ? hurt(K.dmg, f.x, f.z) : blesse(cb, K.dmg * 9, f); if (r !== 'rate') { f.vx = -dx / d * 6; f.vz = -dz / d * 6; } } if (f.t > .42) { f.st = 'marche'; f.cd = R(1.1, 2.2) * MODE.wind / rage; f.t = 0; } tx = f.vx; tz = f.vz; }
      else if (play && f.hostile && eveil && f.sait) {
        if (f.planT <= 0) reflechit(f, d, cb, moi); const s = Math.sin(ph + T * .5) > 0 ? 1 : -1; let m = null;
        /* une grenade roule à ses pieds : il s'écarte */
        const g = G.danger?.(f.x, f.z); if (g) { const l = Math.hypot(f.x - g.x, f.z - g.z) || 1; tx = (f.x - g.x) / l * v * 1.5; tz = (f.z - g.z) / l * v * 1.5; f.cv = null; f.planT = Math.max(f.planT, .4); }
        else if (f.plan === 'fuite') { tx = -dx / d * v * 1.35; tz = -dz / d * v * 1.35; if (d > 55 && !f.vue) { gone(f); for (const b of f.bar) b.visible = false; continue; } if (f.planT < .1) { f.plan = 'charge'; } }
        else if ((f.plan === 'abri' || f.plan === 'repli') && f.cv) { const q = f.cv, X = f.sorti ? q.px : q.x, Z = f.sorti ? q.pz : q.z; m = vers(f, X, Z, v * (f.sorti ? .7 : 1.25), dt, false, cb); tx = m.x; tz = m.z; const la = m.d < .55; if (la && !f.sorti) { bas = 1; if (f.plan === 'repli') { if (!f.soigne && f.t > 2.4) { f.soigne = true; f.hp = Math.min(f.max, f.hp + f.max * .3); } } if (f.cd < 0 && f.rech <= 0 && (!moi || busy < maxi)) { f.sorti = true; f.sT = 0; } if (f.vue && !q.debout && f.basV > .7 && (f.nu = (f.nu || 0) + dt) > .5) { f.nu = 0; f.planT = 0; } } if (f.sorti && (f.sT += dt) > 2.6 && !f.vue) { f.sorti = false; f.cd = R(.3, 1); f.planT = Math.min(f.planT, 1); } if (q.debout && f.sorti) bas = 0; }
        else if (f.plan === 'flanc') { m = vers(f, f.bx, f.bz, v * 1.3, dt, false, cb); tx = m.x; tz = m.z; if (m.d < 1.4) { f.planT = 0; f.role = 'appui'; } }
        else if (f.plan === 'fouille') { m = vers(f, f.sait.x, f.sait.z, v * .62, dt, moi, cb); tx = m.x; tz = m.z; if (m.d < 2.2) { f.sait.x = f.x + R(-9, 9); f.sait.z = f.z + R(-9, 9); f.alerte -= 1.6; } }
        else { const bn = TI ? f.vue ? TI.near * (f.kind === 'lourd' ? .8 : 1) : 2.5 : K.near, w = Math.max(-v, Math.min(v, (d - bn) * 1.1)), lat = TI ? 2 : 1.5; if (d > bn + 1.6 && (f.plan === 'charge' || !f.vue)) { m = vers(f, f.vue ? cb.x : f.sait.x, f.vue ? cb.z : f.sait.z, v * (TI ? 1.1 : 1.15), dt, moi, cb); const zig = !TI && d > 7 ? Math.sin(T * 3 + ph) * .7 : 0; tx = m.x - dz / d * zig * v; tz = m.z + dx / d * zig * v; } else { tx = dx / d * w - dz / d * lat * s; tz = dz / d * w + dx / d * lat * s; } }
        /* une grenade pour déloger celui qui se cache */
        if (f.gr > 0 && !f.vue && f.vuA > 2.6 && f.vuA < 9 && grenT <= 0 && moi && !C.auto && Math.hypot(f.sait.x - f.x, f.sait.z - f.z) > 8 && Math.hypot(f.sait.x - f.x, f.sait.z - f.z) < 26) { f.gr--; grenT = MODE.foule ? 9 : 16; G.jetE?.(f); f.rec = 1; f.cd = 1; }
        /* tirer : à vue, ou un tir de couverture sur le dernier endroit connu */
        const mel = d < K.near + (TI ? .4 : .9) && Math.abs(cb.y - f.y) < 1.6, couvre = TI && !f.vue && f.vuA > .4 && f.vuA < 2.4 && f.role === 'appui' && !TI.pl && !TI.fil && f.sorti; if (f.cd < 0 && f.rech <= 0 && (!moi || busy < (boss ? 9 : maxi)) && (mel || TI && (f.vue || couvre) && d < (TI.pl ? 15 : 56) && f.plan !== 'repli' && (!f.cv || f.sorti || d < 7))) { f.st = 'arme'; f.t = 0; f.tirM = TI && !mel; f.vise = couvre ? V3(f.sait.x, H(f.sait.x, f.sait.z) + 1.1, f.sait.z) : null; if (moi) busy++; f.alt = Math.random() < .5; if (boss && f.n % 4 === 2 && !f.appel) { f.appel = 1; if (alive('chef') < 5) for (let i = 0; i < (rage > 1 ? 2 : 1); i++) { const a = Math.atan2(-dx, -dz) + R(-.8, .8), q = spawn(rage > 1 && i ? 'soldat' : 'pillard', f.x + Math.sin(a) * 9, f.z + Math.cos(a) * 9, 'chef'); if (q) { q.alerte = 20; q.sait = {x: cb.x, z: cb.z}; q.camp = f.camp; } } } if (f.n % 4 !== 2) f.appel = 0; } }
      else if (f.mene) { const m = f.mene(f, dt); tx = m.x * K.v * 1.2; tz = m.z * K.v * 1.2; }
      else { /* tranquille : il fait sa ronde, s'arrête, regarde autour de lui */
        if ((f.rond -= dt) < 0) { f.rond = R(3, 8); const h = f.home || [f.x, f.z], r = f.home ? 6 : 13; f.bx = h[0] + R(-r, r); f.bz = h[1] + R(-r, r); f.pauseR = R(0, 1) < .4; f.role = ''; f.cv = null; f.aFlanc = false; f.sait = null; f.regard = f.ry + R(-1.6, 1.6); } if (!f.pauseR && H(f.bx, f.bz) > .5) { const l = Math.hypot(f.bx - f.x, f.bz - f.z); if (l > .8) { tx = (f.bx - f.x) / l * 1.25; tz = (f.bz - f.z) / l * 1.25; if (f.sp < .25) f.colle += dt; else f.colle = 0; if (f.colle > 1) { f.colle = 0; f.pauseR = true; } } } }
      if (!boss && !f.zone && dj > 95) { gone(f); for (const b of f.bar) b.visible = false; continue; }
      if (f.st === 'arme' || f.st === 'frappe' && f.tirM) { const k = f.cv ? 0 : TI && f.tirM ? .4 : .1; tx = (tx || f.vx) * k; tz = (tz || f.vz) * k; if (f.cv && f.sorti) { const m = vers(f, f.cv.px, f.cv.pz, 1.6, 0, false, cb); if (m.d > .4) { tx = m.x; tz = m.z; } } } if (!play) { tx = tz = 0; }
      const q = Math.min(1, dt * (f.st === 'frappe' && !f.tirM ? 1.2 : 6)); if (f.stun > 0) { f.vx *= Math.exp(-dt * 5); f.vz *= Math.exp(-dt * 5); } else { f.vx += (tx - f.vx) * q; f.vz += (tz - f.vz) * q; } if (H(f.x + f.vx * dt, f.z + f.vz * dt) > .1) W.avance(f, f.vx * dt, f.vz * dt, K.k * .4);
      for (const o of foes) if (o !== f && o.live && !o.dying) { const ax = f.x - o.x, az = f.z - o.z; if (Math.abs(ax) > 1.6 || Math.abs(az) > 1.6) continue; const l = Math.hypot(ax, az); if (l < 1.3 && l > .01) { f.x += ax / l * dt * 2; f.z += az / l * dt * 2; } }
      const far = Math.hypot(f.vx, f.vz), regarde = f.hostile && eveil && (f.vue || f.st !== 'marche' || f.vuA < 3 && d < 30 && f.plan !== 'fuite'), a = regarde && !(f.plan === 'flanc' && !f.vue) && f.plan !== 'fuite' ? f.vue || f.st !== 'marche' || !f.sait ? Math.atan2(dx, dz) : Math.atan2(f.sait.x - f.x, f.sait.z - f.z) : far > .5 ? Math.atan2(f.vx, f.vz) : f.regard ?? f.ry; f.ry += Math.atan2(Math.sin(a - f.ry), Math.cos(a - f.ry)) * Math.min(1, dt * (eveil ? 8 : 3));
      f.arm = TI && (eveil && f.hostile || f.st !== 'marche') ? 1 : 0; if (f.st === 'arme' && !f.tirM) vRaise = Math.min(1, f.t / (K.wind * MODE.wind) * 1.25); if (f.st === 'frappe' && !f.tirM) vStrike = Math.max(.001, 1 - f.t / .42);
    }
    const sp = Math.hypot(f.x - f.px, f.z - f.pz) / Math.max(dt, .001); f.px = f.x; f.pz = f.z; f.sp += (Math.min(sp, 9) - f.sp) * Math.min(1, dt * 10); f.basV += (bas - f.basV) * Math.min(1, dt * 7);
    f.y = H(f.x, f.z); const vu = dj < 170; if (f.g.visible !== vu) f.g.visible = vu; f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry; f.rec = Math.max(0, f.rec - dt * 9); const mv = Math.atan2(f.vx, f.vz) - f.ry;
    /* loin du joueur, on anime une image sur deux ou trois : invisible à cette distance, et bien plus léger */
    f.dtA = (f.dtA || 0) + dt; f.imA = (f.imA || 0) + 1; if (vu && f.imA >= (dj < 45 ? 1 : dj < 90 ? 2 : 4)) { f.body.update(f.dtA, T, {speed: f.sp, raise: vRaise, strike: vStrike, stun: f.stun > .15 && !f.dying ? Math.min(1, f.stun * 2) : 0, k: f.dying ? 1 - sm(2.8, 3.6, f.dying) : 1, hit: f.hit, dying: Math.min(1, f.dying * .8), alt: f.alt, tir: f.arm || 0, rec: f.rec, bas: f.basV > .5 ? 1 : 0, rech: f.rech > 0 ? 1 - f.rech / 2.1 : 0, move: Math.atan2(Math.sin(mv), Math.cos(mv)), pit: Math.atan2(f.y + 1.4 - (f.vise && f.st !== 'marche' ? f.vise.y : cb.y + 1.1), d)}); f.dtA = f.imA = 0; }
    if (f.flash > 0 && !f.dying) { const m = bouche(f, V3(0, 0, 0)); segment(m, V3(m.x + dx / d * .26, m.y, m.z + dz / d * .26), .1, 9, 5, 1.8); }
    const sh = f.seen > 0 && !boss && !f.dying && !f.tuto; for (let i = 0; i < 2; i++) { const b = f.bar[i]; b.visible = sh; if (sh) { const w = .8; b.position.set(f.x, f.y + K.h + .26, f.z); const v = Math.max(.02, f.pl > 0 ? f.pl / f.plM : f.hp / f.max); if (i) b.material.color.setHex(f.pl > 0 ? 0x4fb0ff : 0xff5a48); b.center.set(.5 / (i ? v : 1), .5); b.scale.set(w * (i ? v : 1), .055, 1); } }
  }
  grenT -= dt;
  C.hunt += (hunt - C.hunt) * Math.min(1, dt * 2); S.tension(play ? C.hunt : 0);
  // balles ennemies : on peut les esquiver
  for (let i = balles.length - 1; i >= 0; i--) { const b = balles[i], L = Math.min(b.v * dt, b.max - b.t), a = b.p.clone(); b.t += L; b.p.addScaledVector(b.d, L); const ex = p.x - a.x, ez = p.z - a.z, u = Math.max(0, Math.min(L, ex * b.d.x + ez * b.d.z)), y = a.y + b.d.y * u; let fin = b.t >= b.max - .01;
    if (play && Math.hypot(a.x + b.d.x * u - p.x, a.z + b.d.z * u - p.z) < .42 && y > p.y && y < p.y + C.bas) { const r = hurt(b.dmg, b.ox, b.oz, true); if (r !== 'rate') fin = true; } else if (MELEE && touchent(b, a, L)) fin = true; else if (!b.sif && b.t > 6 && Math.hypot(b.p.x - p.x, b.p.z - p.z) < 2.2) { b.sif = true; S.siffle(); }
    if (fin) { if (b.t >= b.max - .01) { W.burst(b.p, 1); if (b.sur?.casse && b.t < 59) G.casse?.(b.sur, .5, b.de); } balles.splice(i, 1); } else segment(a.copy(b.p).addScaledVector(b.d, -Math.min(1.5, b.t)), b.p, .035, 7, 1.5, .5); }
  for (let i = traces.length - 1; i >= 0; i--) { const q = traces[i]; q.t += dt * 210; if (q.t > q.l + 5) { traces.splice(i, 1); continue; } const k = V3(0, 0, 0).copy(q.b).sub(q.a).divideScalar(q.l || 1); segment(q.a.clone().addScaledVector(k, Math.max(0, q.t - 5)), q.a.clone().addScaledVector(k, Math.min(q.l, q.t)), .026, 6, 4.2, 1.6); }
  trait.instanceMatrix.needsUpdate = trait.instanceColor.needsUpdate = true; flashT -= dt; flash.scale.setScalar(flashT > 0 ? R(.5, .85) : .001); feuL.position.copy(flash.position); feuL.intensity = flashT > 0 ? 26 : 0; for (const n of C.nums) n.t += dt; if (C.nums.length && C.nums[0].t >= .8) C.nums = C.nums.filter(n => n.t < .8);
  for (const w of wave) if (w.visible) { w.t += dt * 2.1; w.scale.setScalar(.3 + w.R * (1 - (1 - Math.min(1, w.t)) ** 3)); w.material.uniforms.uA.value = 1 - w.t; if (w.t >= 1) w.visible = false; }
}
let grenT = 0;
/* ce que montre le corps du marcheur */
export function look() { const A = C.atk, s = tenue(), F = FEUX[s.i]; return {gun: !C.auto, arme: modele(s), visee: C.montre || 0, rec: C.rec, rech: C.poseT > 0 ? 1 - C.poseT / POSE : C.rech > 0 ? 1 - C.rech / (C.rechM || 1) : C.sort > 0 ? C.sort * .5 : 0, lunette: F.lunette && C.visee > .7, combat: false, down: C.down, lift: Math.max(C.burst, C.lift || 0), air: C.air, dash: C.dash > 0 ? Math.sin(Math.min(1, C.dash / .32) * Math.PI) : 0, hit: Math.max(0, C.hurt - .55) * 2.2, plaques: Math.ceil(C.bouc * PLAQUES - .02), atk: A ? {clip: A.c.clip, u: Math.min(1, A.t / A.d), w: Math.min(1, A.t / .07) * Math.min(1, Math.max(0, (A.d - A.t) / .09 + .25))} : null}; }
export function reset() { clear(); grenT = 6; Object.assign(C, {vie: 1, souffle: 1, burst: 0, hurt: 0, hunt: 0, inv: 0, poseT: 0, poseV: false, plq: 2, leth: {k: 'frag', n: 1}, tact: {k: 'fumi', n: 1}, elim: null, casse: null, auto: null, para: 0, dash: 0, atk: null, cd: [0, 0, 0], dons: 0, soin: 0, stop: 0, shake: 0, kills: 0, boss: null, bossDone: false, down: 0, air: 0, arme: 0, sacs: [{i: 0, k: 0, m: 30}, null], pv: 1, chargeur: 1, vit: 1, at: {}, lock: false, bouc: 1, calme: 9, res: [120, 0, 0, 0, 0], cad: 0, rech: 0, visee: 0, veut: false, gach: false, neuf: false, sp: 0, rec: 0, recul: 0, reculH: 0, raf: 0, feuT: 9, nums: [], marque: null, coup: null, noteT: 0, stat: {hit: 0, plaque: 0, dodge: 0, burst: 0, jump: 0, tir: 0, rech: 0, glisse: 0, saut2: 0}}); }
