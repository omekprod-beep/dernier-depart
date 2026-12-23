/* Dernier Départ V24 : rencontres, objets, antennes, clans */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import {charge, feu, objetF, coffreF} from './perso.js';
import * as B from './butin.js';
import * as K from './combat.js';
import * as N from './ennemis.js';
import {toon} from './kit.js';
const C = K.C;
const {scene, H, R, U, SPOTS, START, GROVE, LX, LZ, sm, embers, wood, pathD} = W;
/* le point libre le plus proche, à la bonne distance du sentier */
function bord(x, z, a, b) { for (let r = 0; r < 14; r += .4) for (let i = 0; i < 16; i++) { const px = x + Math.cos(i * .393) * r, pz = z + Math.sin(i * .393) * r, d = pathD(px, pz); if (d >= a && d <= b && H(px, pz) > 1 && W.libre(px, pz, 1)) { W.keep(px, pz, 3); return [px, pz]; } } return [x, z]; }
let mBache; const bache = () => mBache ||= toon({color: 0x5a6048, roughness: .95, side: THREE.DoubleSide, userData: {dust: .5, moss: .2, key: 'bacheP'}});
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, z, up = 0) => V3(x, H(x, z) + up, z);

/* ---------- textes ---------- */
export const TALK = {
  yona1: [['pecheur', "Pas un pas de plus… Attends. Tu es seul ? Tu n'as pas leur brassard.", 'worry'], ['marcheur', "Leur brassard ? Qui tient cette ville ?"], ['pecheur', "Les Corbeaux. Ils obéissent à Silas. Je venais chercher des civils, ils ont abattu mon hélicoptère pour vider la soute.", 'worry'], ['pecheur', "Ma radio marche encore, là, sur le bidon. Il faut la rebrancher. Mais garde ton arme prête : dès qu'elle émet, ils nous entendent."]],
  yona2: [['pecheur', "Bien joué. Tu as déjà fait ça.", 'smile'], ['pecheur', "La base envoie un dernier hélicoptère ce soir. Mais il ne se posera que si trois balises répondent ensemble."], ['marcheur', "Et les balises ?"], ['pecheur', "Dispersées par l'ingénieur du réseau, pour que Silas ne puisse pas partir sans nous. J'en ai une. Prends-la. Et prends le fusil à pompe dans la caisse, à côté.", 'smile']],
  yona3: [['pecheur', "Il y a quatre places à bord. Trouve les autres balises, je guiderai le pilote à la radio.", 'smile']],
  hanna1: [['hanna', "Baisse-toi ! Ils fouillent le relais…", 'worry'], ['marcheur', "Combien sont-ils ?"], ['hanna', "Trois, et un tireur un peu plus loin. Ils cherchent ce que l'ingénieur m'a confié.", 'worry'], ['hanna', "Reste à couvert, et ne tire jamais deux fois du même endroit. Ils essaient toujours de te contourner."]],
  hanna2: [['hanna', "Tu les as tous eus… Je n'avais plus que deux balles.", 'smile'], ['hanna', "La balise est sous la trappe, au fond du relais. Relance le groupe électrogène, la serrure est électrique."]],
  hanna3: [['hanna', "Ça y est, la trappe s'ouvre ! Voilà la balise.", 'smile'], ['hanna', "L'ingénieur a dit : ne la donne qu'à quelqu'un qui s'arrête pour les autres."], ['marcheur', "Tu sais où il est ?"], ['hanna', "Il te suit depuis l'avenue. Tu n'as pas vu sa silhouette, entre les immeubles ?", 'smile']],
  hanna4: [['hanna', "À l'ouest, un convoi de l'armée est tombé dans une embuscade. Il y reste un fusil de précision. Les Déserteurs le gardent…", 'worry'], ['hanna', "Et Silas porte un gilet lourd. Vise la tête, ou use ses plaques.", 'smile']],
  wait: [['hanna', "Ils sont encore là ! Une lueur au loin, c'est une lunette qui te vise. Bouge !", 'worry']],
  gardien: [['gardien', "Tu as arrêté mon frère. Je n'en ai jamais eu le courage.", 'smile'], ['marcheur', "Pourquoi voulait-il toutes les places ?"], ['gardien', "Le jour de l'évacuation, il a fait monter sa fille dans le premier convoi. Il devait la suivre. La route s'est refermée derrière elle.", 'worry'], ['marcheur', "La voix, sur la radio… c'est elle ?"], ['gardien', "Aube. Trois semaines qu'elle appelle. Il aurait brûlé la ville entière pour la rejoindre."], ['gardien', "Yann a guidé le pilote. Nell garde la porte. La quatrième place est à toi.", 'smile'], ['gardien', "Monte. C'est le dernier départ."]],
  apres: {pecheur: [['pecheur', "Je vois déjà la mer. On y sera avant la nuit.", 'smile']], hanna: [['hanna', "J'ai gardé la place près de la porte. Tu viens ?", 'smile']], gardien: [['gardien', "Elle a encore appelé ce soir. Cette fois, j'ai pu lui répondre.", 'smile']]}
};

