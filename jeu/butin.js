/* Dernier Départ V31 : ce qu'on trouve et ce qu'on porte. Rien ne brille ni ne flotte : les objets sont posés au sol, et le sac n'a que quelques places. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import * as FX from './effets.js';
import {objetF, feu, piece, fondu, rbt} from './perso.js';
const {scene, H} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);

/* ---------- les modèles : une réserve par sorte, jamais rien à fabriquer en pleine partie ---------- */
const RES = {}, items = [], NB = {...Object.fromEntries(K.FEUX.flatMap((_, i) => [6, 5, 4, 3].map((n, k) => ['arme' + i + k, n]))), plaque: 8, mun: 14, ban: 10, vie: 6, val: 14, vivre: 12, frag: 4, molo: 4, fumi: 4, flash: 4};
const cyl = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n), H2 = Math.PI / 2;
const MODELE = {
  /* une plaque de gilet, son sachet de toile */
  plaque: () => fondu([piece(rbt(.27, .34, .03, .02), [.1, .105, .085], 0, 0, 0), piece(rbt(.2, .2, .034, .01), [.16, .165, .13], 0, .02, .001), piece(rbt(.29, .03, .036, .01), [.05, .05, .045], 0, .1, 0)]),
  /* un petit sac de toile fermé par une sangle */
  val: () => fondu([piece(rbt(.3, .2, .16, .05, 4), [.21, .17, .115], 0, 0, 0), piece(rbt(.31, .07, .17, .03, 3), [.16, .125, .085], 0, .075, 0), piece(rbt(.03, .21, .172, .008), [.07, .055, .04], -.07, 0, 0), piece(rbt(.03, .21, .172, .008), [.07, .055, .04], .07, 0, 0)]),
  vivre: () => fondu([[0, 0, .8], [.095, .03, .35], [.02, .1, .55]].flatMap(([x, z, a], i) => [piece(cyl(.042, .1), [[.32, .07, .05], [.1, .19, .1], [.36, .27, .1]][i], x, 0, z, 0, a), piece(cyl(.044, .008), [.5, .5, .48], x, .05, z), piece(cyl(.044, .008), [.5, .5, .48], x, -.05, z)])),
  ban: () => fondu([piece(cyl(.045, .07, 26), [.72, .69, .6], 0, 0, 0, 0, 0, H2), piece(cyl(.018, .074), [.42, .4, .35], 0, 0, 0, 0, 0, H2), piece(rbt(.068, .003, .12, .001), [.72, .69, .6], 0, -.043, .06)]),
  vie: () => fondu([piece(rbt(.32, .2, .12, .035, 4), [.3, .035, .03], 0, 0, 0), piece(rbt(.325, .014, .125, .004), [.03, .03, .03], 0, .03, 0), piece(rbt(.09, .028, .126, .004), [.75, .75, .72], 0, -.04, 0), piece(rbt(.028, .09, .126, .004), [.75, .75, .72], 0, -.04, 0), piece(rbt(.11, .016, .02, .006), [.03, .03, .03], 0, .115, 0)]),
  mun: async () => { const o = await objetF('munitions'), g = new THREE.Group(), b = new THREE.Box3().setFromObject(o), c = b.getCenter(V3(0, 0, 0)), s = .24 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); o.position.copy(c.multiplyScalar(-s)); o.scale.setScalar(s); g.add(o); return g; }
};
/* couché : l'arme repose sur le flanc, la plaque à plat */
const COUCHE = {plaque: [H2, 0, 0]};
export const pret = (async () => {
  const bb = new THREE.Box3(); for (const k in NB) {
    const g0 = new THREE.Group(), arme = k.startsWith('arme'), o = arme ? await feu(K.FEUX[+k[4]].id, +k[5]) : FX.GREN[k] ? await FX.grenadeG(k, 1) : await MODELE[k](); const q = new THREE.Group(); q.add(o); if (arme) q.rotation.z = H2; else if (COUCHE[k]) q.rotation.set(...COUCHE[k]); g0.add(q); bb.setFromObject(g0); const c = bb.getCenter(V3(0, 0, 0)); q.position.set(-c.x, -bb.min.y + .012, -c.z); const haut = bb.max.y - bb.min.y;
    RES[k] = Array.from({length: NB[k]}, () => { const g = new THREE.Group(), m = g0.clone(), h = W.glow(.5, .5, .47, .3); h.position.y = haut + .06; g.add(m, h); g.visible = false; g.matrixWorldAutoUpdate = false; scene.add(g); return {g, h}; }); }
})();

