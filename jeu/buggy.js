/* Dernier Départ V23 : les buggys. Châssis en tubes, quatre grosses roues, on monte, on roule, on saute les bosses. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
import {toon} from './kit.js';
const {scene, H, LX, LZ, START} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), P2 = Math.PI / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- le modèle : l'avant est vers +z, une seule forme par matière ---------- */
const mat = (color, roughness, metalness, key) => toon({color, roughness, metalness, userData: {dust: .12, key: 'buggy'}});
const M = {tole: mat(0xb8341c, .36, .25), creme: mat(0xe2d4b4, .42, .15), tube: mat(0x2b2f33, .42, .8), laiton: mat(0xb98a3e, .28, .92), cuir: mat(0x5a3a24, .8, 0), pneu: mat(0x17181a, .95, 0), chrome: mat(0xb8c0c4, .2, .95)};
const PH = new THREE.MeshBasicMaterial({color: new THREE.Color(3.4, 2.6, 1.5)}), FR = new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, .12, .06)});
const pieces = {}, wheel = {}, mm = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler();
const add = (T, m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (T[m] ||= []).push(g.applyMatrix4(mm.compose(V3(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), V3(1, 1, 1)))); };
const B = (a, b, c) => new THREE.BoxGeometry(a, b, c), cy = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
/* un tube courbe qui passe par des points, et son jumeau de l'autre côté */
const tube = (m, L, r = .035) => { for (const s of [1, -1]) add(pieces, m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map(([x, y, z]) => V3(x * s, y, z)), false, 'catmullrom', .12), L.length * 7, r, 8)); };
{
  const A = (m, g, ...o) => add(pieces, m, g, ...o);
  /* plancher et caisse */
  A('tube', B(1.02, .07, 2.3), 0, .5, -.05); A('tole', B(.94, .3, .86), 0, .74, 1.02, .16); A('tole', B(.78, .2, .34), 0, .66, 1.52, .34); A('creme', B(.2, .31, .88), 0, .748, 1.02, .16); for (const s of [1, -1]) { A('tole', B(.07, .34, 1.35), s * .6, .72, -.12); A('creme', B(.075, .07, 1.36), s * .602, .8, -.12); A('tole', B(.44, .06, .62), s * .82, 1.02, -1.06); A('tole', B(.42, .06, .3), s * .82, .93, -1.45, .55); A('tole', B(.4, .05, .5), s * .8, .94, 1.12); A('tole', B(.4, .05, .24), s * .8, .87, 1.47, .5); }
  /* arceaux */
  tube('tube', [[.58, .56, 1.0], [.56, 1.02, .62], [.5, 1.78, .08], [.5, 1.84, -.42], [.52, 1.72, -.72], [.6, .62, -1.42]]); tube('tube', [[.58, .54, -.62], [.52, 1.2, -.62], [.5, 1.8, -.56]]); tube('tube', [[.6, .55, 1.5], [.62, .55, 0], [.6, .55, -1.5]], .042); tube('tube', [[.62, 1.0, .66], [.62, 1.02, -.1], [.58, .98, -.68]], .028); tube('tube', [[.02, 1.84, .02], [.5, 1.8, .06]]); tube('tube', [[.02, 1.86, -.44], [.5, 1.84, -.44]]); tube('tube', [[.02, 1.06, .6], [.56, 1.04, .62]]); tube('tube', [[0, 1.2, -.66], [.52, 1.2, -.64]]); tube('tube', [[.5, 1.72, -.6], [0, .98, -.72]], .024);
  /* pare chocs, treuil, plaque */
  tube('chrome', [[0, .58, 1.86], [.5, .58, 1.82], [.62, .56, 1.5]], .04); tube('chrome', [[0, .84, 1.72], [.34, .84, 1.68], [.4, .58, 1.82]], .03); A('laiton', cy(.09, .09, .34), 0, .62, 1.72, 0, 0, P2);
  /* sièges, volant, tableau de bord */
  for (const s of [1, -1]) { A('cuir', B(.42, .13, .46), s * .27, .62, -.22, -.08); A('cuir', B(.42, .62, .13), s * .27, .92, -.5, -.2); A('creme', B(.1, .63, .135), s * .27, .925, -.498, -.2); A('cuir', B(.26, .16, .11), s * .27, 1.29, -.58, -.2); } A('tube', B(1.02, .2, .12), 0, .98, .58, -.3); for (const [x, r] of [[.27, .07], [.44, .045], [.1, .045]]) A('laiton', cy(r, r, .03), x, 1.02, .52, P2 - .3); A('chrome', new THREE.TorusGeometry(.16, .018, 8, 26), .27, 1.08, .34, -.5); A('tube', cy(.018, .018, .3, 8), .27, 1.02, .46, P2 - .5); A('laiton', cy(.035, .035, .03), .27, 1.08, .335, P2 - .5);
  /* moteur à l'air libre, pots en trompette */
  A('tube', B(.66, .36, .56), 0, .74, -1.12); for (const s of [1, -1]) { for (let i = 0; i < 2; i++) { const z = -1.0 - i * .24; A('chrome', cy(.1, .1, .26, 14), s * .3, .95, z, 0, 0, -s * .75); for (let k = 0; k < 4; k++) A('tube', cy(.135, .135, .014, 14), s * (.25 + k * .032), .905 + k * .034, z, 0, 0, -s * .75); } tube('laiton', [[.2, .66, -1.3], [.3, .74, -1.6], [.3, 1.16, -1.78]], .042); } A('laiton', cy(.15, .15, .1, 24), 0, 1.02, -1.12); A('chrome', cy(.17, .17, .05, 24), 0, 1.1, -1.12); A('tube', cy(.11, .11, .5, 16), 0, .58, -1.45, 0, 0, P2); A('tole', cy(.14, .14, .5, 20), 0, 1.42, -.78, 0, 0, P2); for (const s of [1, -1]) A('laiton', cy(.145, .145, .035, 20), s * .2, 1.42, -.78, 0, 0, P2);
  /* suspensions : bras et ressorts */
  for (const s of [1, -1]) for (const z of [1.12, -1.14]) { A('tube', cy(.028, .028, .46, 8), s * .66, .5, z + .12, 0, 0, P2 - .12 * s); A('tube', cy(.028, .028, .46, 8), s * .66, .5, z - .12, 0, 0, P2 - .12 * s); A('laiton', cy(.022, .022, .5, 8), s * .66, .72, z, 0, 0, s * .55); for (let k = 0; k < 6; k++) A('tole', new THREE.TorusGeometry(.055, .013, 6, 14), s * (.57 + k * .034), .87 - k * .055, z, P2, 0, 0); }
  /* phares ronds devant, rampe sur le toit, feux derrière */
  for (const s of [1, -1]) { A('chrome', cy(.15, .11, .16, 24), s * .33, .9, 1.52, P2); A('phare', cy(.125, .125, .02, 24), s * .33, .9, 1.605, P2); A('feux', B(.12, .07, .03), s * .5, .8, -1.62); } for (let i = -1; i < 2; i++) { A('tube', cy(.085, .07, .1, 18), i * .25, 1.92, .1, P2); A('phare', cy(.068, .068, .02, 18), i * .25, 1.92, .16, P2); }
  A('chrome', cy(.007, .012, 1.2, 6), -.5, 2.0, -1.3, -.12); A('tole', new THREE.SphereGeometry(.035, 10, 8), -.5, 2.6, -1.37); A('cuir', cy(.16, .16, .72, 18), 0, 1.36, -1.02, 0, 0, P2);
}
/* la roue : gros crampons et jante à étoile */
{ const A = (m, g, ...o) => add(wheel, m, g, ...o); A('pneu', new THREE.TorusGeometry(.335, .135, 14, 34).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1.35)), 0, 0, 0, 0, P2); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, s = i % 2 ? 1 : -1; A('pneu', B(.17, .05, .075).applyMatrix4(new THREE.Matrix4().makeRotationY(s * .35)), s * .07, Math.cos(a) * .47, Math.sin(a) * .47, a); } A('creme', cy(.235, .235, .2, 26), 0, 0, 0, 0, 0, P2); A('laiton', cy(.075, .075, .27, 16), 0, 0, 0, 0, 0, P2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; for (const s of [1, -1]) A('tube', B(.03, .2, .055), s * .1, Math.cos(a) * .14, Math.sin(a) * .14, a); } }
const fin = T => Object.entries(T).map(([k, L]) => [mergeGeometries(L), k === 'phare' ? PH : k === 'feux' ? FR : M[k]]);
const ROUES = [[.86, 1.12], [-.86, 1.12], [.86, -1.14], [-.86, -1.14]], RR = .49;
function fabrique() { const g = new THREE.Group(), c = new THREE.Group(), met = (u, L) => L.forEach(([q, m]) => { const o = new THREE.Mesh(q, m); o.castShadow = m !== PH && m !== FR; o.receiveShadow = true; u.add(o); }); met(c, fabrique.c ||= fin(pieces)); const roues = ROUES.map(([x, z]) => { const p = new THREE.Group(), r = new THREE.Group(); met(r, fabrique.r ||= fin(wheel)); p.add(r); p.position.set(x, RR, z); g.add(p); return {p, r}; }); g.add(c); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); W.acteur?.(g); return {g, c, roues}; }