/* ---------- personnages ---------- */
export const npc = {}; const spotD = (i, dx, dz) => [SPOTS[i].x + dx, SPOTS[i].z + dz];
const PLACE = {pecheur: spotD(0, 3.4, -2.6), hanna: spotD(1, .7, -2.5), gardien: [2.7, LZ + 11.2]};
export const people = Promise.all([...['marcheur', 'pecheur', 'hanna', 'gardien'].map(charge), N.ready]).then(([h, ...o]) => {
  o.pop(); N.build();
  W.setHero(h); npc.marcheur = h;
  o.forEach((p, i) => { const k = ['pecheur', 'hanna', 'gardien'][i]; npc[k] = p; p.home = PLACE[k]; scene.add(p.root); W.colliders.push(p.col = {x: 0, z: 0, r: .55, h: 1, mou: 1}); });
});
export function place(p, x, z, ry) { p.root.position.set(x, H(x, z), z); p.ry = ry; p.root.rotation.y = ry; p.col.x = x; p.col.z = z; }

/* ---------- points de ravitaillement : quatre pour toute la ville, munitions, soin et point de retour ---------- */
const lieuP = id => { const l = W.LIEUX.find(l => l.id === id); return [l.x + (l.x > 0 ? -1 : 1) * Math.max(14, l.r * .8), l.z + 6]; }, trousse = (() => { const g = new THREE.Group(), add = (a, b, c, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); }, r = new THREE.MeshStandardMaterial({color: 0x9c2a22, roughness: .6}), b = new THREE.MeshStandardMaterial({color: 0xe9e6de, roughness: .7}); add(.46, .26, .3, r, 0, .13, 0); add(.2, .06, .012, b, 0, .14, .152); add(.06, .2, .012, b, 0, .14, .153); add(.16, .03, .04, r, 0, .28, 0); return g; });
const POSTES = [[2, 15], [2, -38], lieuP('marche'), lieuP('port')].map(([x, z]) => bord(x, z, 2.4, 3.8)).map(([x, z], i) => {
  const y = H(x, z), ry = Math.atan2(-x, 6 - z) + .3, A = W.atelier(x, y, z, ry), B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 14), M = W.M, c = Math.cos(ry), s = Math.sin(ry), w = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  /* une bâche tendue sur quatre piquets, une table pliante, des sacs de sable */
  for (const a of [-1.5, 1.5]) for (const b of [-1, 1.2]) A(cy(.03, .035, b > 0 ? 2.5 : 2.15), M.iron, a, b > 0 ? 1.25 : 1.07, b); { const g = new THREE.PlaneGeometry(3.3, 2.6, 10, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k) / 1.65, b = p.getZ(k) / 1.3; p.setY(k, .16 * b - .2 * (1 - a * a) * (1 - b * b)); } g.computeVertexNormals(); const e = new THREE.Mesh(g, bache()); e.position.set(...(([u, v]) => [u, y + 2.34, v])(w(0, .1))); e.rotation.y = ry; e.castShadow = e.receiveShadow = true; scene.add(e); }
  A(B(2, .05, .8), M.vert, 0, .84, -.35); for (const a of [-.9, .9]) for (const b of [-.65, -.05]) A(cy(.022, .022, .84), M.iron, a, .42, b); W.rect(...w(0, -.35), 1, .42, ry, .86); for (const a of [-1.55, 1.55]) W.objet('debris', 'sac2', ...w(a, .1), ry + Math.PI / 2, .82, {box: [1.2, .3], ht: .6});
  /* le panneau et son voyant */
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#2f4a35'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#dcd9cd'; g.lineWidth = 5; g.strokeRect(9, 9, 494, 110); g.fillStyle = '#dcd9cd'; g.textAlign = 'center'; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; document.fonts?.load('700 60px "Barlow Condensed"').then(() => { g.font = '700 66px "Barlow Condensed",sans-serif'; g.fillText('RAVITAILLEMENT', 256, 87); t.needsUpdate = true; }).catch(() => 0);
  const e = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .425), new THREE.MeshStandardMaterial({map: t, roughness: .8})); e.position.set(...(([u, v]) => [u, y + 2.2, v])(w(0, 1.27))); e.rotation.y = ry; scene.add(e); const v = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshBasicMaterial()); v.position.set(...(([u, k]) => [u, y + 2.52, k])(w(1.5, 1.2))); scene.add(v);
  objetF('munitions').then(o => { for (const [a, r] of [[.55, .2], [.2, -.3]]) { const q = o.clone(); q.position.set(...(([u, k]) => [u, y + .865, k])(w(a, -.35))); q.rotation.y = ry + r; q.scale.setScalar(1.1); scene.add(q); } }); { const o = trousse(); o.position.set(...(([u, k]) => [u, y + .865, k])(w(-.55, -.3))); o.rotation.y = ry + .2; scene.add(o); }
  const [px, pz] = w(0, .75), q = {x: px, z: pz, i, y, on: false, t: 0, dessine(k) { v.material.color.setRGB(...(k ? [.3, 2.6, .8] : [2.8, 1.2, .2])); }}; q.dessine(false); return q;
});
/* la radio de Yann, posée sur un bidon renversé */
const lampPos = at(PLACE.pecheur[0] + .75, PLACE.pecheur[1] + .35), hearth = {p: at(SPOTS[1].x + 5.3, SPOTS[1].z + .2, .1)}; { const A = W.atelier(lampPos.x, lampPos.y, lampPos.z, .5), B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18), M = W.M; A(cy(.3, .3, .56), M.rouge, 0, .28, 0); for (const y of [.02, .2, .38, .55]) A(new THREE.TorusGeometry(.3, .014, 6, 28), M.iron, 0, y, 0, Math.PI / 2); A(B(.5, .34, .26), M.vert, 0, .74, 0); A(B(.54, .05, .3), M.dark, 0, .93, 0); A(cy(.1, .1, .03), M.dark, -.12, .75, .135, Math.PI / 2); A(B(.16, .08, .02), W.tube(0xffb050, .8), .13, .82, .135); for (const s of [.06, .19]) A(cy(.025, .025, .04), M.laiton, s, .67, .14, Math.PI / 2); A(cy(.008, .012, 1.3), M.chrome, .24, 1.6, -.05, 0, 0, -.12); }
/* le groupe électrogène du relais, dans l'arrière-salle */
{ const p = hearth.p; W.objet('debris', 'groupe', p.x + .4, p.z, -Math.PI / 2, 2.3, {col: 1.1}); W.objet('debris', 'bidon', p.x + .2, p.z + 1.5, .4, 1.2, {}); W.objet('debris', 'fut2', p.x + .5, p.z - 1.7, 0, 1.05, {col: .4}); }
const npcLight = new THREE.PointLight(0xffc48a, 0, 9, 1.4); scene.add(npcLight);
export const fireLight = new THREE.PointLight(0xff9440, 0, 20, 1.6); scene.add(fireLight);

