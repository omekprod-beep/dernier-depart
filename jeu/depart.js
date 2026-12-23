/* Dernier Départ V24 : le mode Départ. Onze minutes, quatre places. Fouiller, trouver une balise, rejoindre la zone d'évacuation, monter dans l'hélicoptère avant les autres. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import * as FX from './effets.js';
import * as B from './butin.js';
import {coffreF} from './perso.js';
import {toon} from './kit.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const {scene, H, LX, LZ, SPOTS, GROVE, LIEUX, sm} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), pris = L => L[Math.random() * L.length | 0], $ = id => document.getElementById(id);
export const DUREE = 660, PORTES = 255, PLACES = 4, MONTE = 3.5;
export const D = {on: false, t: DUREE, places: [], sac: 0, objets: [], noyaux: 0, noyau: false, ouvert: false, abord: false, tient: 0, fin: null, kills: 0, chances: 0};
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- la planque : ce qui reste d'une partie à l'autre ---------- */
export const AME = {
  vie: {n: 'Condition physique', d: '15 points de vie en plus', max: 3, p: 250}, chargeur: {n: 'Grands chargeurs', d: '20 % de balles en plus par chargeur', max: 3, p: 220}, vit: {n: 'Bonnes chaussures', d: 'Tu cours 4 % plus vite', max: 3, p: 260}, gren: {n: 'Ceinture à grenades', d: 'Une grenade de chaque sorte en plus', max: 3, p: 160}, sac: {n: 'Grand sac à dos', d: 'Ton butin vaut 12 % de plus', max: 3, p: 300}, arme: {n: 'Râtelier', d: 'Une arme de meilleur niveau dès le départ', max: 3, p: 350},
  plasma: {n: 'Cocktails Molotov', d: 'Une bouteille qui brûle tout autour d\'elle', max: 1, p: 500}, champ: {n: 'Kit de soin', d: 'Un bandage rapide en plein combat', max: 1, p: 800, il: 'plasma'}, arc: {n: 'Appui mortier', d: 'Une pluie d\'obus là où tu vises', max: 1, p: 1200, il: 'champ'}
};
export const P = {f: 0, a: {}, parties: 0, departs: 0, record: 0}; try { const j = JSON.parse(localStorage.getItem('depart-planque')); if (j && typeof j.f === 'number' && isFinite(j.f)) { Object.assign(P, j); P.a = Object.fromEntries(Object.keys(AME).map(k => [k, Math.max(0, Math.min(AME[k].max, j.a?.[k] | 0))])); } } catch (e) {}
const garde = () => { try { localStorage.setItem('depart-planque', JSON.stringify(P)); } catch (e) {} }, niv = k => P.a[k] || 0;
export const prix = k => Math.round(AME[k].p * 1.6 * (1 + niv(k) * .8) / 10) * 10;
export function achete(k) { const a = AME[k]; if (niv(k) >= a.max || P.f < prix(k) || a.il && !niv(a.il)) return false; P.f -= prix(k); P.a[k] = niv(k) + 1; garde(); return true; }

/* ---------- les lieux ---------- */
/* qui tient quel quartier : trois clans, et des rôdeurs qui ne répondent à personne */
const BANDE = {port: [['pillard', 4], ['guetteur', 1]], centrale: [['soldat', 3], ['guetteur', 1]], epaves: [['lourd', 1], ['pillard', 3]], obs: [['guetteur', 1], ['soldat', 2]], villas: [['rodeur', 4]], marche: [['pillard', 4], ['rodeur', 1]], luna: [['rodeur', 2], ['pillard', 3]], cercle: [['soldat', 2], ['guetteur', 1]], colosses: [['lourd', 1], ['soldat', 2]], diner: [['pillard', 4]]};
export const CLANS = {port: 'Les Corbeaux', marche: 'Les Corbeaux', diner: 'Les Corbeaux', epaves: 'Les Ferrailleurs', luna: 'Les Ferrailleurs', centrale: 'Les Déserteurs', obs: 'Les Déserteurs', cercle: 'Les Déserteurs', colosses: 'Les Déserteurs', villas: 'Des rôdeurs'};
const SITES = [...LIEUX.map(l => ({id: l.id, n: l.n, x: l.x, z: l.z, r: l.id === 'obs' ? 13 : l.r || 26})), {id: 'cercle', n: 'Le relais radio', x: SPOTS[2].x, z: SPOTS[2].z, r: 13}, {id: 'colosses', n: 'Le convoi militaire', x: GROVE.x, z: GROVE.z, r: 13}, {id: 'diner', n: 'Le relais routier', x: SPOTS[1].x, z: SPOTS[1].z, r: 15}];
export const sites = SITES, site = id => SITES.find(s => s.id === id);
/* ---------- chemins : la distance à chaque but, calculée une fois sur toute la carte ---------- */
const NG = W.SIZE, ci = v => Math.max(1, Math.min(NG - 2, Math.floor(v + NG / 2))), champs = {}; let file = null;
/* le chemin vers un lieu se calcule par petits morceaux, une à deux millisecondes par image, pour ne jamais figer le jeu */
const chantier = []; export function champ(k, x, z, tout) { if (champs[k]) return champs[k]; const d = new Uint16Array(NG * NG).fill(65535), t = {d, s: ci(z) * NG + ci(x), a: 0, b: 0}; if (tout) { creuse(t, 1e9, new Int32Array(NG * NG)); } else chantier.push(t); return champs[k] = d; }
function creuse(t, n0, q) { const g = K.sol(), d = t.d; let {a, b} = t; if (!b) { q[b++] = t.s; d[t.s] = 0; } while (a < b && n0-- > 0) { const c = q[a++], i = c % NG, j = c / NG | 0, n = d[c] + 1; for (let e = 0; e < 4; e++) { const u = i + (e === 0) - (e === 1), v = j + (e === 2) - (e === 3); if (u < 1 || v < 1 || u > NG - 2 || v > NG - 2) continue; const w = v * NG + u; if (d[w] <= n || g[w] && n > 4) continue; d[w] = n; q[b++] = w; } } t.a = a; t.b = b; return d.pret = a >= b; }
function chemins() { if (!chantier.length) return; file ||= new Int32Array(NG * NG); if (creuse(chantier[0], 30000, file)) chantier.shift(); }
export const loin = (d, x, z) => d[ci(z) * NG + ci(x)];
const pas = {x: 0, z: 0};
export function pente(d, x, z) { const g = K.sol(); let i = ci(x), j = ci(z), m = loin(d, x, z), ok = false; for (let s = 0; s < 3; s++) { let bi = i, bj = j; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const v = d[(j + b) * NG + i + a]; if (v >= m || a && b && (g[j * NG + i + a] || g[(j + b) * NG + i])) continue; m = v; bi = i + a; bj = j + b; } if (bi === i && bj === j) break; i = bi; j = bj; ok = true; } const u = i - NG / 2 + .5 - x, v = j - NG / 2 + .5 - z, l = Math.hypot(u, v) || 1; pas.x = ok ? u / l : 0; pas.z = ok ? v / l : 0; return ok; }
/* un point libre et qu'on peut vraiment rejoindre à pied */
let porte = null; const accessible = (x, z) => loin(porte ||= champ('helico', LX, LZ + 12, true), x, z) < 60000;
function libre(x, z, r0, r1, m = 1.1) { for (let e = 0; e < 90; e++) { const a = R(0, 6.283), r = r0 + (r1 - r0) * Math.sqrt(Math.random()) * Math.min(1, .3 + e / 40), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (H(u, v) > 1 && W.libre(u, v, m) && accessible(u, v)) return [u, v]; } return K.place(x, z); }

