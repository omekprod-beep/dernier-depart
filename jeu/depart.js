/* Dernier Départ V23 : le mode Départ. Onze minutes, quatre places. Fouiller, trouver un noyau, rejoindre la fusée, monter avant les autres. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import * as FX from './effets.js';
import * as B from './butin.js';
import {coffreF} from './perso.js';
const {scene, H, LX, LZ, SPOTS, GROVE, LIEUX, sm} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), pris = L => L[Math.random() * L.length | 0], $ = id => document.getElementById(id);
export const DUREE = 660, PORTES = 255, PLACES = 4, MONTE = 3.5;
export const D = {on: false, t: DUREE, places: [], sac: 0, objets: [], noyaux: 0, noyau: false, ouvert: false, abord: false, tient: 0, fin: null, kills: 0, chances: 0};
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- la planque : ce qui reste d'une partie à l'autre ---------- */
export const AME = {
  vie: {n: 'Combinaison renforcée', d: '15 points de vie en plus', max: 3, p: 250}, chargeur: {n: 'Grands chargeurs', d: '20 % de balles en plus par chargeur', max: 3, p: 220}, vit: {n: 'Bottes à ressorts', d: 'Tu cours 4 % plus vite', max: 3, p: 260}, gren: {n: 'Ceinture à grenades', d: 'Une grenade de chaque sorte en plus', max: 3, p: 160}, sac: {n: 'Sac blindé', d: 'Ton butin vaut 12 % de plus', max: 3, p: 300}, arme: {n: 'Râtelier', d: 'Une arme de meilleur niveau dès le départ', max: 3, p: 350},
  plasma: {n: 'Pouvoir Plasma', d: 'Une salve qui frappe de loin', max: 1, p: 500}, champ: {n: 'Pouvoir Champ', d: 'Un champ qui te soigne et ralentit les ennemis', max: 1, p: 800, il: 'plasma'}, arc: {n: 'Pouvoir Arc', d: 'La foudre saute d\'un ennemi à l\'autre', max: 1, p: 1200, il: 'champ'}
};
export const P = {f: 0, a: {}, parties: 0, departs: 0, record: 0}; try { const j = JSON.parse(localStorage.getItem('depart-planque')); if (j && typeof j.f === 'number' && isFinite(j.f)) { Object.assign(P, j); P.a = Object.fromEntries(Object.keys(AME).map(k => [k, Math.max(0, Math.min(AME[k].max, j.a?.[k] | 0))])); } } catch (e) {}
const garde = () => { try { localStorage.setItem('depart-planque', JSON.stringify(P)); } catch (e) {} }, niv = k => P.a[k] || 0;
export const prix = k => Math.round(AME[k].p * 1.6 * (1 + niv(k) * .8) / 10) * 10;
export function achete(k) { const a = AME[k]; if (niv(k) >= a.max || P.f < prix(k) || a.il && !niv(a.il)) return false; P.f -= prix(k); P.a[k] = niv(k) + 1; garde(); return true; }

/* ---------- les lieux ---------- */
const BANDE = {port: [['pillard', 4]], centrale: [['squelette', 3], ['archer', 1]], epaves: [['ours', 1], ['squelette', 1]], obs: [['archer', 2], ['squelette', 1]], villas: [['loup', 3], ['pillard', 1]], marche: [['pillard', 3], ['loup', 1]], luna: [['pillard', 3], ['archer', 1]], cercle: [['squelette', 2], ['loup', 1]], colosses: [['ours', 1], ['archer', 1]], diner: [['pillard', 4]]};
const SITES = [...LIEUX.map(l => ({id: l.id, n: l.n, x: l.x, z: l.z, r: l.id === 'obs' ? 13 : l.r || 26})), {id: 'cercle', n: 'Le grand cercle', x: SPOTS[2].x, z: SPOTS[2].z, r: 13}, {id: 'colosses', n: 'Le cimetière des colosses', x: GROVE.x, z: GROVE.z, r: 13}, {id: 'diner', n: 'Le diner', x: SPOTS[1].x, z: SPOTS[1].z, r: 15}];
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
let porte = null; const accessible = (x, z) => loin(porte ||= champ('fusee', LX, LZ + 12, true), x, z) < 60000;
function libre(x, z, r0, r1, m = 1.1) { for (let e = 0; e < 90; e++) { const a = R(0, 6.283), r = r0 + (r1 - r0) * Math.sqrt(Math.random()) * Math.min(1, .3 + e / 40), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (H(u, v) > 1 && W.libre(u, v, m) && accessible(u, v)) return [u, v]; } return K.place(x, z); }

