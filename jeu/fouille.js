/* Dernier Départ V27 : fouiller. Aucun coffre dans la rue : on cherche dans ce que la ville a laissé, voitures, casiers, frigos, pharmacies, sacs et corps. Cela prend du temps, et pendant ce temps on ne voit rien venir. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import * as B from './butin.js';
import * as PH from './physique.js';
import {coffreF, piece, fondu, rbt} from './perso.js';
const {scene, H, SPOTS: LIEU, GROVE, LIEUX, LX, LZ} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), H2 = Math.PI / 2;
export const E = [], F = {en: null}; /* tous les endroits à fouiller, et celui qu'on fouille */

/* ---------- le mobilier abandonné. L'avant est vers +z, le dos contre un mur. p : ce qui s'ouvre, [charnière, mouvement] ---------- */
const N = [.025, .026, .027], ACIER = [.33, .35, .34], cyl = (r, h, n = 18) => new THREE.CylinderGeometry(r, r, h, n);
const MEUBLE = {
  casier: {n: 'Casier', l: 1.14, h: 1.84, d: .48, fait() { const V = [.2, .245, .225], V2 = [.235, .285, .26], fixe = [piece(rbt(1.14, 1.84, .02, .004), V, 0, .92, -.23), piece(rbt(1.14, .03, .48, .006), V2, 0, 1.825, 0), piece(rbt(1.14, .1, .46, .006), N, 0, .05, 0)]; for (const x of [-.56, -.19, .19, .56]) fixe.push(piece(rbt(.022, 1.76, .46, .004), V, x, .93, 0)); fixe.push(piece(rbt(.36, .015, .42, .003), V, 0, 1.5, 0), piece(rbt(.012, .5, .3, .003), [.12, .1, .07], .1, 1.2, -.02));
    const porte = (x, y) => [piece(rbt(.355, 1.7, .022, .006), V2, x, .94, y), ...[0, 1, 2, 3].map(i => piece(rbt(.2, .012, .006, .002), N, x, 1.55 + i * .045, y + .011)), ...[0, 1, 2].map(i => piece(rbt(.2, .012, .006, .002), N, x, .28 + i * .045, y + .011)), piece(rbt(.03, .12, .025, .006), ACIER, x + .13, 1, y + .016), piece(rbt(.09, .04, .004, .002), [.55, .53, .46], x, 1.42, y + .012)]; fixe.push(...porte(-.375, .235), ...porte(.375, .235)); return {fixe, porte: porte(.18, 0), en: [-.18, 0, .235], tourne: [0, -1.9, 0]}; }},
  pharmacie: {n: 'Armoire à pharmacie', l: .82, h: 1.72, d: .36, fait() { const B0 = [.6, .6, .56], B2 = [.68, .68, .64], v = [.05, .3, .12], fixe = [piece(rbt(.82, 1.72, .02, .004), B0, 0, .86, -.17), piece(rbt(.82, .04, .36, .008), B2, 0, 1.7, 0), piece(rbt(.82, .08, .34, .006), N, 0, .04, 0), piece(rbt(.025, 1.62, .34, .004), B0, -.4, .88, 0), piece(rbt(.025, 1.62, .34, .004), B0, .4, .88, 0)]; for (let i = 0; i < 4; i++) { const y = .34 + i * .34; fixe.push(piece(rbt(.77, .016, .3, .004), B0, 0, y, 0)); for (let k = 0; k < 4; k++) if ((i * 7 + k * 3) % 5) fixe.push(piece(rbt(.09 + .03 * (k % 2), .07 + .04 * ((i + k) % 3), .07, .008), [[.55, .54, .5], [.35, .45, .5], [.5, .32, .2], [.3, .42, .3]][(i + k) % 4], -.27 + k * .17, y + .06, .02, 0, (i * k) % 3 * .2)); }
    const p = (x, y, s) => [piece(rbt(.4, 1.6, .022, .006), B2, x, .88, y), piece(rbt(.3, .62, .006, .004), [.07, .09, .095], x, 1.28, y + .012), piece(rbt(.02, .14, .025, .006), ACIER, x + s * .16, .92, y + .018)]; fixe.push(...p(-.203, .175, 1), piece(rbt(.16, .05, .006, .002), v, -.203, .55, .19), piece(rbt(.05, .16, .006, .002), v, -.203, .55, .19)); return {fixe, porte: p(-.2, 0, -1), en: [.403, 0, .175], tourne: [0, 2, 0]}; }},
  frigo: {n: 'Frigo', l: .68, h: 1.7, d: .66, fait() { const B0 = [.56, .54, .47], B2 = [.62, .6, .52], fixe = [piece(rbt(.68, 1.66, .06, .02), B0, 0, .85, -.3), piece(rbt(.06, 1.66, .6, .02), B0, -.31, .85, 0), piece(rbt(.06, 1.66, .6, .02), B0, .31, .85, 0), piece(rbt(.68, .06, .6, .02), B0, 0, 1.66, 0), piece(rbt(.68, .12, .56, .01), N, 0, .06, 0), piece(rbt(.6, .04, .56, .01), B0, 0, 1.22, 0), piece(rbt(.67, .42, .06, .025, 3), B2, 0, 1.45, .3), piece(rbt(.025, .2, .035, .01), ACIER, .27, 1.4, .345)]; for (const y of [.45, .8]) fixe.push(piece(rbt(.58, .012, .5, .003), [.2, .22, .22], 0, y, -.02)); fixe.push(piece(cyl(.05, .15), [.2, .12, .06], -.14, .53, 0), piece(rbt(.16, .09, .12, .02), [.24, .2, .12], .1, .5, -.05), piece(cyl(.045, .1), [.3, .07, .05], .05, .86, .02));
    return {fixe, porte: [piece(rbt(.67, 1.08, .06, .025, 3), B2, .335, .68, 0), piece(rbt(.025, .3, .035, .01), ACIER, .605, 1.02, .045), piece(rbt(.55, .9, .03, .02), [.4, .39, .34], .335, .68, -.04)], en: [-.335, 0, .3], tourne: [0, -2.05, 0]}; }},
  etabli: {n: 'Caisse à outils', l: .76, h: .98, d: .46, fait() { const r = [.3, .055, .035], r2 = [.36, .07, .045], fixe = [piece(rbt(.76, .82, .02, .006), r, 0, .53, -.22), piece(rbt(.03, .82, .44, .006), r, -.365, .53, 0), piece(rbt(.03, .82, .44, .006), r, .365, .53, 0), piece(rbt(.78, .03, .48, .01), N, 0, .95, 0), piece(rbt(.76, .04, .44, .006), N, 0, .13, 0), piece(rbt(.2, .05, .1, .015), [.1, .11, .12], -.2, .985, .05, 0, .5), piece(cyl(.012, .26, 10), ACIER, .15, .98, 0, 0, .7, H2)]; for (const x of [-.31, .31]) for (const z of [-.16, .16]) fixe.push(piece(cyl(.055, .035), N, x, .055, z, 0, 0, H2)); const t = (y, h, z) => [piece(rbt(.69, h, .022, .008), r2, 0, y, z), piece(rbt(.5, .016, .03, .006), ACIER, 0, y + h / 2 - .02, z + .018)]; for (const [y, h] of [[.28, .24], [.5, .16], [.67, .13]]) fixe.push(...t(y, h, .22));
    return {fixe, porte: [...t(0, .13, 0), piece(rbt(.66, .09, .36, .006), [.05, .05, .052], 0, -.01, -.19), piece(cyl(.014, .3, 10), ACIER, .02, .045, -.12, 0, .4, H2), piece(rbt(.06, .03, .2, .01), [.35, .2, .04], -.2, .045, -.14, 0, .2)], en: [0, .83, .22], glisse: [0, 0, .27]}; }},
  valise: {n: 'Valise', l: .66, h: .2, d: .46, sol: 1, fait() { const c = [.14, .1, .07], c2 = [.17, .125, .085]; return {fixe: [piece(rbt(.66, .11, .46, .03, 3), c, 0, .06, 0), piece(rbt(.6, .02, .4, .008), [.24, .22, .19], 0, .11, 0), piece(rbt(.22, .05, .3, .02), [.12, .15, .2], -.14, .125, 0), piece(rbt(.2, .05, .26, .02), [.3, .28, .24], .13, .125, .02)], porte: [piece(rbt(.66, .09, .46, .03, 3), c2, 0, .045, .23), piece(rbt(.03, .094, .464, .006), N, -.2, .046, .23), piece(rbt(.03, .094, .464, .006), N, .2, .046, .23), piece(rbt(.16, .025, .03, .01), N, 0, .02, .475)], en: [0, .115, -.23], tourne: [-1.95, 0, 0]}; }},
  sac: {n: 'Sac abandonné', l: .46, h: .4, d: .4, sol: 1, fait() { const K0 = [[.075, .08, .05], [.04, .05, .06], [.045, .047, .052]][MEUBLE.sac.i = ((MEUBLE.sac.i ?? -1) + 1) % 3], D = K0.map(q => q * .6); return {fixe: [piece(rbt(.34, .46, .2, .085, 5), K0, 0, .25, 0, -.16), piece(rbt(.26, .2, .09, .04, 4), K0.map(q => q * .82), 0, .18, .125, -.16), piece(rbt(.2, .1, .05, .024, 3), D, 0, .37, .085, -.16), piece(rbt(.085, .2, .13, .035, 3), D, -.185, .17, .01, -.16, 0, .1), piece(rbt(.085, .2, .13, .035, 3), D, .185, .17, .01, -.16, 0, -.1), piece(rbt(.022, .34, .012, .005), N, -.085, .27, .125, -.16), piece(rbt(.022, .34, .012, .005), N, .085, .27, .125, -.16), ...[-.1, .1].map(x => piece(new THREE.TorusGeometry(.15, .02, 8, 20, 2.9), N, x, .24, -.1, 0, H2, 0)), piece(new THREE.TorusGeometry(.035, .009, 6, 14), N, 0, .5, -.085)], porte: [piece(rbt(.32, .085, .23, .04, 4), D, 0, 0, .1), piece(cyl(.055, .36), [.1, .105, .095], 0, .085, .09, 0, 0, H2), piece(rbt(.022, .14, .13, .005), N, -.1, .085, .09), piece(rbt(.022, .14, .13, .005), N, .1, .085, .09)], en: [0, .485, -.135], tourne: [-1.5, 0, 0]}; }},
  caisse: {n: 'Caisse militaire', l: 1, h: .7, d: .65, sol: 1}
};
/* ce que chaque quartier a laissé derrière lui */
const PLAN = {port: ['casier', 'casier', 'etabli', 'valise', 'sac'], centrale: ['casier', 'casier', 'etabli', 'pharmacie'], epaves: ['etabli', 'etabli', 'sac', 'casier'], obs: ['casier', 'pharmacie', 'sac', 'valise'], villas: ['frigo', 'frigo', 'pharmacie', 'valise', 'valise'], marche: ['frigo', 'pharmacie', 'sac', 'frigo'], luna: ['frigo', 'sac', 'valise', 'casier'], cercle: ['caisse', 'casier', 'sac'], colosses: ['caisse', 'caisse', 'caisse', 'sac'], diner: ['frigo', 'frigo', 'pharmacie', 'valise'], avenue: ['pharmacie', 'valise', 'sac', 'valise', 'frigo', 'sac'], evac: ['valise', 'valise', 'sac', 'caisse']};
const ZONES = [...LIEUX.map(l => ({id: l.id, x: l.x, z: l.z, r: l.id === 'obs' ? 15 : l.r || 26})), {id: 'cercle', x: LIEU[2].x, z: LIEU[2].z, r: 14}, {id: 'colosses', x: GROVE.x, z: GROVE.z, r: 15}, {id: 'diner', x: LIEU[1].x, z: LIEU[1].z, r: 17}, {id: 'avenue', x: 0, z: 0, r: 52}, {id: 'evac', x: LX, z: LZ + 30, r: 24}];
/* un hasard toujours pareil : le mobilier ne change pas de place d'une partie à l'autre, seul son contenu change */
let g0 = 7; const A = (a, b) => { g0 = g0 * 16807 % 2147483647; return a + g0 / 2147483647 * (b - a); };
/* trouver un pan de mur plat, assez large, avec de la place devant */
function mur(x, z, r, M) {
  const o = V3(0, 0, 0), d = V3(0, 0, 0), n = V3(0, 0, 0); for (let e = 0; e < 150; e++) { const a = A(0, 6.283), q = Math.sqrt(A(0, 1)) * r, u = x + Math.cos(a) * q, v = z + Math.sin(a) * q, y = H(u, v); if (y < 1 || !W.libre(u, v, .7)) continue;
    const b = A(0, 6.283); d.set(Math.cos(b), 0, Math.sin(b)); o.set(u, y + 1, v); let l = PH.touche(o, d, 7); if (l > 7) continue; n.copy(PH.touche.n); if (Math.abs(n.y) > .08) continue; n.y = 0; n.normalize(); if (n.dot(d) > 0) n.negate(); if (-n.dot(d) < .4) continue; const px = o.x + d.x * l, pz = o.z + d.z * l, sx = -n.z, sz = n.x; let ok = true; d.copy(n).negate();
    for (const h of [.3, 1.05, M.h - .1]) for (const k of [-.5, 0, .5]) { o.set(px + n.x * .9 + sx * k * M.l, y + h, pz + n.z * .9 + sz * k * M.l); const t = PH.touche(o, d, 2); if (Math.abs(t - .9) > .07) { ok = false; break; } } if (!ok) continue;
    const X = px + n.x * (M.d / 2 + .03), Z = pz + n.z * (M.d / 2 + .03), Y = H(X, Z), fx = X + n.x * 1.1, fz = Z + n.z * 1.1; if (Math.abs(H(X + sx * M.l / 2, Z + sz * M.l / 2) - Y) > .1 || Math.abs(H(X - sx * M.l / 2, Z - sz * M.l / 2) - Y) > .1 || !W.libre(fx, fz, .5) || E.some(q => Math.hypot(q.x - X, q.z - Z) < 4)) continue; return [X, Z, Math.atan2(n.x, n.z), fx, fz]; }
  return null;
}
const sol = (x, z, r) => { for (let e = 0; e < 90; e++) { const a = A(0, 6.283), q = Math.sqrt(A(0, 1)) * r, u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (H(u, v) > 1 && W.libre(u, v, .55) && W.pres(u, v, 2.4).length && !E.some(q => Math.hypot(q.x - u, q.z - v) < 5)) return [u, v, A(0, 6.283), u + .9, v]; } return null; };
export const pret = (async () => {
  await B.pret; await W.ready;
  for (const v of W.VEHI) if (H(v.x, v.z) > .5) E.push({...v, t: 'vehicule', s: v.n === 'bus' ? 'bus' : /ural|btr/.test(v.n) ? 'camion' : 'voiture', y: H(v.x, v.z), r: 1.35});
  const G = {}; for (const Z of ZONES) for (const k of PLAN[Z.id] || []) {
    const M = MEUBLE[k], q = M.sol ? sol(Z.x, Z.z, Z.r) : mur(Z.x, Z.z, Z.r + 8, M); if (!q) continue; const g = new THREE.Group(), p = new THREE.Group(), e = {t: 'meuble', s: k, x: q[0], z: q[1], ry: q[2], ax: q[3], az: q[4], y: H(q[0], q[1]), hx: M.l / 2, hz: M.d / 2, r: 1.25, g, p, u: 0, zone: Z.id}; if (!M.sol) e.y = Math.min(e.y, H(q[0] + .3, q[1]), H(q[0], q[1] + .3));
    if (k === 'caisse') { const {g: m, lid} = await coffreF('gris'); m.scale.setScalar(.85); g.add(m); e.lid = lid; } else { const f = k === 'sac' ? M.fait() : G[k] ||= M.fait(); if (k !== 'sac' && G[k].a) { g.add(new THREE.Mesh(G[k].a, G[k].m)); p.add(new THREE.Mesh(G[k].b, G[k].m)); } else { const a = fondu(f.fixe, W.vcM), b = fondu(f.porte, W.vcM); f.a = a.geometry; f.b = b.geometry; f.m = W.vcM; g.add(a); p.add(b); } p.position.set(...f.en); g.add(p); e.f = f; }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.position.set(e.x, e.y, e.z); g.rotation.y = e.ry; scene.add(g); E.push(e); if (k !== 'sac' && k !== 'valise') { const c = {x: e.x, z: e.z, hx: M.l / 2, hz: M.d / 2, r: Math.max(M.l, M.d) / 2, c: Math.cos(e.ry), s: Math.sin(e.ry), h: M.h, top: M.h}; W.colliders.push(c); } }
})();