/* ---------- objets posés dans la ville ---------- */
const NC = {rouge: 5, bleu: 8}, NOMC = {gris: 'Caisse', bleu: 'Caisse médicale', rouge: 'Caisse rouge'}, COULC = {gris: '#dfe6ea', bleu: '#5ab8ff', rouge: '#ff6048'}; const COFFRE = [], NOYAU = [], CIEL = []; const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
/* la balise de détresse : boîtier orange, antenne, voyant qui clignote */
const vJ = new THREE.MeshBasicMaterial({color: new THREE.Color(.4, 3.2, 1.1)}), mO = toon({color: 0xd4591a, roughness: .55, userData: {dust: .15, key: 'balise'}}), mG = toon({color: 0x1d2023, roughness: .6, metalness: .2, userData: {dust: .15, key: 'balisen'}});
const balise = () => { const g = new THREE.Group(), add = (q, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; }, bx = (a, b, c) => new RoundedBoxGeometry(a, b, c, 2, .02); add(bx(.34, .46, .18), mO, 0, 0, 0); for (const y of [-.2, .2]) add(bx(.37, .08, .21), mG, 0, y, 0); add(bx(.22, .14, .02), mG, 0, .06, .095); add(cyl(.012, .016, .62, 8), mG, .11, .52, 0); add(cyl(.03, .03, .1, 12), mG, -.1, .28, 0); add(bx(.2, .03, .03), mG, 0, .32, 0); add(new THREE.SphereGeometry(.03, 12, 8), vJ, -.1, .35, 0); add(bx(.16, .08, .01), vJ, 0, .06, .108); const h = W.glow(.35, 1.7, .75, .8); h.position.y = .1; g.add(h); g.visible = false; scene.add(g); return g; };
export const pret = (async () => { await B.pret; for (let i = 0; i < 40; i++) { const t = i < NC.rouge ? 'rouge' : i < NC.rouge + NC.bleu ? 'bleu' : 'gris', g = new THREE.Group(), {g: m, lid} = await coffreF(t), h = W.glow(...m.userData.lum, t === 'gris' ? 1 : 1.5); m.scale.setScalar(.85); h.position.y = .8; g.add(m, h); g.visible = false; scene.add(g); COFFRE.push({g, m, c: t, h, lid, on: false, x: 0, z: 0, q: 0, t: 0}); } for (let i = 0; i < 7; i++) NOYAU.push({g: balise(), etat: 'non', x: 0, z: 0, s: null, par: null, f: null}); })();
/* le largage : une palette militaire sanglée, sous un vrai parachute à fuseaux */
const mK = toon({color: 0x4b5138, roughness: .9, userData: {dust: .3, key: 'bache'}}), mL = toon({color: 0x8a7350, roughness: .95, userData: {dust: .3, key: 'sangle'}}), mPa = new THREE.MeshStandardMaterial({color: 0xc9c6ba, side: THREE.DoubleSide, roughness: .95});
const voileG = (() => { const g = new THREE.SphereGeometry(3.4, 48, 12, 0, 6.2832, 0, 1.3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)), k = 1 + .07 * Math.abs(Math.sin(a * 8)) * r / 3.4; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
for (let i = 0; i < 2; i++) { const g = new THREE.Group(), add = (q, m, x, y, z) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }, bx = (a, b, c, r = .04) => new RoundedBoxGeometry(a, b, c, 2, r); add(bx(1.7, .14, 1.4), mG, 0, .1, 0); add(bx(1.5, 1.15, 1.2, .09), mK, 0, .75, 0); for (const x of [-.4, .4]) add(bx(.09, 1.2, 1.26, .02), mL, x, .76, 0); add(bx(1.56, .09, 1.26, .02), mL, 0, .8, 0); add(bx(.5, .3, .02, .01), mO, 0, .95, .62); const v = new THREE.Group(), t = new THREE.Mesh(voileG, mPa); t.position.y = 4.6; t.scale.y = .72; v.add(t); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3, y = 5.15, l = Math.hypot(x, y - 1.4, z), o = new THREE.Mesh(cyl(.01, .01, l, 4), mG); o.position.set(x / 2, (y + 1.4) / 2, z / 2); o.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x / l, (y - 1.4) / l, z / l)); v.add(o); } g.add(v); g.visible = false; scene.add(g); CIEL.push({g, v, etat: 'non', x: 0, z: 0, h: 0}); }

