/* Dernier Départ V23 : la partie (règles, commandes, caméra, fin) */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as V from './vie.js';
import * as K from './combat.js';
import * as DP from './depart.js';
import * as FX from './effets.js';
import {prog} from './kit.js';
import {etape, fini} from './charge.js';
import * as M from './manette.js';
import * as BT from './butin.js';
import * as AU from './buggy.js';
import * as N from './ennemis.js';
import {O, nom, action, enregistre, menu} from './reglages.js';
const C = K.C, D18 = DP.D;
const {camera, player, embers, U, H, R, sm, vn, LX, LZ, START} = W;
const $ = id => document.getElementById(id), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const NAMES = {pecheur: 'Yann, le pilote', hanna: 'Nell', gardien: 'L\'ingénieur', marcheur: 'Toi'};
const lerpAng = (a, b, t) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * t;
const smooth = t => t * t * (3 - 2 * t);

const DEPART = 900, FIN = 24, INTRO = 8; /* quinze minutes avant le départ */
let state = 'menu', gt = 0, n = 0, lit = 0, litT = 0, st = 0, warned = 0, hint = -9, best = null, T = 0, ph = 0, speed = 0, lastStep = 0, waves = [], free = false;
let yaw = 0, pitch = .08, subT = 0, idle = 0;
const cam = V3(0, 0, 0), look = V3(0, 0, 0), tv = V3(0, 0, 0), lean = new THREE.Vector2(), focus = V3(0, 0, 0);
const keys = {};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({best})); const boot = d => { if (d && typeof d.best === 'number') best = d.best; }; hot?.ready ? hot.ready(boot) : boot(hot?.data);

function say(t, d = 5) { const s = $('sub'); s.textContent = t; s.style.opacity = 1; subT = d; }
const fmt = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const LINES = [[.6, 'La Terre s\'éteint. Il reste une seule fusée.'], [4.6, 'Elle part ce soir. Et quelqu\'un veut ta place.']];
const FOUND = ['Premier noyau. Tu maîtrises le Plasma.', 'Deuxième noyau. Tu maîtrises le Champ. Le soir tombe.', 'Les trois noyaux sont à toi. Le Roi Ferraille t\'attend au pied de la fusée.'];

/* ---------- dialogues, pages, actions ---------- */
let dlg = null, todo = [], cur = null, fade = 0, snapSoft = 0, cutD = 0;
const LINES2 = [[.6, 'Une seule fusée. Quatre places.'], [4.4, 'Trouve un noyau, remplis ton sac, et monte avant les autres.']];
const game = {say, mort: (f, par) => { if (D18.on) DP.mort(f, par); }, casse: (c, d, par) => FX.touche(c, d, par), caisse: (x, z) => { const u = Math.random(); if (u < .5) K.pose('mun', x, z); else if (u < .7) K.pose('plaque', x, z); else if (u < .78) K.pose('gren', x, z); else if (u < .9) K.pose('vie', x, z); }, tient: () => tenu.agir || keys.KeyE, fumee: FX.fumee,
  /* la flash aveugle aussi celui qui la regarde */
  eblouit: (x, y, z, d) => { if (d > 17) return; tv2.set(x, y + .3, z).sub(camera.position); const l = tv2.length(); if (W.rayon(camera.position, tv2.divideScalar(l), l) < l - .8) return; const f = Math.max(.25, tv2.dot(mireD)) * W.sm(17, 4, d), e = $('flash'); e.style.transition = 'none'; e.style.opacity = f; void e.offsetWidth; e.style.transition = `opacity ${(1 + 1.6 * f).toFixed(1)}s ${(f * .7).toFixed(1)}s ease-out`; e.style.opacity = 0; }, wave: (x, z, r, d) => waves.push({x, z, r, d, t: 0}), later: (t, f) => todo.push({t, f}),
  talk(who, lines, cb) { dlg = {who, lines, cb, i: -1, t: 0, n: 0, v: 0}; document.body.classList.add('cine'); $('sub').style.opacity = 0; subT = 0; $('act').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); next(); }};
function next() {
  const d = dlg; if (!d) return; const p = $('dlg').querySelector('p'); if (d.i >= 0 && d.n < d.lines[d.i][1].length) { d.n = 999; p.textContent = d.lines[d.i][1]; return; }
  if (++d.i >= d.lines.length) { dlg = null; $('dlg').hidden = true; document.body.classList.remove('cine'); for (const k in V.npc) V.npc[k].talk = 0; V.npc.marcheur.goal.worry = V.npc.marcheur.goal.smile = 0; snapSoft = 1; d.cb?.(); return; }
  const [who, , mood] = d.lines[d.i], q = V.npc[who]; d.n = 0; d.t = 0; $('dlg').hidden = false; $('dlg').querySelector('b').textContent = NAMES[who]; $('dlg').querySelector('small').textContent = 'Clic, E ou Espace pour continuer'; p.textContent = ''; for (const k in V.npc) V.npc[k].talk = 0; q.talk = 1; q.goal.smile = mood === 'smile' ? .8 : 0; q.goal.worry = mood === 'worry' ? .85 : 0; cutD = 1;
}
function use() { if (dlg) next(); else if (state === 'play' && cur) { const c = cur; cur = null; c.act(); } }
const free_ = () => state === 'play' && !dlg && fade <= 0 && !help && !map && !shot && !C.auto && !(C.para > 0);
const essouffle = () => { const e = $('souf'); e.classList.remove('vide'); void e.offsetWidth; e.classList.add('vide'); };
const roll = () => { if (!free_()) return; if (C.souffle < .14) essouffle(); K.dodge(moveX, moveZ); }; let moveX = 0, moveZ = 0, help = false;
let pause = false, refus = 0, ouvertA = -1e9; const lache = () => { if (document.pointerLockElement) document.exitPointerLock(); }, saisir = () => { if (M.P.actif) return; try { cv.requestPointerLock({unadjustedMovement: true})?.catch?.(() => { try { cv.requestPointerLock()?.catch?.(() => {}); } catch (e) {} }); } catch (e) {} };
const showHelp = v => { if (v) menu.ouvre('touches', state === 'play'); else menu.ferme(); };
menu.quand = (v, jeu) => { help = pause = v; if (v) { lache(); relache(); } else if (jeu && state === 'play' && !dlg) saisir(); }; menu.recommence = () => { start(); };
function relache() { C.gach = C.veut = C.neuf = false; K.plaque(false); for (const k in tenu) tenu[k] = 0; }
/* apprentissage : un pillard, un geste à la fois */
let tuto = null, foeT = null, viseT = 0; const TUTO =
  [['Saute, puis saute encore en l\'air', () => nom('sauter') + ' deux fois'], ['Mets le viseur sur le pillard et tire', () => nom('tirer')], ['Vise pour tirer plus juste', () => 'Maintiens ' + nom('viser') + ' et tire'], ['Cours, puis glisse', () => nom('courir') + ' puis ' + nom('glisser')], ['Recharge ton arme', () => nom('recharger')], ['Pose une plaque sur ton gilet', () => 'Maintiens ' + nom('plaque')]];
function tutoStart() { const a = yaw + Math.PI, x = player.position.x + Math.sin(a) * 13, z = player.position.z + Math.cos(a) * 13; foeT = K.spawn('pillard', x, z, 'tuto'); if (!foeT) return; foeT.tuto = true; foeT.home = [x, z]; C.lock = true; tuto = {i: 0, b: Object.assign({}, C.stat)}; tutoShow(); }
function tutoShow() { const s = TUTO[tuto.i]; $('tuto').hidden = false; $('tuto').querySelector('b').textContent = s[0]; $('tuto').querySelector('kbd').textContent = s[1](); }
function tutoStep() {
  if (!tuto) return; const s = C.stat, b = tuto.b, ok = [s.saut2 > b.saut2, s.hit - b.hit >= 4, s.hit - b.hit >= 2 && C.visee > .5, s.glisse > b.glisse, s.rech > b.rech, s.plaque > b.plaque][tuto.i]; C.vie = Math.max(C.vie, .5);
  if (!foeT.live || foeT.dying) { if (tuto.i < 5 && foeT.dying === 0) return; tutoEnd(); return; }
  if (Math.hypot(foeT.x - player.position.x, foeT.z - player.position.z) > 45) { foeT.dying = .01; tutoEnd(); return; }
  if (ok) { if (++tuto.i > 5) { C.lock = false; foeT.hp = Math.min(foeT.hp, 1.5); tutoEnd(); } else { if (tuto.i === 5) { C.bouc = Math.min(C.bouc, .34); C.plq = Math.max(C.plq, 2); } if (tuto.i === 4) { C.mag[C.arme] = Math.min(C.mag[C.arme], 12); C.res[C.arme] = Math.max(C.res[C.arme], 60); } tuto.b = Object.assign({}, s); S.clic(); tutoShow(); } }
}
function tutoEnd() { tuto = null; C.lock = false; if (foeT) foeT.tuto = false; $('tuto').hidden = true; if (state === 'play') say('Suis le repère orange, il te montre où aller.', 6); }
$('aideB').onclick = e => { menu.ouvre('souris', state === 'play'); e.currentTarget.blur(); }; $('regB').onclick = e => { menu.ouvre('souris', false); e.currentTarget.blur(); };
$('dlg').onclick = next; $('act').onclick = e => { use(); e.currentTarget.blur(); };
/* le grand départ, avec toi à bord, ou sans toi si le temps est passé */
let plan = 0; function envole() { if (C.auto) AU.descends(); plan = 0; S.decollage(); K.banish(); player.visible = false; for (const k in V.npc) V.npc[k].root.visible = k === 'marcheur'; }
function repose() { W.decolle(-1); player.visible = true; plan = 0; V.fireLight.distance = 20; for (const k of ['pecheur', 'hanna']) V.npc[k].root.visible = true; }
const DIT2 = [[.5, 'Portes fermées. Accroche-toi.'], [2, 'Trois…'], [3, 'Deux…'], [4, 'Un…'], [5, 'Décollage !'], [12.5, 'La ville disparaît sous les nuages.'], [18.6, '« Ici Aube. Je vous vois arriver ! »']], RATE2 = [[.5, 'L\'heure a sonné. Les portes se ferment.'], [5, 'La dernière fusée part. Sans toi.']];
const DIT = [[.5, 'Les trois noyaux sont en place.'], [2, 'Trois…'], [3, 'Deux…'], [4, 'Un…'], [5, 'Décollage !'], [12.5, 'La ville disparaît sous les nuages.'], [18.6, '« Ici Aube. Je vous vois arriver ! »']], RATE = [[.5, 'Le Roi Ferraille a forcé le départ.'], [5, 'La dernière fusée part. Sans toi.']];
function depart(t, dt) {
  W.decolle(t); for (const [a, s] of D18.on ? lit ? DIT2 : RATE2 : lit ? DIT : RATE) if (t >= a && t - dt < a) say(s, 3.6); const h = W.envol.h, f = W.envol.f, y0 = H(LX, LZ), p = t < 11.6 ? 1 : t < 18 ? 2 : 3;
  W.horloge(lit ? 'DERNIER DÉPART' : 'TROP TARD', t < 2 ? '4' : t < 3 ? '3' : t < 4 ? '2' : t < 5 ? '1' : 'DÉCOLLAGE', '#ff7a4a'); V.fireLight.distance = 170; V.fireLight.position.set(LX, y0 + 3 + h * .6, LZ + 9); V.fireLight.intensity = 1100 * f * (.85 + .15 * W.vn(T * 13, 2)) / (1 + h * .03);
  if (p === 1) { const a = .06 - t * .008; cam.set(LX + Math.sin(a) * 60, 0, LZ + Math.cos(a) * 60); cam.y = H(cam.x, cam.z) + 2.2; tv.set(LX - 2, y0 + 23 + h * .96, LZ); }
  else if (p === 2) { const u = t - 11.6; cam.set(LX + 46 - u, y0 + h + 62 - u * 2.4, LZ - 52 + u); tv.set(LX, y0 + h + 17, LZ + 3); }
  else { cam.set(LX - 10, y0 + 34, LZ + 40); tv.set(LX + 300 - 120, y0 + 34 + 415, LZ - 1100); }
  if (p !== plan) { plan = p; camera.position.copy(cam); look.copy(tv); W.cut(); } camera.position.copy(cam); look.lerp(tv, 1 - Math.exp(-dt * 5)); const q = f * (p === 1 ? .16 : p === 2 ? .1 : 0) * (1 - sm(120, 300, p === 1 ? h : 0)); camera.position.x += Math.sin(T * 47) * q; camera.position.y += Math.sin(T * 53 + 1) * q; camera.lookAt(look); focus.set(LX, y0, LZ + 12);
}
function light() { if (C.auto) AU.descends(); lit = 1; litT = 0; st = 0; state = 'ending'; document.body.classList.add('cine'); envole(); $('ship').style.opacity = $('feu').style.opacity = 0; $('goal').textContent = ''; $('act').hidden = $('cmd').hidden = true; }