/* ---------- ce qu'il y a dedans ---------- */
const VIVRES = [['Boîtes de conserve', 40, 1], ['Bouteilles d\'eau', 35, 1], ['Riz et pâtes', 45, 1], ['Café', 50, 1]], SOINS = [['Antibiotiques', 90], ['Antidouleurs', 60]], OUTILS = [['Piles neuves', 45], ['Outils', 60], ['Bobine de cuivre', 70], ['Panneau solaire pliant', 130]], PERSO = [['Photo de famille', 40], ['Montre ancienne', 90], ['Bague en or', 160], ['Carnet d\'adresses', 30], ['Lampe torche', 55]], ARMEE = [['Jumelles militaires', 130], ['Radio de campagne', 150], ['Dossier de l\'évacuation', 260], ['Rations', 70, 1]];
const un = L => L[Math.random() * L.length | 0], v = L => ['val', {v: un(L)}], arme = q => ['arme', {i: B.genre(q), niv: B.niveau(q)}], si = (p, x) => Math.random() < p ? [x] : [];
const DEDANS = {
  voiture: () => [...si(.45, v([...PERSO, ...OUTILS.slice(0, 2), ...VIVRES])), ...si(.3, ['mun']), ...si(.22, ['ban']), ...si(.1, arme(0)), ...si(.06, ['gren'])],
  bus: () => [v([...PERSO, ...VIVRES]), ...si(.6, v(PERSO)), ...si(.4, ['ban']), ...si(.35, ['mun'])],
  camion: () => [['mun'], ...si(.45, arme(1)), ...si(.4, ['plaque']), ...si(.35, v(ARMEE)), ...si(.25, ['gren'])],
  casier: () => [...si(.5, ['mun']), ...si(.32, ['plaque']), ...si(.3, arme(1)), ...si(.45, v([...PERSO, ...OUTILS])), ...si(.15, ['gren'])],
  pharmacie: () => [['ban'], ...si(.6, ['ban']), ...si(.5, ['vie']), ...si(.55, v(SOINS))],
  frigo: () => [...si(.8, v(VIVRES)), ...si(.5, v(VIVRES)), ...si(.08, ['ban'])],
  etabli: () => [v(OUTILS), ...si(.5, ['gren', {g: 'molo'}]), ...si(.35, ['mun']), ...si(.3, v(OUTILS))],
  valise: () => [...si(.75, v(PERSO)), ...si(.2, ['ban']), ...si(.12, arme(0)), ...si(.2, ['mun'])],
  sac: () => [...si(.5, ['ban']), ...si(.55, ['mun']), ...si(.5, v([...VIVRES, ...PERSO])), ...si(.14, arme(1)), ...si(.15, ['gren'])],
  caisse: () => [arme(2), ['mun', {n: 2}], ...si(.6, ['plaque']), ...si(.5, ['gren']), ...si(.4, v(ARMEE))],
  largage: () => [arme(3), ['mun', {n: 2}], ['plaque'], ['vie'], ...si(.6, ['gren'])]
};
const VERROU = {voiture: .34, casier: .36, pharmacie: .28, caisse: .45, camion: .2}, NOMS = {voiture: 'la voiture', bus: 'le bus', camion: 'le camion militaire', casier: 'le casier', pharmacie: 'l\'armoire à pharmacie', frigo: 'le frigo', etabli: 'la caisse à outils', valise: 'la valise', sac: 'le sac', caisse: 'la caisse militaire', corps: 'le corps', largage: 'le matériel'};
export const TITRE = {voiture: 'Voiture', bus: 'Bus', camion: 'Camion militaire', largage: 'Largage', ...Object.fromEntries(Object.entries(MEUBLE).map(([k, m]) => [k, m.n]))};
/* une nouvelle partie : tout se referme et se remplit autrement. Une voiture sur trois a déjà été vidée */
export function remplis(libre) {
  F.en = null; for (let i = E.length - 1; i >= 0; i--) if (E[i].t === 'corps' || E[i].s === 'largage') E.splice(i, 1);
  for (const e of E) { Object.assign(e, {on: e.s === 'voiture' ? Math.random() < .68 : true, ferme: Math.random() < (e.s === 'caisse' && F.armee ? 0 : VERROU[e.s] || 0), L: null, i: 0, u: 0, vise: null, alarme: 0, ouvert: false, touche: false}); if (e.ax === undefined) [e.ax, e.az] = libre(e.x, e.z, Math.max(e.hx, e.hz) + .4, Math.max(e.hx, e.hz) + 3); if (!e.on) e.ferme = false; }
}
/* un corps se fouille aussi : il a ce qu'il portait */
K.depot.corps = f => { const t = K.typeArme(f), riv = f.kind === 'rival', gros = f.kind === 'lourd' || f.kind === 'chef', L = []; if (t !== undefined) L.push(['arme', {i: t, niv: f.kind === 'chef' ? 3 : f.body.niv, m: R(2, K.FEUX[t].mag * .8) | 0}], ...si(.75, ['mun'])); L.push(...si(riv || gros ? .9 : .28, ['plaque']), ...si(.22, ['ban']), ...si(f.gr > 0 ? .7 : .08, ['gren', {g: 'frag'}]), ...si(.3, v([...PERSO, ...VIVRES]))); if (f.r?.sac) L.push(['val', {v: [`Sac de ${f.r.nom}`, f.r.sac]}]); if (f.kind === 'chef') L.push(['vie'], ['val', {v: ['La plaque de Silas', 500]}]); E.push({t: 'corps', s: 'corps', f, x: f.x, z: f.z, y: f.y, hx: .3, hz: .3, r: 1.7, on: true, ferme: false, L, i: 0, u: 0}); };
K.depot.parti = f => { const i = E.findIndex(e => e.f === f); if (i >= 0) { if (F.en?.e === E[i]) arrete(); E.splice(i, 1); } };
export function largage(x, z, fin) { E.push({t: 'largage', s: 'largage', x, z, ax: x + 1.6, az: z, y: H(x, z), hx: .85, hz: .7, r: 1.4, on: true, ferme: false, L: null, i: 0, u: 0, fin}); }