/* ---------- le butin ---------- */
const VAL = [['Boîtes de conserve', 30], ['Piles neuves', 40], ['Antibiotiques', 55], ['Photo de famille', 60], ['Montre ancienne', 90], ['Panneau solaire pliant', 110], ['Jumelles militaires', 130], ['Bague en or', 160], ['Lingot d\'argent', 220], ['Dossier de l\'évacuation', 280]];
const mult = () => 1 + .12 * niv('sac');
function valeur(q) { const [n, v] = VAL[Math.min(VAL.length - 1, Math.max(0, Math.floor(R(0, 5) + q * 1.7)))], g = Math.round(v * mult() / 5) * 5; return [n, g]; }
let recT = 0; const recus = L => { clearTimeout(recT); recT = setTimeout(() => $('recu').classList.remove('on'), 4200); const e = $('recu'); e.replaceChildren(...L.map(([t, c]) => { const b = document.createElement('b'); b.textContent = t; if (c) b.style.color = c; return b; })); e.classList.add('on'); };
/* le coffre reste ouvert, tout ce qu'il contient saute autour et attend le joueur */
function ouvre(c) { c.on = false; c.t = .01; c.h.visible = false; S.coffre(); B.jaillit(c.x, c.z, c.q, valeur, c.c === 'bleu'); D.coffres++; }
let der = []; const recu1 = (t, c) => { der = der.filter(q => q.t > performance.now() - 2600).slice(-3); der.push({t: performance.now(), L: [t, c]}); recus(der.map(q => q.L)); };
B.branche({recu: recu1, tresor: ([n, g]) => { D.sac += g; D.objets.push([n, g]); }, atout: a => G.say(a.n + ' : ' + a.d.toLowerCase() + '.', 4)});