function reset(joue) {
  DP.arrete(); AU.reset(); N.lacheChien(); C.auto = null; FX.reset(game); mortD = false; rel = null; const dep = joue && jeuM === 'depart'; document.body.classList.toggle('dep', dep);
  dlg = cur = null; todo = []; fade = 0; $('dlg').hidden = $('act').hidden = $('tuto').hidden = $('boss').hidden = true; tuto = null; goal = shot = null; stick = -1; map = false; $('carte').hidden = true; for (const k in seen) delete seen[k]; $('ship').hidden = !K.MODE.navire; $('feu').style.opacity = 1; V.reset();
  gt = n = lit = litT = st = warned = 0; hint = -9; waves = []; free = false; LINES.forEach(l => l.done = 0); LINES2.forEach(l => l.done = 0); W.clearReveal();
  player.position.set(START.x, H(START.x, START.z), START.z); player.rotation.y = Math.PI; yaw = 0; pitch = .08; speed = 0; glis = null; elan = vrille = 0; saut2 = false; relache();
  repose(); V.npc.gardien.root.visible = false; W.horloge('DERNIER DÉPART', 'CE SOIR'); U.uStorm.value = .15; air = vy = airP = 0; vol = plane = false; pq = 0; W.pique(0); flamme.visible = false; S.propulse(false); monte = null; surs.length = 0; ancreT = 0; W.setLamp(0, 0);
  document.querySelectorAll('#embers span').forEach(s => s.classList.remove('on')); $('ship').classList.remove('warn'); $('ship').style.opacity = 1; $('shipbar').style.width = '0%';
  if (dep) { V.libere(); const s = DP.commence(game); { const l = Math.hypot(s.x, s.z) || 1; s.x *= 168 / l; s.z *= 168 / l; s.ry = Math.atan2(-s.x, -s.z); } player.position.set(s.x, Math.max(0, H(s.x, s.z)) + 250, s.z); vol = plane = true; vy = -6; air = 250; jet = 1; pvx = pvz = 0; pitch = .42; player.rotation.y = s.ry; yaw = s.ry - Math.PI; h0 = [.1, .55, .95, 1.5][Math.random() * 4 | 0]; W.heure.but = h0; }
}
let mortD = false, rel = null, h0 = 0;
function start() {
  S.init(); reset(true); state = 'intro'; $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('cmd').hidden = true; document.body.classList.add('cine'); W.cut(); rc = 1;
  /* mode Départ : on arrive du ciel, on voit toute la ville et on choisit où se poser */
  fondMini(); if (D18.on) { play(); arrivee(); }
}
/* le vol d'arrivée : on file dans la direction regardée, on plane tant qu'il reste du réacteur, ou on plonge */
let pq = 0; const cmdV = {gaz: 0, volant: 0, frein: false}; let jet = 1, pvx = 0, pvz = 0, vyBut = -9; const cible = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 48).rotateX(Math.PI / 2), W.tube(0x5fe8ff, 1.2)); cible.visible = false; cible.frustumCulled = false; W.scene.add(cible);
function vole(dt, il) {
  const p = player.position, h = p.y - Math.max(0, H(p.x, p.z)), plonge = (tenu.glisser || tenu.courir || pitch > .95 && moveZ * -Math.cos(yaw) - moveX * Math.sin(yaw) > .5) && h > 16, porte = tenu.sauter && jet > 0 && !plonge; jet = Math.max(0, Math.min(1, jet - (porte ? dt / 9 : 0))); vyBut = plonge ? -62 : porte ? -2.2 : -10.5; pq += ((plonge ? 1 : 0) - pq) * Math.min(1, dt * (plonge ? 3.2 : 6)); W.pique(pq);
  /* les traits de vitesse et le souffle de la plongée */
  { const e = $('vent'), o = Math.max(0, Math.min(1, (-vy - 22) / 30)).toFixed(2); if (e.style.opacity !== o) e.style.opacity = o; txt('volN', Math.round(-vy * 3.6)); txt('volH', Math.round(h)); }
  const v = il > .08 ? plonge ? 21 : porte ? 27 : 23 : 0, k = Math.min(1, dt * 2.4); let vx = moveX * v, vz = moveZ * v; const sec = (x, z) => H(x, z) > .7;
  /* au-dessus de l'eau, le réacteur ramène tout seul vers la ville */
  if (!sec(p.x, p.z) && h < 90 || Math.hypot(p.x, p.z) > 196) { const l = Math.hypot(p.x, p.z) || 1; vx = -p.x / l * 30; vz = -p.z / l * 30; if (h < 60) vyBut = Math.max(vyBut, h < 25 ? 3 : -2); }
  pvx += (vx - pvx) * k; pvz += (vz - pvz) * k; const dx = pvx * dt, dz = pvz * dt; if (h > 75) { p.x += dx; p.z += dz; } else { const f = bouge(dx, dz); if (f < Math.hypot(dx, dz) * .4 && !sec(p.x + dx * 4, p.z + dz * 4)) { p.x += dx; p.z += dz; } }
  const y = W.appui(p.x, p.z, p.y + .5); cible.visible = y > .3; cible.position.set(p.x, y + .15, p.z); cible.scale.setScalar(Math.max(1, Math.min(7, (p.y - y) * .05)));
}
function arrivee() { S.propulse(true); flamme.visible = true; say(`Choisis ton quartier. ${[nom('avancer'), nom('gauche'), nom('reculer'), nom('droite')].join(' ').trim()} pour te diriger, ${nom('sauter')} pour planer, ${nom('glisser')} pour plonger tête la première.`, 7); }
function atterri() { plane = false; pq = 0; W.pique(0); $('vent').style.opacity = 0; cible.visible = false; flamme.visible = false; S.propulse(false); S.lunge(); for (let i = 0; i < 6; i++) W.dust(pp0().x + Math.sin(i) * .7, pp0().z + Math.cos(i) * .7); game.later(.8, () => say('Quatre places dans la fusée. Trouve un noyau, remplis ton sac, et monte avant les autres.', 7)); }
const pp0 = () => player.position, flamme = new THREE.Group(); for (const x of [-.17, .17]) { const a = W.glow(.7, 1.9, 2.6, .55), b = W.glow(2.2, 2.4, 2.6, .24); a.position.set(x, .78, -.26); b.position.set(x, .92, -.26); flamme.add(a, b); } flamme.visible = false; player.add(flamme);
function play() { state = 'play'; $('mk').hidden = $('carteB').hidden = false; document.body.classList.remove('cine'); $('cmd').hidden = !!lit; if (!free && !lit && !D18.on) game.later(.9, tutoStart); }
function finish(win) {
  state = 'end'; document.body.classList.remove('cine'); $('sub').style.opacity = 0; subT = 0; if (document.pointerLockElement) document.exitPointerLock();
  if (D18.on) { bilan(); return; }
  if (win && (best === null || gt < best)) best = gt;
  $('endT').textContent = win ? 'Vous êtes partis' : 'Elle est partie sans toi';
  $('endP').textContent = win ? "La Terre s'éloigne. Dans la radio, une petite voix compte les minutes avant votre arrivée. L'aventure continue sur Aube." : 'Le Roi Ferraille a volé ta place. Recharge, et pars avant lui.';
  $('endS').textContent = win ? `Départ réussi en ${fmt(gt)}. Meilleur temps : ${fmt(best)}.` : ''; $('walk').hidden = !win; $('again').className = win ? 'alt' : '';
  $('end').hidden = false; $('mk').hidden = $('carteB').hidden = $('hud').hidden = $('act').hidden = $('cmd').hidden = $('tuto').hidden = $('boss').hidden = true;
}
/* la fin d'une partie du mode Départ, puis la planque */
function bilan() {
  const b = DP.bilan(); $('endT').textContent = b.titre; $('endP').textContent = b.texte; $('endS').textContent = b.detail; $('endO').replaceChildren(...b.objets.map(([n, v]) => { const e = document.createElement('p'), i = document.createElement('i'); e.textContent = n; i.textContent = v; e.append(i); return e; })); $('endG').hidden = !b.gain; $('endG').textContent = `+ ${b.gain} ferraille`; $('walk').hidden = true; $('plB2').hidden = false; $('again').className = '';
  $('end').hidden = false; $('mk').hidden = $('carteB').hidden = $('hud').hidden = $('act').hidden = $('cmd').hidden = $('tuto').hidden = $('boss').hidden = true; planque();
}
function planque() { $('plF').textContent = DP.P.f; $('plR').textContent = DP.P.parties ? `${DP.P.departs} départ${DP.P.departs > 1 ? 's' : ''} réussi${DP.P.departs > 1 ? 's' : ''} sur ${DP.P.parties}. Meilleur butin : ${DP.P.record}.` : 'Réussis un départ pour garder ton butin.'; $('plL').replaceChildren(...Object.entries(DP.AME).map(([k, a]) => { const n = DP.P.a[k] || 0, e = document.createElement('div'), b = document.createElement('button'), t = document.createElement('div'), h = document.createElement('b'), p = document.createElement('small'), q = document.createElement('span'); h.textContent = a.n; p.textContent = a.d; for (let i = 0; i < a.max; i++) { const o = document.createElement('i'); if (i < n) o.className = 'on'; q.append(o); } t.append(h, p, q); const v = a.il && !DP.P.a[a.il]; b.textContent = n >= a.max ? 'Acquis' : v ? 'Verrouillé' : DP.prix(k); b.disabled = n >= a.max || !!v || DP.P.f < DP.prix(k); b.onclick = () => { if (DP.achete(k)) { S.init(); S.coffre(); planque(); } }; e.append(t, b); return e; })); }
for (const b of ['plB', 'plB2']) $(b).onclick = e => { planque(); $('planque').hidden = false; e.currentTarget.blur(); }; $('plX').onclick = () => { $('planque').hidden = true; };
$('play').onclick = $('again').onclick = start;
/* retour au menu principal, sans fermer le jeu */
function accueil() { if (document.pointerLockElement) document.exitPointerLock(); relache(); K.clear(); reset(false); state = 'menu'; lit = 0; $('sub').style.opacity = 0; subT = 0; document.body.classList.remove('cine', 'dep'); for (const i of ['end', 'hud', 'mk', 'carteB', 'act', 'cmd', 'tuto', 'boss', 'mire', 'lunette']) $(i).hidden = true; $('menu').hidden = false; W.cut(); snap(); }
menu.quitte = accueil; $('endM').onclick = accueil;
$('walk').onclick = () => { free = true; repose(); V.finale(); W.horloge('DERNIER DÉPART', 'À BORD'); $('end').hidden = true; player.position.set(-.4, 0, LZ + 16); player.position.y = H(-.4, LZ + 16); player.rotation.y = Math.PI; yaw = 0; pitch = .1; W.cut(); snap(); play(); say('La fusée attend encore. Fais tes adieux à la ville.', 5); };
$('snd').onclick = e => { $('snd').classList.toggle('off', S.toggle()); e.currentTarget.blur(); };

/* ---------- commandes ---------- */
const tenu = {}, TAP = {
  sauter: () => jump(), glisser: () => glisse(), recharger: () => { if (free_()) K.recharge(); }, agir: () => use(), esquiver: () => roll(), plaque: () => { if (free_()) K.plaque(true); }, frapper: () => { if (free_() && !plane) K.frappe(); }, p1: () => pouvoir(0), p2: () => pouvoir(1), p3: () => pouvoir(2), suivante: () => arme(1), carte: () => showMap(!map), aide: () => showHelp(!help),
  grenade: () => jette('leth'), tactique: () => jette('tact'), tirer: () => { if (dlg) next(); else if (free_()) { C.gach = C.neuf = true; } }, viser: () => { if (O.bascule) C.veut = !C.veut; else C.veut = true; }};
