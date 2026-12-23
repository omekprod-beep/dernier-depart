/* Dernier Départ V25 : les pick-up. Quelques-uns démarrent encore. On va vite, et tout le monde entend le moteur. */
import * as THREE from 'three';
import * as W from './monde.js';
import * as S from './son.js';
import * as K from './combat.js';
const {scene, H, LX, LZ, START} = W, C = K.C, V3 = (x, y, z) => new THREE.Vector3(x, y, z), P2 = Math.PI / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- le modèle : l'avant est vers +z. Les roues sont détachées de la carrosserie pour tourner et braquer ---------- */
const ROUES = [[.71, 1.735], [-.71, 1.735], [.71, -1.265], [-.71, -1.265]], RR = .355, TON = [0x8d9294, 0x6b5a4a, 0x59655a, 0x8a4434];
function decoupe(g) {
  const p = g.attributes.position, I = g.index ? g.index.array : [...Array(p.count).keys()], cle = new Map(), w = new Uint32Array(p.count), pere = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1000)).join(); if (!cle.has(k)) { cle.set(k, pere.length); pere.push(pere.length); } w[i] = cle.get(k); }
  const f = x => { while (pere[x] !== x) x = pere[x] = pere[pere[x]]; return x; }, B = {}; for (let i = 0; i < I.length; i += 3) { const a = f(w[I[i]]); pere[f(w[I[i + 1]])] = a; pere[f(w[I[i + 2]])] = a; }
  for (let i = 0; i < p.count; i++) { const b = B[f(w[i])] ||= [9, 9, -9, -9, 9, -9], x = p.getX(i), y = p.getY(i), z = p.getZ(i); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4] = Math.min(b[4], z); b[5] = Math.max(b[5], z); }
  const qui = r => { const b = B[r]; return b.q ??= ROUES.findIndex(([x, z]) => Math.abs((b[0] + b[2]) / 2 - x) < .1 && b[2] - b[0] < .4 && b[3] < .74 && Math.abs((b[4] + b[5]) / 2 - z) < .12 && b[5] - b[4] < .75); }, T = [[], [], [], [], []]; for (let i = 0; i < I.length; i += 3) T[qui(f(w[I[i]])) + 1].push(I[i], I[i + 1], I[i + 2]);
  return T.map((L, k) => { const q = g.clone(); q.setIndex(L); const n = q.toNonIndexed(); if (k) n.translate(-ROUES[k - 1][0], -RR, -ROUES[k - 1][1]); return n; });
}
let mod = null; async function fabrique(i) {
  const [{g: g0, m}] = await W.modele('pickup'); mod ||= decoupe(g0); const teint = g => { const q = g.clone(), n = q.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(TON[i % TON.length]); for (let k = 0; k < n; k++) { a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const g = new THREE.Group(), c = new THREE.Group(), met = (u, q) => { const o = new THREE.Mesh(teint(q), m); o.castShadow = o.receiveShadow = true; u.add(o); }; met(c, mod[0]); const roues = ROUES.map(([x, z], k) => { const p = new THREE.Group(), r = new THREE.Group(); met(r, mod[k + 1]); p.add(r); p.position.set(x, RR, z); g.add(p); return {p, r}; }); g.add(c); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); W.acteur?.(g); return {g, c, roues};
}

/* ---------- où ils attendent ---------- */
export const flotte = [], NB = 4; const phares = new THREE.SpotLight(0xffe0b0, 0, 55, .62, .7, 1.3); phares.position.set(0, 1.1, 1.6); phares.target.position.set(0, -.4, 14);
function garer(x, z) { for (const [m0, pl] of [[2.5, .7], [2, .9], [1.7, 1.1]]) for (let r = 0; r < 46; r += 1.1) for (let i = 0; i < (r ? 14 : 1); i++) { const a = i / 14 * 6.283 + r, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r, h = H(u, v); if (h < .9 || !W.libre(u, v, m0) || Math.hypot(u - LX, v - LZ) < 20 || flotte.some(b => b.pret && Math.hypot(b.x - u, b.z - v) < 12)) continue; if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([m, n]) => Math.abs(H(u + m, v + n) - h) > pl)) continue; return [u, v]; } return [x, z]; }
export const pret = (async () => { await W.ready; for (let i = 0; i < NB; i++) { const b = await fabrique(i); Object.assign(b, {i, x: 0, y: 0, z: 0, ry: 0, vx: 0, vz: 0, vy: 0, dir: 0, tg: 0, rl: 0, tour: 0, air: 0, pret: false, col: {x: 0, z: -9999, r: 1.5, h: 1, mou: 1}}); W.colliders.push(b.col); flotte.push(b); } scene.add(phares, phares.target); })();
export function reset() {
  if (C.auto) { C.auto = null; S.moteur(null); } phares.intensity = 0; W.assis?.(null); for (const b of flotte) b.pret = false;
  const L = [[START.x + 6, START.z - 14], ...[...W.LIEUX].sort(() => Math.random() - .5).map(l => { const d = Math.hypot(l.x, l.z) || 1, k = (d - Math.max(18, l.r + 9)) / d; return [l.x * k, l.z * k]; })];
  flotte.forEach((b, i) => { const [x, z] = garer(...L[i % L.length]); Object.assign(b, {x, z, vx: 0, vz: 0, vy: 0, dir: 0, tg: 0, rl: 0, air: 0, pret: true, ry: Math.atan2(-x, -z) + (i % 3 - 1) * .5}); b.y = W.appui(x, z, H(x, z) + 1.2); assise(b, 1); b.col.x = x; b.col.z = z; place(b); });
}
const place = b => { b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(b.tg, b.ry, b.rl); };
/* le châssis suit ses quatre roues */
const hs = [0, 0, 0, 0]; function assise(b, k) { const s = Math.sin(b.ry), c = Math.cos(b.ry); let m = 0; ROUES.forEach(([x, z], i) => { hs[i] = W.appui(b.x + x * c + z * s, b.z - x * s + z * c, b.y + .8); m += hs[i] / 4; }); const tg = -Math.atan2((hs[0] + hs[1] - hs[2] - hs[3]) / 2, 3), rl = Math.atan2((hs[0] + hs[2] - hs[1] - hs[3]) / 2, 1.42); b.tg += (clamp(tg, -.7, .7) - b.tg) * k; b.rl += (clamp(rl, -.6, .6) - b.rl) * k; return m; }