/* ---------- les autres survivants ---------- */
/* v : le visage, d : le duo ; deux duos s'entraident, trois survivants sont seuls. 0 prudent, 1 bagarreur, 2 malin */
const NOMS = [['Vasco', 0, 0, 1], ['Mira', 1, 1, 1], ['Bastien', 2, 2, 2], ['Zoé', 1, 3, 2], ['Elias', 0, 4, 0], ['Karl', 2, 5, 0], ['Théo', 1, 6, 0]];
export const rivaux = [];
const fil = t => { const e = $('fil'), b = document.createElement('p'); b.textContent = t; e.prepend(b); while (e.children.length > 4) e.lastChild.remove(); setTimeout(() => b.classList.add('vieux'), 6500); };
export const vivants = () => rivaux.filter(r => r.vie > 0 && !r.abord);
function choisis(r) {
  r.pause = 0; const N = NOYAU.filter(n => n.etat === 'site' || n.etat === 'sol');
  if (r.noyau) { r.but = 'fusee'; r.k = 'helico'; r.bx = LX; r.bz = LZ + 12; }
  else if (r.fouille > 0) { const L = COFFRE.filter(c => c.on && !c.vise).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z)), c = L[Math.random() * Math.min(3, L.length) | 0]; if (!c) { r.fouille = 0; return choisis(r); } c.vise = r; r.c = c; r.but = 'coffre'; r.k = 'c' + COFFRE.indexOf(c); r.bx = c.x; r.bz = c.z; }
  else if (N.length && r.essais < 3) { const n = N.sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[N.length > 1 && Math.random() < .3 ? 1 : 0]; r.but = 'noyau'; r.n = n; r.k = 'n' + NOYAU.indexOf(n) + n.etat; r.bx = n.x; r.bz = n.z; }
  else { r.but = 'guet'; r.k = 'guet' + (r.i % 3); const a = [-.9, 0, .9][r.i % 3]; r.bx = LX + Math.sin(a) * 25; r.bz = LZ + 6 + Math.cos(a) * 25; }
}
function lacheNoyau(x, z) { const n = NOYAU.find(q => q.etat === 'porte' && q.par === 'x') || NOYAU.find(q => q.etat === 'non'); if (!n) return; [x, z] = K.place(x, z); Object.assign(n, {etat: 'sol', x, z, par: null}); delete champs['n' + NOYAU.indexOf(n) + 'sol']; n.g.visible = true; }
function meurs(r, par) { if (r.vie <= 0) return; r.vie = 0; const qui = par === 'moi' ? 'Tu as éliminé ' + r.nom : par?.r ? par.r.nom + ' a éliminé ' + r.nom : r.nom + ' n\'a pas survécu'; fil(qui + (r.noyau ? '. Sa balise est par terre !' : '.')); if (par === 'moi') { D.kills++; D.sac += Math.round(r.sac * mult()); if (r.sac) recus([[`Sac de ${r.nom}, ${Math.round(r.sac * mult())}`, '#ffd98a']]); } if (r.noyau) { r.noyau = false; const n = NOYAU.find(q => q.par === r); if (n) n.par = 'x'; lacheNoyau(r.x, r.z); } if (r.c) r.c.vise = null; r.f = null; }
function rival(r, dt, p, G) {
  if (r.vie <= 0 || r.abord) return; const d = Math.hypot(r.x - p.x, r.z - p.z);
  if (r.f) { const f = r.f; if (!f.live || f.dying) { r.f = null; if (r.vie > 0) meurs(r, null); return; } r.x = f.x; r.z = f.z; r.vie = f.hp / f.max; if (d > 95) { f.live = false; K.rends(f); r.f = null; } }
  else if (d < 74) { const f = K.spawn('rival', r.x, r.z, 'r' + r.i, r.v); if (f) { f.camp = r.duo ? 'duo' + r.duo : 'r' + r.i; f.r = r; f.doux = r.car !== 1; f.hp = f.max * r.vie; r.f = f; f.mene = (q, t) => mene(r, t); f.nom = r.nom; } }
  const G0 = champ(r.k, r.bx, r.bz), l = loin(G0, r.x, r.z), T = D.t;
  if (!G0.pret) return; if (l > 60000 && !r.f) { const q = libre(r.x, r.z, 2, 22); r.x = q[0]; r.z = q[1]; }
  if (l > (r.but === 'fusee' ? D.ouvert ? 3 : 20 : 2.6)) { if (!r.f && pente(G0, r.x, r.z)) { const v = 4.7 * dt; r.x += pas.x * v; r.z += pas.z * v; } r.pause = 0; if (r.but === 'coffre' && !r.c.on || r.but === 'noyau' && r.n.etat !== 'site' && r.n.etat !== 'sol') { r.c = null; choisis(r); } return; }
  r.pause += dt;
  if (r.but === 'coffre') { if (!r.c.on) { choisis(r); return; } if (r.pause > 3.5) { r.c.on = false; r.c.t = .01; r.c.h.visible = false; r.c.vise = null; r.c = null; r.sac += 40 + Math.random() * 120 | 0; r.fouille--; choisis(r); } }
  else if (r.but === 'noyau') { const n = r.n; if (n.etat !== 'site' && n.etat !== 'sol') { choisis(r); return; } const vus = n.s && K.alive('n' + n.s.id) > 0, garde = n.etat === 'site' && !n.libre; if (vus) { r.pause = 0; if ((r.siege = (r.siege || 0) + dt) > 40) { r.essais++; r.siege = 0; choisis(r); } return; } if (r.pause < (garde ? 16 + r.i * 2 : 2.5) || d < 74 && garde) return; if (garde && Math.random() < .1 && vivants().length > 4) { r.essais++; meurs(r, null); return; } n.etat = 'porte'; n.par = r; n.g.visible = false; r.noyau = true; fil(`${r.nom} a pris la balise ${n.s ? DE[n.s.id] : ''}.`); choisis(r); }
  else if (r.but === 'fusee' && D.ouvert) { const pr = D.places.length < (T < 25 ? PLACES : PLACES - 1); if (pr && r.pause > 24 + (r.i % 7) * 8 && !(d < 60 && r.f && r.f.hostile && r.f.vue)) { D.places.push(r.nom); r.abord = true; r.noyau = false; const n = NOYAU.find(q => q.par === r); if (n) { n.etat = 'abord'; n.par = null; } if (r.f) { r.f.live = false; K.rends(r.f); r.f = null; } S.porte(); const q = PLACES - D.places.length; fil(`${r.nom} est à bord.`); G.say(q ? `${r.nom} est à bord. Il reste ${q} place${q > 1 ? 's' : ''}.` : 'L\'hélicoptère est plein.', 4.5); } }
}
const DE = {port: 'du port', centrale: 'de la centrale', epaves: 'de la casse', obs: 'de l\'observatoire', villas: 'des villas', marche: 'du marché', luna: 'de la fête foraine', cercle: 'du relais radio', colosses: 'du convoi', diner: 'du relais routier'}, zero = {x: 0, z: 0};
function mene(r, dt) { const g = champs[r.k]; if (!g || loin(g, r.x, r.z) <= (r.but === 'fusee' ? D.ouvert ? 3 : 20 : 2.4) || !pente(g, r.x, r.z)) return zero; return pas; }
/* deux survivants qui se croisent loin du joueur règlent leurs comptes */
let croise = 0; function rencontres(p) { const L = vivants().filter(r => !r.f && Math.hypot(r.x - p.x, r.z - p.z) > 80); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.hypot(a.x - b.x, a.z - b.z) > 13 || a.paix === b.i || a.duo && a.duo === b.duo || Math.random() > (a.car === 1 || b.car === 1 ? .3 : .12)) { if (Math.hypot(a.x - b.x, a.z - b.z) < 13) a.paix = b.i; continue; } if (vivants().length <= 5) return; const [g, q] = Math.random() * (.6 + a.vie) > Math.random() * (.6 + b.vie) ? [a, b] : [b, a]; g.vie = Math.max(.3, g.vie - .35); meurs(q, {r: g}); return; } }