const jette = s => { if (!free_() || C.down || plane) return; const p = C[s]; if (p.n > 0) { p.n--; C.lift = 1; C.rech = C.poseT = 0; FX.lance(tv2.copy(player.position).setY(player.position.y + 1.6).addScaledVector(mireD, .6), mireD, p.k); } else { C.note = s === 'leth' ? 'Plus de grenade' : 'Plus de grenade tactique'; C.noteT = 1.4; } };
for (let i = 0; i < 4; i++) TAP['a' + (i + 1)] = () => { if (free_()) prend(i); };
const LACHE = {tirer: () => { C.gach = false; }, viser: () => { if (!O.bascule) C.veut = false; }, plaque: () => K.plaque(false)};
const pouvoir = i => { if (!free_()) return; if (C.dons <= i) return; if (C.souffle < K.DONS[i].cost) essouffle(); K.don(i); };
function pousse(a) { if (tenu[a]) return; tenu[a] = 1; if (state === 'play') TAP[a]?.(); }
function leve(a) { tenu[a] = 0; LACHE[a]?.(); }
function appui(code) { const a = action(code); if (a) pousse(a); return !!a; }
function fin(code) { const a = action(code); if (a) leve(a); }
addEventListener('keydown', e => { if (e.code === 'Escape' && performance.now() - ouvertA < 300) return; if (menu.touche(e)) return; if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') { if (state !== 'play') return; } keys[e.code] = 1;
  if (e.code === 'Escape') { if (map) showMap(false); else if (state === 'play' && !dlg && !help && !shot && !fade) { ouvertA = performance.now(); menu.ouvre('souris', true); } return; } if (e.code === 'Enter' && (state === 'menu' || state === 'end') && !$('play').disabled) { start(); return; } if (state === 'intro' && (e.code === 'Enter' || e.code === 'Space')) { st = INTRO; return; }
  if (state !== 'play') return; if (e.code === 'Enter' && dlg) use(); const pris = appui(e.code); if (pris || e.ctrlKey || e.code === 'Tab' || /^Arrow/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = 0; fin(e.code); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; relache(); });
const cv = W.renderer.domElement; let drag = false, pris = false; const tilt = v => Math.min(1.25, Math.max(-1.2, v));
addEventListener('wheel', e => { if (state !== 'play' || help) return; e.preventDefault(); if (Math.abs(e.deltaY) > 8 && performance.now() - whT > 170) { whT = performance.now(); arme(e.deltaY > 0 ? 1 : -1); } }, {passive: false}); let whT = 0;
cv.addEventListener('mousedown', e => { drag = true; if (state === 'intro') st = INTRO; if (state !== 'play') return; if (dlg) { use(); return; } if (document.pointerLockElement !== cv && cv.requestPointerLock && refus <= 2) saisir(); appui('Mouse' + e.button); e.preventDefault(); });
addEventListener('mouseup', e => { drag = false; fin('Mouse' + e.button); });
addEventListener('mousemove', e => { if (state === 'play' && !dlg && !help && !menu.ouvert && (document.pointerLockElement === cv || refus > 2)) { if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; const s = O.souris * .0021 * (1 + (O.visee * camera.fov / fovB - 1) * C.visee); yaw -= e.movementX * s; autoT = 1.1; pitch = tilt(pitch + e.movementY * s * (O.inverse ? -1 : 1)); } });
/* Échap libère la souris : la partie se met en pause et les réglages s'ouvrent */
document.addEventListener('pointerlockchange', () => { const v = document.pointerLockElement === cv; if (pris && !v && state === 'play' && !dlg && !map && !help && !shot && !fade && !menu.ouvert) { ouvertA = performance.now(); menu.ouvre('souris', true); } pris = v; if (v) refus = -99; }); /* la souris appartient au jeu tant qu'on joue : si elle s'échappe, on la reprend sans attendre un clic */
let repris = 0; const veille = () => { if (state !== 'play' || dlg || map || help || menu.ouvert || document.pointerLockElement === cv || refus > 2 || !document.hasFocus()) return; const t = performance.now(); if (t - repris < 400) return; repris = t; saisir(); };
addEventListener('keydown', veille); addEventListener('pointermove', () => { if (refus < 0) veille(); });
document.addEventListener('pointerlockerror', () => { if (refus >= 0) refus++; });
document.addEventListener('fullscreenchange', () => { try { document.fullscreenElement ? navigator.keyboard?.lock?.(['ControlLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyT', 'KeyN', 'Tab'])?.catch?.(() => {}) : navigator.keyboard?.unlock?.(); } catch (e) {} });
/* W.avance fait glisser le héros le long des obstacles sans jamais les traverser */
const sol = () => { const x = player.position.x, z = player.position.z; return W.desert(x, z) > .5 ? 'sable' : W.road(x, z) < 1.3 || W.pres(x, z, 1.5).some(c => c.hx > 3 && W.gap(c, x, z) < 1.5) || Math.hypot(x - LX, z - LZ) < 13 ? 'beton' : 'herbe'; };
let air = 0, vy = 0, airP = 0, top = 0, saut2 = false, vrille = 0, glis = null, elan = 0, glisT = 0, veutG = 0, hautC = 1.62, recup = 0;
/* saut, puis second saut en l'air, poussé par le réacteur dorsal */
function jump() { if (dlg) next(); else if (free_() && C.dash <= 0 && !C.down) {
  if (monte || plane) return; if (!vol) { if ((moveX || moveZ) && rebord(moveX, moveZ)) return; vol = true; vy = 8.2; air = .01; top = 0; saut2 = false; C.stat.jump++; if (glis) { elan = glis.v; glis = null; } S.saut(); }
  else if (!saut2) { saut2 = true; vy = 8.8; vrille = 1; C.stat.saut2++; C.burst = Math.max(C.burst, .5); W.burst(tv.copy(U.uLP.value).setY(U.uLP.value.y - .3).clone(), 14); S.saut2(); } else return;
  C.poseT = 0; C.atk = null; } }
/* glissade : on garde son élan, les pentes accélèrent */
function glisse() { if (!free_() || C.down || C.dash > 0) return; if (air > .3) { veutG = .5; return; } if (glis || glisT > 0 || speed < 3.2) return; const l = Math.hypot(moveX, moveZ), a = player.rotation.y, x = l > .1 ? moveX / l : Math.sin(a), z = l > .1 ? moveZ / l : Math.cos(a); glis = {x, z, v: Math.max(10.6, Math.min(13, speed * 1.4)), t: 0}; C.stat.glisse++; C.atk = null; S.glisse(sol()); W.dust(player.position.x, player.position.z); }
function prend(i) { if (!C.sac[i]) { say('Emplacement vide. ' + (D18.on ? 'Cherche dans les coffres.' : ['', 'Le fusil à pompe est près de la navette de Yann.', 'La mitraillette est au diner.', 'Le fusil de précision est au cimetière des colosses.'][i]), 3); return; } K.arme(i); }
function arme(d) { if (!free_()) return; let i = C.arme; do i = (i + d + 4) % 4; while (!C.sac[i]); K.arme(i); }
/* la ligne de visée : elle part de l'œil de la caméra et passe par le centre de l'écran */
const mireO = V3(0, 0, 0), mireD = V3(0, 0, -1); const mire = () => ({o: mireO, d: mireD}); Object.assign(game, {mire, bouche: (i, o) => V.npc.marcheur.bouche(i, o), cap: () => yaw + Math.PI});
/* le corps : debout, accroupi ou en l'air ; il suit la vraie forme du décor et s'accroche aux rebords qu'il peut atteindre */
let vol = false, monte = null, plane = false; const surs = [];
const bouge = (dx, dz) => W.marche(player.position, dx, dz, glis || tenu.glisser ? 1.05 : 1.75);
function rebord(dx, dz) { const p = player.position; for (const d of [.55, .85]) { const x = p.x + dx * d, z = p.z + dz * d, y = W.appui(x, z, p.y + 2.05), h = y - p.y; if (W.appui.dur && h > .55 && h < 2 && W.debout(x, z, y) && !W.plafond(p, y + .3)) { monte = {t: 0, d: .2 + h * .1, a: p.clone(), b: V3(x, y, z)}; vol = false; vy = air = 0; glis = null; S.saut(); return true; } } return false; }
/* ne jamais rester prisonnier : si on pousse sans avancer nulle part, on revient au dernier endroit sûr */
const ancre = V3(0, 0, 0); let ancreT = 0;
/* enfermé ? on explore à pas de fourmi autour de soi ; si rien ne mène à plus de trois mètres, c'est un piège du décor */
const fouille = {q: null, n: 0, x: 0, y: 0, z: 0, vu: null}, fourmi = V3(0, 0, 0);
function guette(x, y, z) { Object.assign(fouille, {q: [[x, y, z]], n: 0, x, y, z, vu: new Set()}); }
/* un pas de recherche par image, pour ne jamais ralentir le jeu : vrai si enfermé, faux si libre, rien tant qu'on ne sait pas */
function cherche() { const f = fouille, p = fourmi, [x, y, z] = f.q.pop(); for (let k = 0; k < 8; k++) { p.set(x, y, z); for (let s = 0; s < 2; s++) { W.marche(p, Math.sin(k * .785) * .2, Math.cos(k * .785) * .2); p.y = W.appui(p.x, p.z, p.y + .56); } if (Math.hypot(p.x - f.x, p.z - f.z) > 3) { f.q = null; return false; } const c = Math.round(p.x * 3) + ',' + Math.round(p.z * 3); if (!f.vu.has(c)) { f.vu.add(c); f.q.push([p.x, p.y, p.z]); } } if (++f.n > 220) { f.q = null; return false; } if (!f.q.length) { f.q = null; return true; } }
const piege = (x, y, z) => { guette(x, y, z); let r; while (r === undefined) r = cherche(); return r; };
function secours(dt, fait) {
  const p = player.position; if (!vol && !monte && W.debout(p.x, p.z, p.y)) { const s = surs[surs.length - 1]; if (!s || Math.hypot(s.x - p.x, s.z - p.z) > 1.5) { surs.push(p.clone()); if (surs.length > 14) surs.shift(); } }
  if (Math.hypot(p.x - ancre.x, p.z - ancre.z) > 1.8 || Math.abs(p.y - ancre.y) > 1.2) { ancre.copy(p); ancreT = 0; fouille.q = null; return; } if (fouille.q) { if (cherche() !== true) return; } else { if (!moveX && !moveZ || plane || monte) return; if ((ancreT += dt) < 2.2) return; ancreT = 0; guette(p.x, p.y, p.z); return; }
  let s = null; while (surs.length) { const q = surs.pop(); if (Math.hypot(q.x - p.x, q.z - p.z) > 1.6 && !piege(q.x, q.y, q.z)) { s = q; break; } } if (!s) for (let k = 0; k < 40 && !s; k++) { const a = k * 2.4, r = 3 + k * .5, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = H(x, z); if (y > .5 && W.debout(x, z, y) && !piege(x, y, z)) s = V3(x, y, z); }
  if (s) { p.copy(s); vol = false; air = vy = 0; glis = null; }
}

/* ce que fait la touche d'action : le plus proche entre un objet au sol, un buggy, un chien et le reste */
function choisit(a) { if (plane || C.auto || a?.k !== undefined || dlg) return a; const L = [a && {m: 1.2, ...a}, BT.action(player.position, mireD), AU.action(player.position)], c = N.appelable(player.position); if (c && C.hunt < .3) L.push({m: c.m * .7 + .8, label: 'Appeler le chien', act: () => { N.adopte(c.b); C.note = 'Le chien te suit. Il flaire les coffres et mord tes ennemis.'; C.noteT = 3.5; }}); return L.filter(Boolean).sort((a, b) => a.m - b.m)[0] || null; }
Object.assign(N.chien, {aboie: (b, v) => { const dx = b.x - player.position.x, dz = b.z - player.position.z, d = Math.hypot(dx, dz); S.aboie(v * Math.max(0, 1 - d / 40), Math.max(-.8, Math.min(.8, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / 20))); },
  ennemi: (p, b) => { let e = null, m = 17; for (const f of K.foes) if (f.live && !f.dying && f.kind !== 'archer' && (f.hostile && f.cb === p && f.vue || f.seen > 0 || f.alerte > 4) && !f.tuto) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < m && Math.hypot(f.x - p.x, f.z - p.z) < 26) { m = d; e = f; } } return e; },
  mord: (f, b) => { K.hit(f, .8, 1.5, f.pl > 0 ? .1 : .55, {balle: 1}); }, but: p => { if (C.auto) return null; let e = null, m = 46; for (const c of D18.on ? DP.debug.COFFRE : []) if (c.on) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > 3.5 && d < m) { m = d; e = c; } } return e; }});