/* ---------- où ils attendent ---------- */
export const flotte = [], NB = 8; const phares = new THREE.SpotLight(0xffe0b0, 0, 55, .62, .7, 1.3); phares.position.set(0, 1.1, 1.6); phares.target.position.set(0, -.4, 14);
function garer(x, z) { for (const [m0, pl] of [[2.5, .7], [2, .9], [1.7, 1.1]]) for (let r = 0; r < 46; r += 1.1) for (let i = 0; i < (r ? 14 : 1); i++) { const a = i / 14 * 6.283 + r, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r, h = H(u, v); if (h < .9 || !W.libre(u, v, m0) || Math.hypot(u - LX, v - LZ) < 20 || flotte.some(b => b.pret && Math.hypot(b.x - u, b.z - v) < 12)) continue; if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([m, n]) => Math.abs(H(u + m, v + n) - h) > pl)) continue; return [u, v]; } return [x, z]; }
export const pret = (async () => { await W.ready; for (let i = 0; i < NB; i++) { const b = fabrique(); Object.assign(b, {i, x: 0, y: 0, z: 0, ry: 0, vx: 0, vz: 0, vy: 0, dir: 0, tg: 0, rl: 0, tour: 0, air: 0, pret: false, col: {x: 0, z: -9999, r: 1.35, h: 1, mou: 1}}); W.colliders.push(b.col); flotte.push(b); } scene.add(phares, phares.target); })();
export function reset() {
  if (C.auto) { C.auto = null; S.moteur(null); } phares.intensity = 0; W.assis?.(null); for (const b of flotte) b.pret = false;
  const L = [[START.x + 6, START.z - 14], ...W.LIEUX.map(l => { const d = Math.hypot(l.x, l.z) || 1, k = (d - Math.max(18, l.r + 9)) / d; return [l.x * k, l.z * k]; })];
  flotte.forEach((b, i) => { const [x, z] = garer(...L[i % L.length]); Object.assign(b, {x, z, vx: 0, vz: 0, vy: 0, dir: 0, tg: 0, rl: 0, air: 0, pret: true, ry: Math.atan2(-x, -z) + (i % 3 - 1) * .5}); b.y = W.appui(x, z, H(x, z) + 1.2); assise(b, 1); b.col.x = x; b.col.z = z; place(b); });
}
const place = b => { b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(b.tg, b.ry, b.rl); };
/* le châssis suit ses quatre roues */
const hs = [0, 0, 0, 0]; function assise(b, k) { const s = Math.sin(b.ry), c = Math.cos(b.ry); let m = 0; ROUES.forEach(([x, z], i) => { hs[i] = W.appui(b.x + x * c + z * s, b.z - x * s + z * c, b.y + .8); m += hs[i] / 4; }); const tg = -Math.atan2((hs[0] + hs[1] - hs[2] - hs[3]) / 2, 2.26), rl = Math.atan2((hs[0] + hs[2] - hs[1] - hs[3]) / 2, 1.72); b.tg += (clamp(tg, -.7, .7) - b.tg) * k; b.rl += (clamp(rl, -.6, .6) - b.rl) * k; return m; }