/* ---------- une partie ---------- */
let annonces = [], hordeT = 0, tirT = 0, G = null;
export function reset(jeu) {
  G = jeu; Object.assign(D, {t: DUREE, places: [], sac: 0, objets: [], noyau: false, noyaux: 0, ouvert: false, abord: false, tient: 0, fin: null, kills: 0, coffres: 0, recu: null, roi: false, chances: K.MODE.foule ? 0 : 1, but: null}); for (const k in champs) if (k !== 'helico') delete champs[k]; annonces = []; hordeT = 40; $('fil').replaceChildren(); $('recu').classList.remove('on');
  for (const c of COFFRE) { c.on = false; c.g.visible = false; c.t = 0; c.vu = false; c.lid.rotation.x = 0; c.vise = null; } for (const n of NOYAU) Object.assign(n, {etat: 'non', s: null, par: null, f: null, libre: false}), n.g.visible = false; for (const c of CIEL) { c.etat = 'non'; c.g.visible = false; } rivaux.length = 0;
}
export function commence(jeu) {
  reset(jeu); D.on = true; K.melee(true); D.traque = 45; const O = [...LIEUX].sort(() => Math.random() - .5), dep = O[0], a = Math.atan2(-dep.x, -20 - dep.z); let q = null; for (const r of [36, 42, 30, 48, 24]) { q = [dep.x + Math.sin(a) * r, dep.z + Math.cos(a) * r]; if (H(...q) > 1 && accessible(...q) && W.libre(...q, 1)) break; } q = libre(...q, 0, 8); D.depart = dep;
  /* cinq noyaux : aucun dans le quartier du départ, le premier à un ou deux quartiers de là */
  const proche = [...SITES].filter(s => s.id !== dep.id && Math.hypot(s.x - q[0], s.z - q[1]) > 75).sort((a, b) => Math.hypot(a.x - q[0], a.z - q[1]) - Math.hypot(b.x - q[0], b.z - q[1])), S0 = [proche[Math.random() * 2 | 0]]; for (const s of [...SITES].sort(() => Math.random() - .5)) if (S0.length < 5 && s.id !== dep.id && !S0.includes(s) && S0.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 62)) S0.push(s); S0.forEach((s, i) => { const n = NOYAU[i], [x, z] = libre(s.x, s.z, 0, s.r * .55, 1.3); Object.assign(n, {etat: 'site', s, x, z}); n.g.visible = true; FX.colonnes.push({x: x + 1.4, y: H(x, z), z: z + 1, c: [.2, .5, .26], k: .6, n, get on() { return n.etat === 'site'; }}); });
  /* les coffres : plus beaux dans les quartiers, plus nombreux près du départ */
  /* cinq rouges chez les gardiens des noyaux, huit bleus dans des quartiers tous différents, le reste en gris */
  const pose = (x, z, r, col) => { const c = COFFRE.find(c => !c.vu && c.c === col); if (!c) return; const qu = col === 'rouge' ? 2 + (Math.random() < .35) : col === 'bleu' ? 1 : (Math.random() < .3) | 0; let u, v, e = 0; do [u, v] = libre(x, z, 2, r + e, 1.2); while (COFFRE.some(c => c.on && Math.hypot(c.x - u, c.z - v) < 7) && ++e < 6); if (e > 5) return; Object.assign(c, {on: true, vu: true, x: u, z: v, q: qu}); c.g.position.set(u, H(u, v), v); c.g.rotation.y = R(0, 6.28); c.h.visible = true; };
  pose(q[0], q[1], 14, 'gris'); pose(q[0], q[1], 22, 'bleu'); for (const s of S0) pose(s.x, s.z, s.r, 'rouge'); for (const s of [...SITES].filter(s => s.id !== dep.id).sort((a, b) => S0.includes(a) - S0.includes(b) + (Math.random() - .5) * .8).slice(0, 7)) pose(s.x, s.z, s.r + 4, 'bleu'); for (const s of SITES) for (let k = 0; k < 2; k++) pose(s.x, s.z, s.r + 6, 'gris'); for (const [x, z] of [[0, 20], [0, -20], [30, 30], [-30, 20], [-70, -20], [80, -60], [70, 60], [-60, 90], [50, 110]]) pose(x, z, 18, 'gris');
  /* sept rivaux, chacun à un coin de la ville */
  const L = [...LIEUX.filter(l => l !== dep), {x: SPOTS[0].x, z: SPOTS[0].z}, {x: SPOTS[1].x, z: SPOTS[1].z}].filter(l => Math.hypot(l.x - q[0], l.z - q[1]) > 85); NOMS.forEach(([nom, car, v, duo], k) => { const l = L[[0, 0, 1, 1, 2, 3, 4][k] % L.length], [x, z] = libre(l.x, l.z, 12, duo ? 22 : 38); rivaux.push({i: k, nom, car, v, duo, x, z, vie: 1, sac: 20, fouille: 2 + (Math.random() * 3 | 0), noyau: false, essais: 0, f: null, abord: false, pause: 0}); }); rivaux.forEach(choisis);
  /* ton équipement */
  C.pv = 1 + .15 * niv('vie'); C.chargeur = 1 + .2 * niv('chargeur'); C.vit = 1 + .04 * niv('vit'); C.leth = {k: 'frag', n: 1 + niv('gren')}; C.tact = {k: 'fumi', n: 1 + niv('gren')}; C.dons = niv('arc') ? 3 : niv('champ') ? 2 : niv('plasma') ? 1 : 0; { const a = niv('arme'), s = (i, k) => ({i, k, m: K.cap(i, k)}); C.sacs = [a ? s(2, a > 2 ? 1 : 0) : s(4, 0), a ? s(4, a > 1 ? 1 : 0) : null]; C.arme = 0; C.res = K.FEUX.map((A, j) => Math.ceil(A.res * (K.porte(j) ? .6 : .2))); }
  /* des armes posées au sol un peu partout, pour ne jamais atterrir les mains vides */
  B.seme([...SITES.flatMap(s => [[s, 0], [s, 0], [s, 1]]).map(([s, k]) => [...libre(s.x, s.z, 3, s.r + 6, .8), k]), ...[[0, 30], [0, -30], [26, 0], [-26, 6]].map(([x, z]) => [...libre(x, z, 0, 12, .8), 0])]);
  return {x: q[0], z: q[1], ry: Math.atan2(-q[0], -q[1])};
}
/* à l'arrivée de l'hélicoptère, il y a toujours des survivants qui foncent vers lui, balise en main */
function retardataires(p) { const m = 4 - vivants().length; const N2 = ['Pavel', 'Sonia', 'Marco', 'Ingrid']; for (let i = 0; i < m; i++) { const a = R(-2.2, 2.2), [x, z] = libre(LX + Math.sin(a) * 120, LZ + Math.cos(a) * 120, 0, 25); if (Math.hypot(x - p.x, z - p.z) < 40) continue; const r = {i: 7 + i, nom: N2[i], car: i % 3, v: [0, 1, 4, 3][i], duo: 0, x, z, vie: 1, sac: 90 + i * 40, fouille: 0, noyau: true, essais: 9, f: null, abord: false, pause: 0}; rivaux.push(r); choisis(r); } for (const r of vivants()) { r.fouille = 0; if (!r.noyau) { r.noyau = true; if (r.c) r.c.vise = null; r.c = null; choisis(r); } } G.later(6.5, () => { if (D.on) G.say('D\'autres survivants foncent vers l\'hélicoptère !', 4.5); }); }
export function arrete() { D.on = false; K.melee(false); }
const garde2 = n => { if (n.libre || n.f || n.etat !== 'site') return; n.f = 1; const B = BANDE[n.s.id], z = 'n' + n.s.id; let a = R(0, 6); for (const [k, c] of B) for (let i = 0; i < c - (K.MODE.foule || c < 3 ? 0 : 1); i++) { a += 1.9; const f = K.spawn(k, n.x + Math.cos(a) * R(5, 11), n.z + Math.sin(a) * R(5, 11), z); if (f) f.home = [n.x + Math.cos(a) * 4, n.z + Math.sin(a) * 4]; } };
function capsule(x, z) { const c = CIEL.find(q => q.etat === 'non'); if (!c) return; [x, z] = libre(x, z, 3, 20, 2); Object.assign(c, {etat: 'tombe', x, z, h: 130}); c.g.visible = true; c.v.visible = true; FX.colonnes.push(c.f = {x, y: H(x, z), z, c: [.8, .16, .07], k: .9, on: true}); S.horn(); G.say('Un avion vient de larguer du matériel. Suis la fumée rouge.', 5); }

