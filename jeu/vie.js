/* Dernier Départ V18 : rencontres, objets, énigme, ombres */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import {charge, feu, objetF} from './perso.js';
import * as K from './combat.js';
import * as N from './ennemis.js';
const C = K.C;
const {scene, H, R, U, SPOTS, START, GROVE, LX, LZ, sm, embers, wood, pathD} = W;
/* le point libre le plus proche, à la bonne distance du sentier */
function bord(x, z, a, b) { for (let r = 0; r < 14; r += .4) for (let i = 0; i < 16; i++) { const px = x + Math.cos(i * .393) * r, pz = z + Math.sin(i * .393) * r, d = pathD(px, pz); if (d >= a && d <= b && H(px, pz) > 1 && W.libre(px, pz, 1)) { W.keep(px, pz, 3); return [px, pz]; } } return [x, z]; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, z, up = 0) => V3(x, H(x, z) + up, z);

/* ---------- textes ---------- */
export const PAGES = [
  "« Aube ne répondait plus depuis neuf ans. Hier, à minuit, une voix d'enfant sur la radio : “Il y a quelqu'un ?” »",
  "« Mon frère a pris le premier départ. Il est revenu seul, dans une capsule brûlée. Depuis, il se fait appeler le Roi Ferraille. »",
  "« J'ai déréglé trois antennes du grand cercle. Celui qui les tourne vers Aube entendra la voix. Et les machines l'entendront aussi. »",
  "« J'ai retiré les trois noyaux de la fusée. Il en faut trois pour partir. Et il n'y aura pas d'autre départ. »"
];
export const TALK = {
  yona1: [['pecheur', "Pas un pas de plus… Attends. Tu n'as pas de masque. Tu n'es pas un des leurs.", 'worry'], ['marcheur', "Des leurs ? Qui tient cette ville ?"], ['pecheur', "Les Pillards. La dernière fusée part ce soir, et leur roi veut toutes les places. Ils ont abattu ma navette hier.", 'worry'], ['pecheur', "Ma radio est arrachée. Rebranche-la, là, sur la caisse. Mais garde ton fusil prêt : dès qu'elle marche, ils nous entendent."]],
  yona2: [['pecheur', "Joli tir. Il me faut un équipier comme toi.", 'smile'], ['pecheur', "L'ingénieur a vidé la fusée de son énergie. Lui-même. Trois noyaux, cachés dans la ville."], ['marcheur', "Pourquoi saboter la dernière fusée ?"], ['pecheur', "Pour que le Roi ne décolle pas sans nous. J'ai un noyau, là, dans la navette. Prends-le. Et prends le fusil à pompe, dans la caisse à côté.", 'smile']],
  yona3: [['pecheur', "Il y a quatre places à bord. Trouve les autres noyaux, moi je sais la faire voler.", 'smile']],
  hanna1: [['hanna', "Baisse-toi ! Ils fouillent le diner…", 'worry'], ['marcheur', "Combien sont-ils ?"], ['hanna', "Trois, armés. Et un œil volant, plus loin. Ils cherchent ce que l'ingénieur m'a confié.", 'worry'], ['hanna', "Ne reste jamais immobile. Moi, je saute, je glisse, et ils tirent toujours à côté !"]],
  hanna2: [['hanna', "Tu les as tous eus ! On dirait un vieux film.", 'smile'], ['hanna', "Le noyau est derrière la grosse machine, au fond du diner. Tourne la vanne rouge, le coffre s'ouvrira."]],
  hanna3: [['hanna', "Ça y est, la trappe a bougé ! Voilà le noyau.", 'smile'], ['hanna', "L'ingénieur a dit : ne le donne qu'à quelqu'un qui se bat pour les autres."], ['marcheur', "Tu sais où il est ?"], ['hanna', "Il te suit depuis l'avenue. Tu n'as pas vu sa silhouette, entre les ruines ?", 'smile']],
  hanna4: [['hanna', "À l'ouest, il y a le cimetière des colosses. Un fusil de précision y est resté. Mais les machines s'y promènent…", 'worry'], ['hanna', "Et leur roi se cache dans un colosse qui marche encore. Vise la tête !", 'smile']],
  wait: [['hanna', "Ils sont encore là ! Un trait rouge, ça veut dire qu'ils te visent. Bouge !", 'worry']],
  gardien: [['gardien', "Tu as vaincu mon frère. Je n'y suis jamais arrivé.", 'smile'], ['marcheur', "Pourquoi voulait-il toutes les places ?"], ['gardien', "Il est déjà monté là-haut, avec sa fille. La station brûlait. Il n'y avait qu'une capsule. Il est redescendu sans elle.", 'worry'], ['marcheur', "La voix, sur la radio… c'est elle ?"], ['gardien', "Neuf ans qu'elle appelle. Il voulait y retourner seul, pour que personne ne sache ce qu'il a fait."], ['gardien', "Yann pilotera. Nell a déjà choisi son hublot. La quatrième place est à toi.", 'smile'], ['gardien', "Monte. C'est le dernier départ."]],
  apres: {pecheur: [['pecheur', "Les moteurs sont chauds. Je n'ai jamais aussi bien dormi que là-haut.", 'smile']], hanna: [['hanna', "J'ai pris la place près du hublot. Tu viens ?", 'smile']], gardien: [['gardien', "Elle a encore appelé ce soir. Cette fois, j'ai pu lui répondre.", 'smile']]}
};