/* ---------- monter, descendre ---------- */
export const conduit = () => C.auto;
export function action(p) { if (C.auto) return null; let b = null, m = 3; for (const q of flotte) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.pret && d < m && Math.abs(q.y - p.y) < 2) { m = d; b = q; } } return b && {m: m * .8, label: 'Conduire le buggy', act: () => monte(b)}; }
export function monte(b) { C.auto = b; b.col.z = -9999; C.rech = C.poseT = 0; C.gach = C.veut = false; C.atk = null; S.moteur(0, 0, 0); S.choc(.3); nav = 0; W.player.position.set(b.x, b.y, b.z); }
export function descends() {
  const b = C.auto; if (!b) return; const p = W.player.position; let ok = false; for (const [d, r] of [[P2, 1.75], [-P2, 1.75], [Math.PI, 2.6], [0, 2.8], [P2, 2.6], [-P2, 2.6]]) { const a = b.ry + d, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, y = W.appui(x, z, b.y + 1.2); if (y > .35 && Math.abs(y - b.y) < 1.6 && W.debout(x, z, y)) { p.set(x, y, z); ok = true; break; } } if (!ok) p.set(b.x, b.y + 1.95, b.z);
  C.auto = null; b.vx *= .3; b.vz *= .3; b.reste = 1.5; b.col.x = b.x; b.col.z = b.z; phares.intensity = 0; S.moteur(null); W.assis(null);
}
/* ---------- conduire ---------- */
export const vitesse = b => Math.hypot(b.vx, b.vz); let regime = 0, nav = 0, chocT = 0; const pm = V3(0, 0, 0);
/* gaz : de -1 à 1 ; volant : de -1 à 1, droite positive ; frein : frein à main */
function roule(b, dt, gaz, volant, frein, jeu) {
  const s = Math.sin(b.ry), c = Math.cos(b.ry); let av = b.vx * s + b.vz * c, la = b.vx * c - b.vz * s; const sable = W.desert(b.x, b.z) > .5, sol = b.air <= 0;
  if (sol) { const max = sable ? 21.5 : 25; if (gaz > 0) av += (av < 0 ? 30 : 14.5 * Math.max(0, 1 - av / max)) * gaz * dt; else if (gaz < 0) av += (av > .5 ? -27 : -9 * Math.max(0, 1 + av / 9)) * -gaz * dt; else av -= Math.sign(av) * Math.min(Math.abs(av), 3.2 * dt); if (frein) av -= Math.sign(av) * Math.min(Math.abs(av), 9 * dt); av += Math.sin(b.tg) * 13 * dt; la *= Math.exp(-dt * (frein ? 1.3 : sable ? 4.2 : 7)); }
  b.dir += (volant - b.dir) * Math.min(1, dt * (Math.abs(volant) > Math.abs(b.dir) ? 6 : 9)); const v = Math.abs(av); if (sol) b.ry -= b.dir * Math.sign(av || 1) * Math.min(1, v / 6) * (2.35 - 1.15 * Math.min(1, v / 25)) * (frein ? 1.4 : 1) * dt; else b.ry -= b.dir * .5 * dt;
  b.vx = av * s + la * c; b.vz = av * c - la * s; const dx = b.vx * dt, dz = b.vz * dt, l = Math.hypot(dx, dz);
  if (l > 1e-4) { pm.set(b.x, b.y, b.z); const x0 = b.x, z0 = b.z; W.marche(pm, dx, dz, 1.5, 1.02); const mx = pm.x - x0, mz = pm.z - z0; b.x = pm.x; b.z = pm.z; const e = Math.hypot(mx - dx, mz - dz) / l; if (e > .12) { const v0 = l / dt; b.vx = mx / dt * .92; b.vz = mz / dt * .92; const v1 = Math.hypot(b.vx, b.vz), perte = v0 - v1; if (v1 > v0) { b.vx *= v0 / v1; b.vz *= v0 / v1; } if (perte > 3.5 && chocT <= 0) { chocT = .35; S.choc(Math.min(1, perte / 16)); C.shake = Math.max(C.shake, Math.min(1, perte / 15)); W.burst(V3(b.x + s * 1.7, b.y + .7, b.z + c * 1.7), 14); } } }
  /* le relief : les roues collent au sol, ou le buggy décolle sur une bosse */
  const y0 = b.y, but = assise(b, Math.min(1, dt * (sol ? 11 : 2.5))), vol = b.y + b.vy * dt; if (vol > but + .04) { b.vy -= 21 * dt; b.y = b.y + b.vy * dt; b.air += dt; if (b.y < but) b.y = but; } else { if (b.air > .25 && b.vy < -5) { S.choc(Math.min(1, -b.vy / 16)); C.shake = Math.max(C.shake, -b.vy / 26); for (let i = 0; i < 4; i++) W.dust(b.x + s * (i - 1.5), b.z + c * (i - 1.5)); } b.air = 0; b.y += (but - b.y) * Math.min(1, dt * 18); b.vy = clamp((b.y - y0) / dt, -9, 8.5); }
  if (sol && Math.random() < dt * (4 + v) && v > 5) W.dust(b.x - s * 1.4 + c * (Math.random() < .5 ? .8 : -.8), b.z - c * 1.4);
  /* ce qu'on renverse */
  if (jeu && v > 5) { const fx = b.x + Math.sign(av) * s * 1.3, fz = b.z + Math.sign(av) * c * 1.3; for (const f of K.foes) { if (!f.live || f.dying || f.tape > 0) continue; const k = K.KIND[f.kind]; if (Math.hypot(f.x - fx, f.z - fz) > 1.25 + k.r || Math.abs(H(f.x, f.z) - b.y) > 2 || (k.bas || 0) > 1.2) continue; f.tape = .6; K.hit(f, v * .42, v * 1.1, .9, {balle: 1}); S.choc(.6); C.shake = Math.max(C.shake, .4); const q = k.r > 1 ? .25 : .82; b.vx *= q; b.vz *= q; }
    for (const q of W.pres(fx, fz, 1.5)) if (q.casse && W.gap(q, fx, fz) < 1.3) jeu.casse(q, 9, 'moi'); }
  return {av, la, v};
}
export function update(dt, T, cmd, jeu) {
  const cam = W.camera.position; chocT -= dt; for (const f of K.foes) if (f.tape > 0) f.tape -= dt;
  for (const b of flotte) { b.g.visible = b.g.matrixWorldAutoUpdate = b.pret && Math.hypot(b.x - cam.x, b.z - cam.z) < 150; if (b !== C.auto) { if (b.reste > 0) { b.reste -= dt; roule(b, dt, 0, 0, true, null); b.col.x = b.x; b.col.z = b.z; anime(b, dt, 0, T); place(b); } continue; }
    const m = cmd || {gaz: 0, volant: 0, frein: true}, r = roule(b, dt, m.gaz, m.volant, m.frein, jeu); anime(b, dt, r.av, T, m.gaz); place(b); regime += (Math.min(1, r.v / 25 * (.75 + .25 * ((r.v / 7) % 1))) - regime) * Math.min(1, dt * 6); S.moteur(Math.max(regime, m.gaz > 0 && b.air > 0 ? .9 : 0), Math.abs(m.gaz), b.air > 0 ? 0 : Math.min(1, Math.abs(r.la) / 7)); C.vite = r.v;
    const p = W.player.position; p.set(b.x, b.y, b.z); W.player.rotation.y = b.ry; W.assis(b); phares.intensity = 40 + 190 * W.U.uNuit.value; b.g.localToWorld(phares.position.set(0, 1, 1.7)); b.g.localToWorld(phares.target.position.set(0, -.2, 13)); }
}
function anime(b, dt, av, T, gaz = 0) { b.tour += av * dt / RR; b.roues.forEach(({p, r}, i) => { r.rotation.x = b.tour; p.rotation.y = i < 2 ? -b.dir * .52 : 0; p.position.y += (RR + (b.air > 0 ? -.13 : 0) - p.position.y) * Math.min(1, dt * 10); }); const c = b.c; c.rotation.x += (-gaz * .025 - c.rotation.x) * Math.min(1, dt * 5); c.rotation.z += (-b.dir * Math.min(1, Math.abs(av) / 18) * .05 - c.rotation.z) * Math.min(1, dt * 5); c.position.y = (b === C.auto ? .006 * Math.sin(T * 61) : 0) + (b.air > 0 ? .03 : 0); }
export const points = () => flotte.filter(b => b.pret && b !== C.auto).map(b => ({k: 'auto', x: b.x, y: b.y + 2.5, z: b.z, t: 'Buggy', far: 55}));