export function update(dt, T, p, play) { chemins();
  if (!D.on) return; const dl = Math.hypot(p.x - LX, p.z - LZ);
  if (play && !D.abord && !C.lock) {
    const t0 = D.t; D.t = Math.max(0, D.t - dt); const passe = s => t0 > s && D.t <= s;
    if (passe(500) || passe(330)) { const s = pris(SITES.filter(s => Math.hypot(s.x - p.x, s.z - p.z) < 170 && Math.hypot(s.x - p.x, s.z - p.z) > 40)) || SITES[7]; capsule((s.x + p.x) / 2, (s.z + p.z) / 2); }
    if (passe(PORTES + 45)) G.say('« Ici le secours aérien. On arrive dans quarante-cinq secondes. »', 5); if (passe(PORTES + 27)) { W.heliVient(); FX.signal(LX + 7, H(LX + 7, LZ + 8), LZ + 8); FX.signal(LX - 8, H(LX - 8, LZ + 7), LZ + 7); G.say('L\'hélicoptère est en approche !', 4); }
    if (passe(PORTES)) { D.ouvert = true; W.heliPose(); S.radio(1); G.say('L\'hélicoptère est posé ! Silas et ses hommes tiennent la zone.', 6); retardataires(p); }
    if (passe(120)) { S.radio(0); G.say('« On décolle dans deux minutes. »', 5); } if (passe(60)) { S.radio(0); G.say('« Une minute ! Cours ! »', 4); } if (passe(30)) { S.radio(0); G.say('« Trente secondes ! »', 3); }
    if (D.ouvert && !D.roi && dl < 105) { D.roi = true; const f = K.spawn('chef', LX + 4, LZ + 19, 'chef'); if (f) { f.hp = f.max = K.MODE.foule ? 55 : 36; f.home = [LX, LZ + 16]; } for (let i = 0; i < 2 + K.MODE.foule; i++) { const g = K.spawn(i === 2 ? 'soldat' : 'pillard', LX - 9 + i * 9, LZ + 22, 'chef'); if (g) g.home = [LX - 6 + i * 6, LZ + 20]; } }
    if (D.places.length >= PLACES && D.t > 6) D.t = 6; if (D.t <= 0) D.fin = 'rate';
    /* les gangs se montrent quand on approche */
    for (const n of NOYAU) if (n.etat === 'site') { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < 62) { if (!n.f) garde2(n); else if (!n.libre && K.alive('n' + n.s.id) === 0) { n.libre = true; if (d < 40) G.say('La voie est libre. Prends la balise !', 3.5); } } }
    for (const r of rivaux) rival(r, dt, p, G); if ((croise -= dt) < 0) { croise = 5; if (D.t < DUREE - 150) rencontres(p); }
    /* rôdeurs */
    if ((hordeT -= dt) < 0) { hordeT = K.MODE.foule ? R(24, 40) : R(40, 65); if (K.alive(null) < 2 + K.MODE.foule && K.foes.filter(f => f.live).length < 12) { const a = R(0, 6.28), r = R(32, 42), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = Math.random(); if (H(x, z) > .8 && W.libre(x, z, 1.2)) { const n = q > .55 ? 2 : 1; for (let i = 0; i < n; i++) K.spawn(q > .9 ? 'soldat' : q > .72 ? 'pillard' : 'rodeur', x + i * 1.8, z + i); } } }
    /* porter une balise attire un clan : son signal se capte de loin */
    if (D.noyau && !D.roi && (D.traque -= dt) < 0) { D.traque = K.MODE.foule ? R(55, 75) : R(75, 100); if (dl > 40 && K.foes.filter(f => f.live).length < 11) { const a = R(0, 6.28); let k = 0; for (let i = 0; i < 2 + K.MODE.foule; i++) { const x = p.x + Math.cos(a + i * .16) * 40, z = p.z + Math.sin(a + i * .16) * 40; if (H(x, z) < .8) continue; const f = K.spawn('pillard', x, z, 'traque'); if (f) { f.alerte = 60; f.sait = {x: p.x, z: p.z}; k++; } } if (k) { S.radio(2); G.say('Les Corbeaux ont capté le signal de ta balise !', 3.5); } } }
    /* monter à bord : rester à la porte en tenant la touche */
    const la = D.ouvert && D.noyau && dl < 14.5 && D.places.length < PLACES; if (la && G.tient()) { D.tient += dt; if (D.tient >= MONTE) { D.abord = true; D.places.push('Toi'); D.fin = 'abord'; } } else D.tient = Math.max(0, D.tient - dt * 2);
  }
  if (D.t % 1 > .5 !== D.tic) { D.tic = D.t % 1 > .5; if (dl < 130) W.horloge(D.ouvert ? 'DÉCOLLAGE DANS' : 'HÉLICOPTÈRE DANS', fmt(D.ouvert ? D.t : D.t - PORTES), D.t < 60 ? '#ff5a3a' : D.ouvert ? '#7dff9a' : undefined); if (D.t < 11 && D.tic && play) S.note(78); }
  /* objets */
  const cam = W.camera.position; for (const c of COFFRE) { if (c.t > 0 && c.t < 1) { c.t = Math.min(1, c.t + dt * 2.4); const u = 1 - c.t; c.lid.rotation.x = -1.95 * (1 - u * u * u) * (1 + .12 * Math.sin(c.t * 9) * u); } if (c.vu) { const d = Math.hypot(c.x - cam.x, c.z - cam.z); c.g.visible = c.g.matrixWorldAutoUpdate = d < 100; if (c.on && d < 100) { c.h.scale.setScalar((c.c === 'gris' ? 1 : 1.5) + .3 * Math.sin(T * 3 + c.x)); } } else c.g.visible = false; }
  for (const n of NOYAU) if (n.g.visible) { n.g.position.set(n.x, H(n.x, n.z) + 1.25 + .12 * Math.sin(T * 1.8), n.z); n.g.rotation.y = T * 1.3; }
  for (const c of CIEL) if (c.etat === 'tombe') { c.h -= dt * (c.h > 22 ? 12 : 6); if (c.h <= 0) { c.h = 0; c.etat = 'sol'; c.v.visible = false; c.g.rotation.z = 0; FX.bouffee && [...Array(14)].forEach((_, i) => FX.bouffee(c.x + Math.cos(i), H(c.x, c.z) + .3, c.z + Math.sin(i), {vx: Math.cos(i) * 6, vz: Math.sin(i) * 6, s0: 1, s1: 4, d: 1.6, c: [.6, .5, .4], a: .5, fr: 3})); S.reception('beton'); } c.g.position.set(c.x + Math.sin(T * .8) * c.h * .03, H(c.x, c.z) + c.h, c.z); c.g.rotation.z = Math.sin(T * 1.1) * .08 * Math.min(1, c.h / 10); }
}
export function mort(f, par) { if (f.r) meurs(f.r, par === 'moi' ? 'moi' : par?.r ? par : null); if (f.kind === 'chef') { lacheNoyau(f.x + 2, f.z + 2); if (par === 'moi') { const g = Math.round(600 * mult()); D.sac += g; D.objets.push(['La plaque de Silas', g]); recus([['La plaque de Silas, ' + g, '#ffc23c'], ['Une balise de secours', '#8ff0a8']]); G.say('Silas est tombé !', 4); } else fil('Silas est tombé.'); } else if (par === 'moi' && !f.r) { const g = f.kind === 'lourd' ? 45 : 8; D.sac += g; } }
/* tombé : la seconde chance du mode Paisible */
export function releve() { if (D.chances <= 0 || D.t < 20) return null; D.chances--; const perdu = Math.floor(D.sac / 2); D.sac -= perdu; const p = W.player.position, [x, z] = libre(p.x, p.z, 26, 40); return {x, z, perdu}; }

