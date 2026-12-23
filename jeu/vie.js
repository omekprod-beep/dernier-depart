/* Dernier Départ V25 : les habitants et l'histoire. Elle avance d'un chapitre à chaque retour réussi. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import {charge} from './perso.js';
import * as K from './combat.js';
import * as N from './ennemis.js';
const C = K.C;
const {scene, H, U, SPOTS, GROVE, LX, LZ} = W;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, z, up = 0) => V3(x, H(x, z) + up, z), spotD = (i, dx, dz) => [SPOTS[i].x + dx, SPOTS[i].z + dz];

/* ---------- les chapitres : une rencontre dans la ville, et ce qu'elle change à la planque ---------- */
export const HIST = [
  {t: 'Le pilote', qui: 'pecheur', ou: spotD(0, 3.4, -2.6), but: 'Retrouve Yann près de son hélicoptère abattu', gain: 'Yann a rejoint la planque. Il parle au pilote : l\'hélicoptère t\'attend vingt secondes de plus.', dit: [['pecheur', "Pas un pas de plus… Attends. Tu n'as pas leur brassard.", 'worry'], ['marcheur', "Le brassard de qui ?"], ['pecheur', "Des Corbeaux. Les hommes de Silas. J'étais venu chercher des civils, ils ont abattu mon appareil pour vider la soute.", 'worry'], ['pecheur', "Les secours envoient encore un hélicoptère chaque soir. Quatre places, pas une de plus. Et il faut une balise pour monter."], ['marcheur', "J'ai une planque, de l'autre côté du fleuve. Pars devant."], ['pecheur', "Je connais leur fréquence. Rentre vivant, et je leur demanderai de t'attendre un peu.", 'smile']]},
  {t: 'La dernière au relais', qui: 'hanna', ou: spotD(1, .7, -2.5), but: 'Va chercher Nell au relais routier', gain: 'Nell a rejoint la planque. Elle prépare les sacs : tu pars avec un bandage de plus.', dit: [['hanna', "Baisse-toi ! Et ne parle pas si fort…", 'worry'], ['marcheur', "Yann m'envoie. Tu es seule ?"], ['hanna', "Depuis onze jours. Ils passent tous les soirs. Je les entends avant de les voir : leurs bottes, leur radio.", 'worry'], ['hanna', "Ici, un coup de feu, c'est une invitation. Quand tu peux, passe sans tirer."], ['marcheur', "Tu étais infirmière ?"], ['hanna', "Vétérinaire. Ça marche aussi sur les têtes de mule. Allez, je file. Couvre-moi.", 'smile']]},
  {t: 'L\'homme des balises', qui: 'gardien', ou: [GROVE.x + 1.5, GROVE.z + 1.5], but: 'Rejoins l\'ingénieur au convoi militaire', gain: 'L\'ingénieur a rejoint la planque. Il connaît les serrures de l\'armée : les caisses militaires ne sont plus jamais fermées.', dit: [['gardien', "C'est moi qui ai dispersé les balises. Pour que Silas ne puisse pas toutes les prendre."], ['marcheur', "Pourquoi lui faut-il toutes les places ?"], ['gardien', "Le jour de l'évacuation, il a fait monter sa fille dans le premier convoi. Il devait la suivre. La route s'est refermée derrière elle.", 'worry'], ['marcheur', "Tu parles de lui comme d'un ami."], ['gardien', "C'est mon frère.", 'worry'], ['gardien', "Sa fille s'appelle Aube. Il y a un moyen de lui parler, au relais radio. Retrouve-moi là-bas, un autre soir."]]},
  {t: 'La voix d\'Aube', qui: 'gardien', ou: spotD(2, .4, 1.2), but: 'Retrouve l\'ingénieur au relais radio', gain: 'Aube est vivante. Silas doit le savoir, s\'il accepte encore d\'écouter.', dit: [['gardien', "Écoute. C'est faible, mais c'est elle."], ['marcheur', "« … quelqu'un ? Ici Aube, à la base. Papa, si tu m'entends… »"], ['gardien', "Trois semaines qu'elle appelle. Il aurait brûlé la ville entière pour la rejoindre.", 'worry'], ['marcheur', "Il l'a presque fait."], ['gardien', "Au prochain départ, il sera devant l'hélicoptère. Il ne laissera plus passer personne.", 'worry']]},
  {t: 'Silas', qui: null, but: 'Affronte Silas à la zone d\'évacuation, puis monte à bord', gain: 'Silas n\'est plus. À la base, une jeune femme attend au bord de la piste. Tu as quelque chose à lui raconter sur son père.'}
];
export const st = {i: 9, fait: false};