/* ---------- objets posés dans la ville ---------- */
const NC = {rouge: 5, bleu: 8}, NOMC = {gris: 'Coffre', bleu: 'Coffre à atouts', rouge: 'Coffre rouge'}, COULC = {gris: '#dfe6ea', bleu: '#5ab8ff', rouge: '#ff6048'}; const COFFRE = [], NOYAU = [], CIEL = []; const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const noyauG = () => { const g = new THREE.Group(), v = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color(1.2, 5, 6)})), b = W.glow(.5, 2.2, 2.8, 2.2); for (const y of [-.34, .34]) { const o = new THREE.Mesh(cyl(.22, .26, .16), W.M.laiton); o.position.y = y; g.add(o); } for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(cyl(.02, .02, .6, 8), W.M.chrome); o.position.set(Math.cos(i * 1.571) * .22, 0, Math.sin(i * 1.571) * .22); g.add(o); } g.add(v, b); g.visible = false; scene.add(g); return g; };
export const pret = (async () => { await B.pret; for (let i = 0; i < 40; i++) { const t = i < NC.rouge ? 'rouge' : i < NC.rouge + NC.bleu ? 'bleu' : 'gris', g = new THREE.Group(), {g: m, lid} = await coffreF(t), h = W.glow(...m.userData.lum, t === 'gris' ? 1 : 1.5); m.scale.setScalar(.85); h.position.y = .8; g.add(m, h); g.visible = false; scene.add(g); COFFRE.push({g, m, c: t, h, lid, on: false, x: 0, z: 0, q: 0, t: 0}); } for (let i = 0; i < 7; i++) NOYAU.push({g: noyauG(), etat: 'non', x: 0, z: 0, s: null, par: null, f: null}); })();
for (let i = 0; i < 2; i++) { const g = new THREE.Group(), add = (q, m, y, rx = 0) => { const o = new THREE.Mesh(q, m); o.position.y = y; o.rotation.x = rx; o.castShadow = true; g.add(o); return o; }; add(cyl(.8, .8, 1.7, 32), W.M.creme, 1); add(cyl(.25, .8, .7, 32), W.M.rouge, 2.2); add(cyl(.84, .84, .14, 32), W.M.rouge, .6); add(cyl(.84, .84, .14, 32), W.M.laiton, 1.5); add(cyl(.9, .6, .2, 32), W.M.iron, .1); const v = new THREE.Mesh(new THREE.SphereGeometry(3, 28, 10, 0, 6.2832, 0, 1.25), new THREE.MeshStandardMaterial({color: 0xc23a22, side: THREE.DoubleSide, roughness: .9})); v.position.y = 5; v.scale.y = .7; g.add(v); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, o = add(cyl(.012, .012, 3.9, 4), W.M.dark, 4); o.position.set(Math.cos(a) * 1.4, 4, Math.sin(a) * 1.4); o.rotation.set(Math.sin(a) * .72, 0, -Math.cos(a) * .72); } g.visible = false; scene.add(g); CIEL.push({g, v, etat: 'non', x: 0, z: 0, h: 0}); }

/* ---------- le butin ---------- */
const VAL = [['Boîte de pêches de 1987', 30], ['Lait en poudre lunaire', 40], ['Cassette de la radio d\'Aube', 55], ['Lunettes de star', 60], ['Montre de l\'ancien maire', 90], ['Médaille de pilote', 110], ['Poupée à réacteur', 130], ['Bague en titane', 160], ['Disque d\'or de Mars', 220], ['Plan secret de la fusée', 280]];
const mult = () => 1 + .12 * niv('sac');
function valeur(q) { const [n, v] = VAL[Math.min(VAL.length - 1, Math.max(0, Math.floor(R(0, 5) + q * 1.7)))], g = Math.round(v * mult() / 5) * 5; return [n, g]; }
let recT = 0; const recus = L => { clearTimeout(recT); recT = setTimeout(() => $('recu').classList.remove('on'), 4200); const e = $('recu'); e.replaceChildren(...L.map(([t, c]) => { const b = document.createElement('b'); b.textContent = t; if (c) b.style.color = c; return b; })); e.classList.add('on'); };
/* le coffre reste ouvert, tout ce qu'il contient saute autour et attend le joueur */
function ouvre(c) { c.on = false; c.t = .01; c.h.visible = false; S.coffre(); B.jaillit(c.x, c.z, c.q, valeur, c.c === 'bleu'); D.coffres++; }
let der = []; const recu1 = (t, c) => { der = der.filter(q => q.t > performance.now() - 2600).slice(-3); der.push({t: performance.now(), L: [t, c]}); recus(der.map(q => q.L)); };
B.branche({recu: recu1, tresor: ([n, g]) => { D.sac += g; D.objets.push([n, g]); }, atout: a => G.say(a.n + ' : ' + a.d.toLowerCase() + '.', 4)});