/* ---------- personnages ---------- */
export const npc = {}; const spotD = (i, dx, dz) => [SPOTS[i].x + dx, SPOTS[i].z + dz];
const PLACE = {pecheur: spotD(0, 3.4, -2.6), hanna: spotD(1, .7, -2.5), gardien: [2.7, LZ + 11.2]};
export const people = Promise.all([...['marcheur', 'pecheur', 'hanna', 'gardien'].map(charge), N.ready]).then(([h, ...o]) => {
  o.pop(); N.build(); N.faune(H, (x, z, k) => H(x, z) > 1.8 && Math.hypot(x - START.x, z - START.z) > 13 && Math.hypot(x - LX, z - LZ) > 16 && W.libre(x, z, 1));
  W.setHero(h); npc.marcheur = h;
  o.forEach((p, i) => { const k = ['pecheur', 'hanna', 'gardien'][i]; npc[k] = p; p.home = PLACE[k]; scene.add(p.root); W.colliders.push(p.col = {x: 0, z: 0, r: .55, h: 1, mou: 1}); });
});
export function place(p, x, z, ry) { p.root.position.set(x, H(x, z), z); p.ry = ry; p.root.rotation.y = ry; p.col.x = x; p.col.z = z; }

/* ---------- postes de ravitaillement : munitions, soin, et point de retour ---------- */
const POSTES = [[2, 15], [-31, 34], [32, 15], [4, 46], [2, -38], [-34, -22], ...W.LIEUX.map(l => [l.x + (l.x > 0 ? -1 : 1) * Math.max(14, l.r * .8), l.z + 6])].map(([x, z]) => bord(x, z, 2.2, 3.6)).map(([x, z], i) => {
  const y = H(x, z), ry = Math.atan2(-x, 6 - z) + .3, A = W.atelier(x, y, z, ry), B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 24), M = W.M;
  A(B(1.7, .16, 1), M.iron, 0, .08, 0); A(B(1.5, 1.9, .5), M.creme, 0, 1.1, -.16); A(B(1.6, .26, .62), M.rouge, 0, 2.14, -.14); A(B(1.2, .62, .1), M.dark, 0, 1.5, .1); A(B(1.3, .1, .5), M.chrome, 0, .98, .26); for (const s of [-1, 1]) { A(cy(.09, .09, 1.7), M.laiton, s * .82, 1.05, -.1); A(B(.06, 1.7, .06), M.chrome, s * .7, 1.1, .12); } A(cy(.03, .04, 1.3), M.iron, .5, 2.9, -.2); A(new THREE.SphereGeometry(.09, 14, 10), M.rouge, .5, 3.56, -.2);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c), e = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({map: t})); e.position.set(x + Math.sin(ry) * .16, y + 1.5, z + Math.cos(ry) * .16); e.rotation.y = ry; scene.add(e); const q = {x, z, i, y, on: false, t: 0, dessine(v) { g.fillStyle = '#04161c'; g.fillRect(0, 0, 256, 128); g.fillStyle = v ? '#5fe8ff' : '#ff9a4a'; g.textAlign = 'center'; g.font = '600 38px Jost,sans-serif'; g.fillText('POSTE ' + (i + 1), 128, 54); g.font = '600 27px Jost,sans-serif'; g.fillText(v ? 'EN SERVICE' : 'APPROCHE', 128, 98); t.needsUpdate = true; }}; q.dessine(false);
  objetF('prop-ammo-closed').then(o => { o.position.set(x + Math.sin(ry) * .3 + Math.cos(ry) * .3, y + 1.02, z + Math.cos(ry) * .3 - Math.sin(ry) * .3); o.rotation.y = ry; o.scale.setScalar(.8); scene.add(o); }); objetF('prop-healthpack-tube').then(o => { o.position.set(x + Math.sin(ry) * .3 - Math.cos(ry) * .35, y + 1.18, z + Math.cos(ry) * .3 + Math.sin(ry) * .35); o.scale.setScalar(1.1); scene.add(o); }); W.colliders.push({x, z, r: .85, h: 1}); return q;
});
/* la radio de Yann, posée sur une caisse */
const lampPos = at(PLACE.pecheur[0] + .75, PLACE.pecheur[1] + .35), hearth = {p: at(SPOTS[1].x + 5.3, SPOTS[1].z + .2, .1)}; { const A = W.atelier(lampPos.x, lampPos.y, lampPos.z, .5), B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18), M = W.M; A(B(.9, .55, .6), M.wood, 0, .27, 0); A(B(.62, .4, .3), M.creme, 0, .76, 0); A(B(.66, .06, .34), M.rouge, 0, .98, 0); A(cy(.12, .12, .04), M.dark, -.16, .77, .16, Math.PI / 2); A(B(.2, .1, .02), W.tube(0xffb050, .8), .14, .85, .155); for (const s of [.06, .22]) A(cy(.03, .03, .04), M.laiton, s, .68, .16, Math.PI / 2); A(cy(.008, .012, 1.3), M.chrome, .24, 1.6, -.05, 0, 0, -.12); }
/* la grande machine du diner : fonte, laiton, hublots et longue cheminée de tôle */
{ const p = hearth.p, A = W.atelier(p.x, p.y - .1, p.z), {iron: I, laiton: L, rouge: Q, dark: D, chrome: K0} = W.M, H2 = Math.PI / 2, cy = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  A(bx(1.5, .16, 2.5), I, .35, .04, 0); for (const s of [-1, 1]) A(bx(1.2, 1.7, .42), I, .4, .9, s * .92); A(bx(.3, 1.8, 1.9), D, .95, .9, 0); A(cy(1.02, 1.02, 2.3, 36), Q, .42, 2.35, 0, H2); for (const z of [-.8, 0, .8]) A(new THREE.TorusGeometry(1.03, .05, 8, 44), L, .42, 2.35, z); for (const s of [-1, 1]) A(cy(.8, 1, .14, 32), I, .42, 2.35, s * 1.2, H2 * s);
  A(new THREE.TorusGeometry(.62, .07, 10, 32, Math.PI), L, -.24, 1.1, 0, 0, H2); for (let i = -1; i < 2; i++) { A(cy(.17, .17, .1, 24), L, -.62, 2.45, i * .52, 0, 0, H2); A(cy(.14, .14, .12, 24), K0, -.62, 2.45, i * .52, 0, 0, H2); } A(cy(.3, .34, 4.6, 24), I, .5, 5.4, 0); for (const y of [3.6, 5, 6.6]) A(new THREE.TorusGeometry(.34, .04, 8, 28), L, .5, y, 0, H2); A(new THREE.ConeGeometry(.55, .4, 24), Q, .5, 7.95, 0); for (const s of [-1, 1]) { A(cy(.07, .07, 3, 12), L, .5, 1.5, s * 1.35); A(new THREE.TorusGeometry(.2, .03, 8, 24), Q, .5, 1.5, s * 1.5); } for (let k = 0; k < 7; k++) A(cy(.05, .06, .7, 6), W.M.bark, Math.cos(k * .9) * .14, .15, Math.sin(k * .9) * .14, 1.25, k * .9); W.colliders.push({x: p.x + .5, z: p.z, r: 1.25, h: 1}); }