/* ---------- personnages ---------- */
export const npc = {};
export const people = Promise.all([...['marcheur', 'pecheur', 'hanna', 'gardien'].map(charge), N.ready]).then(([h, ...o]) => {
  o.pop(); N.build(); W.setHero(h); npc.marcheur = h;
  o.forEach((p, i) => { npc[['pecheur', 'hanna', 'gardien'][i]] = p; scene.add(p.root); W.colliders.push(p.col = {x: 0, z: -999, r: .5, h: 1, mou: 1}); p.root.visible = false; });
});
function place(p, x, z, ry) { p.root.position.set(x, H(x, z), z); p.ry = ry; p.root.rotation.y = ry; p.col.x = x; p.col.z = z; }

/* la radio de Yann, posée sur un bidon renversé */
const lampPos = at(...spotD(0, 4.15, -2.25)), hearth = {p: at(SPOTS[1].x + 5.3, SPOTS[1].z + .2, .1)}; { const A = W.atelier(lampPos.x, lampPos.y, lampPos.z, .5), B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18), M = W.M; A(cy(.3, .3, .56), M.rouge, 0, .28, 0); for (const y of [.02, .2, .38, .55]) A(new THREE.TorusGeometry(.3, .014, 6, 28), M.iron, 0, y, 0, Math.PI / 2); A(B(.5, .34, .26), M.vert, 0, .74, 0); A(B(.54, .05, .3), M.dark, 0, .93, 0); A(cy(.1, .1, .03), M.dark, -.12, .75, .135, Math.PI / 2); A(B(.16, .08, .02), W.tube(0xffb050, .8), .13, .82, .135); for (const s of [.06, .19]) A(cy(.025, .025, .04), M.laiton, s, .67, .14, Math.PI / 2); A(cy(.008, .012, 1.3), M.chrome, .24, 1.6, -.05, 0, 0, -.12); }
/* le groupe électrogène du relais, dans l'arrière-salle */
{ const p = hearth.p; W.objet('debris', 'groupe', p.x + .4, p.z, -Math.PI / 2, 2.3, {col: 1.1}); W.objet('debris', 'bidon', p.x + .2, p.z + 1.5, .4, 1.2, {}); W.objet('debris', 'fut2', p.x + .5, p.z - 1.7, 0, 1.05, {col: .4}); }
const npcLight = new THREE.PointLight(0xffc48a, 0, 9, 1.4); scene.add(npcLight);
export const fireLight = new THREE.PointLight(0xff9440, 0, 20, 1.6); scene.add(fireLight);
/* ---------- le relais radio : six antennes, dont trois déréglées à tourner vers la base ---------- */
for (const i of [0, 1, 2, 3, 4, 5])  {
  const a = [.15, 1.15, 2.15, 3.35, 4.25, 5.45][i], x = SPOTS[2].x + Math.cos(a) * 4.4, z = SPOTS[2].z + Math.sin(a) * 4.4, y = H(x, z), A = W.atelier(x, y, z), cy = (p, q, h) => new THREE.CylinderGeometry(p, q, h, 24), M = W.M; A(cy(.5, .62, .24), M.iron, 0, .12, 0); A(cy(.13, .2, 1.5), M.creme, 0, .95, 0); A(cy(.2, .2, .2), M.laiton, 0, 1.75, 0);
  const g = new THREE.Group(), add = (q, m, px, py, pz, rx = 0) => { const e = new THREE.Mesh(q, m); e.position.set(px, py, pz); e.rotation.x = rx; e.castShadow = true; g.add(e); return e; }; const d = new THREE.LatheGeometry(Array.from({length: 10}, (_, k) => new THREE.Vector2(k * .085, (k * .085) ** 2 * .55)), 30), dm = W.M.creme.clone(); dm.onBeforeCompile = W.M.creme.onBeforeCompile; dm.customProgramCacheKey = W.M.creme.customProgramCacheKey; dm.side = THREE.DoubleSide; add(d, dm, 0, 0, .12, Math.PI / 2); add(cy(.02, .02, .7), M.chrome, 0, 0, .45, Math.PI / 2); add(new THREE.SphereGeometry(.07, 14, 10), M.rouge, 0, 0, .8); add(new THREE.TorusGeometry(.77, .03, 8, 36), M.laiton, 0, 0, .44); const v = new THREE.MeshBasicMaterial(); add(new THREE.SphereGeometry(.06, 10, 8), v, 0, .3, -.06);
  g.position.set(x, y + 1.95, z); g.rotation.order = 'YXZ'; scene.add(g); W.colliders.push({x, z, r: .6}); g.rotation.y = 2.88; g.rotation.x = -.5; v.color.setRGB(.1, .9, .35);
}