/* ---------- les autres survivants ---------- */
const NOMS = [['Vasco', 0], ['Mira', 1], ['Le Docteur', 2], ['Zed', 1], ['Rosalie', 0], ['Capitaine Bô', 2], ['Tina Volt', 1]]; /* 0 prudent, 1 bagarreur, 2 malin */
export const rivaux = [];
const fil = t => { const e = $('fil'), b = document.createElement('p'); b.textContent = t; e.prepend(b); while (e.children.length > 4) e.lastChild.remove(); setTimeout(() => b.classList.add('vieux'), 6500); };
const vivants = () => rivaux.filter(r => r.vie > 0 && !r.abord);
function choisis(r) {
  r.pause = 0; const N = NOYAU.filter(n => n.etat === 'site' || n.etat === 'sol');
  if (r.noyau) { r.but = 'fusee'; r.k = 'fusee'; r.bx = LX; r.bz = LZ + 12; }
  else if (r.fouille > 0) { const L = COFFRE.filter(c => c.on && !c.vise).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z)), c = L[Math.random() * Math.min(3, L.length) | 0]; if (!c) { r.fouille = 0; return choisis(r); } c.vise = r; r.c = c; r.but = 'coffre'; r.k = 'c' + COFFRE.indexOf(c); r.bx = c.x; r.bz = c.z; }
  else if (N.length && r.essais < 3) { const n = N.sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[N.length > 1 && Math.random() < .3 ? 1 : 0]; r.but = 'noyau'; r.n = n; r.k = 'n' + NOYAU.indexOf(n) + n.etat; r.bx = n.x; r.bz = n.z; }
  else { r.but = 'guet'; r.k = 'guet' + (r.i % 3); const a = [-.9, 0, .9][r.i % 3]; r.bx = LX + Math.sin(a) * 25; r.bz = LZ + 6 + Math.cos(a) * 25; }
}
function lacheNoyau(x, z) { const n = NOYAU.find(q => q.etat === 'porte' && q.par === 'x') || NOYAU.find(q => q.etat === 'non'); if (!n) return; [x, z] = K.place(x, z); Object.assign(n, {etat: 'sol', x, z, par: null}); delete champs['n' + NOYAU.indexOf(n) + 'sol']; n.g.visible = true; }
function meurs(r, par) { if (r.vie <= 0) return; r.vie = 0; const qui = par === 'moi' ? 'Tu as éliminé ' + r.nom : par?.r ? par.r.nom + ' a éliminé ' + r.nom : r.nom + ' n\'a pas survécu'; fil(qui + (r.noyau ? '. Son noyau est par terre !' : '.')); if (par === 'moi') { D.kills++; D.sac += Math.round(r.sac * mult()); if (r.sac) recus([[`Sac de ${r.nom}, ${Math.round(r.sac * mult())}`, '#ffd98a']]); } if (r.noyau) { r.noyau = false; const n = NOYAU.find(q => q.par === r); if (n) n.par = 'x'; lacheNoyau(r.x, r.z); } if (r.c) r.c.vise = null; r.f = null; }
function rival(r, dt, p, G) {
  if (r.vie <= 0 || r.abord) return; const d = Math.hypot(r.x - p.x, r.z - p.z);
  if (r.f) { const f = r.f; if (!f.live || f.dying) { r.f = null; if (r.vie > 0) meurs(r, null); return; } r.x = f.x; r.z = f.z; r.vie = f.hp / f.max; if (d > 95) { f.live = false; K.rends(f); r.f = null; } }
  else if (d < 74) { const f = K.spawn('rival', r.x, r.z, 'r' + r.i); if (f) { f.camp = 'r' + r.i; f.r = r; f.doux = r.car !== 1; f.hp = f.max * r.vie; r.f = f; f.mene = (q, t) => mene(r, t); f.nom = r.nom; } }
  const G0 = champ(r.k, r.bx, r.bz), l = loin(G0, r.x, r.z), T = D.t;
  if (!G0.pret) return; if (l > 60000 && !r.f) { const q = libre(r.x, r.z, 2, 22); r.x = q[0]; r.z = q[1]; }
  if (l > (r.but === 'fusee' ? D.ouvert ? 3 : 20 : 2.6)) { if (!r.f && pente(G0, r.x, r.z)) { const v = 4.7 * dt; r.x += pas.x * v; r.z += pas.z * v; } r.pause = 0; if (r.but === 'coffre' && !r.c.on || r.but === 'noyau' && r.n.etat !== 'site' && r.n.etat !== 'sol') { r.c = null; choisis(r); } return; }
  r.pause += dt;
  if (r.but === 'coffre') { if (!r.c.on) { choisis(r); return; } if (r.pause > 3.5) { r.c.on = false; r.c.t = .01; r.c.h.visible = false; r.c.vise = null; r.c = null; r.sac += 40 + Math.random() * 120 | 0; r.fouille--; choisis(r); } }
  else if (r.but === 'noyau') { const n = r.n; if (n.etat !== 'site' && n.etat !== 'sol') { choisis(r); return; } const vus = n.s && K.alive('n' + n.s.id) > 0, garde = n.etat === 'site' && !n.libre; if (vus) { r.pause = 0; if ((r.siege = (r.siege || 0) + dt) > 40) { r.essais++; r.siege = 0; choisis(r); } return; } if (r.pause < (garde ? 16 + r.i * 2 : 2.5) || d < 74 && garde) return; if (garde && Math.random() < .1 && vivants().length > 4) { r.essais++; meurs(r, null); return; } n.etat = 'porte'; n.par = r; n.g.visible = false; r.noyau = true; fil(`${r.nom} a pris le noyau ${n.s ? DE[n.s.id] : ''}.`); choisis(r); }
  else if (r.but === 'fusee' && D.ouvert) { const pr = D.places.length < (T < 25 ? PLACES : PLACES - 1); if (pr && r.pause > 24 + (r.i % 7) * 8 && !(d < 60 && r.f && r.f.hostile && r.f.vue)) { D.places.push(r.nom); r.abord = true; r.noyau = false; const n = NOYAU.find(q => q.par === r); if (n) { n.etat = 'abord'; n.par = null; } if (r.f) { r.f.live = false; K.rends(r.f); r.f = null; } S.porte(); const q = PLACES - D.places.length; fil(`${r.nom} est à bord.`); G.say(q ? `${r.nom} vient de monter. Il reste ${q} place${q > 1 ? 's' : ''}.` : 'La fusée est pleine.', 4.5); } }
}
const DE = {port: 'du port', centrale: 'de la centrale', epaves: 'du cimetière des fusées', obs: 'de l\'observatoire', villas: 'des villas', marche: 'du marché', luna: 'de Luna Park', cercle: 'du grand cercle', colosses: 'des colosses', diner: 'du diner'}, zero = {x: 0, z: 0};
function mene(r, dt) { const g = champs[r.k]; if (!g || loin(g, r.x, r.z) <= (r.but === 'fusee' ? D.ouvert ? 3 : 20 : 2.4) || !pente(g, r.x, r.z)) return zero; return pas; }
/* deux survivants qui se croisent loin du joueur règlent leurs comptes */
let croise = 0; function rencontres(p) { const L = vivants().filter(r => !r.f && Math.hypot(r.x - p.x, r.z - p.z) > 80); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.hypot(a.x - b.x, a.z - b.z) > 13 || a.paix === b.i || Math.random() > (a.car === 1 || b.car === 1 ? .3 : .12)) { if (Math.hypot(a.x - b.x, a.z - b.z) < 13) a.paix = b.i; continue; } if (vivants().length <= 5) return; const [g, q] = Math.random() * (.6 + a.vie) > Math.random() * (.6 + b.vie) ? [a, b] : [b, a]; g.vie = Math.max(.3, g.vie - .35); meurs(q, {r: g}); return; } }