/* ---------- fouiller ---------- */
const PAR = 1.15, CROC = 4.6, ecart = (e, p) => { if (e.f && e.t === 'corps') { e.x = e.f.x; e.z = e.f.z; } const c = Math.cos(e.ry || 0), s = Math.sin(e.ry || 0), dx = p.x - e.x, dz = p.z - e.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - e.hx), Math.max(0, Math.abs(dx * s + dz * c) - e.hz)); };
export const proche = (p, r) => { let b = null, m = r; for (const e of E) { if (!e.on || Math.abs(e.y - p.y) > 2) continue; const d = ecart(e, p); if (d < m) { m = d; b = e; } } return b; };
export function action(p) {
  if (F.en) { const {e, k} = F.en; return {m: -1, k, label: e.ferme ? 'Tu crochètes la serrure' : 'Tu fouilles ' + NOMS[e.s], act() {}}; }
  let b = null, m = 9; for (const e of E) { if (!e.on || Math.abs(e.y - p.y) > 1.8 || Math.abs(e.x - p.x) > 9 || Math.abs(e.z - p.z) > 9) continue; const d = ecart(e, p); if (d < e.r && d < m) { m = d; b = e; } } if (!b) return null;
  return {m: m + .5, k: 0, label: b.ferme ? 'Fermé. Maintiens pour crocheter, ou frappe' : 'Maintiens pour fouiller ' + NOMS[b.s], act: () => { if (C.down || C.dash > 0) return; F.en = {e: b, t: 0, k: 0}; C.occupe = b.hz < .5 && b.t !== 'vehicule' && (b.t === 'corps' || MEUBLE[b.s]?.sol) || b.s === 'largage' ? 'bas' : 'haut'; C.rech = C.poseT = C.soinT = 0; C.atk = null; }};
}
export function arrete() { F.en = null; C.occupe = 0; }
const alterne = e => { e.ouvert = true; if (e.t === 'meuble') S.porteM(e.s); };
function donne(e, [k, o]) { const it = {k, x: W.player.position.x, z: W.player.position.z, n: 1, ...o}; if (k === 'gren' && !it.g) it.g = un(['frag', 'molo', 'fumi', 'flash']); if (B.facile(it)) B.prends(it); else { const p = W.player.position; if (B.pose(k, p.x, p.z, {...o, g: it.g, y: p.y, r: 1})) S.tombe(); } }
/* forcer d'un coup de crosse : c'est immédiat, et tout le quartier l'entend */
export function cogne(x, z, a) {
  const p = {x, z, y: W.player.position.y}; let b = null, m = 1.3; for (const e of E) if (e.ferme && Math.abs(e.y - p.y) < 2 && Math.abs(Math.atan2(Math.sin(Math.atan2(e.x - x, e.z - z) - a), Math.cos(Math.atan2(e.x - x, e.z - z) - a))) < 1.4) { const d = ecart(e, p); if (d < m) { m = d; b = e; } } if (!b) return false;
  b.ferme = false; alterne(b); S.force(); C.shake = Math.max(C.shake, .4); K.bruit(b.x, b.z, 30); if (b.s === 'voiture' && Math.random() < .4) { b.alarme = 11; C.note = 'L\'alarme ! Ne reste pas là'; C.noteT = 2.6; } return true;
}
let al = 0;
export function update(dt, p, play, tient) {
  const n = F.en; if (n) { const e = n.e; if (!play || !tient || C.down || C.calme < .1 || C.dash > 0 || ecart(e, p) > e.r + .6 || !e.on) arrete(); else { n.t += dt; n.b = (n.b || 0) - dt; if (n.b < 0) { n.b = e.ferme ? .8 : 1; S.fouille(e.ferme ? 'serrure' : e.s); K.bruit(p.x, p.z, e.ferme ? 4 : 6); }
    if (e.ferme) { const D = CROC * (F.adroit ? .5 : 1); n.k = n.t / D; if (n.t >= D) { e.ferme = false; alterne(e); S.deverrouille(); n.t = 0; } }
    else { if (!e.ouvert) alterne(e); if (!e.L) e.L = DEDANS[e.s](); const m = Math.max(1, e.L.length); n.k = (e.i + Math.min(1, n.t / PAR)) / m; if (n.t >= PAR) { n.t = 0; if (e.i < e.L.length) { donne(e, e.L[e.i]); C.stat.fouille++; } e.i++; if (e.i >= e.L.length) { e.on = false; if (!e.L.length) { C.note = 'Rien d\'utile ici'; C.noteT = 1.8; } e.fin?.(); arrete(); } } } } }
  const cam = W.camera.position; al -= dt; for (const e of E) { if (e.alarme > 0) { e.alarme -= dt; if (al < 0) S.alarme(Math.hypot(e.x - p.x, e.z - p.z)); if ((e.alB = (e.alB || 0) - dt) < 0) { e.alB = 2.5; K.bruit(e.x, e.z, 58); } }
    if (e.t !== 'meuble') continue; const d = Math.hypot(e.x - cam.x, e.z - cam.z); e.g.visible = e.g.matrixWorldAutoUpdate = d < 85; if (d > 85) continue; const u = e.ouvert ? 1 : 0; if (Math.abs(e.u - u) > .001) { e.u += (u - e.u) * Math.min(1, dt * 6); if (e.lid) e.lid.rotation.x = -1.9 * e.u; else { const f = e.f; if (f.tourne) e.p.rotation.set(...f.tourne.map(q => q * e.u)); else e.p.position.set(f.en[0] + f.glisse[0] * e.u, f.en[1] + f.glisse[1] * e.u, f.en[2] + f.glisse[2] * e.u); } } }
  if (al < 0) al = .62;
}
export function points(p) { const o = []; for (const e of E) if (e.on && !F.en) { const d = Math.hypot(e.x - p.x, e.z - p.z), far = e.t === 'largage' ? 0 : e.t === 'corps' ? 5 : e.t === 'vehicule' ? 7.5 : 11; if (d < far + Math.max(e.hx, e.hz) * .5) o.push({k: 'fou', x: e.x, y: e.y + (e.t === 'vehicule' ? 1.5 : e.t === 'corps' ? .6 : MEUBLE[e.s]?.h + .22 || 1), z: e.z, t: e.t === 'corps' ? 'Corps' : TITRE[e.s] + (e.ferme ? ', fermé' : ''), far: far + 3, c: '#cfc9b8'}); } return o; }