const npcLight = new THREE.PointLight(0xffc48a, 0, 9, 1.4); scene.add(npcLight);
export const fireLight = new THREE.PointLight(0xff9440, 0, 20, 1.6); scene.add(fireLight);

/* ---------- pages du carnet ---------- */
const paper = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d'); g.fillStyle = '#e9dcbd'; g.fillRect(0, 0, 128, 176); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,86,40,${Math.random() * .08})`; g.fillRect(Math.random() * 128, Math.random() * 176, 8, 5); } g.strokeStyle = '#4a3520'; g.lineWidth = 1.4; for (let y = 22; y < 160; y += 11) { g.beginPath(); for (let x = 14; x < 112 - (y % 3) * 9; x += 3) g.lineTo(x, y + Math.sin(x * 1.7 + y) * 2.4); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const pages = [[-2, 32], [-44, 39], [46, 10], [3, 56]].map(([x, z]) => bord(x, z, .8, 1.8)).map(([x, z], i) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .41, 4, 4), new THREE.MeshBasicMaterial({map: paper, side: THREE.DoubleSide})); const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getX(k) ** 2 * 1.4); g.add(m, W.glow(.5, .4, .24, 1.1)); g.position.copy(at(x, z, .75)); scene.add(g); return {g, x, z, i, got: false, y: g.position.y}; });