export function action(p) {
  const out = [], add = (x, z, r, label, act, o) => { const m = Math.hypot(p.x - x, p.z - z); if (m < r) out.push({m, label, act, ...o}); };
  for (const c of COFFRE) if (c.on) add(c.x, c.z, 2.7, 'Ouvrir la ' + NOMC[c.c].toLowerCase(), () => ouvre(c));
  for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') add(n.x, n.z, 2.8, D.noyau ? 'Prendre cette balise pour la vendre' : 'Prendre la balise', () => { const v = Math.round(200 * mult()); n.etat = 'pris'; n.g.visible = false; S.chime(1); W.burst(V3(n.x, H(n.x, n.z) + 1.2, n.z), 50); C.vie = Math.min(1, C.vie + .4); C.bouc = 1; C.plq = Math.min(K.RESERVE, C.plq + 1); D.noyaux++; if (D.noyau) { D.sac += v; D.objets.push(['Balise de secours', v]); recus([['Balise de secours, ' + v, '#8ff0a8']]); } else { D.noyau = true; recus([['Balise de détresse', '#8ff0a8'], ['Ta place dans l\'hélicoptère', '']]); G.say(D.ouvert ? 'Tu as ta balise. Cours à l\'hélicoptère !' : 'Tu as ta balise. Fouille encore, ou va te placer près de la zone d\'évacuation.', 5); } });
  for (const c of CIEL) if (c.etat === 'sol') add(c.x, c.z, 3, 'Ouvrir le largage', () => { c.etat = 'vide'; c.f.on = false; S.coffre(); W.burst(V3(c.x, H(c.x, c.z) + 1.4, c.z), 50); B.jaillit(c.x, c.z, 3, valeur); });
  if (D.ouvert && Math.hypot(p.x - LX, p.z - LZ) < 14.5) { if (!D.noyau) out.push({m: 9, label: 'Il te faut une balise pour monter', act: () => {}}); else if (D.places.length < PLACES) out.push({m: 0, label: 'Reste appuyé pour monter à bord', act: () => {}, k: D.tient / MONTE}); }
  out.sort((a, b) => a.m - b.m); return out[0] || null;
}
/* où aller maintenant ? */
export function objectif(p) {
  const g = (k, t, x, z, h = 2.4) => ({k, t, x, z, y: H(x, z) + h}), dd = q => Math.hypot(q.x - p.x, q.z - p.z);
  if (!D.noyau) { const L = NOYAU.filter(n => n.etat === 'site' || n.etat === 'sol').sort((a, b) => dd(a) - dd(b)); let n = D.but && L.includes(D.but) && dd(D.but) < dd(L[0]) + 25 ? D.but : L[0]; D.but = n; if (n) { const z = n.s && n.etat === 'site' && 'n' + n.s.id, q = z ? K.alive(z) : 0; return q && dd(n) < 34 ? g('garde', `Élimine les gardiens (${q})`, n.x, n.z) : g('noyau', n.etat === 'sol' ? 'Une balise est par terre' : 'Balise, ' + n.s.n.replace(/^L/, 'l'), n.x, n.z); }
    const r = vivants().filter(r => r.noyau).sort((a, b) => dd(a) - dd(b))[0]; if (r) return g('chasse', `Reprends la balise de ${r.nom}`, r.x, r.z); if (D.ouvert) return g('roi', 'Silas a la dernière balise', LX, LZ + 14); return g('attends', 'Attends l\'hélicoptère', LX, LZ + 30); }
  if (D.ouvert) return g('monte', 'Monte à bord', LX, LZ + 11.5, 3);
  const c = [...CIEL.filter(c => c.etat === 'sol' || c.etat === 'tombe'), ...COFFRE.filter(c => c.on)].filter(c => dd(c) < (D.t - PORTES > 60 ? 75 : 30)).sort((a, b) => dd(a) - dd(b) - (a.etat ? 60 : 0) + (b.etat ? 60 : 0))[0]; if (c) return g('butin', c.etat ? 'Largage de matériel' : 'Fouille une caisse', c.x, c.z);
  return g('attends', `Rejoins la zone d'évacuation, hélico dans ${fmt(D.t - PORTES)}`, LX, LZ + 30, 3);
}
export function points(p) {
  const o = []; for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') o.push({k: 'noy', x: n.x, y: H(n.x, n.z) + 2.3, z: n.z, t: `Balise  ${Math.round(Math.hypot(n.x - p.x, n.z - p.z))} m`, far: 420}); for (const c of COFFRE) if (c.on) o.push({k: 'arme', x: c.x, y: H(c.x, c.z) + 1.5, z: c.z, t: NOMC[c.c], far: c.c === 'gris' ? 34 : 55, c: COULC[c.c]}); for (const c of CIEL) if (c.etat === 'sol' || c.etat === 'tombe') o.push({k: 'caps', x: c.x, y: H(c.x, c.z) + 3 + c.h, z: c.z, t: 'Largage', far: 400});
  for (const r of rivaux) if (r.f && r.f.live && !r.f.dying) o.push({k: 'riv' + (r.f.hostile && r.f.cb === p ? ' mechant' : ''), x: r.x, y: H(r.x, r.z) + 2.25, z: r.z, t: r.nom + (r.noyau ? ', a une balise' : ''), far: r.noyau ? 60 : 38}); o.push({k: 'fus', x: LX, y: H(LX, LZ) + 9, z: LZ, t: D.ouvert ? 'Hélicoptère posé' : 'Évacuation', far: 500}); return o;
}
/* la carte */
export function carte(pt) { for (const s of SITES) if (!NOYAU.some(n => n.s === s && n.etat === 'site')) pt(s.x, s.z, '#8d98a0', 4, s.n); for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') pt(n.x, n.z, '#6df09a', 9, n.s && n.etat === 'site' ? n.s.n : 'Balise à terre'); for (const c of CIEL) if (c.etat === 'sol' || c.etat === 'tombe') pt(c.x, c.z, '#ff5a36', 9, 'Largage'); for (const r of vivants()) if (r.noyau) pt(r.x, r.z, '#ff9a5a', 7, r.nom); }
let hudT = ''; const txt = (id, v) => { const e = $(id); v = String(v); if (e.textContent !== v) e.textContent = v; };
export function hud() {
  txt('dT', fmt(D.t)); const e = $('dep'), v = vivants().length, c = (D.t < 60 ? 'vite' : D.ouvert ? 'ouvert' : '') + '|' + D.places.length + '|' + D.noyau + D.noyaux + '|' + v; if (c !== hudT) { hudT = c; e.className = D.t < 60 ? 'vite' : D.ouvert ? 'ouvert' : ''; [...$('dP').children].forEach((q, i) => { q.className = i < D.places.length ? 'pris' : ''; }); $('dN').className = D.noyau ? 'on' : ''; txt('dL', D.ouvert ? PLACES - D.places.length + (PLACES - D.places.length > 1 ? ' places libres' : ' place libre') : 'Hélicoptère : 4 places'); txt('dR', v + (v > 1 ? ' rivaux' : ' rival')); $('dNi').replaceChildren(...Array.from({length: Math.max(1, D.noyaux)}, () => document.createElement('i'))); txt('dNt', D.noyau ? D.noyaux > 1 ? `${D.noyaux} balises en poche` : 'Balise en poche' : 'Sans balise'); }
  txt('dS', D.sac); e.style.setProperty('--m', D.tient / MONTE);
}
/* le résultat, et ce qui va dans la planque */
export function bilan() {
  const ok = D.fin === 'abord', g = ok ? D.sac + 200 : K.MODE.foule ? 0 : Math.round(D.sac * .2); P.parties++; if (ok) { P.departs++; P.record = Math.max(P.record, D.sac); } P.f += g; garde();
  return {ok, titre: ok ? 'Tu es à bord' : D.fin === 'mort' ? 'Tu n\'as pas survécu' : 'Il est parti sans toi', texte: ok ? `La zone s'éloigne sous les pales. À bord avec toi : ${D.places.filter(n => n !== 'Toi').join(', ') || 'personne d\'autre'}.` : D.fin === 'mort' ? 'Tu es tombé avant le départ. Ton sac reste dans la ville.' : 'Le dernier hélicoptère a décollé. Ton sac reste dans la ville.', detail: ok ? `Butin ${D.sac}, prime de départ 200. ${C.kills} élimination${C.kills > 1 ? 's' : ''}, dont ${D.kills} ${D.kills > 1 ? 'rivaux' : 'rival'}.` : g ? `Tu sauves quand même ${g} de provisions.` : `${C.kills} élimination${C.kills > 1 ? 's' : ''}. Ton butin est perdu.`, gain: g, objets: ok ? [...D.objets].sort((a, b) => b[1] - a[1]).slice(0, 5) : []};
}
export const debug = {COFFRE, NOYAU, CIEL, rivaux, capsule, ouvre};