/* ---------- caméra ---------- */
const hd0 = V3(0, 0, 0); let rc = 1;
const pv0 = V3(0, 0, 0); let D = 3.6, fovB = 60, transT = 0;
let recul0 = 0, autoT = 0; function gameCam(p, l) {
  if (C.auto) { const b = C.auto, s = Math.sin(yaw), c = Math.cos(yaw), q = Math.cos(pitch), pp = player.position; mireD.set(-s * q, -Math.sin(pitch), -c * q); D = 6.6 + Math.min(1.4, C.vite * .05); pv0.set(pp.x, pp.y + 2.05, pp.z); p.copy(pv0).addScaledVector(mireD, -D); p.y = Math.max(p.y, H(p.x, p.z) + .5); const k = W.recul(pv0, p); rc += (k - rc) * (k < rc ? 1 : .09); if (rc < .995) { p.lerpVectors(pv0, p, rc); p.y = Math.max(p.y, H(p.x, p.z) + .4); } mireO.copy(p); l.copy(p).addScaledVector(mireD, 20); return; }
  const pp = player.position, v = C.visee, A = K.FEUX[C.arme], lun = A?.lunette ? sm(.45, .85, v) : 0, s = Math.sin(yaw), c = Math.cos(yaw), q = Math.cos(pitch); mireD.set(-s * q, -Math.sin(pitch), -c * q); recul0 += ((plane ? 2.6 : 0) - recul0) * .05; D = (3.7 - 1.55 * v + recul0) * (1 - lun) + .02; const off = (.7 + .04 * v) * (1 - lun);
  pv0.set(pp.x, pp.y + hautC + .12, pp.z); p.copy(pv0).addScaledVector(mireD, -D); p.x += c * off; p.z -= s * off; p.y += .12 * (1 - v); const tx = p.x - LX, tz = p.z - LZ, td = Math.hypot(tx, tz) || 1; if (td < 8 && p.y < W.lampY + 4) { p.x = LX + tx / td * 8; p.z = LZ + tz / td * 8; } p.y = Math.max(p.y, H(p.x, p.z) + .3);
  const k = W.recul(pv0, p); rc += (k - rc) * (k < rc ? 1 : .09); if (rc < .995) { p.lerpVectors(pv0, p, rc); p.y = Math.max(p.y, H(p.x, p.z) + .3); } mireO.copy(p); l.copy(p).addScaledVector(mireD, 20);
}
const nums = [], txt = (id, v) => { const e = $(id); v = String(v); if (e.textContent !== v) e.textContent = v; }; let mireN = 0;
function hud() { miniCarte(1 / 60);
  const w = (id, v) => { $(id).firstChild.style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; }; w('feu', C.vie); w('bou', C.bouc); w('souf', C.souffle); txt('feuN', Math.ceil(Math.max(0, C.vie) * 100)); $('feu').classList.toggle('low', C.vie < .3);
  K.DONS.forEach((d, i) => { const e = $('don' + i); e.hidden = C.dons <= i; e.classList.toggle('off', C.cd[i] > 0 || C.souffle < d.cost); e.style.setProperty('--cd', C.cd[i] / d.cd); txt('donK' + i, nom('p' + (i + 1))); });
  for (let i = 0; i < 4; i++) { const e = $('s' + i), c = 'slot' + (C.sac[i] ? ' n' + (C.niv[i] || 0) : ' vide') + (C.arme === i ? ' on' : ''); if (e.className !== c) e.className = c; txt('sk' + i, nom('a' + (i + 1))); }
  const A = K.FEUX[C.arme]; txt('munA', A ? C.mag[C.arme] : ''); txt('munR', A ? C.res[C.arme] : ''); txt('munN', C.poseT > 0 ? 'Pose une plaque' : C.rech > 0 ? 'Recharge' : BT.nomArme(C.arme, C.niv[C.arme] || 0)); { const e = $('munN'), c = K.NIV[C.niv[C.arme] || 0].c; if (e.dataset.c !== c) { e.dataset.c = c; e.style.color = c; } }
  for (const [id, k, t] of [['gl', C.leth, 'grenade'], ['gt', C.tact, 'tactique']]) { const e = $(id), g = FX.GREN[k.k], c = k.n ? 'gre' : 'gre vide'; if (e.className !== c) e.className = c; if (e.dataset.k !== k.k) { e.dataset.k = k.k; e.style.setProperty('--c', g.c); } txt(id + 'T', g.n); txt(id + 'N', k.n); txt(id + 'K', nom(t)); }
  txt('plqN', C.plq); txt('plqK', nom('plaque')); $('bou').classList.toggle('vide', C.bouc < .34 && C.plq > 0); txt('kN', C.kills); { const L = Object.keys(C.at).join(); const e = $('atouts'); if (e.dataset.l !== L) { e.dataset.l = L; e.replaceChildren(...Object.keys(C.at).map(k => { const a = K.ATOUTS[k], b = document.createElement('span'); b.textContent = a.n; b.style.setProperty('--c', a.c); return b; })); } } if (C.elim && !C.elim.t) { C.elim.t = 1; txt('elimT', C.elim.n); const e = $('elim'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); $('kills').classList.remove('on'); void $('kills').offsetWidth; $('kills').classList.add('on'); }
  $('compteurV').hidden = !C.auto; $('act').classList.toggle('coin', !!C.auto); $('cmd').classList.toggle('roule', !!C.auto); if (C.auto) txt('vitN', Math.round(AU.vitesse(C.auto) * 4)); $('mun').classList.toggle('bas', !!A && C.mag[C.arme] <= A.mag * .2);
  /* le viseur */
  const m = $('mire'), vis = state === 'play' && !dlg && !map && !help && !shot && !C.down && !C.auto && !plane, lun = A?.lunette && C.visee > .7; m.hidden = !vis || lun; $('lunette').hidden = !vis || !lun; if (vis) { const e = A ? K.ecart(A) : .02, px = Math.tan(e) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2; m.style.setProperty('--e', Math.max(4, px).toFixed(1) + 'px'); if ((mireN = (mireN + 1) % 4) === 0) { const t0 = D * .8, h = K.cible(mireO, mireD, 170, t0); const s = !!h && W.rayon(tv2.copy(mireO).addScaledVector(mireD, t0).clone(), mireD, h.t) > h.t - t0 - .6; m.classList.toggle('rouge', s); $('lunette').classList.toggle('rouge', s); } const cl = A.pl ? 'pompe' : ''; if (m.dataset.c !== cl) m.dataset.c = cl; m.style.setProperty('--r', C.rech > 0 && A ? 1 - C.rech / A.rech : 0); m.classList.toggle('rech', C.rech > 0); }
  const q = C.marque, x = $('touche'); if (q) { if (!q.t) { x.className = ''; void x.offsetWidth; x.className = q.k ? 'on mort' : q.c ? 'on tete' : 'on'; } q.t += .016; if (q.t > .3) C.marque = null; }
  const cp = $('coup'); if (C.coup && !C.coup.t) { C.coup.t = 1; cp.classList.remove('on'); void cp.offsetWidth; cp.classList.add('on'); } if (C.coup) cp.style.rotate = (yaw + Math.PI - C.coup.a) + 'rad'; $('note').style.opacity = C.noteT > 0 ? 1 : 0; if (C.note) txt('note', C.note);
  let k = 0; if (O.chiffres && vis) for (const n of C.nums) { pv.set(n.x, n.y + n.t * .9, n.z).project(camera); if (pv.z > 1) continue; let e = nums[k]; if (!e) { e = document.createElement('b'); $('nums').append(e); nums.push(e); } k++; e.hidden = false; if (e.textContent !== String(n.v)) e.textContent = n.v; e.className = (n.c ? 'c' : '') + (n.p ? ' p' : ''); e.style.opacity = Math.min(1, (.8 - n.t) * 4); e.style.transform = `translate(${(pv.x * .5 + .5) * innerWidth + 26 | 0}px,${(.5 - pv.y * .5) * innerHeight | 0}px)`; } for (; k < nums.length; k++) nums[k].hidden = true;
  const b = C.boss; if ($('boss').hidden === !!b) $('boss').hidden = !b; if (b) $('boss').querySelector('b').style.width = Math.max(0, b.hp / b.max) * 100 + '%';
}
function snap() { gameCam(camera.position, look); camera.lookAt(look); }