/* ---------- poser, ranger ---------- */
const libre = k => { const L = RES[k]; if (!L) return null; let q = L.find(q => !q.it); if (!q) { /* tout est pris : on reprend le plus ancien, loin du joueur */ const P = W.player.position; let b = null, m = -1; for (const it of items) if (it.q && L.includes(it.q)) { const d = Math.hypot(it.x - P.x, it.z - P.z) + it.t * .1; if (d > m) { m = d; b = it; } } if (b) { ote(b); q = L.find(q => !q.it); } } return q; };
const ote = it => { if (it.q) { it.q.it = null; it.q.g.visible = it.q.g.matrixWorldAutoUpdate = false; it.q = null; } const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); };
export function vide() { for (const it of [...items]) ote(it); }
const SORTE = {arme: it => 'arme' + it.i + it.niv, gren: it => it.g, val: it => it.v[2] ? 'vivre' : 'val'};
/* un objet posé au sol, à portée de main de l'endroit donné */
export function pose(k, x, z, o = {}) {
  const it = {k, x, z, t: 0, n: 1, ...o}; if (k === 'gren' && !it.g) it.g = ['frag', 'molo', 'fumi', 'flash'][Math.random() * 4 | 0]; const q = libre(SORTE[k]?.(it) || k); if (!q) return null; const y0 = (o.y ?? W.player.position.y) + .7;
  let u = x, v = z; if (!o.la) for (let e = 0; e < 24; e++) { const a = R(0, 6.283), r = (o.r || .8) * (e < 12 ? 1 : .6) * R(.5, 1.1), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (H(X, Z) > .5 && W.libre(X, Z, .22, true) && !items.some(i => Math.hypot(i.x - X, i.z - Z) < .4)) { u = X; v = Z; break; } }
  Object.assign(it, {q, x: u, z: v, y: Math.max(W.appui(u, v, Math.max(y0, H(u, v) + .4)), H(u, v)), ry: R(0, 6.28)}); q.it = it; q.g.position.set(it.x, it.y, it.z); q.g.rotation.y = it.ry; items.push(it); return it;
}

/* ---------- armes au hasard ---------- */
const TIRAGE = [[72, 24, 4, 0], [44, 40, 14, 2], [8, 40, 40, 12], [0, 14, 52, 34]]; /* chances d'une arme usée, correcte, soignée, militaire selon l'endroit */
export const niveau = q => { const T = TIRAGE[q]; let u = Math.random() * 100; for (let i = 0; i < 4; i++) if ((u -= T[i]) < 0) return i; return 0; };
export const genre = q => { const L = q > 1 ? [0, 0, 1, 2, 2, 3] : [0, 1, 1, 2, 4, 4]; return L[Math.random() * L.length | 0]; };

/* ---------- le sac : chaque plaque, chaque soin et chaque trouvaille prend une place ---------- */
export const sac = []; /* les trouvailles : [nom, valeur, vivres] */
export const pris = () => C.plq + C.ban + C.trousse + sac.length, places = () => C.sacM - pris();
const pauvre = () => sac.length ? sac.reduce((a, b) => b[1] < a[1] ? b : a) : null;
export const videSac = () => { sac.length = 0; };
/* faire de la place : on pose la trouvaille la moins utile */
function cede(it) { if (places() > 0) return true; const p = pauvre(); if (!p || it.k === 'val' && p[1] >= it.v[1]) { note(`Ton sac est plein, ${C.sacM} places`); return false; } sac.splice(sac.indexOf(p), 1); pose('val', W.player.position.x, W.player.position.z, {v: p, r: .7}); return true; }