/* ---------- le relais radio : six antennes, dont trois déréglées à tourner vers la base ---------- */
const letters = [0, 1, 0, 1, 0, 1].map((o, i) => {
  const a = [.15, 1.15, 2.15, 3.35, 4.25, 5.45][i], x = SPOTS[2].x + Math.cos(a) * 4.4, z = SPOTS[2].z + Math.sin(a) * 4.4, y = H(x, z), A = W.atelier(x, y, z), cy = (p, q, h) => new THREE.CylinderGeometry(p, q, h, 24), M = W.M; A(cy(.5, .62, .24), M.iron, 0, .12, 0); A(cy(.13, .2, 1.5), M.creme, 0, .95, 0); A(cy(.2, .2, .2), M.laiton, 0, 1.75, 0);
  const g = new THREE.Group(), add = (q, m, px, py, pz, rx = 0) => { const e = new THREE.Mesh(q, m); e.position.set(px, py, pz); e.rotation.x = rx; e.castShadow = true; g.add(e); return e; }; const d = new THREE.LatheGeometry(Array.from({length: 10}, (_, k) => new THREE.Vector2(k * .085, (k * .085) ** 2 * .55)), 30), dm = W.M.creme.clone(); dm.onBeforeCompile = W.M.creme.onBeforeCompile; dm.customProgramCacheKey = W.M.creme.customProgramCacheKey; dm.side = THREE.DoubleSide; add(d, dm, 0, 0, .12, Math.PI / 2); add(cy(.02, .02, .7), M.chrome, 0, 0, .45, Math.PI / 2); add(new THREE.SphereGeometry(.07, 14, 10), M.rouge, 0, 0, .8); add(new THREE.TorusGeometry(.77, .03, 8, 36), M.laiton, 0, 0, .44); const v = new THREE.MeshBasicMaterial(); add(new THREE.SphereGeometry(.06, 10, 8), v, 0, .3, -.06);
  g.position.set(x, y + 1.95, z); g.rotation.order = 'YXZ'; scene.add(g); W.colliders.push({x, z, r: .6}); return {o, x, z, g, v, on: 0, k: 0, y: y + 1.95, a};
});
/* ---------- armes à trouver ---------- */
const loot = [[1, ...spotD(0, -3.4, -3.2)], [2, ...spotD(1, -4.6, 4.4)], [3, GROVE.x, GROVE.z]].map(([i, x, z]) => {
  const g = new THREE.Group(), a = new THREE.Group(), y = H(x, z), C1 = [0, [.3, 1.8, .5], [.25, .9, 2.2], [1.6, .5, 2.4]][i]; feu(K.FEUX[i].id, i).then(o => { o.position.z = -.25; a.add(o); }); coffreF(i > 1 ? 'rouge' : 'gris').then(({g: o, lid}) => { o.rotation.y = i; o.scale.setScalar(.85); g.add(o); L.lid = lid; }); a.position.y = 1.45; a.scale.setScalar(1.5); g.position.set(x, y, z); const gl = W.glow(...C1, 1.7); gl.position.y = 1.45; g.add(a, gl); scene.add(g); W.colliders.push({x, z, r: .75}); const L = {i, x, z, y, g, a, gl, got: false}; return L;
});
let spT = 14, later = 0, bossT = 0;