/* ---------- une partie : la personne du chapitre attend à sa place ---------- */
const moi = () => HIST[st.i]?.qui && npc[HIST[st.i].qui];
export function chapitre(i) { st.i = i; st.fait = false; for (const k of ['pecheur', 'hanna', 'gardien']) if (npc[k]) { npc[k].root.visible = false; npc[k].col.z = -999; npc[k].ici = false; } const h = HIST[i], q = moi(); if (q) { const [x, z] = K.place(...h.ou); place(q, x, z, Math.atan2(-x, -z)); q.ici = true; q.goal.worry = .7; q.goal.smile = 0; } }
export function action(p, g) { const q = moi(); if (!q || st.fait || !q.ici) return null; const o = q.root.position, m = Math.hypot(p.x - o.x, p.z - o.z); if (m > 2.8 || Math.abs(p.y - o.y) > 2) return null; const h = HIST[st.i]; return {m: m * .5, label: 'Parler', act: () => { if (C.hunt > .25) { g.say('Pas maintenant, on te cherche.', 2.5); return; } g.talk(h.qui, h.dit, () => { st.fait = true; q.goal.worry = 0; q.goal.smile = .5; g.say('Rentre vivant pour que l\'histoire continue.', 5); }); }}; }
export const but = () => { const h = HIST[st.i], q = moi(); return q && !st.fait ? {t: h.but, x: q.root.position.x, y: q.root.position.y + 2.2, z: q.root.position.z, n: {pecheur: 'Yann', hanna: 'Nell', gardien: 'L\'ingénieur'}[h.qui]} : null; };
const tv = V3(0, 0, 0);
export function update(dt, T, p, state, speaking) {
  fireLight.intensity = 0; const q = moi(); if (!q || !q.ici) { npcLight.intensity = 0; return; } const d = q.root.position.distanceTo(p); q.root.visible = d < 62; if (d > 45) { npcLight.intensity = 0; return; }
  /* après la rencontre, il quitte la ville dès qu'on s'éloigne */
  if (st.fait && d > 26) { q.ici = q.root.visible = false; q.col.z = -999; npcLight.intensity = 0; return; }
  tv.copy(p).setY(p.y + 1.6); q.live(dt, d < 9 ? tv : null); if (d < 5) { const w = Math.atan2(p.x - q.root.position.x, p.z - q.root.position.z); q.ry += Math.atan2(Math.sin(w - q.ry), Math.cos(w - q.ry)) * Math.min(1, dt * 2.5); q.root.rotation.y = q.ry; }
  npcLight.position.set(q.root.position.x + Math.sin(q.ry) * .9, q.root.position.y + q.eyeY + .35, q.root.position.z + Math.cos(q.ry) * .9); npcLight.intensity = d < 30 ? .4 + 3 * U.uNuit.value : 0;
}