/* ---------- prendre ---------- */
export const nomArme = K.nomArme;
export const nom = it => it.k === 'arme' ? nomArme(it.i, it.niv) : it.k === 'gren' ? FX.GREN[it.g].n : it.k === 'plaque' ? 'Plaque' : it.k === 'mun' ? 'Munitions' : it.k === 'ban' ? 'Bandage' : it.k === 'vie' ? 'Trousse de soin' : it.v[0];
const COULT = {plaque: '#a9bac6', mun: '#d9cba8', ban: '#e6dfcf', vie: '#d98a7c', val: '#d8bd84', gren: '#cfa58a'};
export const teinte = it => it.k === 'arme' ? K.NIV[it.niv].c : COULT[it.k];
const poche = it => C[FX.GREN[it.g].sorte], MAXG = 2, manque = () => C.sacs.some(s => s && C.res[s.i] < K.FEUX[s.i].res);
/* facile : utile, il y a la place, et cela ne remplace rien */
export const facile = it => it.k === 'mun' ? manque() : it.k === 'plaque' ? C.plq < K.RESERVE && places() > 0 : it.k === 'ban' ? C.ban < 4 && places() > 0 : it.k === 'vie' ? C.trousse < 2 && places() > 0 : it.k === 'val' ? places() > 0 : it.k === 'gren' ? !poche(it).n || poche(it).k === it.g && poche(it).n < MAXG : C.sacs.some(s => !s) && !C.sacs.some(s => s && s.i === it.i && s.k === it.niv);
let quand = null; export const branche = f => { quand = f; };
const dit = (t, c) => quand?.recu(t, c), note = t => { C.note = t; C.noteT = 1.8; };
export function prends(it) {
  const {x, z} = it, k = it.k;
  /* deux armes sur soi : la main libre d'abord, sinon l'arme tenue tombe par terre et celle-ci prend sa place */
  if (k === 'arme') { const i = it.i, A = K.FEUX[i], c = K.cap(i, it.niv), m = Math.min(c, it.m ?? Math.ceil(c * R(.3, .8))), pareil = C.sacs.some(s => s && s.i === i && s.k === it.niv);
    if (pareil) { if (C.res[i] >= A.res) { note('Tu portes déjà cette arme'); return; } C.res[i] = Math.min(A.res, C.res[i] + m); ote(it); S.munitions(); dit('Balles pour ' + nomArme(i, it.niv), COULT.mun); return; }
    const v = C.sacs.findIndex(s => !s), j = v >= 0 ? v : C.arme, a = C.sacs[j]; ote(it); if (a) pose('arme', x, z, {i: a.i, niv: a.k, m: a.m, la: 1}); C.sacs[j] = {i, k: it.niv, m};
    C.rech = C.poseT = C.soinT = 0; C.atk = null; C.sort = 1; C.arme = j; C.cad = .32; S.prend(); dit(`${nomArme(i, it.niv)}, ${K.NIV[it.niv].n}`, K.NIV[it.niv].c); return; }
  if (k === 'gren') { const p = poche(it); if (p.k === it.g || !p.n) { const m = p.k === it.g ? p.n : 0; if (m >= MAXG) { note('Tu en portes déjà deux'); return; } p.k = it.g; p.n = m + 1; ote(it); } else { const a = {g: p.k, n: p.n}; ote(it); for (let i = 0; i < a.n; i++) pose('gren', x, z, {g: a.g, r: .5}); p.k = it.g; p.n = 1; } S.prend(); dit(nom(it), COULT.gren); return; }
  if (k === 'mun') { if (!manque()) { note('Tu ne peux pas porter plus de balles'); return; } K.balles(it.n); S.munitions(); }
  else { if (k === 'plaque' && C.plq >= K.RESERVE) { note('Tu portes déjà trois plaques'); return; } if (k === 'ban' && C.ban >= 4) { note('Tu as déjà quatre bandages'); return; } if (k === 'vie' && C.trousse >= 2) { note('Tu as déjà deux trousses'); return; } if (!cede(it)) return; if (k === 'plaque') C.plq++; else if (k === 'ban') C.ban++; else if (k === 'vie') C.trousse++; else sac.push(it.v); S.prend(); }
  dit(nom(it), COULT[k]); ote(it);
}
/* l'objet visé : le plus proche de soi et du centre de l'écran. Rien à en faire : on ne propose pas de le prendre */
const refuse = it => it.k === 'arme' ? C.res[it.i] >= K.FEUX[it.i].res && C.sacs.some(s => s && s.i === it.i && s.k === it.niv) : it.k === 'plaque' ? C.plq >= K.RESERVE : it.k === 'ban' ? C.ban >= 4 : it.k === 'vie' ? C.trousse >= 2 : it.k === 'gren' ? poche(it).k === it.g && poche(it).n >= MAXG : it.k === 'mun' ? !manque() : false;
let vise = null; export const choisi = () => vise;
export function action(p, d) {
  vise = null; let m = 9; for (const it of items) { if (Math.abs(it.y - p.y) > 1.7 || refuse(it)) continue; const dx = it.x - p.x, dz = it.z - p.z, l = Math.hypot(dx, dz); if (l > 2.2) continue; const c = l > .3 ? (dx * d.x + dz * d.z) / l / (Math.hypot(d.x, d.z) || 1) : 1, s = l * .6 + (1 - c) * 1.5; if (s < m) { m = s; vise = it; } } if (!vise) return null;
  const it = vise, plein = ['val', 'ban', 'vie', 'plaque'].includes(it.k) && places() <= 0, p0 = plein && pauvre(), label = it.k === 'arme' ? C.sacs.some(s => s && s.i === it.i && s.k === it.niv) ? 'Prendre les balles' : (C.sacs.every(s => s) ? 'Échanger contre ' : 'Prendre ') + nom(it) + ', ' + K.NIV[it.niv].n : it.k === 'gren' && poche(it).n && poche(it).k !== it.g ? 'Échanger : ' + nom(it) : plein ? p0 && !(it.k === 'val' && p0[1] >= it.v[1]) ? `${nom(it)}, laisser : ${p0[0]}` : 'Sac plein' : 'Prendre ' + nom(it).toLowerCase();
  return {m: Math.hypot(it.x - p.x, it.z - p.z) * .8, label, c: teinte(it), act: () => { if (it.q) prends(it); }};
}
/* les noms, seulement tout près */
export function points(p) { return items.map(it => ({it, d: Math.hypot(it.x - p.x, it.z - p.z)})).filter(q => q.d < (q.it.k === 'arme' ? 6 : 3.6)).sort((a, b) => a.d - b.d).slice(0, 7).map(({it, d}) => ({x: it.x, y: it.y + .42, z: it.z, t: it.k === 'arme' ? `${nom(it)}, ${K.NIV[it.niv].n}` : nom(it), c: teinte(it), vis: it === vise ? 1 : W.sm(it.k === 'arme' ? 6 : 3.6, 2, d) * .75, sel: it === vise})); }
export const liste = items;

/* ---------- une image ---------- */
export function update(dt, T, p, play) {
  const cam = W.camera.position; for (const it of items) { it.t += dt; const d = Math.hypot(it.x - cam.x, it.z - cam.z), q = it.q; q.g.visible = q.g.matrixWorldAutoUpdate = d < 46; if (d < 46) { q.h.visible = d < 13; if (d < 13) q.h.scale.setScalar(it === vise ? .5 : .2 + .1 * Math.max(0, Math.sin(T * 2 + it.ry))); } }
  if (!play || C.auto) return; for (const it of [...items]) if ((it.k === 'mun' || it.k === 'ban') && it.t > .8 && Math.hypot(it.x - p.x, it.z - p.z) < .8 && Math.abs(it.y - p.y) < 1.2 && facile(it)) prends(it);
}
K.depot.pose = pose; K.depot.vide = vide;