export const mode = {libre: false};
export const st = {vague: 0, yona: 0, hanna: 0, circle: 0, keeper: 0, safe: START, boss: 0, dist: 99};

/* le gardien, aperçu de loin : une silhouette qui disparaît quand on approche */
const GL = [[-20, 10], [26, 32], [-12, 56], [42, -16], [-32, -24]]; let gi = 0, gk = 0;

export function reset() {
  mode.libre = false; K.reset(); Object.assign(st, {vague: 0, yona: 0, hanna: 0, circle: 0, keeper: 0, safe: START, boss: 0, dist: 99}); spT = 14; gi = 0; gk = 0;
  POSTES.forEach(f => { f.on = false; f.t = 0; f.dessine(false); }); loot.forEach(q => { q.got = false; q.a.visible = q.gl.visible = true; }); letters.forEach(l => { l.on = 0; }); embers.forEach(e => { e.state = -1; e.g.visible = false; });
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + .4, x = SPOTS[1].x - 1 + Math.cos(a) * 6, z = SPOTS[1].z + Math.sin(a) * 6, f = K.spawn(i === 3 ? 'guetteur' : 'pillard', x, z, 'hanna'); if (f) f.home = [SPOTS[1].x - 1, SPOTS[1].z]; }
  [['soldat', -4, 3], ['soldat', 4, 2], ['guetteur', 0, -6]].forEach(([k, x, z]) => { const f = K.spawn(k, GROVE.x + x, GROVE.z + z, 'bosquet'); if (f) f.home = [GROVE.x, GROVE.z]; });
  place(npc.pecheur, ...PLACE.pecheur, Math.atan2(START.x - PLACE.pecheur[0], START.z - PLACE.pecheur[1])); place(npc.hanna, ...PLACE.hanna, -1.4); place(npc.gardien, 0, -999, 0); npc.gardien.root.visible = false; npc.pecheur.goal.worry = npc.hanna.goal.worry = .8; npc.pecheur.goal.smile = npc.hanna.goal.smile = 0; npc.gardien.goal.smile = .2;
}
const birth = i => { const e = embers[i]; e.state = 0; e.g.visible = true; e.g.position.copy(e.home); e.g.scale.setScalar(1); e.col.value = 1; W.burst(e.home, 50); S.chime(1); };
export function finale() { place(npc.pecheur, -3.6, LZ + 12, 0); place(npc.hanna, -2.3, LZ + 12.8, 0); npc.gardien.root.visible = true; place(npc.gardien, 3.2, LZ + 11.6, 0); K.banish(); st.keeper = 3; }