const hv = V3(0, 0, 0), hw = V3(0, 0, 0), tv2 = V3(0, 0, 0), headOf = (p, o) => { p.root.updateWorldMatrix(true, true); return o.setFromMatrixPosition(p.b.eyeL.matrixWorld).add(tv2.setFromMatrixPosition(p.b.eyeR.matrixWorld)).multiplyScalar(.5); };
/* où aller ? les lueurs de la lanterne montrent le chemin, et une phrase le rappelle */
let goal = null, goalT = 0, shot = null, stick = -1; const seen = {};
const HINT = {yona: 'Yann attend près de sa navette écrasée. Suis le repère orange.', lampe: 'La radio de la navette est à côté de Yann.', navette: 'Les pillards ont entendu la radio. Protège Yann.', hanna: 'Va parler à Nell, devant le diner en ruine.', ombres: 'Élimine tous les pillards autour du diner, puis reparle à Nell.', merci: 'Le diner est libre. Reparle à Nell.', foyer: 'La grande vanne est au fond du diner. Entre par le damier.', cercle: 'Oriente les trois antennes qui clignotent vers le ciel.', defense: 'Élimine les machines pour libérer le noyau.', etincelle: 'Marche jusqu\'au noyau pour le prendre.', monte: 'Remonte l\'avenue jusqu\'à la fusée, au nord.', nuit: 'Tire sur sa tête et reste en mouvement. Glisse quand il tire.', gardien: 'L\'ingénieur est au pied de la fusée.', phare: 'Approche-toi de la porte de la fusée.'};
function objective(near) {
  if (D18.on) return DP.objectif(player.position);
  const s = V.st, P = W.SPOTS, pp = player.position, D = V.debug, g = (k, t, x, z, h = 2.2) => ({k, t, x, z, y: H(x, z) + h}), at = (k, t, q, h) => g(k, t, q.x, q.z, h), r = V.npc;
  /* pendant un combat, le repère montre l'ennemi le plus proche */
  const chasse = (k, t, zone, q) => { let b = null, m = 1e9; for (const f of K.foes) if (f.live && !f.dying && f.zone === zone) { const d = Math.hypot(f.x - pp.x, f.z - pp.z); if (d < m) { m = d; b = f; } } const e = b && Math.hypot(q.x - pp.x, q.z - pp.z) < 45 ? b : q; return g(k, `${t} (${K.alive(zone)})`, e.x, e.z, 2.5); };
  if (near && near.state === 0) return at('etincelle', 'Prends le noyau', near.home, 2.6);
  if (n === 3) return s.boss < 2 ? g(s.boss ? 'nuit' : 'monte', s.boss ? 'Bats le Roi Ferraille' : 'Remonte l\'avenue jusqu\'à la fusée', LX, LZ + 14, 3) : s.keeper < 2 ? at('gardien', 'Parle à l\'ingénieur', r.gardien.root.position, 2.4) : g('phare', 'Monte dans la fusée', LX, LZ + 11, 3);
  const L = [embers[0].state < 0 && (s.yona === 0 ? at('yona', 'Parle à Yann', r.pecheur.root.position, 2.4) : s.yona === 1 ? s.vague === 1 ? chasse('navette', 'Protège Yann', 'navette', P[0]) : at('lampe', 'Rebranche la radio', D.lampPos, 1.5) : at('yona', 'Reparle à Yann', r.pecheur.root.position, 2.4)),
    embers[1].state < 0 && (s.hanna === 0 ? at('hanna', 'Parle à Nell', r.hanna.root.position, 2) : s.hanna === 1 ? K.alive('hanna') ? chasse('ombres', 'Élimine les pillards', 'hanna', P[1]) : at('merci', 'Reparle à Nell', r.hanna.root.position, 2) : s.hanna === 2 ? at('foyer', 'Tourne la grande vanne', D.hearth.p, 1.7) : null),
    embers[2].state < 0 && (s.circle === 0 ? (l => at('cercle', `Oriente les antennes (${D.letters.filter(q => q.o && q.on).length} sur 3)`, l, 2.6))(D.letters.filter(l => l.o && !l.on).sort((a, b) => Math.hypot(a.x - pp.x, a.z - pp.z) - Math.hypot(b.x - pp.x, b.z - pp.z))[0] || P[2]) : s.circle === 2 ? chasse('defense', 'Repousse l\'attaque', 'cercle', P[2]) : null)];
  const d = i => L[i] ? Math.hypot(L[i].x - pp.x, L[i].z - pp.z) : 1e9; if (stick < 0 || !L[stick]) stick = [0, 1, 2].find(i => L[i]) ?? -1; else if (d(stick) > 20) for (let i = 0; i < 3; i++) if (i !== stick && d(i) < 12) { stick = i; break; }
  return L[stick] || null;
}
/* une colonne d'or au-dessus de l'objectif, et un repère à l'écran qui donne la direction et la distance */
const beam = (() => { const g = new THREE.PlaneGeometry(.7, 34); g.translate(0, 17, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {uTime: U.uTime, uA: {value: 0}}, vertexShader: 'varying vec2 v;void main(){v=uv;vec4 w=modelMatrix*vec4(0.,position.y,0.,1.);vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-w.xyz));w.xyz+=r*position.x;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform float uTime,uA;varying vec2 v;${W.NOISE}` + K.jour('void main(){float x=abs(v.x-.5)*2.;float a=(smoothstep(.34,.26,x)*.55+smoothstep(1.,.2,x)*.4)*pow(clamp(1.-v.y,0.,1.),1.2)*(.75+.4*ns(vec2(v.x*5.,v.y*14.-uTime*1.4)));gl_FragColor=vec4(vec3(1.7,1.05,.28)*a*uA,1.);}')})); m.frustumCulled = false; m.renderOrder = 7; W.scene.add(m); return m; })();
const pool = [], pv = new THREE.Vector3(); let pn = 0;
const QUARTIERS = [...W.LIEUX.map(l => ({n: l.n, x: l.x, z: l.z, h: 14, c: 'lieu'})), {n: 'Le diner', x: W.SPOTS[1].x, z: W.SPOTS[1].z, h: 12, c: 'lieu'}, {n: 'Le grand cercle', x: W.SPOTS[2].x, z: W.SPOTS[2].z, h: 12, c: 'lieu'}, {n: 'Les colosses', x: W.GROVE.x, z: W.GROVE.z, h: 14, c: 'lieu'}, {n: 'La fusée', x: LX, z: LZ, h: 50, c: 'lieu fus'}]; for (const q of QUARTIERS) q.y = H(q.x, q.z) + q.h;
function mark(x, y, z, t, cls, main, vis = 1, col = '') {
  if (vis < .03) return;
  pv.set(x, y, z).project(camera); const back = pv.z > 1; let sx = (pv.x * .5 + .5) * innerWidth, sy = (.5 - pv.y * .5) * innerHeight, out = back || sx < 34 || sx > innerWidth - 34 || sy < 120 || sy > innerHeight - 110;
  if (out && !main) return; let e = pool[pn]; if (!e) { e = document.createElement('div'); e.innerHTML = '<i></i><span></span>'; $('mk').append(e); pool.push(e); } pn++; if (e.dataset.c !== col) { e.dataset.c = col; e.style.setProperty('--c', col || 'inherit'); }
  let a = 0; if (out) { let dx = sx - innerWidth / 2, dy = sy - innerHeight / 2; if (back) { dx = -dx; dy = Math.abs(dy) + innerHeight * .3; } a = Math.atan2(dy, dx); const hw = innerWidth / 2 - 92, top = innerHeight / 2 - 150, bot = innerHeight / 2 - 210, k = Math.min(hw / Math.max(1e-3, Math.abs(dx)), (dy < 0 ? top : Math.max(20, bot)) / Math.max(1e-3, Math.abs(dy))); sx = innerWidth / 2 + dx * k; sy = innerHeight / 2 + dy * k; }
  { const cx = Math.abs(sx - innerWidth / 2), o = cls.startsWith('obj') ? vis.toFixed(2) : cx < 170 && sy < 165 || subT > 0 && cx < 300 && Math.abs(sy - innerHeight * .755) < 48 ? '.2' : vis.toFixed(2); if (e.style.opacity !== o) e.style.opacity = o; } const c = cls + (out ? ' out' : ''); if (e.className !== c) e.className = c; e.hidden = false; e.style.transform = `translate(${sx | 0}px,${sy | 0}px) translate(-50%,-50%)`; e.firstChild.style.transform = out ? `rotate(${a}rad)` : ''; if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
}
function guide(dt, near, on) {
  const old = goal && goal.k; goal = lit || state !== 'play' ? null : objective(near); pn = 0; beam.visible = !!goal && !C.lock; const pp = player.position;
  if (goal) {
    if (goal.k !== old) { goalT = 0; if (['foyer', 'monte'].includes(goal.k) && !C.lock && !D18.on) show(goal); } else if (on && (goalT += dt) > 55 && C.hunt < .1 && subT <= 0) { goalT = 0; if (HINT[goal.k] && !D18.on) say(HINT[goal.k], 6); }
    const gt = C.lock ? 'Apprends à te défendre' : goal.t; if ($('goal').textContent !== gt) $('goal').textContent = gt; const d = Math.hypot(goal.x - pp.x, goal.z - pp.z); beam.position.set(goal.x, H(goal.x, goal.z) + .4, goal.z); beam.material.uniforms.uA.value = ['nuit', 'ombres', 'defense', 'navette', 'garde', 'chasse'].includes(goal.k) || shot ? 0 : W.sm(14, 40, d) * .5;
    if (on && !plane && !C.lock && goal.k !== 'nuit') mark(goal.x, goal.y, goal.z, d > 4 ? `${goal.t}  ${Math.round(d)} m` : goal.t, 'but', true);
  }
  if (on && plane) { for (const l of QUARTIERS) { const d = Math.hypot(l.x - pp.x, l.z - pp.z, (pp.y - l.y) * .6); mark(l.x, l.y, l.z, d > 1 ? `${l.n}  ${Math.round(Math.hypot(l.x - pp.x, l.z - pp.z))} m` : l.n, l.c, false, W.sm(38, 105, d)); } }
  else if (on && !C.lock) for (const p of [...D18.on ? DP.points(pp) : [], ...V.points(lit), ...AU.points()]) { const d = Math.hypot(p.x - pp.x, p.z - pp.z); if (d < p.far && !(goal && Math.hypot(goal.x - p.x, goal.z - p.z) < 1)) mark(p.x, p.y, p.z, p.t, p.k + (p.w ? ' veut' : ''), undefined, undefined, p.c); }
  if (on && !plane && !C.auto) for (const q of BT.points(pp)) mark(q.x, q.y, q.z, q.t, 'obj' + (q.sel ? ' sel' : ''), false, q.vis, q.c);
  for (let i = pn; i < pool.length; i++) pool[i].hidden = true;
  return goal ? V3(goal.x, 0, goal.z) : null;
}
/* la caméra va montrer l'endroit, puis revient */
function show(g) { if (g.k !== 'etincelle' && seen[g.k]) return; seen[g.k] = 1; const pp = player.position, dx = pp.x - g.x, dz = pp.z - g.z, l = Math.hypot(dx, dz) || 1, a = g.k === 'foyer' ? -Math.PI / 2 : Math.atan2(dx, dz), D = g.k === 'foyer' ? 6 : g.k === 'monte' ? 26 : 7.5; shot = {t: 0, x: g.x, y: g.y - .6, z: g.z, cx: g.x + Math.sin(a) * D, cz: g.z + Math.cos(a) * D, h: g.k === 'foyer' ? 2.2 : g.k === 'monte' ? 9 : 3.2}; shot.cy = Math.max(H(shot.cx, shot.cz) + 1.6, H(g.x, g.z) + shot.h); document.body.classList.add('cine'); }

/* ---------- la carte ---------- */
let mapBg = null; const MS = 440, MC = i => (i + .5) / 220 * MS - MS / 2, mapXY = (x, z, S) => [(x / MS + .5) * S, (z / MS + .5) * S];
function fondCarte() {
  if (!mapBg) { mapBg = new Float32Array(220 * 220 * 2); for (let j = 0; j < 220; j++) for (let i = 0; i < 220; i++) { const x = MC(i), z = MC(j); mapBg[(j * 220 + i) * 2] = H(x, z); mapBg[(j * 220 + i) * 2 + 1] = W.pathD(x, z); } }
  const im = new ImageData(220, 220); for (let j = 0; j < 220; j++) for (let i = 0; i < 220; i++) { const k = j * 220 + i, h = mapBg[k * 2], l = W.litAt(MC(i), MC(j)), sh = i ? Math.max(-.3, Math.min(.3, (h - mapBg[(k - 1) * 2]) * .5)) : 0; let q = h < .2 ? [62, 220, 190] : h < 1.1 ? [226, 205, 220] : W.desert(MC(i), MC(j)) > .5 ? [206, 142, 84] : W.wood(MC(i), MC(j)) > .4 ? [40, 92, 62] : [92, 128, 66]; if (h >= .2 && mapBg[k * 2 + 1] < 1.3) q = W.road(MC(i), MC(j)) < 1.3 ? [92, 92, 100] : [214, 178, 118]; const f = h < .2 ? 1 + Math.max(-.4, h * .12) : 1 + sh; for (let a = 0; a < 3; a++) im.data[k * 4 + a] = q[a] * f * (h < .2 ? 1 : D18.on ? .92 : .5 + .5 * l); im.data[k * 4 + 3] = 255; }
  const t = document.createElement('canvas'); t.width = t.height = 220; t.getContext('2d').putImageData(im, 0, 0); return t;
}
/* la mini carte : le fond est dessiné une fois puis glisse et tourne, seuls les points sont refaits, dix fois par seconde */
const mini = $('mini'), mFond = $('miniF'), mPts = $('miniP'), mG = mPts.getContext('2d'), MF = 880, COUL = {noy: '#5fe8ff', caps: '#ff5a36', riv: '#ffd98a', mechant: '#ff5a36', arme: '#ffb765', poste: '#5fe8ff', lieu: '#ffd27d', feu: '#ff9a45', auto: '#ff8a5a'}; let mT = 0, mZ = 1, mOui = false;
function fondMini() {
  const g = mFond.getContext('2d'); mFond.width = mFond.height = MF; g.imageSmoothingQuality = 'high'; g.drawImage(fondCarte(), 0, 0, MF, MF); g.fillStyle = 'rgba(24,20,22,.9)'; g.strokeStyle = 'rgba(255,220,170,.35)'; g.lineWidth = 1.5;
  for (const c of W.colliders) if (c.hx > 3) { const [a, b] = mapXY(c.x, c.z, MF), k = MF / MS; g.save(); g.translate(a, b); g.rotate(-Math.atan2(c.s, c.c)); g.fillRect(-c.hx * k, -c.hz * k, 2 * c.hx * k, 2 * c.hz * k); g.strokeRect(-c.hx * k, -c.hz * k, 2 * c.hx * k, 2 * c.hz * k); g.restore(); }
}
function miniCarte(dt) {
  const on = state === 'play' && O.minicarte !== 'non' && !dlg && !shot; if (on !== mOui) { mOui = on; mini.hidden = !on; } if (!on) return;
  const p = player.position, tourne = O.minicarte === 'tourne', R = 104, but = plane ? .62 : 1.45; mZ += (but - mZ) * Math.min(1, dt * 1.5); const k = mZ * MS / MF, th = tourne ? yaw : 0, [a, b] = mapXY(p.x, p.z, MF);
  mFond.style.transform = `translate(${R}px,${R}px) rotate(${th}rad) scale(${k}) translate(${-a}px,${-b}px)`; $('miniM').style.transform = `translate(-50%,-50%) rotate(${tourne ? 0 : -yaw}rad)`;
  if ((mT -= dt) > 0) return; mT = .05; const g = mG, D = 2, c = Math.cos(th), s = Math.sin(th); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 2 * R * D, 2 * R * D); g.setTransform(D, 0, 0, D, R * D, R * D);
  const pt = (x, z, col, r, bord, forme) => { let dx = (x - p.x) * mZ, dz = (z - p.z) * mZ, u = dx * c - dz * s, v = dx * s + dz * c; const l = Math.max(Math.abs(u), Math.abs(v)), m = R - 9; if (l > m) { if (!bord) return; u *= m / l; v *= m / l; } g.fillStyle = col; g.strokeStyle = '#0a1014'; g.lineWidth = 2; g.beginPath(); if (forme === 1) { g.moveTo(u, v - r * 1.5); g.lineTo(u + r, v + r); g.lineTo(u - r, v + r); g.closePath(); } else if (forme === 2) { g.moveTo(u, v - r * 1.3); g.lineTo(u + r * 1.3, v); g.lineTo(u, v + r * 1.3); g.lineTo(u - r * 1.3, v); g.closePath(); } else g.arc(u, v, r, 0, 7); g.stroke(); g.fill(); };
  for (const l of W.LIEUX) pt(l.x, l.z, '#ffd27d', 4, plane, 2); if (!C.lock) for (const q of [...D18.on ? DP.points(p) : V.points(lit), ...AU.points()]) pt(q.x, q.z, q.c || COUL[q.k] || '#c4d2ea', 3.6, false); if (C.at.radar && !C.lock) for (const f of K.foes) if (f.live && !f.dying && Math.hypot(f.x - p.x, f.z - p.z) < 55) pt(f.x, f.z, '#ff5a36', 3.4, false);
  for (const f of K.foes) if (f.live && Math.hypot(f.x - p.x, f.z - p.z) < 38) pt(f.x, f.z, '#ff4a30', 3.6, false); pt(LX, LZ, '#fff3df', 5.5, true, 1); if (goal && !plane) pt(goal.x, goal.z, '#ffc766', 5.5, true, 2);
  let n = 'L\'avenue', d0 = 1e9; for (const l of QUARTIERS) { const d = Math.hypot(l.x - p.x, l.z - p.z); if (d < 46 && d < d0) { d0 = d; n = l.n; } } if (d0 > 1e8) n = Math.abs(p.x) < 34 && Math.abs(p.z) < 90 ? n : ''; txt('miniN', n);
}
function drawMap() {
  const c = $('carteC'), S = 600, g = c.getContext('2d'); c.width = c.height = S; g.imageSmoothingQuality = 'high'; g.drawImage(fondCarte(), 0, 0, S, S); g.textAlign = 'center'; g.lineJoin = 'round';
  const pt = (x, z, col, r, txt, dy = -16) => { const [a, b] = mapXY(x, z, S); g.fillStyle = col; g.strokeStyle = '#08101d'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, r, 0, 7); g.stroke(); g.fill(); if (txt) { g.font = '600 17px Inter,sans-serif'; g.lineWidth = 5; g.strokeText(txt, a, b + dy); g.fillStyle = '#fdf3e2'; g.fillText(txt, a, b + dy); } };
  g.fillStyle = 'rgba(38,32,34,.85)'; for (const c of W.colliders) if (c.hx > 3) { const [a, b] = mapXY(c.x, c.z, S); g.save(); g.translate(a, b); g.rotate(-Math.atan2(c.s, c.c)); g.fillRect(-c.hx / MS * S, -c.hz / MS * S, 2 * c.hx / MS * S, 2 * c.hz / MS * S); g.restore(); }
  for (const b of AU.points()) pt(b.x, b.z, '#ff8a5a', 5); for (const f of V.debug.POSTES) pt(f.x, f.z, f.on ? '#8ff0c8' : '#5a7a70', f.on ? 6 : 4); const P = W.SPOTS; if (D18.on) { DP.carte(pt); pt(LX, LZ, '#fff3df', 11, 'Fusée', 34); } else { pt(W.GROVE.x, W.GROVE.z, '#8fe0c8', 6, 'Cimetière des colosses'); ['Navette', 'Diner', 'Cercle'].forEach((t, i) => pt(P[i].x, P[i].z, embers[i].state === 2 ? '#ffd27d' : '#9fd0ff', 9, t)); pt(LX, LZ, lit ? '#ffe3a4' : '#e9e2d6', 11, 'Fusée', 34); for (const l of W.LIEUX) pt(l.x, l.z, '#8d98a0', 4, l.n); }
  if (goal) { const [a, b] = mapXY(goal.x, goal.z, S); g.strokeStyle = '#ffc766'; g.lineWidth = 4; g.beginPath(); g.arc(a, b, 19, 0, 7); g.stroke(); }
  const [a, b] = mapXY(player.position.x, player.position.z, S); g.save(); g.translate(a, b); g.rotate(Math.PI - player.rotation.y); g.fillStyle = '#fff'; g.strokeStyle = '#08101d'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
  $('carteT').textContent = goal ? goal.t : ''; $('carteS').textContent = D18.on ? 'La flèche blanche, c\'est toi. En bleu, les noyaux. En rouge, une capsule. En orange, un rival qui a un noyau, et les buggys. Les petits points verts redonnent vie et munitions.' : `Noyaux ${n} sur 3. La flèche blanche, c'est toi. Le cercle orange, c'est là qu'il faut aller. Les points bleus sont les postes de ravitaillement.`;
}
const showMap = v => { if (v && (state !== 'play' || dlg)) return; map = v; $('carte').hidden = !v; if (v) { drawMap(); if (document.pointerLockElement) document.exitPointerLock(); } }; let map = false;
$('carteB').onclick = e => { showMap(!map); e.currentTarget.blur(); }; $('carte').onclick = () => showMap(false);
/* deux façons de jouer */
let mode = 'paisible'; try { mode = localStorage.getItem('phare-mode') === 'aventure' ? 'aventure' : 'paisible'; } catch (e) {}
let jeuM = 'depart'; try { jeuM = localStorage.getItem('depart-jeu') === 'histoire' ? 'histoire' : 'depart'; } catch (e) {}
function setJeu(k) { jeuM = k; for (const q of ['depart', 'histoire']) $('j-' + q).setAttribute('aria-pressed', q === k); $('plB').hidden = k !== 'depart'; $('jeuT').textContent = k === 'depart' ? 'Onze minutes, quatre places, sept rivaux. Trouve un noyau, remplis ton sac et monte à bord. Si tu rates le départ, tu perds tout.' : 'L\'aventure de Yann, de Nell et du Roi Ferraille. Trois noyaux à réunir, puis le grand départ.'; setMode(mode); try { localStorage.setItem('depart-jeu', k); } catch (e) {} }
function setMode(k) { mode = k; Object.assign(K.MODE, K.MODES[k]); for (const q of ['paisible', 'aventure']) $('m-' + q).setAttribute('aria-pressed', q === k); $('modeT').textContent = jeuM === 'depart' ? k === 'paisible' ? 'Ennemis plus doux, et une seconde chance si tu tombes.' : 'Ennemis redoutables, une seule vie.' : k === 'paisible' ? 'Les ennemis visent moins bien et la fusée t\'attend.' : 'Les ennemis tirent mieux et la fusée part dans quinze minutes.'; try { localStorage.setItem('phare-mode', k); } catch (e) {} }
for (const q of ['paisible', 'aventure']) $('m-' + q).onclick = () => setMode(q); for (const q of ['depart', 'histoire']) $('j-' + q).onclick = () => setJeu(q); setJeu(jeuM);

/* qualité d'image : automatique, ou au choix */
const QUAL = {auto: ['Auto', 0], ultra: ['Ultra', 0], haute: ['Haute', 2], fluide: ['Fluide', 3]}; const bureau = window.bureau || null; if (bureau) QUAL.extreme = ['Extrême', -1]; let qual = 'auto'; try { qual = QUAL[localStorage.getItem('phare-image')] ? localStorage.getItem('phare-image') : 'auto'; } catch (e) {}
function setQual(k, init) { qual = k; W.quality.auto = k === 'auto'; if (k === 'auto') W.auto(); else W.cran(QUAL[k][1]); try { localStorage.setItem('phare-image', k); } catch (e) {} }
if (bureau) { $('sortB').hidden = false; $('sortB').onclick = () => bureau.quitter(); $('quitte').hidden = false; $('quitte').onclick = () => bureau.quitter(); addEventListener('keydown', e => { if (e.code === 'F11') { e.preventDefault(); bureau.plein(); } }); }
menu.image(QUAL, () => qual, k => setQual(k)); S.volumes(O); menu.change = () => { S.volumes(O); fovB = O.champ; montreCompteur(); };
fovB = O.champ;
if (document.fullscreenEnabled) { $('plein').hidden = false; $('plein').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen()?.catch?.(() => {}); }; }