/* ---------- une partie ---------- */
let annonces = [], hordeT = 0, tirT = 0, G = null;
export function reset(jeu) {
  G = jeu; Object.assign(D, {t: DUREE, places: [], sac: 0, objets: [], noyau: false, noyaux: 0, ouvert: false, abord: false, tient: 0, fin: null, kills: 0, coffres: 0, recu: null, roi: false, chances: K.MODE.foule ? 0 : 1, but: null}); for (const k in champs) if (k !== 'fusee') delete champs[k]; annonces = []; hordeT = 40; $('fil').replaceChildren(); $('recu').classList.remove('on');
  for (const c of COFFRE) { c.on = false; c.g.visible = false; c.t = 0; c.vu = false; c.lid.rotation.x = 0; c.vise = null; } for (const n of NOYAU) Object.assign(n, {etat: 'non', s: null, par: null, f: null, libre: false}), n.g.visible = false; for (const c of CIEL) { c.etat = 'non'; c.g.visible = false; } rivaux.length = 0;
}
export function commence(jeu) {
  reset(jeu); D.on = true; K.melee(true); D.traque = 45; const O = [...LIEUX].sort(() => Math.random() - .5), dep = O[0], a = Math.atan2(-dep.x, -20 - dep.z); let q = null; for (const r of [36, 42, 30, 48, 24]) { q = [dep.x + Math.sin(a) * r, dep.z + Math.cos(a) * r]; if (H(...q) > 1 && accessible(...q) && W.libre(...q, 1)) break; } q = libre(...q, 0, 8); D.depart = dep;
  /* cinq noyaux : aucun dans le quartier du départ, le premier à un ou deux quartiers de là */
  const proche = [...SITES].filter(s => s.id !== dep.id && Math.hypot(s.x - q[0], s.z - q[1]) > 75).sort((a, b) => Math.hypot(a.x - q[0], a.z - q[1]) - Math.hypot(b.x - q[0], b.z - q[1])), S0 = [proche[Math.random() * 2 | 0]]; for (const s of [...SITES].sort(() => Math.random() - .5)) if (S0.length < 5 && s.id !== dep.id && !S0.includes(s) && S0.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 62)) S0.push(s); S0.forEach((s, i) => { const n = NOYAU[i], [x, z] = libre(s.x, s.z, 0, s.r * .55, 1.3); Object.assign(n, {etat: 'site', s, x, z}); n.g.visible = true; FX.colonnes.push({x: x + 1.4, y: H(x, z), z: z + 1, c: [.12, .62, .74], k: .8, n, get on() { return n.etat === 'site'; }}); });
  /* les coffres : plus beaux dans les quartiers, plus nombreux près du départ */
  /* cinq rouges chez les gardiens des noyaux, huit bleus dans des quartiers tous différents, le reste en gris */
  const pose = (x, z, r, col) => { const c = COFFRE.find(c => !c.vu && c.c === col); if (!c) return; const qu = col === 'rouge' ? 2 + (Math.random() < .35) : col === 'bleu' ? 1 : (Math.random() < .3) | 0; let u, v, e = 0; do [u, v] = libre(x, z, 2, r + e, 1.2); while (COFFRE.some(c => c.on && Math.hypot(c.x - u, c.z - v) < 7) && ++e < 6); if (e > 5) return; Object.assign(c, {on: true, vu: true, x: u, z: v, q: qu}); c.g.position.set(u, H(u, v), v); c.g.rotation.y = R(0, 6.28); c.h.visible = true; };
  pose(q[0], q[1], 14, 'gris'); pose(q[0], q[1], 22, 'bleu'); for (const s of S0) pose(s.x, s.z, s.r, 'rouge'); for (const s of [...SITES].filter(s => s.id !== dep.id).sort((a, b) => S0.includes(a) - S0.includes(b) + (Math.random() - .5) * .8).slice(0, 7)) pose(s.x, s.z, s.r + 4, 'bleu'); for (const s of SITES) for (let k = 0; k < 2; k++) pose(s.x, s.z, s.r + 6, 'gris'); for (const [x, z] of [[0, 20], [0, -20], [30, 30], [-30, 20], [-70, -20], [80, -60], [70, 60], [-60, 90], [50, 110]]) pose(x, z, 18, 'gris');
  /* sept rivaux, chacun à un coin de la ville */
  const L = [...LIEUX.filter(l => l !== dep), {x: SPOTS[0].x, z: SPOTS[0].z}, {x: SPOTS[1].x, z: SPOTS[1].z}].filter(l => Math.hypot(l.x - q[0], l.z - q[1]) > 85); NOMS.forEach(([nom, car], k) => { const l = L[k % L.length], [x, z] = libre(l.x, l.z, 12, 38); rivaux.push({i: k, nom, car, x, z, vie: 1, sac: 20, fouille: 2 + (Math.random() * 3 | 0), noyau: false, essais: 0, f: null, abord: false, pause: 0}); }); rivaux.forEach(choisis);
  /* ton équipement */
  C.pv = 1 + .15 * niv('vie'); C.chargeur = 1 + .2 * niv('chargeur'); C.vit = 1 + .04 * niv('vit'); C.leth = {k: 'frag', n: 1 + niv('gren')}; C.tact = {k: 'fumi', n: 1 + niv('gren')}; C.niv = [0, 0, 0, 0]; C.dons = niv('arc') ? 3 : niv('champ') ? 2 : niv('plasma') ? 1 : 0; if (niv('arme')) { C.sac[1] = true; C.niv[0] = niv('arme') > 1 ? 1 : 0; if (niv('arme') > 2) { C.sac[2] = true; C.niv[2] = 1; } } C.mag = K.FEUX.map((_, j) => K.cap(j)); C.res = K.FEUX.map((A, j) => Math.ceil(A.res * (C.sac[j] ? .6 : .3)));
  /* des armes posées au sol un peu partout, pour ne jamais atterrir les mains vides */
  B.seme([...SITES.flatMap(s => [[s, 0], [s, 0], [s, 1]]).map(([s, k]) => [...libre(s.x, s.z, 3, s.r + 6, .8), k]), ...[[0, 30], [0, -30], [26, 0], [-26, 6]].map(([x, z]) => [...libre(x, z, 0, 12, .8), 0])]);
  return {x: q[0], z: q[1], ry: Math.atan2(-q[0], -q[1])};
}
/* à l'ouverture, il y a toujours des survivants qui foncent vers la fusée, noyau en main */
function retardataires(p) { const m = 4 - vivants().length; const N2 = ['Pavel', 'Sœur Acier', 'Loulou', 'Ingrid']; for (let i = 0; i < m; i++) { const a = R(-2.2, 2.2), [x, z] = libre(LX + Math.sin(a) * 120, LZ + Math.cos(a) * 120, 0, 25); if (Math.hypot(x - p.x, z - p.z) < 40) continue; const r = {i: 7 + i, nom: N2[i], car: i % 3, x, z, vie: 1, sac: 90 + i * 40, fouille: 0, noyau: true, essais: 9, f: null, abord: false, pause: 0}; rivaux.push(r); choisis(r); } for (const r of vivants()) { r.fouille = 0; if (!r.noyau) { r.noyau = true; if (r.c) r.c.vise = null; r.c = null; choisis(r); } } G.later(6.5, () => { if (D.on) G.say('D\'autres survivants foncent vers la fusée !', 4.5); }); }
export function arrete() { D.on = false; K.melee(false); }
const garde2 = n => { if (n.libre || n.f || n.etat !== 'site') return; n.f = 1; const B = BANDE[n.s.id], z = 'n' + n.s.id; let a = R(0, 6); for (const [k, c] of B) for (let i = 0; i < c - (K.MODE.foule || c < 3 ? 0 : 1); i++) { a += 1.9; const f = K.spawn(k, n.x + Math.cos(a) * R(5, 10), n.z + Math.sin(a) * R(5, 10), z); if (f) f.home = [n.x + Math.cos(a) * 4, n.z + Math.sin(a) * 4]; } };
function capsule(x, z) { const c = CIEL.find(q => q.etat === 'non'); if (!c) return; [x, z] = libre(x, z, 3, 20, 2); Object.assign(c, {etat: 'tombe', x, z, h: 130}); c.g.visible = true; c.v.visible = true; FX.colonnes.push(c.f = {x, y: H(x, z), z, c: [.8, .16, .07], k: .9, on: true}); S.horn(); G.say('Une capsule de ravitaillement tombe du ciel. Suis la fumée rouge.', 5); }