/* ---------- le grand cercle : six antennes, dont trois déréglées à tourner vers Aube ---------- */
const letters = [0, 1, 0, 1, 0, 1].map((o, i) => {
  const a = [.15, 1.15, 2.15, 3.35, 4.25, 5.45][i], x = SPOTS[2].x + Math.cos(a) * 4.4, z = SPOTS[2].z + Math.sin(a) * 4.4, y = H(x, z), A = W.atelier(x, y, z), cy = (p, q, h) => new THREE.CylinderGeometry(p, q, h, 24), M = W.M; A(cy(.5, .62, .24), M.iron, 0, .12, 0); A(cy(.13, .2, 1.5), M.creme, 0, .95, 0); A(cy(.2, .2, .2), M.laiton, 0, 1.75, 0);
  const g = new THREE.Group(), add = (q, m, px, py, pz, rx = 0) => { const e = new THREE.Mesh(q, m); e.position.set(px, py, pz); e.rotation.x = rx; e.castShadow = true; g.add(e); return e; }; const d = new THREE.LatheGeometry(Array.from({length: 10}, (_, k) => new THREE.Vector2(k * .085, (k * .085) ** 2 * .55)), 30), dm = W.M.creme.clone(); dm.onBeforeCompile = W.M.creme.onBeforeCompile; dm.customProgramCacheKey = W.M.creme.customProgramCacheKey; dm.side = THREE.DoubleSide; add(d, dm, 0, 0, .12, Math.PI / 2); add(cy(.02, .02, .7), M.chrome, 0, 0, .45, Math.PI / 2); add(new THREE.SphereGeometry(.07, 14, 10), M.rouge, 0, 0, .8); add(new THREE.TorusGeometry(.77, .03, 8, 36), M.laiton, 0, 0, .44); const v = new THREE.MeshBasicMaterial(); add(new THREE.SphereGeometry(.06, 10, 8), v, 0, .3, -.06);
  g.position.set(x, y + 1.95, z); g.rotation.order = 'YXZ'; scene.add(g); W.colliders.push({x, z, r: .6}); return {o, x, z, g, v, on: 0, k: 0, y: y + 1.95, a};
});
/* ---------- armes à trouver ---------- */
const loot = [[1, ...spotD(0, -3.4, -3.2)], [2, ...spotD(1, -4.6, 4.4)], [3, GROVE.x, GROVE.z]].map(([i, x, z]) => {
  const g = new THREE.Group(), a = new THREE.Group(), y = H(x, z), C1 = [0, [.25, .9, 2.2], [.3, 1.8, .5], [1.6, .5, 2.4]][i]; feu(K.FEUX[i].id).then(o => { o.position.z = -.25; a.add(o); }); objetF('prop-chest').then(o => { o.rotation.y = i; o.scale.setScalar(.85); g.add(o); }); a.position.y = 1.45; a.scale.setScalar(1.5); g.position.set(x, y, z); const gl = W.glow(...C1, 1.7); gl.position.y = 1.45; g.add(a, gl); scene.add(g); W.colliders.push({x, z, r: .75}); return {i, x, z, y, g, a, gl, got: false};
});
let spT = 14, later = 0, bossT = 0;