/* mode Départ : la ville sans l'histoire. Yann et Nell attendent l'hélicoptère au bord de la zone */
export function libere() { mode.libre = true; K.clear(); for (const q of loot) { q.got = true; q.a.visible = q.gl.visible = false; } for (const l of letters) l.on = 1; st.circle = 3; st.yona = 3; st.hanna = 3; place(npc.pecheur, -5.6, LZ + 11.4, .4); place(npc.hanna, -6.9, LZ + 12, .5); npc.gardien.root.visible = true; place(npc.gardien, 5.4, LZ + 11, -.4); npc.pecheur.goal.worry = npc.hanna.goal.worry = 0; npc.hanna.goal.smile = .5; }
/* ---------- ce qu'on peut faire ici ? ---------- */
export function action(p, g, lit) { // g : le jeu {talk, say, wave}
  const d = (x, z) => Math.hypot(p.x - x, p.z - z), out = [];
  const add = (x, z, r, label, act, up = 1.9) => { const m = d(x, z); if (m < r) out.push({m, label, act, x, z, up}); };
  for (const q of loot) if (!q.got) add(q.x, q.z, 2.5, 'Ouvrir la caisse', () => { q.got = true; q.a.visible = q.gl.visible = false; S.coffre(); W.burst(V3(q.x, q.y + 1.4, q.z), 30); const o = {de: 1, r: 1.7}; B.pose('arme', q.x, q.z, {...o, i: q.i, niv: q.i}); for (const k of ['mun', 'mun', 'plaque', 'plaque', 'gren', 'vie']) B.pose(k, q.x, q.z, {...o, r: 2.2}); g.say([0, 'Un fusil à pompe : redoutable de près.', 'Un pistolet-mitrailleur : léger, rapide, parfait en mouvement.', 'Un fusil de précision : vise la tête, de très loin.'][q.i], 4.5); }, 2);
  const y = npc.pecheur, h = npc.hanna, k = npc.gardien;
  if (lit) for (const n of ['pecheur', 'hanna', 'gardien']) add(npc[n].root.position.x, npc[n].root.position.z, 2.6, 'Parler', () => g.talk(n, TALK.apres[n]));
  else {
    if (st.yona === 0) add(y.root.position.x, y.root.position.z, 2.8, 'Parler à Yann', () => g.talk('pecheur', TALK.yona1, () => { st.yona = 1; }));
    else if (st.yona === 1) { if (!st.vague) add(lampPos.x, lampPos.z, 3, 'Rebrancher la radio', () => { S.radio(0); st.vague = 1; g.say('« Ici Silas. Je t\'entends, pilote. Les gars, à l\'épave ! »', 5); for (let i = 0; i < 4; i++) { const a = i * .5 - .2, f = K.spawn('pillard', SPOTS[0].x + 21 * Math.cos(a), SPOTS[0].z - 19 * Math.sin(a) - 4, 'navette'); if (f) { f.home = [SPOTS[0].x + 5, SPOTS[0].z]; f.alerte = 999; f.sait = {x: p.x, z: p.z}; } } }, 1.4); }
    else if (embers[0].state < 0) add(y.root.position.x, y.root.position.z, 2.8, 'Parler à Yann', () => g.talk('pecheur', TALK.yona2, () => birth(0)));
    else add(y.root.position.x, y.root.position.z, 2.4, 'Parler à Yann', () => g.talk('pecheur', TALK.yona3));
    const left = K.alive('hanna') > 0;
    if (st.hanna === 0) add(h.root.position.x, h.root.position.z, 2.7, 'Parler à Nell', () => g.talk('hanna', TALK.hanna1, () => { st.hanna = 1; }));
    else if (st.hanna === 1) add(h.root.position.x, h.root.position.z, 2.7, 'Parler à Nell', () => left ? g.talk('hanna', TALK.wait) : g.talk('hanna', TALK.hanna2, () => { st.hanna = 2; }));
    else if (st.hanna === 2) add(hearth.p.x, hearth.p.z, 4.6, 'Relancer le groupe électrogène', () => { S.moteur1(); W.burst(hearth.p.clone().setY(hearth.p.y + 1.5), 30); g.wave(hearth.p.x, hearth.p.z, 13, 3); h.goal.worry = 0; h.goal.smile = .8; st.hanna = 3; C.vie = 1; st.safe = {x: SPOTS[1].x, z: SPOTS[1].z}; g.later(1.6, () => g.talk('hanna', TALK.hanna3, () => birth(1))); }, 1);
    else add(h.root.position.x, h.root.position.z, 2.4, 'Parler à Nell', () => g.talk('hanna', TALK.hanna4));
    if (!st.circle) for (const l of letters) if (l.o && !l.on) add(l.x, l.z, 2.3, 'Orienter l\'antenne', () => { l.on = 1; const n = letters.filter(q => q.on).length; S.radio(n - 1); g.wave(l.x, l.z, 8, 2); if (n < 3) g.say(['', '« … quelqu… »', '« … il y a quelqu\'un ?… »'][n], 3.5); else { st.circle = 1; g.say('« Ici Aube, à la base. Il y a quelqu\'un ? Papa ? »', 4.5); g.later(4, () => { st.circle = 2; g.say('Les Déserteurs ont entendu la voix. Tiens le relais radio !', 4); [['lourd', 0], ['soldat', 2.1], ['soldat', 4.2], ['guetteur', 5.2]].forEach(([k, a]) => { const f = K.spawn(k, SPOTS[2].x + Math.cos(a) * 11, SPOTS[2].z - 4 + Math.sin(a) * 8, 'cercle'); if (f) { f.alerte = 20; f.sait = {x: p.x, z: p.z}; } }); }); } }, 2.2);
    if (st.keeper === 1) add(k.root.position.x, k.root.position.z, 3.2, 'Parler à l\'ingénieur', () => g.talk('gardien', TALK.gardien, () => { st.keeper = 2; }));
  }
  out.sort((a, b) => a.m - b.m); return out[0] || null;
}
/* ---------- vie ---------- */
const tv = V3(0, 0, 0);
export function update(dt, T, p, n, state, lit, speaking) {
  const play = state === 'play' && !speaking;
  fireLight.intensity = 0; st.dist = 99;
  for (const f of POSTES) { f.t -= dt; const d = Math.hypot(f.x - p.x, f.z - p.z); if (d > 2.6 || !play || C.lock) continue; if (!f.on) { f.on = true; f.dessine(true); } if (f.t <= 0) { f.t = mode.libre ? 120 : 25; st.safe = {x: p.x, z: p.z}; if (C.vie < 1 || C.bouc < 1 || C.plq < 3 || C.res.some((v, i) => K.porte(i) && v < K.FEUX[i].res)) { C.note = 'Vie, plaques et munitions au maximum'; C.noteT = 2.4; } C.vie = C.bouc = C.souffle = 1; C.plq = Math.max(C.plq, 3); K.remplir(1); S.soin(); S.munitions(); } }
  if (st.vague === 1 && K.alive('navette') === 0 && play) { st.vague = 2; const y = npc.pecheur; y.goal.worry = 0; y.goal.smile = .5; st.yona = 2; }
  { let q = null, m = 30; for (const k of ['pecheur', 'hanna', 'gardien']) if (npc[k].root.visible) { const d = npc[k].root.position.distanceTo(p); if (d < m) { m = d; q = npc[k]; } } if (q && !lit && !speaking) { const a = q.ry || 0; npcLight.position.set(q.root.position.x + Math.sin(a) * .9, q.root.position.y + q.eyeY + .35, q.root.position.z + Math.cos(a) * .9 + .5); npcLight.color.setHex(q === npc.pecheur && st.yona < 2 ? 0x9fc0ff : q === npc.gardien ? 0xa8d4ff : 0xffc48a); npcLight.intensity = 1.5 + 2 * U.uZone.value + 6 * U.uNuit.value; } else npcLight.intensity = 0; }
  for (const q of loot) { if (q.lid) q.lid.rotation.x += ((q.got ? -1.95 : 0) - q.lid.rotation.x) * Math.min(1, dt * 7); if (q.got) continue; q.a.rotation.y = T * .9 + q.i; q.a.position.y = 1.45 + .07 * Math.sin(T * 2 + q.i); q.gl.scale.setScalar(1.7 + .3 * Math.sin(T * 2.6 + q.i)); }
  letters.forEach((l, i) => { const w = !l.o || l.on ? 1 : 0; l.k += (w - l.k) * Math.min(1, dt * 1.6); l.g.rotation.y = l.a + 2.4 + Math.atan2(Math.sin(2.88 - l.a - 2.4), Math.cos(2.88 - l.a - 2.4)) * l.k; l.g.rotation.x = .55 - 1.05 * l.k; const b = l.o && !l.on ? .5 + .5 * Math.sign(Math.sin(T * 5)) : 1; l.v.color.setRGB(...(l.o && !l.on ? [.2 + 6 * b, .1 + 1.6 * b, .05] : [.2, 3, 1.2])); });
  // ennemis errants : plus on réunit d'éclats, plus l'île se défend
  const k = npc.gardien; if (!mode.libre) {
  if (play && !lit && !C.lock && st.boss !== 1 && !st.keeper && (spT -= dt) < 0) { spT = K.MODE.foule ? R(12, 22) : R(20, 34); if (K.alive(null) < 1 + n * K.MODE.foule) { const a = R(0, 6.28), r = R(24, 36), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = R(0, 1); if (H(x, z) > .8 && !POSTES.some(f => Math.hypot(f.x - x, f.z - z) < 9) && W.libre(x, z, 1.2)) { const e = q > .55 ? 2 : 1; for (let i = 0; i < e; i++) K.spawn(n >= 2 && q > .88 ? 'soldat' : q > .7 ? 'pillard' : 'rodeur', x + i * 1.8, z + i); } } }
  if (st.circle === 2 && K.alive('cercle') === 0) { st.circle = 3; birth(2); }
  C.dons = n;
  if (play && n === 3 && !lit && st.boss === 0 && Math.hypot(p.x - LX, p.z - LZ) < 27) { st.boss = 1; for (const f of K.foes) if (f.live) f.dying = .01; later = 1.6; }
  if (st.boss === 1 && later > 0 && play && (later -= dt) <= 0) { K.spawn('chef', 0, LZ + 18, 'chef'); for (const d of [-9, 9]) K.spawn('pillard', d, LZ + 21, 'chef'); }
  if (st.boss === 1 && C.bossDone) { st.boss = 2; bossT = 2.2; }
  if (st.boss === 2 && !st.keeper && play && (bossT -= dt) < 0) { st.keeper = 1; }
  // le gardien
  if (!lit && st.keeper === 0 && state === 'play') {
    if (n === 3) { k.root.visible = false; k.col.z = -999; }
    else { const [x, z] = GL[gi % GL.length], d = Math.hypot(x - p.x, z - p.z); const show = d < 34 && d > 13; gk += ((show ? 1 : 0) - gk) * Math.min(1, dt * (show ? .7 : 2.2)); if (d < 13 && gk < .08) { gi++; } k.root.visible = gk > .5; if (k.root.visible) { k.root.position.set(x, H(x, z), z); k.root.rotation.y = Math.atan2(p.x - x, p.z - z); k.col.x = 0; k.col.z = -999; }}
  }
  }
  if (st.keeper === 1 && k.col.z < -900) { k.root.visible = true; place(k, ...PLACE.gardien, 0); gk = 0; }
  // animation des personnages
  tv.copy(p).setY(p.y + 1.6);
  for (const key of ['pecheur', 'hanna', 'gardien']) { const q = npc[key]; if (key === 'gardien' && !q.root.visible) continue; const d = q.root.position.distanceTo(p); if (key !== 'gardien') q.root.visible = d < 48 || lit; if (d > 45) continue; q.live(dt, d < 9 ? tv : null); q.gait(0, 0, false, T + q.t); if (d < 5 && (speaking === key || lit || d < 3.2)) { const w = Math.atan2(p.x - q.root.position.x, p.z - q.root.position.z); q.ry += Math.atan2(Math.sin(w - q.ry), Math.cos(w - q.ry)) * Math.min(1, dt * 2.5); q.root.rotation.y = q.ry; } }
  W.flameK.burst = C.burst;
}
/* tout ce qui mérite d'être signalé à l'écran ou sur la carte */
export function points(lit) {
  const o = [], r = k => npc[k].root.position, f = (k, t, w) => { if (npc[k].root.visible) o.push({k: 'gens', x: r(k).x, y: r(k).y + npc[k].eyeY + .55, z: r(k).z, t, w, far: 34}); };
  f('pecheur', 'Yann', !lit && st.yona < 2); f('hanna', 'Nell', !lit && st.hanna < 3); if (st.keeper) f('gardien', 'L\'ingénieur', st.keeper === 1);
  if (!lit) { for (const q of POSTES) o.push({k: 'poste', x: q.x, y: q.y + 3.9, z: q.z, t: 'Ravitaillement', far: C.vie < .5 || K.tenue().m + C.res[K.tenue().i] < 20 ? 60 : 24}); if (!st.circle) for (const l of letters) if (l.o && !l.on) o.push({k: 'arme', x: l.x, y: l.y + 1.1, z: l.z, t: 'Antenne', far: 22}); for (const q of loot) if (!q.got) o.push({k: 'arme', x: q.x, y: q.y + 2.1, z: q.z, t: K.nomArme(q.i, q.i), far: 40}); }
  return o;
}
export const debug = {poste: () => POSTES, loot, letters, POSTES, lampPos, hearth, birth};