/* ---------- monter, descendre ---------- */
export const conduit = () => C.auto;
export function action(p) { if (C.auto) return null; let b = null, m = 3; for (const q of flotte) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.pret && d < m && Math.abs(q.y - p.y) < 2) { m = d; b = q; } } return b && {m: m * .8, label: 'Prendre le pick-up', act: () => monte(b)}; }
export function monte(b) { C.auto = b; b.col.z = -9999; C.rech = C.poseT = 0; C.gach = C.veut = false; C.atk = null; S.moteur(0, 0, 0); S.choc(.3); nav = 0; W.player.position.set(b.x, b.y, b.z); }
export function descends() {
  const b = C.auto; if (!b) return; const p = W.player.position; let ok = false; for (const [d, r] of [[P2, 1.75], [-P2, 1.75], [Math.PI, 3.3], [0, 3.3], [P2, 2.6], [-P2, 2.6]]) { const a = b.ry + d, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, y = W.appui(x, z, b.y + 1.2); if (y > .35 && Math.abs(y - b.y) < 1.6 && W.debout(x, z, y)) { p.set(x, y, z); ok = true; break; } } if (!ok) p.set(b.x, b.y + 1.95, b.z);
  C.auto = null; b.vx *= .3; b.vz *= .3; b.reste = 1.5; b.col.x = b.x; b.col.z = b.z; phares.intensity = 0; S.moteur(null); W.assis(null);
}
/* ---------- conduire ---------- */
export const vitesse = b => Math.hypot(b.vx, b.vz); let regime = 0, nav = 0, moteurT = 0, chocT = 0; const pm = V3(0, 0, 0);
/* gaz : de -1 à 1 ; volant : de -1 à 1, droite positive ; frein : frein à main */
function roule(b, dt, gaz, volant, frein, jeu) {
  const s = Math.sin(b.ry), c = Math.cos(b.ry); let av = b.vx * s + b.vz * c, la = b.vx * c - b.vz * s; const sable = W.desert(b.x, b.z) > .5, sol = b.air <= 0;
  if (sol) { const max = sable ? 17 : 23; if (gaz > 0) av += (av < 0 ? 30 : 14.5 * Math.max(0, 1 - av / max)) * gaz * dt; else if (gaz < 0) av += (av > .5 ? -27 : -9 * Math.max(0, 1 + av / 9)) * -gaz * dt; else av -= Math.sign(av) * Math.min(Math.abs(av), 3.2 * dt); if (frein) av -= Math.sign(av) * Math.min(Math.abs(av), 9 * dt); av += Math.sin(b.tg) * 13 * dt; la *= Math.exp(-dt * (frein ? 1.3 : sable ? 4.2 : 7)); }
  b.dir += (volant - b.dir) * Math.min(1, dt * (Math.abs(volant) > Math.abs(b.dir) ? 6 : 9)); const v = Math.abs(av); if (sol) b.ry -= b.dir * Math.sign(av || 1) * Math.min(1, v / 6) * (2.35 - 1.15 * Math.min(1, v / 25)) * (frein ? 1.4 : 1) * dt; else b.ry -= b.dir * .5 * dt;
  b.vx = av * s + la * c; b.vz = av * c - la * s; const dx = b.vx * dt, dz = b.vz * dt, l = Math.hypot(dx, dz);
  if (l > 1e-4) { pm.set(b.x, b.y, b.z); const x0 = b.x, z0 = b.z; W.marche(pm, dx, dz, 1.5, 1.02); const mx = pm.x - x0, mz = pm.z - z0; b.x = pm.x; b.z = pm.z; const e = Math.hypot(mx - dx, mz - dz) / l; if (e > .12) { const v0 = l / dt; b.vx = mx / dt * .92; b.vz = mz / dt * .92; const v1 = Math.hypot(b.vx, b.vz), perte = v0 - v1; if (v1 > v0) { b.vx *= v0 / v1; b.vz *= v0 / v1; } if (perte > 3.5 && chocT <= 0) { chocT = .35; S.choc(Math.min(1, perte / 16)); C.shake = Math.max(C.shake, Math.min(1, perte / 15)); W.burst(V3(b.x + s * 1.7, b.y + .7, b.z + c * 1.7), 14); } } }
  /* le relief : les roues collent au sol, ou il décolle sur une bosse */
  const y0 = b.y, but = assise(b, Math.min(1, dt * (sol ? 11 : 2.5))), vol = b.y + b.vy * dt; if (vol > but + .04) { b.vy -= 21 * dt; b.y = b.y + b.vy * dt; b.air += dt; if (b.y < but) b.y = but; } else { if (b.air > .25 && b.vy < -5) { S.choc(Math.min(1, -b.vy / 16)); C.shake = Math.max(C.shake, -b.vy / 26); for (let i = 0; i < 4; i++) W.dust(b.x + s * (i - 1.5), b.z + c * (i - 1.5)); } b.air = 0; b.y += (but - b.y) * Math.min(1, dt * 18); b.vy = clamp((b.y - y0) / dt, -9, 8.5); }
  if (sol && Math.random() < dt * (4 + v) && v > 5) W.dust(b.x - s * 1.6 + c * (Math.random() < .5 ? .7 : -.7), b.z - c * 1.6);
  /* ce qu'on renverse */
  if (jeu && v > 5) { const fx = b.x + Math.sign(av) * s * 1.9, fz = b.z + Math.sign(av) * c * 1.9; for (const f of K.foes) { if (!f.live || f.dying || f.tape > 0) continue; const k = K.KIND[f.kind]; if (Math.hypot(f.x - fx, f.z - fz) > 1.25 + k.r || Math.abs(H(f.x, f.z) - b.y) > 2 || (k.bas || 0) > 1.2) continue; f.tape = .6; K.hit(f, v * .42, v * 1.1, .9, {balle: 1}); S.choc(.6); C.shake = Math.max(C.shake, .4); const q = k.r > 1 ? .25 : .82; b.vx *= q; b.vz *= q; }
    for (const q of W.pres(fx, fz, 1.5)) if (q.casse && W.gap(q, fx, fz) < 1.3) jeu.casse(q, 9, 'moi'); }
  return {av, la, v};
}
export function update(dt, T, cmd, jeu) {
  const cam = W.camera.position; chocT -= dt; for (const f of K.foes) if (f.tape > 0) f.tape -= dt;
  for (const b of flotte) { b.g.visible = b.g.matrixWorldAutoUpdate = b.pret && Math.hypot(b.x - cam.x, b.z - cam.z) < 150; if (b !== C.auto) { if (b.reste > 0) { b.reste -= dt; roule(b, dt, 0, 0, true, null); b.col.x = b.x; b.col.z = b.z; anime(b, dt, 0, T); place(b); } continue; }
    const m = cmd || {gaz: 0, volant: 0, frein: true}, r = roule(b, dt, m.gaz, m.volant, m.frein, jeu); anime(b, dt, r.av, T, m.gaz); place(b); regime += (Math.min(1, r.v / 25 * (.75 + .25 * ((r.v / 7) % 1))) - regime) * Math.min(1, dt * 6); S.moteur(Math.max(regime, m.gaz > 0 && b.air > 0 ? .9 : 0), Math.abs(m.gaz), b.air > 0 ? 0 : Math.min(1, Math.abs(r.la) / 7)); C.vite = r.v; if ((moteurT -= dt) < 0) { moteurT = 1.4; K.bruit(b.x, b.z, 16 + r.v); }
    const p = W.player.position; p.set(b.x, b.y, b.z); W.player.rotation.y = b.ry; W.assis(b); phares.intensity = 40 + 190 * W.U.uNuit.value; b.g.localToWorld(phares.position.set(0, .9, 2.7)); b.g.localToWorld(phares.target.position.set(0, -.2, 14)); }
}
function anime(b, dt, av, T, gaz = 0) { b.tour += av * dt / RR; b.roues.forEach(({p, r}, i) => { r.rotation.x = b.tour; p.rotation.y = i < 2 ? -b.dir * .5 : 0; p.position.y += (RR + (b.air > 0 ? -.1 : 0) - p.position.y) * Math.min(1, dt * 10); }); const c = b.c; c.rotation.x += (-gaz * .025 - c.rotation.x) * Math.min(1, dt * 5); c.rotation.z += (-b.dir * Math.min(1, Math.abs(av) / 18) * .05 - c.rotation.z) * Math.min(1, dt * 5); c.position.y = (b === C.auto ? .006 * Math.sin(T * 61) : 0) + (b.air > 0 ? .03 : 0); }
export const points = () => flotte.filter(b => b.pret && b !== C.auto).map(b => ({k: 'auto', x: b.x, y: b.y + 2.5, z: b.z, t: 'Pick-up', far: 40}));