/* ---------- une image ---------- */
export function update(dt) {
  T += dt; st += dt; if (subT > 0 && (subT -= dt) <= 0) $('sub').style.opacity = 0;
  const storm = U.uStorm.value, gust = .7 + .5 * Math.max(0, Math.sin(T * .37)) + .18 * Math.sin(T * 1.9), pp = player.position;
  const flash = 0;

  if (state === 'intro') { for (const l of D18.on ? LINES2 : LINES) if (!l.done && st > l[0]) { l.done = 1; say(l[1], 3.6); } if (st >= INTRO) play(); }
  // marche
  let want = 0;
  const busy = !!(dlg || help || map || shot || fade > 0); glisT = Math.max(0, glisT - dt); veutG = Math.max(0, veutG - dt); vrille = Math.max(0, vrille - dt / .5); if (busy) { glis = null; C.gach = false; } C.vite = speed; let legs = 0, back = false; if (state === 'play') { $('cmd').hidden = busy || !!lit; }
  moveX = moveZ = 0; if (state === 'play' && !busy) tutoStep();
  if (state === 'play' && !busy) {
    if (!free) gt += dt;
    if (C.recul) { pitch = tilt(pitch - C.recul); yaw += (Math.random() - .5) * C.recul * .7; recup += C.recul * .55; C.recul = 0; } else if (recup > 0 && C.feuT > .16) { const q = Math.min(recup, dt * .35); recup -= q; pitch = tilt(pitch + q); }
    const on = (a, b) => tenu[a] || keys[b] ? 1 : 0, ix = on('droite', 'ArrowRight') - on('gauche', 'ArrowLeft') + M.P.lx, iz = on('avancer', 'ArrowUp') - on('reculer', 'ArrowDown') - M.P.ly, il = Math.min(1, Math.hypot(ix, iz)), gun = true; cmdV.gaz = Math.max(-1, Math.min(1, iz + M.P.gaz)); cmdV.volant = ix; cmdV.frein = !!tenu.sauter;
    const vise = C.visee > .3 || C.gach || C.feuT < .5, run = tenu.courir && iz > 0 && !vise && C.rech <= 0 && !(C.poseT > 0), acc = tenu.glisser && !glis && air <= 0, m = C.visee > .05 || C.gach || C.feuT < 1.8 || C.hunt > .15 || C.rech > 0 ? 1 : 0; C.montre = (C.montre || 0) + (m - (C.montre || 0)) * Math.min(1, dt * (m ? 16 : 5)); const cap = yaw + Math.PI;
    if (il > .08 && !C.auto && !(C.para > 0)) {
      const a = Math.atan2(ix, iz), dx = -Math.sin(yaw) * Math.cos(a) + Math.cos(yaw) * Math.sin(a), dz = -Math.cos(yaw) * Math.cos(a) - Math.sin(yaw) * Math.sin(a); want = (run ? 8.6 : acc ? 2.7 : 5.6) * (C.vit || 1) * (C.at.vif ? 1.12 : 1) * (C.poseT > 0 ? .7 : 1) * (C.atk ? .35 : 1) * (1 - .38 * C.visee) * (run ? 1 : Math.max(.3, il)); idle = 0; moveX = dx; moveZ = dz;
    }
    if (plane) { want = 0; vole(dt, il);  flamme.children.forEach((q, i) => q.scale.setScalar((i % 2 ? .24 : .55) * (.8 + .4 * Math.random()) * (vy > -9 ? 1.5 : 1))); if (S.pousse) S.pousse(Math.min(1, 1.2 + vy / 14)); }
    elan = air > 0 ? elan * Math.exp(-dt * .9) : elan * Math.exp(-dt * 7); const av0 = pp.x, av1 = pp.z; if (veutG > 0 && air <= 0) { veutG = 0; glisse(); }
    if (C.auto) { glis = null; elan = 0; } else if (glis) { const e = 1.2, p = (H(pp.x, pp.z) - H(pp.x + glis.x * e, pp.z + glis.z * e)) / e; glis.t += dt; glis.v += (p * 16 - (tenu.glisser ? 5.6 : 9) - (glis.t > .9 ? 3 : 0)) * dt; const l = Math.hypot(moveX, moveZ); if (l > .1) { glis.x += (moveX - glis.x) * dt * 1.6; glis.z += (moveZ - glis.z) * dt * 1.6; const n = Math.hypot(glis.x, glis.z) || 1; glis.x /= n; glis.z /= n; } const s = glis.v * dt, fait = bouge(glis.x * s, glis.z * s); if (Math.random() < dt * 14) W.dust(pp.x, pp.z); if (glis.v < 4.2 || fait < s * .25 || glis.t > 3 || (!tenu.glisser && glis.t > .45)) { glis = null; glisT = .25; } want = Math.max(want, 5); }
    else if ((moveX || moveZ) && !monte) { const s = Math.max(speed, elan) * dt, fait = bouge(moveX * s, moveZ * s); if (s > .01 && fait < s * .3) { if (vol && vy < 5 && !plane) rebord(moveX, moveZ); want *= .3; elan = 0; } }
    else if (vol || C.dash <= 0) bouge(0, 0);
    if (!C.auto) secours(dt, Math.hypot(pp.x - av0, pp.z - av1) / Math.max(.5, want));
    C.bas = glis ? 1 : acc ? 1.3 : 1.85; hautC += ((glis ? .95 : acc ? 1.2 : 1.62) - hautC) * Math.min(1, dt * 12);
    { const mv = glis ? Math.atan2(glis.x, glis.z) : Math.atan2(moveX, moveZ), bouge0 = glis || il > .08, face = !(vyBut < -40 && plane) && (C.montre > .25 || !bouge0); if (C.auto) legs = 0; else if (!C.atk && C.dash <= 0) player.rotation.y = lerpAng(player.rotation.y, face ? cap : bouge0 ? mv : player.rotation.y, 1 - Math.exp(-dt * (face ? 22 : 10))); if (bouge0 && face && !C.auto) { legs = Math.atan2(Math.sin(mv - player.rotation.y), Math.cos(mv - player.rotation.y)); if (!glis && Math.abs(legs) > 1.75) { legs -= Math.PI * Math.sign(legs); back = true; } } }
    if (C.dash > 0) { const s = 11.5 * dt; bouge(C.dx * s, C.dz * s); player.rotation.y = lerpAng(player.rotation.y, Math.atan2(C.dx, C.dz), 1 - Math.exp(-dt * 20)); }
    if (C.atk && C.atk.t < .22) { const s = 3.2 * dt, x = Math.sin(player.rotation.y) * s, z = Math.cos(player.rotation.y) * s; if (!K.foes.some(f => f.live && Math.hypot(f.x - pp.x - x, f.z - pp.z - z) < 1.3)) bouge(x, z); }
  }
  speed += (want - speed) * (1 - Math.exp(-dt * 8)); idle += dt; ph += V.npc.marcheur ? dt * speed / V.npc.marcheur.stride(speed) : 0; {
    if (C.auto) { vol = false; vy = air = 0; } else if (monte) { monte.t += dt; const k = Math.min(1, monte.t / monte.d), h = smooth(Math.min(1, k * 1.5)), v = smooth(Math.max(0, k * 1.7 - .7)); pp.set(monte.a.x + (monte.b.x - monte.a.x) * v, monte.a.y + (monte.b.y - monte.a.y) * h, monte.a.z + (monte.b.z - monte.a.z) * v); air = k < 1 ? .3 : 0; if (k >= 1) { monte = null; saut2 = false; } }
    else { const f = W.appui(pp.x, pp.z, pp.y + (vol ? .35 : .56));
      if (!vol) { if (f < pp.y - .6 && state === 'play') { vol = true; vy = 0; top = 0; } else pp.y += (f - pp.y) * Math.min(1, dt * (f > pp.y ? 20 : 16)); }
      if (vol) { const h0 = pp.y - f; if (plane) vy += (Math.max(vyBut, -3.6 - h0 * .62) - vy) * Math.min(1, dt * (h0 < 45 ? 4.5 : 2.2)); else vy -= (vy > 0 ? 19 : 25) * dt; let y = pp.y + vy * dt; if (vy > 0 && W.plafond(pp, y)) { vy = 0; y = pp.y; } pp.y = y; top = Math.max(top, y - f); if (vy <= 0 && y <= f) { pp.y = f; vol = false; vy = 0; saut2 = false; vrille = 0; S.reception(sol()); W.dust(pp.x, pp.z); if (plane) atterri(); } }
      air = vol ? Math.max(.01, pp.y - f) : 0; } airP = C.air = air; C.haut = pp.y - H(pp.x, pp.z); }
  if (air <= 0 && speed > .8 && !glis && Math.floor(ph * 2 + .3) !== lastStep) { lastStep = Math.floor(ph * 2 + .3); S.step(speed > 7, sol()); }
  const r = player.rotation.y, wx = .16 * U.uWind.value, wz = .05 * U.uWind.value; lean.lerp(tv.set(wx * Math.cos(r) - wz * Math.sin(r), wx * Math.sin(r) + wz * Math.cos(r) - speed * .012, 0), 1 - Math.exp(-dt * 5));
  W.pose(ph, speed, lean, T, n, state === 'ending' || state === 'end' ? .6 : 1, {...K.look(), legs, back, pit: state === 'play' ? pitch : 0, glisse: !!glis, assis: C.auto ? 1 + C.auto.dir : 0, accroupi: state === 'play' && !busy && tenu.glisser && !glis && air <= 0, vrille}); V.npc.marcheur.live(dt, dlg ? headOf(V.npc[dlg.who], hv) : null); U.uPl.value.copy(pp).y += 1;
  V.update(dt, T, pp, n, state, lit, dlg ? dlg.who : help || map || shot ? 'page' : false); K.update(dt, T, pp, player.rotation.y, state === 'play' && !busy, V.st.dist, game); DP.update(dt, T, pp, state === 'play' && !busy); if (!busy) { FX.update(dt, T, V.fireLight); BT.update(dt, T, pp, state === 'play'); AU.update(dt, T, state === 'play' ? cmdV : null, game); } if (state === 'play') player.visible = !(C.visee > .6 && K.FEUX[C.arme]?.lunette) && rc * D > .95; if (C.face !== null) player.rotation.y = lerpAng(player.rotation.y, C.face, 1);
  { const run = todo; todo = []; for (const q of run) if (dlg || help || map || shot || (q.t -= dt) > 0) todo.push(q); else q.f(); }

  // la flamme laisse sa lumière derrière elle
  if (state !== 'menu') W.reveal(pp.x, pp.z, (4.4 + n * 1.3) * (.5 + .5 * C.vie), dt * 1.7);
  waves = waves.filter(w => { w.t += dt; const k = Math.min(1, w.t / w.d); W.reveal(w.x, w.z, w.r * (1 - (1 - k) ** 2) + 1, dt * 2.2); return k < 1; });

  // étincelles
  const near = W.lightEmbers(pp, T);
  embers.forEach((e, i) => {
    if (e.state === 0) { e.g.position.y = e.home.y + Math.sin(T * 1.5 + i) * .14; if (state === 'play' && Math.hypot(pp.x - e.home.x, pp.z - e.home.z) < 2.2) { e.state = 1; e.t = 0; S.chime(n); W.burst(e.home, 45); waves.push({x: e.home.x, z: e.home.z, r: 24, d: 4, t: 0}); } }
    else if (e.state === 1) { e.t += dt; const k = Math.min(1, e.t / 1.3); tv.copy(e.home).lerp(U.uLP.value, smooth(k)); tv.y += Math.sin(k * Math.PI) * 2.2; e.g.position.copy(tv); e.g.scale.setScalar(1 - k * .75); e.col.value = 1 - k;
      if (k >= 1) { e.state = 2; e.g.visible = false; document.querySelectorAll('#embers span')[n].classList.add('on'); say(FOUND[n], 5); n++; const N = ['Plasma', 'Champ', 'Arc'][n - 1], m = n, I = ['une salve qui frappe de loin', 'un champ qui te soigne et ralentit les ennemis', 'la foudre saute d\'un ennemi à l\'autre']; C.vie = C.bouc = C.souffle = 1; game.later(5.2, () => say(`Nouveau pouvoir : ${N}, ${I[m - 1]}. Touche ${nom('p' + m)}.`, 6)); } }
  });
  const goalP = guide(dt, near, state === 'play' && !busy);
  W.sparks(dt, null, 0);

  // fusée
  const dl = Math.hypot(pp.x - LX, pp.z - LZ);
  if (state === 'play' && !lit && !busy && dl < 12.5 && n < 3 && !D18.on) { if (gt - hint > 7) { hint = gt; say(`Il te manque encore ${3 - n} noyau${n < 2 ? 'x' : ''}.`, 4); } }
  if (lit) { litT += dt; W.setLamp(smooth(Math.min(1, Math.max(0, litT - .8) / 2.6)), 1); if (litT > 1.6 && litT - dt <= 1.6) waves.push({x: LX, z: LZ, r: 175, d: 9, t: 0}); }
  else { W.setLamp(0, n === 3 ? 1 : 0); }
  /* le jour avance avec l'aventure : jungle au soleil, désert au couchant, néons la nuit */
  W.heure.but = D18.on ? lit ? 2 : Math.max(h0, 2 - Math.max(0, D18.t - 60) / 300) : lit || state === 'ending' ? 2 : [0, .55, 1, 2][n];

  // agir
  if (state === 'play' && !busy) {
    cur = choisit(plane ? null : C.auto ? {label: 'Descendre du buggy', act: AU.descends} : D18.on ? DP.action(pp) : n === 3 && V.st.keeper === 2 && !lit && dl < 13.5 ? {label: 'Monter dans la fusée', act: light} : V.action(pp, game, lit)); const a = $('act'); if (a.dataset.c !== (cur?.c || '')) { a.dataset.c = cur?.c || ''; a.style.setProperty('--c', cur?.c || 'var(--cy)'); } if (!cur === !a.hidden) a.hidden = !cur; if (cur) { const s = a.querySelector('span'); if (s.textContent !== cur.label) s.textContent = cur.label; a.style.setProperty('--k', cur.k || 0); }
  } else if (!$('act').hidden) $('act').hidden = true;
  hud(); if (D18.on && state === 'play') DP.hud(); $('froid').style.opacity = state === 'play' ? Math.max(C.hurt * .9, C.hunt * .3, (1 - C.vie) * .5 - .15) : 0;
  if (state === 'play' && C.vie <= .02 && !fade) { fade = 2.6; if (D18.on) { rel = DP.releve(); mortD = !rel; say(rel ? `Tu es tombé. Tu te relèves plus loin, avec la moitié de ton butin.` : 'Tu es tombé…', 5); } else say('Tu es tombé. Retour au dernier poste.', 5); $('fade').style.transitionDuration = '.7s'; $('fade').style.opacity = 1; C.down = 1; if (C.auto) AU.descends(); }
  if (fade > 0) { const f = fade; fade = Math.max(0, fade - dt); if (f > 1.3 && fade <= 1.3) { if (mortD) { D18.fin = 'mort'; fade = 0; C.down = 0; $('fade').style.opacity = 0; W.heure.but = 2; finish(false); return; } const s = rel || V.st.safe; rel = null; pp.set(s.x, H(s.x, s.z), s.z); snap(); W.cut(); C.vie = 1; C.bouc = .67; C.plq = Math.max(1, C.plq); C.souffle = 1; K.remplir(.4); for (const q of K.foes) if (q.live && q.kind !== 'roi' && Math.hypot(q.x - pp.x, q.z - pp.z) < 16) q.dying = .01; $('fade').style.opacity = 0; } if (!fade) C.down = 0; }
  if (D18.on && state === 'play' && D18.fin) { if (D18.fin === 'abord') { n = 3; light(); } else { state = 'lost'; st = 0; S.doom(); envole(); document.body.classList.add('cine'); $('act').hidden = $('cmd').hidden = true; } }
  if (state === 'play' && !lit && !busy && !D18.on) {
    const k = K.MODE.navire ? Math.min(1, gt / DEPART) : 0; $('shipbar').style.width = ((1 - k) * 100).toFixed(1) + '%'; if (K.MODE.navire) { const s = fmt(DEPART - gt); if ($('reste').textContent !== s) { $('reste').textContent = s; if (dl < 110) W.horloge('DÉPART DANS', s, k > .75 ? '#ff5a3a' : undefined); } }
    const A = [[.5, 'La sirène du pas de tir. Il reste la moitié du temps.'], [.75, 'Les moteurs chauffent. Vite.'], [.9, 'La fusée va partir !']]; if (k && warned < 3 && k >= A[warned][0]) { say(A[warned][1]); S.horn(); if (++warned > 1) $('ship').classList.add('warn'); }
    if (k >= 1) { state = 'lost'; st = 0; S.doom(); envole(); document.body.classList.add('cine'); }
  }

  // caméra
  const mob = false; focus.copy(pp);
  if (state === 'menu') {
    const a = -.36 + Math.sin(T * .07) * .05; camera.position.set(pp.x + Math.sin(a) * 4.6, pp.y + 1.35 + Math.sin(T * .11) * .1, pp.z + Math.cos(a) * 4.6);
    look.set(pp.x - 1.3, pp.y + 2.7, pp.z - 5); camera.lookAt(look);
  } else if (state === 'intro') {
    const k = smooth(Math.min(1, st / INTRO)); gameCam(tv, look); const x0 = 5, z0 = -26, y0 = 34; camera.position.set(x0 + (tv.x - x0) * k + Math.sin(k * Math.PI) * 2, y0 + (tv.y - y0) * k + Math.sin(k * Math.PI) * 3, z0 + (tv.z - z0) * k);
    const e = smooth(Math.min(1, st / INTRO * 1.5)); look.lerp(tv.set(LX, W.lampY - 5, LZ), 1 - e); camera.lookAt(look); focus.lerp(tv.set(LX, H(LX, LZ), LZ), 1 - e);
  } else if (dlg) {
    dlg.t += dt; const L = dlg.lines[dlg.i], q = V.npc[L[0]], o = L[0] === 'marcheur' ? V.npc[dlg.who] : V.npc.marcheur; if (dlg.n < L[1].length) { dlg.n += dt * 42; $('dlg').querySelector('p').textContent = L[1].slice(0, dlg.n | 0); if ((dlg.v -= dt) < 0) { dlg.v = .62; S.voice(L[0]); } } else q.talk = 0;
    const g = V.npc[dlg.who].root.position, dx = pp.x - g.x, dz = pp.z - g.z, dd = Math.hypot(dx, dz) || 1, want = 2.35, mx = (want - dd) * Math.min(1, dt * 3); if (Math.abs(want - dd) > .05) bouge(dx / dd * mx, dz / dd * mx); player.rotation.y = lerpAng(player.rotation.y, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 6));
    headOf(q, hv); headOf(o, hw); const a = Math.atan2(hw.x - hv.x, hw.z - hv.z) + (L[0] === 'marcheur' ? .5 : -.5), D = (mob ? 1.35 : 1.25) - Math.min(dlg.t, 6) * .02; cam.set(hv.x + Math.sin(a) * D, hv.y + .03, hv.z + Math.cos(a) * D); const side = mob ? 0 : .13 * (L[0] === 'marcheur' ? -1 : 1); tv.set(hv.x + Math.cos(a) * side, hv.y - (mob ? .16 : .1), hv.z - Math.sin(a) * side);
    if (cutD) { camera.position.copy(cam); look.copy(tv); cutD = 0; W.cut(); } else { camera.position.lerp(cam, 1 - Math.exp(-dt * 4)); look.lerp(tv, 1 - Math.exp(-dt * 5)); } camera.lookAt(look); U.uPl.value.copy(hv);
  } else if (shot) {
    shot.t += dt; const k = smooth(Math.min(1, shot.t / 1.1)); cam.set(shot.cx, shot.cy, shot.cz); tv.set(shot.x, shot.y, shot.z); camera.position.lerp(cam, 1 - Math.exp(-dt * (2 + k * 3))); look.lerp(tv, 1 - Math.exp(-dt * 6)); camera.lookAt(look); focus.set((shot.x + shot.cx) / 2, 0, (shot.z + shot.cz) / 2); focus.y = H(focus.x, focus.z); U.uPl.value.copy(tv); if (shot.t > 2.6) { shot = null; transT = .6; document.body.classList.remove('cine'); }
  } else if (state === 'play') {
    if (snapSoft) { snapSoft = 0; snap(); W.cut(); }
    if (C.auto) { autoT -= dt; if (autoT < 0 && C.vite > 3) { const av = Math.sin(C.auto.ry) * C.auto.vx + Math.cos(C.auto.ry) * C.auto.vz; yaw = lerpAng(yaw, C.auto.ry + (av < -1 ? 0 : Math.PI), 1 - Math.exp(-dt * 2.6)); pitch += (.16 - pitch) * Math.min(1, dt * 2); } }
    gameCam(cam, tv); if (transT > 0) { transT -= dt; const q = 1 - Math.exp(-dt * 9); camera.position.lerp(cam, q); look.lerp(tv, q); } else { camera.position.copy(cam); look.copy(tv); } camera.lookAt(look); focus.x -= Math.sin(yaw) * 6; focus.z -= Math.cos(yaw) * 6;
  } else if (state === 'ending' || state === 'lost' || state === 'end') {
    const t = lit ? litT : st; if (state === 'end') W.heure.but = 2; depart(state === 'end' ? Math.max(t, FIN) : t, dt); if (state === 'ending' && t > FIN || state === 'lost' && t > 17.5) finish(!!lit);
  }
  if (C.shake > .01 && state === 'play' && O.secousses) { const k = C.shake * C.shake * (.22 - .15 * C.visee) * (transT > 0 ? 0 : 1); camera.position.x += (Math.random() - .5) * k; camera.position.y += (Math.random() - .5) * k; camera.position.z += (Math.random() - .5) * k; }
  const A = K.FEUX[C.arme], fv = dlg ? 34 : plan === 3 ? 36 : state === 'play' && !shot ? fovB + Math.max(0, speed - 5.6) * 1.3 * (1 - C.visee) + (glis ? 3 : 0) + pq * 14 + (C.auto ? Math.min(12, C.vite * .5) - (speed > 5.6 ? (speed - 5.6) * 1.3 : 0) : 0) - (fovB - (A ? A.lunette ? A.zoom : fovB * .72 : fovB)) * (A?.lunette ? sm(.3, 1, C.visee) : C.visee) : 56; if (Math.abs(camera.fov - fv) > .02) { camera.fov = dlg || state !== 'play' || Math.abs(camera.fov - fv) > 25 && !A?.lunette ? fv : camera.fov + (fv - camera.fov) * Math.min(1, dt * 16); camera.updateProjectionMatrix(); }
  W.ambience(dt, focus, flash, gust);
  { let nz = 0; if (U.uNuit.value > .05) for (const q of W.NEON) nz = Math.max(nz, 1 - Math.hypot(q.p.x - pp.x, q.p.z - pp.z) / 11); S.weather(U.uStorm.value, gust, nz * U.uNuit.value, 0); } S.music(W.heure.v, lit, D18.on ? 1 - D18.t / DP.DUREE : n * .2, state === 'menu' || state === 'end' && !lit);
}
let last = performance.now(), hold = false;
function loop(now) { requestAnimationFrame(loop); if (hold) return; let dt = Math.min((now - last) / 1000, .05); if (C.stop > 0) { C.stop -= dt; dt *= .06; } const raw = (now - last) / 1000; last = now; const t0 = performance.now(); M.lis(Math.min(raw, .05)); M.ressent(C, C.arme); update(Math.max(dt, .001)); W.draw(state === 'play' ? 1 : .35); cC += performance.now() - t0; W.adapt(raw); if (compteur) compte(raw); }
/* F3 : images par seconde, pire image des deux dernières secondes, niveau d'image et carte graphique */
let cC = 0; let compteur = null, cT = 0, cN = 0, cP = 0; function compte(dt) { cT += dt; cN++; cP = Math.max(cP, dt); if (cT < 1) return; compteur.textContent = `${Math.round(cN / cT)} images par seconde\nImage la plus lente : ${Math.round(cP * 1000)} ms\nQualité : ${W.quality.nom}, ${Math.round(W.renderer.domElement.width)} × ${Math.round(W.renderer.domElement.height)}\nCalcul : ${(cC / Math.max(1, cN)).toFixed(1)} ms par image, ${W.renderer.info.render.calls} dessins\n${W.carte.replace(/ANGLE \(|Direct3D.*$/g, '')}`; cT = cN = cP = cC = 0; }
addEventListener('keydown', e => { if (e.code !== 'F3') return; e.preventDefault(); O.compteur = !O.compteur; enregistre(); montreCompteur(); });
function montreCompteur() { if (!O.compteur === !compteur) return; if (compteur) { compteur.remove(); compteur = null; } else { compteur = document.createElement('div'); compteur.id = 'cpt'; compteur.textContent = 'Mesure…'; document.body.append(compteur); cT = cN = cP = cC = 0; } } montreCompteur();
/* ce que la manette sait faire dans le jeu */
{ const o = V3(0, 0, 0), d = V3(0, 0, 0), E = K.foes.map((f, id) => ({id, f, x: 0, y: 0, z: 0, r: .5, bas: 0, haut: 1, portee: 60})), L = [];
  const ennemis = () => { L.length = 0; const A = K.FEUX[C.arme], po = !A ? 7 : A.lunette ? 120 : A.pl ? 24 : 60; for (const e of E) { const f = e.f; if (!f.live || f.dying) continue; const k = K.KIND[f.kind], g = H(f.x, f.z) + (k.bas || 0); e.x = f.x; e.z = f.z; e.r = k.r; e.bas = g + (k.h - (k.bas || 0)) * .3; e.haut = g + (k.h - (k.bas || 0)) * .92; e.y = (e.bas + e.haut) / 2; e.portee = po; L.push(e); } return L; };
  M.branche({pousse, leve, arme, ennemis, suite: use, action: () => !!cur, vol: () => plane, auto: () => !!C.auto, oeil: () => mireO, heros: () => player.position, feu: () => !C.down && !plane && !C.auto, vise: v => { if (v) { if (O.bascule) C.veut = !C.veut; else C.veut = true; } else if (!O.bascule) C.veut = false; },
    visible: e => { d.set(e.x, e.y, e.z).sub(mireO); const l = d.length(); d.divideScalar(l); const t0 = Math.min(D * .8, l * .5); return W.rayon(o.copy(mireO).addScaledVector(d, t0), d, l) > l - t0 - e.r - .4; }, vue: () => ({yaw, pitch, visee: C.visee, zoom: camera.fov / fovB, lunette: !!K.FEUX[C.arme]?.lunette}), tourne: (a, b) => { autoT = 1.1; yaw += a; pitch = tilt(pitch + b); },
    carte: v => showMap(v), ferme: () => { if (dlg) next(); }, passe: () => { if (state === 'intro') st = INTRO; }, pause: () => { if (map) showMap(false); if (state === 'play' && !shot && !fade && !menu.ouvert) { menu.ouvre('manette', true); } },
    mode: () => menu.ouvert ? 'reg' : !$('planque').hidden ? 'planque' : state === 'menu' ? 'menu' : state === 'end' ? 'end' : state === 'intro' ? 'intro' : state !== 'play' ? 'rien' : map ? 'carte' : dlg ? 'lire' : shot || fade > 0 ? 'rien' : 'jeu'}); }