export function update(dt, T, p, play) { chemins();
  if (!D.on) return; const dl = Math.hypot(p.x - LX, p.z - LZ);
  if (play && !D.abord && !C.lock) {
    const t0 = D.t; D.t = Math.max(0, D.t - dt); const passe = s => t0 > s && D.t <= s;
    if (passe(500) || passe(330)) { const s = pris(SITES.filter(s => Math.hypot(s.x - p.x, s.z - p.z) < 170 && Math.hypot(s.x - p.x, s.z - p.z) > 40)) || SITES[7]; capsule((s.x + p.x) / 2, (s.z + p.z) / 2); }
    if (passe(PORTES + 45)) G.say('Les portes de la fusée ouvrent dans quarante-cinq secondes.', 5);
    if (passe(PORTES)) { D.ouvert = true; S.horn(); G.say('Les portes sont ouvertes ! Le Roi Ferraille garde la passerelle.', 6); retardataires(p); }
    if (passe(120)) { S.horn(); G.say('Deux minutes. Les moteurs chauffent.', 5); } if (passe(60)) { S.horn(); G.say('Une minute ! Cours !', 4); } if (passe(30)) { S.horn(); G.say('Trente secondes !', 3); }
    if (D.ouvert && !D.roi && dl < 105) { D.roi = true; const f = K.spawn('roi', LX + 3, LZ + 17, 'roi'); if (f) { f.hp = f.max = K.MODE.foule ? 80 : 50; f.home = [LX, LZ + 16]; } for (let i = 0; i < 2 + K.MODE.foule; i++) { const g = K.spawn('pillard', LX - 9 + i * 9, LZ + 22, 'roi'); if (g) g.home = [LX - 6 + i * 6, LZ + 20]; } }
    if (D.places.length >= PLACES && D.t > 6) D.t = 6; if (D.t <= 0) D.fin = 'rate';
    /* les gangs se montrent quand on approche */
    for (const n of NOYAU) if (n.etat === 'site') { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < 62) { if (!n.f) garde2(n); else if (!n.libre && K.alive('n' + n.s.id) === 0) { n.libre = true; if (d < 40) G.say('La voie est libre. Prends le noyau !', 3.5); } } }
    for (const r of rivaux) rival(r, dt, p, G); if ((croise -= dt) < 0) { croise = 5; if (D.t < DUREE - 150) rencontres(p); }
    /* rôdeurs */
    if ((hordeT -= dt) < 0) { hordeT = K.MODE.foule ? R(24, 40) : R(40, 65); if (K.alive(null) < 2 + K.MODE.foule && K.foes.filter(f => f.live).length < 12) { const a = R(0, 6.28), r = R(32, 42), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = Math.random(); if (H(x, z) > .8 && W.libre(x, z, 1.2)) K.spawn(W.wood(x, z) > .4 ? (q > .5 ? 'loup' : 'squelette') : q > .6 ? 'loup' : q > .4 ? 'archer' : 'pillard', x, z); } }
    /* porter un noyau attire les Pillards */
    if (D.noyau && !D.roi && (D.traque -= dt) < 0) { D.traque = K.MODE.foule ? R(55, 75) : R(75, 100); if (dl > 40 && K.foes.filter(f => f.live).length < 11) { const a = R(0, 6.28); let k = 0; for (let i = 0; i < 2 + K.MODE.foule; i++) { const x = p.x + Math.cos(a + i * .16) * 40, z = p.z + Math.sin(a + i * .16) * 40; if (H(x, z) < .8) continue; const f = K.spawn(i === 2 ? 'loup' : 'pillard', x, z, 'traque'); if (f) { f.alerte = 60; k++; } } if (k) { S.horn(); G.say('Les Pillards ont repéré ton noyau !', 3.5); } } }
    /* monter à bord : rester à la porte en tenant la touche */
    const la = D.ouvert && D.noyau && dl < 14.5 && D.places.length < PLACES; if (la && G.tient()) { D.tient += dt; if (D.tient >= MONTE) { D.abord = true; D.places.push('Toi'); D.fin = 'abord'; } } else D.tient = Math.max(0, D.tient - dt * 2);
  }
  if (D.t % 1 > .5 !== D.tic) { D.tic = D.t % 1 > .5; if (dl < 130 || !D.ouvert) W.horloge(D.ouvert ? 'EMBARQUEMENT' : 'DÉPART DANS', fmt(D.t), D.t < 60 ? '#ff5a3a' : D.ouvert ? '#7dff9a' : undefined); if (D.t < 11 && D.tic && play) S.note(78); }
  /* objets */
  const cam = W.camera.position; for (const c of COFFRE) { if (c.t > 0 && c.t < 1) { c.t = Math.min(1, c.t + dt * 2.4); const u = 1 - c.t; c.lid.rotation.x = -1.95 * (1 - u * u * u) * (1 + .12 * Math.sin(c.t * 9) * u); } if (c.vu) { const d = Math.hypot(c.x - cam.x, c.z - cam.z); c.g.visible = c.g.matrixWorldAutoUpdate = d < 100; if (c.on && d < 100) { c.h.scale.setScalar((c.c === 'gris' ? 1 : 1.5) + .3 * Math.sin(T * 3 + c.x)); } } else c.g.visible = false; }
  for (const n of NOYAU) if (n.g.visible) { n.g.position.set(n.x, H(n.x, n.z) + 1.25 + .12 * Math.sin(T * 1.8), n.z); n.g.rotation.y = T * 1.3; }
  for (const c of CIEL) if (c.etat === 'tombe') { c.h -= dt * (c.h > 22 ? 12 : 6); if (c.h <= 0) { c.h = 0; c.etat = 'sol'; c.v.visible = false; FX.bouffee && [...Array(14)].forEach((_, i) => FX.bouffee(c.x + Math.cos(i), H(c.x, c.z) + .3, c.z + Math.sin(i), {vx: Math.cos(i) * 6, vz: Math.sin(i) * 6, s0: 1, s1: 4, d: 1.6, c: [.6, .5, .4], a: .5, fr: 3})); S.reception('beton'); } c.g.position.set(c.x + Math.sin(T * .8) * c.h * .03, H(c.x, c.z) + c.h, c.z); c.g.rotation.z = Math.sin(T * 1.1) * .08 * Math.min(1, c.h / 10); }
}
export function mort(f, par) { if (f.r) meurs(f.r, par === 'moi' ? 'moi' : par?.r ? par : null); if (f.kind === 'roi') { lacheNoyau(f.x + 2, f.z + 2); if (par === 'moi') { const g = Math.round(600 * mult()); D.sac += g; D.objets.push(['Trophée du Roi Ferraille', g]); recus([['Trophée du Roi Ferraille, ' + g, '#ffc23c'], ['Un noyau de secours', '#7cf2ff']]); G.say('Le Roi est tombé !', 4); } else fil('Le Roi Ferraille est tombé.'); } else if (par === 'moi' && !f.r) { const g = f.kind === 'ours' ? 45 : 8; D.sac += g; } }
/* tombé : la seconde chance du mode Paisible */
export function releve() { if (D.chances <= 0 || D.t < 20) return null; D.chances--; const perdu = Math.floor(D.sac / 2); D.sac -= perdu; const p = W.player.position, [x, z] = libre(p.x, p.z, 26, 40); return {x, z, perdu}; }