export const mode = {libre: false};
export const st = {vague: 0, yona: 0, hanna: 0, circle: 0, keeper: 0, pages: 0, safe: START, boss: 0, dist: 99};

/* le gardien, aperçu de loin : une silhouette qui disparaît quand on approche */
const GL = [[-20, 10], [26, 32], [-12, 56], [42, -16], [-32, -24]]; let gi = 0, gk = 0;

export function reset() {
  mode.libre = false; K.reset(); Object.assign(st, {vague: 0, yona: 0, hanna: 0, circle: 0, keeper: 0, pages: 0, safe: START, boss: 0, dist: 99}); spT = 14; gi = 0; gk = 0;
  POSTES.forEach(f => { f.on = false; f.t = 0; f.dessine(false); }); pages.forEach(p => { p.got = false; p.g.visible = true; }); loot.forEach(q => { q.got = false; q.a.visible = q.gl.visible = true; }); letters.forEach(l => { l.on = 0; }); embers.forEach(e => { e.state = -1; e.g.visible = false; });
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + .4, x = SPOTS[1].x - 1 + Math.cos(a) * 6, z = SPOTS[1].z + Math.sin(a) * 6, f = K.spawn(i === 3 ? 'archer' : 'pillard', x, z, 'hanna'); if (f) f.home = [SPOTS[1].x - 1, SPOTS[1].z]; }
  [['squelette', -4, 3], ['squelette', 4, 2], ['archer', 0, -6]].forEach(([k, x, z]) => { const f = K.spawn(k, GROVE.x + x, GROVE.z + z, 'bosquet'); if (f) f.home = [GROVE.x, GROVE.z]; });
  place(npc.pecheur, ...PLACE.pecheur, Math.atan2(START.x - PLACE.pecheur[0], START.z - PLACE.pecheur[1])); place(npc.hanna, ...PLACE.hanna, -1.4); place(npc.gardien, 0, -999, 0); npc.gardien.root.visible = false; npc.pecheur.goal.worry = npc.hanna.goal.worry = .8; npc.pecheur.goal.smile = npc.hanna.goal.smile = 0; npc.gardien.goal.smile = .2;
}
const birth = i => { const e = embers[i]; e.state = 0; e.g.visible = true; e.g.position.copy(e.home); e.g.scale.setScalar(1); e.col.value = 1; W.burst(e.home, 50); S.chime(1); };
export function finale() { place(npc.pecheur, -3.6, LZ + 12, 0); place(npc.hanna, -2.3, LZ + 12.8, 0); npc.gardien.root.visible = true; place(npc.gardien, 3.2, LZ + 11.6, 0); K.banish(); st.keeper = 3; }