/* accès pour les essais automatiques */
window.__phare = {BT, AU, N, M, TAP, DP, FX, setJeu, jump, arme, prend, glisse, appui, fin, tenu, menu, O, mire, light, get glis() { return glis; }, get yaw() { return yaw; }, set lit(v) { litT = v; }, set state(v) { state = v; }, set stT(v) { st = v; }, get air() { return air; }, get pitch() { return pitch; }, set pitch(v) { pitch = v; }, get goal() { return goal; }, get shot() { return shot; }, showMap, setMode, K, C, roll, get tuto() { return tuto; }, tutoEnd, upd: update, V, game, use, next, get dlg() { return dlg; }, hold: v => { hold = v; W.quality.auto = !v && qual === 'auto'; }, step: (t, d = .05) => { for (let i = 0; i < t / d; i++) update(d); W.draw(state === 'play' ? 1 : .35); W.draw(state === 'play' ? 1 : .35); }, start, skip: () => { st = INTRO; }, keys, player, embers, W, get state() { return state; }, set yaw(v) { yaw = v; }, set gt(v) { gt = v; }};
setQual(qual, true);
/* le chargement : modèles, puis ville, habitants et matières, chaque étape fait avancer la barre */
const souffle = () => new Promise(r => setTimeout(r, 40)); let vus = 0; prog.on = () => { vus = Math.max(vus, prog.n / Math.max(prog.t, 24)); etape(.04 + vus * .56, vus < .5 ? 'Arrivée des habitants et des machines' : vus < 1 ? 'Construction des quartiers' : ''); };
W.ready.then(() => etape(.68, 'Allumage des néons')).catch(() => {});
V.people.then(async () => { etape(.72, 'Réveil des rivaux'); await souffle(); reset(); snap(); await Promise.all([W.ready, DP.pret, FX.pret, BT.pret, AU.pret]); AU.reset(); etape(.76, 'Mise en lumière de la ville'); await souffle(); await W.prepare(n => etape(.76 + n * .12)); etape(.88, 'Premier éclairage des rues'); await souffle(); snap(); await W.chauffe(n => etape(.88 + n * .07)); etape(.95, 'Lumière du ciel, heure par heure'); await souffle(); await W.ciels(W.player.position, n => etape(.95 + n * .035)); W.geler(); snap(); etape(.985, 'Réglage de l\'image pour ta carte graphique'); await souffle(); snap(); await W.mesure(); etape(.99); K.sol(); snap(); fini(); last = performance.now(); $('play').disabled = false; $('play').textContent = 'Jouer'; { const f = $('fade').style; f.transition = 'none'; f.opacity = 0; setTimeout(() => { f.transition = ''; }, 200); } requestAnimationFrame(loop); }).catch(e => { console.error(e); fini(false); $('fade').style.opacity = 0; $('play').textContent = 'Chargement interrompu, recharge la page'; $('play').id = 'panne'; });