export function action(p) {
  const out = [], add = (x, z, r, label, act, o) => { const m = Math.hypot(p.x - x, p.z - z); if (m < r) out.push({m, label, act, ...o}); };
  for (const c of COFFRE) if (c.on) add(c.x, c.z, 2.7, c.c === 'gris' ? 'Ouvrir le coffre' : 'Ouvrir le ' + NOMC[c.c].toLowerCase(), () => ouvre(c));
  for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') add(n.x, n.z, 2.8, D.noyau ? 'Prendre ce noyau pour le vendre' : 'Prendre le noyau', () => { const v = Math.round(200 * mult()); n.etat = 'pris'; n.g.visible = false; S.chime(1); W.burst(V3(n.x, H(n.x, n.z) + 1.2, n.z), 50); C.vie = Math.min(1, C.vie + .4); C.bouc = 1; C.plq = Math.min(K.RESERVE, C.plq + 1); D.noyaux++; if (D.noyau) { D.sac += v; D.objets.push(['Noyau de secours', v]); recus([['Noyau de secours, ' + v, '#7cf2ff']]); } else { D.noyau = true; recus([['Noyau d\'énergie', '#7cf2ff'], ['Ton billet pour la fusée', '']]); G.say(D.ouvert ? 'Tu as ton noyau. Cours à la fusée !' : 'Tu as ton noyau. Fouille encore, ou va te placer près de la fusée.', 5); } });
  for (const c of CIEL) if (c.etat === 'sol') add(c.x, c.z, 3, 'Ouvrir la capsule', () => { c.etat = 'vide'; c.f.on = false; S.coffre(); W.burst(V3(c.x, H(c.x, c.z) + 1.4, c.z), 50); B.jaillit(c.x, c.z, 3, valeur); });
  if (D.ouvert && Math.hypot(p.x - LX, p.z - LZ) < 14.5) { if (!D.noyau) out.push({m: 9, label: 'Il te faut un noyau pour monter', act: () => {}}); else if (D.places.length < PLACES) out.push({m: 0, label: 'Reste appuyé pour monter à bord', act: () => {}, k: D.tient / MONTE}); }
  out.sort((a, b) => a.m - b.m); return out[0] || null;
}
/* où aller maintenant ? */
export function objectif(p) {
  const g = (k, t, x, z, h = 2.4) => ({k, t, x, z, y: H(x, z) + h}), dd = q => Math.hypot(q.x - p.x, q.z - p.z);
  if (!D.noyau) { const L = NOYAU.filter(n => n.etat === 'site' || n.etat === 'sol').sort((a, b) => dd(a) - dd(b)); let n = D.but && L.includes(D.but) && dd(D.but) < dd(L[0]) + 25 ? D.but : L[0]; D.but = n; if (n) { const z = n.s && n.etat === 'site' && 'n' + n.s.id, q = z ? K.alive(z) : 0; return q && dd(n) < 34 ? g('garde', `Élimine les gardiens (${q})`, n.x, n.z) : g('noyau', n.etat === 'sol' ? 'Un noyau est par terre' : 'Noyau, ' + n.s.n.replace(/^L/, 'l'), n.x, n.z); }
    const r = vivants().filter(r => r.noyau).sort((a, b) => dd(a) - dd(b))[0]; if (r) return g('chasse', `Reprends le noyau de ${r.nom}`, r.x, r.z); if (D.ouvert) return g('roi', 'Le Roi Ferraille a le dernier noyau', LX, LZ + 14); return g('attends', 'Attends l\'ouverture des portes', LX, LZ + 30); }
  if (D.ouvert) return g('monte', 'Monte à bord', LX, LZ + 11.5, 3);
  const c = [...CIEL.filter(c => c.etat === 'sol' || c.etat === 'tombe'), ...COFFRE.filter(c => c.on)].filter(c => dd(c) < (D.t - PORTES > 60 ? 75 : 30)).sort((a, b) => dd(a) - dd(b) - (a.etat ? 60 : 0) + (b.etat ? 60 : 0))[0]; if (c) return g('butin', c.etat ? 'Capsule de ravitaillement' : 'Fouille un coffre', c.x, c.z);
  return g('attends', `Rejoins la fusée, portes dans ${fmt(D.t - PORTES)}`, LX, LZ + 30, 3);
}
export function points(p) {
  const o = []; for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') o.push({k: 'noy', x: n.x, y: H(n.x, n.z) + 2.3, z: n.z, t: `Noyau  ${Math.round(Math.hypot(n.x - p.x, n.z - p.z))} m`, far: 420}); for (const c of COFFRE) if (c.on) o.push({k: 'arme', x: c.x, y: H(c.x, c.z) + 1.5, z: c.z, t: NOMC[c.c], far: c.c === 'gris' ? 34 : 55, c: COULC[c.c]}); for (const c of CIEL) if (c.etat === 'sol' || c.etat === 'tombe') o.push({k: 'caps', x: c.x, y: H(c.x, c.z) + 3 + c.h, z: c.z, t: 'Capsule', far: 400});
  for (const r of rivaux) if (r.f && r.f.live && !r.f.dying) o.push({k: 'riv' + (r.f.hostile && r.f.cb === p ? ' mechant' : ''), x: r.x, y: H(r.x, r.z) + 2.25, z: r.z, t: r.nom + (r.noyau ? ', a un noyau' : ''), far: r.noyau ? 60 : 38}); o.push({k: 'fus', x: LX, y: H(LX, LZ) + 9, z: LZ, t: D.ouvert ? 'Fusée ouverte' : 'Fusée', far: 500}); return o;
}
/* la carte */
export function carte(pt) { for (const s of SITES) if (!NOYAU.some(n => n.s === s && n.etat === 'site')) pt(s.x, s.z, '#8d98a0', 4, s.n); for (const n of NOYAU) if (n.etat === 'site' || n.etat === 'sol') pt(n.x, n.z, '#5fe8ff', 9, n.s && n.etat === 'site' ? n.s.n : 'Noyau à terre'); for (const c of CIEL) if (c.etat === 'sol' || c.etat === 'tombe') pt(c.x, c.z, '#ff5a36', 9, 'Capsule'); for (const r of vivants()) if (r.noyau) pt(r.x, r.z, '#ff9a5a', 7, r.nom); }
let hudT = ''; const txt = (id, v) => { const e = $(id); v = String(v); if (e.textContent !== v) e.textContent = v; };
export function hud() {
  txt('dT', fmt(D.t)); const e = $('dep'), v = vivants().length, c = (D.t < 60 ? 'vite' : D.ouvert ? 'ouvert' : '') + '|' + D.places.length + '|' + D.noyau + D.noyaux + '|' + v; if (c !== hudT) { hudT = c; e.className = D.t < 60 ? 'vite' : D.ouvert ? 'ouvert' : ''; [...$('dP').children].forEach((q, i) => { q.className = i < D.places.length ? 'pris' : ''; }); $('dN').className = D.noyau ? 'on' : ''; txt('dL', D.ouvert ? PLACES - D.places.length + (PLACES - D.places.length > 1 ? ' places libres' : ' place libre') : 'Fusée : 4 places, portes fermées'); txt('dR', v + (v > 1 ? ' rivaux' : ' rival')); $('dNi').replaceChildren(...Array.from({length: Math.max(1, D.noyaux)}, () => document.createElement('i'))); txt('dNt', D.noyau ? D.noyaux > 1 ? `${D.noyaux} noyaux en poche` : 'Noyau en poche' : 'Sans noyau'); }
  txt('dS', D.sac); e.style.setProperty('--m', D.tient / MONTE);
}
/* le résultat, et ce qui va dans la planque */
export function bilan() {
  const ok = D.fin === 'abord', g = ok ? D.sac + 200 : K.MODE.foule ? 0 : Math.round(D.sac * .2); P.parties++; if (ok) { P.departs++; P.record = Math.max(P.record, D.sac); } P.f += g; garde();
  return {ok, titre: ok ? 'Tu es à bord' : D.fin === 'mort' ? 'Tu es resté sur Terre' : 'Elle est partie sans toi', texte: ok ? `La Terre s'éloigne. À bord avec toi : ${D.places.filter(n => n !== 'Toi').join(', ') || 'personne d\'autre'}.` : D.fin === 'mort' ? 'Tu es tombé avant le départ. Ton sac reste dans la ville.' : 'La dernière fusée a décollé. Ton sac reste dans la ville.', detail: ok ? `Butin ${D.sac}, prime de départ 200. ${C.kills} élimination${C.kills > 1 ? 's' : ''}, dont ${D.kills} ${D.kills > 1 ? 'rivaux' : 'rival'}.` : g ? `Tu sauves quand même ${g} de ferraille.` : `${C.kills} élimination${C.kills > 1 ? 's' : ''}. Ton butin est perdu.`, gain: g, objets: ok ? [...D.objets].sort((a, b) => b[1] - a[1]).slice(0, 5) : []};
}
export const debug = {COFFRE, NOYAU, CIEL, rivaux, capsule, ouvre};