/* mode Départ : la ville sans l'histoire. Yann attend au pied de la fusée, Nell a déjà choisi son hublot */
export function libere() { mode.libre = true; K.clear(); for (const p of pages) p.g.visible = false; for (const q of loot) { q.got = true; q.a.visible = q.gl.visible = false; } for (const l of letters) l.on = 1; st.circle = 3; st.yona = 3; st.hanna = 3; place(npc.pecheur, -5.6, LZ + 11.4, .4); place(npc.hanna, -6.9, LZ + 12, .5); npc.gardien.root.visible = true; place(npc.gardien, 5.4, LZ + 11, -.4); npc.pecheur.goal.worry = npc.hanna.goal.worry = 0; npc.hanna.goal.smile = .5; }
/* ---------- ce qu'on peut faire ici ? ---------- */
export function action(p, g, lit) { // g : le jeu {talk, say, wave}
  const d = (x, z) => Math.hypot(p.x - x, p.z - z), out = [];
  const add = (x, z, r, label, act, up = 1.9) => { const m = d(x, z); if (m < r) out.push({m, label, act, x, z, up}); };
  for (const q of pages) if (!q.got) add(q.x, q.z, 2, 'Lire la page', () => { q.got = true; q.g.visible = false; S.page(); g.read(PAGES[st.pages++], st.pages); }, 1.2);
  for (const q of loot) if (!q.got) add(q.x, q.z, 2.5, 'Prendre : ' + K.FEUX[q.i].n.toLowerCase(), () => { q.got = true; q.a.visible = q.gl.visible = false; C.sac[q.i] = true; K.arme(q.i); K.remplir(.4); S.chime(1); W.burst(V3(q.x, q.y + 1.4, q.z), 30); g.say([0, 'Fusil à pompe : redoutable de près.', 'Mitraillette : elle vide son chargeur en un éclair.', 'Fusil de précision : vise la tête, de très loin.'][q.i], 4.5); }, 2);
  const y = npc.pecheur, h = npc.hanna, k = npc.gardien;
  if (lit) for (const n of ['pecheur', 'hanna', 'gardien']) add(npc[n].root.position.x, npc[n].root.position.z, 2.6, 'Parler', () => g.talk(n, TALK.apres[n]));
  else {
    if (st.yona === 0) add(y.root.position.x, y.root.position.z, 2.8, 'Parler à Yann', () => g.talk('pecheur', TALK.yona1, () => { st.yona = 1; }));
    else if (st.yona === 1) { if (!st.vague) add(lampPos.x, lampPos.z, 3, 'Rebrancher la radio', () => { S.radio(0); st.vague = 1; g.say('« Ici le Roi Ferraille. Je vous entends, pilote. Pillards, à la navette ! »', 5); for (let i = 0; i < 4; i++) { const a = i * .5 - .2, f = K.spawn(i === 3 ? 'loup' : 'pillard', SPOTS[0].x + 21 * Math.cos(a), SPOTS[0].z - 19 * Math.sin(a) - 4, 'navette'); if (f) { f.home = [SPOTS[0].x + 5, SPOTS[0].z]; f.alerte = 999; } } }, 1.4); }
    else if (embers[0].state < 0) add(y.root.position.x, y.root.position.z, 2.8, 'Parler à Yann', () => g.talk('pecheur', TALK.yona2, () => birth(0)));
    else add(y.root.position.x, y.root.position.z, 2.4, 'Parler à Yann', () => g.talk('pecheur', TALK.yona3));
    const left = K.alive('hanna') > 0;
    if (st.hanna === 0) add(h.root.position.x, h.root.position.z, 2.7, 'Parler à Nell', () => g.talk('hanna', TALK.hanna1, () => { st.hanna = 1; }));
    else if (st.hanna === 1) add(h.root.position.x, h.root.position.z, 2.7, 'Parler à Nell', () => left ? g.talk('hanna', TALK.wait) : g.talk('hanna', TALK.hanna2, () => { st.hanna = 2; }));
    else if (st.hanna === 2) add(hearth.p.x, hearth.p.z, 4.6, 'Tourner la vanne', () => { S.ignite(); W.burst(hearth.p.clone().setY(hearth.p.y + 1.5), 30); g.wave(hearth.p.x, hearth.p.z, 13, 3); h.goal.worry = 0; h.goal.smile = .8; st.hanna = 3; C.vie = 1; st.safe = {x: SPOTS[1].x, z: SPOTS[1].z}; g.later(1.6, () => g.talk('hanna', TALK.hanna3, () => birth(1))); }, 1);
    else add(h.root.position.x, h.root.position.z, 2.4, 'Parler à Nell', () => g.talk('hanna', TALK.hanna4));
    if (!st.circle) for (const l of letters) if (l.o && !l.on) add(l.x, l.z, 2.3, 'Orienter l\'antenne', () => { l.on = 1; const n = letters.filter(q => q.on).length; S.radio(n - 1); g.wave(l.x, l.z, 8, 2); if (n < 3) g.say(['', '« … quelqu… »', '« … il y a quelqu\'un ?… »'][n], 3.5); else { st.circle = 1; g.say('« Ici Aube. Il y a quelqu\'un ? Papa ? »', 4.5); g.later(4, () => { st.circle = 2; g.say('Les machines ont entendu la voix. Défends le cercle !', 4); [['ours', 0], ['squelette', 2.1], ['loup', 4.2], ['archer', 5.2]].forEach(([k, a]) => { const f = K.spawn(k, SPOTS[2].x + Math.cos(a) * 11, SPOTS[2].z - 4 + Math.sin(a) * 8, 'cercle'); if (f) f.alerte = 20; }); }); } }, 2.2);
    if (st.keeper === 1) add(k.root.position.x, k.root.position.z, 3.2, 'Parler à l\'ingénieur', () => g.talk('gardien', TALK.gardien, () => { st.keeper = 2; }));
  }
  out.sort((a, b) => a.m - b.m); return out[0] || null;
}
/* ---------- vie ---------- */
const tv = V3(0, 0, 0);
export function update(dt, T, p, n, state, lit, speaking) {
  const play = state === 'play' && !speaking;
  fireLight.intensity = 0; st.dist = 99;
  for (const f of POSTES) { f.t -= dt; const d = Math.hypot(f.x - p.x, f.z - p.z); if (d > 3 || !play || C.lock) continue; if (!f.on) { f.on = true; f.dessine(true); } if (f.t <= 0) { f.t = mode.libre ? 120 : 25; st.safe = {x: p.x, z: p.z}; if (C.vie < 1 || C.bouc < 1 || C.res.some((v, i) => C.sac[i] && v < K.FEUX[i].res)) { C.note = 'Vie, bouclier et munitions au maximum'; C.noteT = 2.4; } C.vie = C.bouc = C.souffle = 1; K.remplir(1); S.soin(); S.munitions(); } }
  if (st.vague === 1 && K.alive('navette') === 0 && play) { st.vague = 2; const y = npc.pecheur; y.goal.worry = 0; y.goal.smile = .5; st.yona = 2; }
  { let q = null, m = 30; for (const k of ['pecheur', 'hanna', 'gardien']) if (npc[k].root.visible) { const d = npc[k].root.position.distanceTo(p); if (d < m) { m = d; q = npc[k]; } } if (q && !lit && !speaking) { const a = q.ry || 0; npcLight.position.set(q.root.position.x + Math.sin(a) * .9, q.root.position.y + q.eyeY + .35, q.root.position.z + Math.cos(a) * .9 + .5); npcLight.color.setHex(q === npc.pecheur && st.yona < 2 ? 0x9fc0ff : q === npc.gardien ? 0xa8d4ff : 0xffc48a); npcLight.intensity = 1.5 + 2 * U.uZone.value + 6 * U.uNuit.value; } else npcLight.intensity = 0; }
  for (const q of pages) if (!q.got) { q.g.position.y = q.y + Math.sin(T * 1.4 + q.i) * .08; q.g.rotation.y = T * .7 + q.i; }
  for (const q of loot) if (!q.got) { q.a.rotation.y = T * .9 + q.i; q.a.position.y = 1.45 + .07 * Math.sin(T * 2 + q.i); q.gl.scale.setScalar(1.7 + .3 * Math.sin(T * 2.6 + q.i)); }
  letters.forEach((l, i) => { const w = !l.o || l.on ? 1 : 0; l.k += (w - l.k) * Math.min(1, dt * 1.6); l.g.rotation.y = l.a + 2.4 + Math.atan2(Math.sin(2.88 - l.a - 2.4), Math.cos(2.88 - l.a - 2.4)) * l.k; l.g.rotation.x = .55 - 1.05 * l.k; const b = l.o && !l.on ? .5 + .5 * Math.sign(Math.sin(T * 5)) : 1; l.v.color.setRGB(...(l.o && !l.on ? [.2 + 6 * b, .1 + 1.6 * b, .05] : [.2, 3, 1.2])); });
  // ennemis errants : plus on réunit d'éclats, plus l'île se défend
  const k = npc.gardien; if (!mode.libre) {
  if (play && !lit && !C.lock && st.boss !== 1 && !st.keeper && (spT -= dt) < 0) { spT = K.MODE.foule ? R(12, 22) : R(20, 34); if (K.alive(null) < 1 + n * K.MODE.foule) { const a = R(0, 6.28), r = R(24, 36), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = R(0, 1); if (H(x, z) > .8 && !POSTES.some(f => Math.hypot(f.x - x, f.z - z) < 9) && W.libre(x, z, 1.2)) K.spawn(wood(x, z) > .4 ? (q > .6 ? 'archer' : 'squelette') : n >= 2 && q > .82 ? 'ours' : q > .68 ? 'loup' : 'pillard', x, z); } }
  if (st.circle === 2 && K.alive('cercle') === 0) { st.circle = 3; birth(2); }
  C.dons = n;
  if (play && n === 3 && !lit && st.boss === 0 && Math.hypot(p.x - LX, p.z - LZ) < 27) { st.boss = 1; for (const f of K.foes) if (f.live) f.dying = .01; later = 1.6; }
  if (st.boss === 1 && later > 0 && play && (later -= dt) <= 0) { K.spawn('roi', 0, LZ + 17); }
  if (st.boss === 1 && C.bossDone) { st.boss = 2; bossT = 2.2; }
  if (st.boss === 2 && !st.keeper && play && (bossT -= dt) < 0) { st.keeper = 1; }
  // le gardien
  if (!lit && st.keeper === 0 && state === 'play') {
    if (n === 3) { k.root.visible = false; k.col.z = -999; }
    else { const [x, z] = GL[gi % GL.length], d = Math.hypot(x - p.x, z - p.z); const show = d < 34 && d > 13; gk += ((show ? 1 : 0) - gk) * Math.min(1, dt * (show ? .7 : 2.2)); if (d < 13 && gk < .08) { gi++; } k.root.visible = gk > .5; if (k.root.visible) { k.root.position.set(x, H(x, z), z); k.root.rotation.y = Math.atan2(p.x - x, p.z - z); k.col.x = 0; k.col.z = -999; }}
  }
  }
  if (st.keeper === 1 && k.col.z < -900) { k.root.visible = true; place(k, ...PLACE.gardien, 0); gk = 0; }
  if (state !== 'menu') N.vivre(dt, T, p, W.camera.position, H);
  // animation des personnages
  tv.copy(p).setY(p.y + 1.6);
  for (const key of ['pecheur', 'hanna', 'gardien']) { const q = npc[key]; if (key === 'gardien' && !q.root.visible) continue; const d = q.root.position.distanceTo(p); if (key !== 'gardien') q.root.visible = d < 48 || lit; if (d > 45) continue; q.live(dt, d < 9 ? tv : null); q.gait(0, 0, false, T + q.t); if (d < 5 && (speaking === key || lit || d < 3.2)) { const w = Math.atan2(p.x - q.root.position.x, p.z - q.root.position.z); q.ry += Math.atan2(Math.sin(w - q.ry), Math.cos(w - q.ry)) * Math.min(1, dt * 2.5); q.root.rotation.y = q.ry; } }
  W.flameK.burst = C.burst;
}
/* tout ce qui mérite d'être signalé à l'écran ou sur la carte */
export function points(lit) {
  const o = [], r = k => npc[k].root.position, f = (k, t, w) => { if (npc[k].root.visible) o.push({k: 'gens', x: r(k).x, y: r(k).y + npc[k].eyeY + .55, z: r(k).z, t, w, far: 34}); };
  f('pecheur', 'Yann', !lit && st.yona < 2); f('hanna', 'Nell', !lit && st.hanna < 3); if (st.keeper) f('gardien', 'L\'ingénieur', st.keeper === 1);
  if (!lit) { for (const q of POSTES) o.push({k: 'poste', x: q.x, y: q.y + 3.9, z: q.z, t: 'Ravitaillement', far: C.vie < .5 || C.mag[C.arme] + C.res[C.arme] < 20 ? 60 : 24}); if (!st.circle) for (const l of letters) if (l.o && !l.on) o.push({k: 'arme', x: l.x, y: l.y + 1.1, z: l.z, t: 'Antenne', far: 22}); for (const q of pages) if (!q.got) o.push({k: 'page', x: q.x, y: q.y + .6, z: q.z, t: 'Page du carnet', far: 16}); for (const q of loot) if (!q.got) o.push({k: 'arme', x: q.x, y: q.y + 2.1, z: q.z, t: K.FEUX[q.i].n, far: 40}); }
  return o;
}
export const debug = {poste: () => POSTES, loot, letters, POSTES, pages, lampPos, hearth, birth};
