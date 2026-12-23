/* Dernier Départ V23 : la manette, Xbox, PlayStation ou compatible. Déplacement et visée au stick, aide à la visée discrète, vibrations, menus. */
import {O, manette} from './reglages.js';
const $ = id => document.getElementById(id), PI2 = Math.PI * 2, B = {A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VUE: 8, MENU: 9, L3: 10, R3: 11, HAUT: 12, BAS: 13, GAUCHE: 14, DROITE: 15};
export const P = {actif: false, la: false, lx: 0, ly: 0, rx: 0, ry: 0, gaz: 0};
const avant = new Array(17).fill(0); let gp = null, plein = 0, cours = false, agit = false;
/* un stick : zone morte ronde, puis départ doux et fin de course franche */
function stick(x, y, mort) { const m = Math.hypot(x, y); if (m < mort) return [0, 0, 0]; const k = Math.min(1, (m - mort) / (.96 - mort)); return [x / m * k, y / m * k, k]; }
const bas = i => { const b = gp?.buttons[i]; return b ? (i === B.LT || i === B.RT ? b.value > .28 : b.pressed) : false; };
function active(v) { if (P.actif === v) return; P.actif = v; document.body.classList.toggle('pad', v); manette(v ? /054c|playstation|dualsense|dualshock|wireless controller/i.test(gp?.id || '') && !/xbox/i.test(gp.id) ? 'ps' : 'xbox' : null); if (!v) { sel?.classList.remove('sel'); sel = null; relache(); } }
for (const e of ['keydown', 'mousedown']) addEventListener(e, () => active(false), true); addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 5) active(false); }, true);
let J = null; /* le jeu : ce qu'il sait faire, donné une fois au départ */ export const branche = j => { J = j; };
const tient = {}; function presse(a) { if (tient[a]) return; tient[a] = 1; J.pousse(a); } function lache(a) { if (!tient[a]) return; tient[a] = 0; J.leve(a); } function relache() { for (const a in tient) lache(a); cours = agit = false; P.lx = P.ly = P.rx = P.ry = P.gaz = 0; }
export function vibre(fort, fin, ms) { if (!P.actif || !O.vibre) return; try { (gp?.vibrationActuator?.playEffect?.('dual-rumble', {duration: ms, strongMagnitude: Math.min(1, fort), weakMagnitude: Math.min(1, fin)}))?.catch?.(() => {}); } catch (e) {} }

/* lire la manette, une fois par image affichée */
export function lis(dt) {
  if (!J || !navigator.getGamepads) return; let L; try { L = navigator.getGamepads(); } catch (e) { return; } let q = null; for (const g of L) if (g && g.connected && g.buttons.length >= 12 && (!q || g.timestamp > q.timestamp)) q = g;
  if (!q || !document.hasFocus()) { if (P.la && P.actif) { relache(); if (!q) J.pause(); } P.la = !!q; gp = q; if (!q) active(false); return; } gp = q; P.la = true;
  const [lx, ly] = stick(q.axes[0] || 0, q.axes[1] || 0, .16), [rx, ry, rm] = stick(q.axes[2] || 0, q.axes[3] || 0, .1), neuf = [], fini = []; for (let i = 0; i < 16; i++) { const v = bas(i); if (v && !avant[i]) neuf.push(i); if (!v && avant[i]) fini.push(i); avant[i] = v; }
  if (!P.actif) { if (!neuf.length && Math.hypot(lx, ly) < .3 && rm < .3) return; active(true); }
  const m = J.mode(); if (m !== 'jeu') { if (m !== 'lire') { relache(); menus(dt, m, neuf, lx, ly, ry); return; } relache(); if (neuf.includes(B.A) || neuf.includes(B.X)) J.suite(); else if (neuf.includes(B.B)) J.ferme(); else if (neuf.includes(B.MENU)) J.pause(); return; }
  const route = J.auto(); P.gaz = route ? (gp.buttons[B.RT]?.value || 0) - (gp.buttons[B.LT]?.value || 0) : 0;
  sel?.classList.remove('sel'); sel = null; P.lx = lx; P.ly = route ? 0 : ly; P.rx = rx; P.ry = ry;
  for (const i of neuf) switch (i) {
    case B.A: presse('sauter'); break; case B.B: presse('glisser'); break; case B.X: if (J.action()) { agit = true; presse('agir'); } else { presse('recharger'); lache('recharger'); } break; case B.Y: J.arme(1); break; case B.BAS: presse('plaque'); break;
    case B.LB: presse('tactique'); break; case B.RB: presse('grenade'); break; case B.LT: if (!route) { J.vise(true); accroche(); } break; case B.RT: if (!route) presse('tirer'); break; case B.L3: cours = !cours; break; case B.R3: presse('esquiver'); break;
    case B.HAUT: presse('p1'); break; case B.GAUCHE: presse('p2'); break; case B.DROITE: presse('p3'); break; case B.VUE: relache(); J.carte(true); return; case B.MENU: relache(); J.pause(); return; }
  const F = {[B.A]: 'sauter', [B.B]: 'glisser', [B.X]: 'agir', [B.LB]: 'tactique', [B.BAS]: 'plaque', [B.RB]: 'grenade', [B.RT]: 'tirer', [B.R3]: 'esquiver', [B.HAUT]: 'p1', [B.GAUCHE]: 'p2', [B.DROITE]: 'p3'}; for (const i of fini) { if (F[i]) lache(F[i]); if (i === B.LT) J.vise(false); if (i === B.X) agit = false; }
  if (Math.hypot(lx, ly) < .5 || ly > .3) cours = false; if (cours && !J.vol()) presse('courir'); else lache('courir');
  regarde(dt, rx, ry, rm);
}

/* la caméra au stick, avec l'aide à la visée : on ralentit sur l'ennemi et on suit un peu ses mouvements, on ne tire jamais à la place du joueur */
let vu = null, nV = 0, suivi = null, colle = 0; const FORCE = {non: 0, legere: .55, normale: 1}, tour = a => ((a + Math.PI) % PI2 + PI2) % PI2 - Math.PI;
function angles(f) { const o = J.oeil(), dx = f.x - o.x, dz = f.z - o.z, l = Math.hypot(dx, dz), v = J.vue(); return {dx: tour(Math.atan2(-dx, -dz) - v.yaw), dy: Math.max(Math.atan2(o.y - f.haut, l), Math.min(Math.atan2(o.y - f.bas, l), v.pitch)) - v.pitch, cy: Math.atan2(o.y - f.y, l) - v.pitch, l, r: f.r / l}; }
export function aide(dt, force) {
  if (!force || !J.feu()) { vu = suivi = null; return null; } if ((nV = (nV + 1) % 4) === 0 || !vu) { let b = null; for (const f of J.ennemis()) { const a = angles(f); if (a.l > f.portee || Math.abs(a.dx) > .3 || Math.abs(a.dy) > .2) continue; const s = Math.hypot(a.dx, a.dy) - a.r + a.l * .0008 - (vu?.id === f.id ? .03 : 0); if (!b || s < b.s) b = {s, f}; } vu = b && J.visible(b.f) ? b.f : null; } else { const id = vu.id; vu = J.ennemis().find(f => f.id === id) || null; }
  return vu && {f: vu, a: angles(vu)};
}
function accroche() { if (FORCE[O.aide]) colle = .14; }
function regarde(dt, rx, ry, rm) {
  const v = J.vue(), vis = v.visee, force = FORCE[O.aide] ?? 1, h = aide(dt, force); plein = rm > .95 && vis < .3 ? Math.min(1, plein + dt * 3) : 0;
  const c = rm * (.28 + .72 * rm * rm), n = rm ? c / rm : 0, z = 1 + (O.stickVise * .55 * v.zoom - 1) * vis; let vy = 3.3 * O.stick * z * (1 + .45 * plein), vp = 2.05 * O.stick * z, dy = -rx * n * vy * dt, dp = ry * n * vp * dt * (O.inverse ? -1 : 1);
  if (h) {
    const bulle = h.a.r + .03 + .02 * vis, e = Math.hypot(h.a.dx, h.a.dy), k = Math.max(0, 1 - Math.max(0, e - h.a.r) / (bulle - h.a.r)) * (v.lunette ? .5 : 1) * force; dy *= 1 - .42 * k; dp *= 1 - .42 * k;
    /* suivre : une part du déplacement de l'ennemi vu depuis le héros, seulement si le joueur bouge un stick */
    const p = J.heros(), g = Math.atan2(-(h.f.x - p.x), -(h.f.z - p.z)); if (suivi && suivi.id === h.f.id && (rm > 0 || Math.hypot(P.lx, P.ly) > .1)) { const s = tour(g - suivi.g); if (Math.abs(s) < .12) dy += s * .38 * k; } suivi = {id: h.f.id, g};
    /* au moment où l'on vise : un petit rapprochement, trois degrés au plus */
    if (colle > 0 && h.a.l < 45 && Math.abs(h.a.dx) < .13) { const q = Math.min(1, dt / .14) * .5 * force, bor = .055 * dt / .14; dy += Math.max(-bor, Math.min(bor, h.a.dx * q * 1.6)); dp += Math.max(-bor, Math.min(bor, h.a.dy * q * 1.6)); }
  } else suivi = null; colle = Math.max(0, colle - dt); if (dy || dp) J.tourne(dy, dp);
}

/* les menus : on va d'un bouton à l'autre au stick ou à la croix, A valide, B revient, LB et RB changent d'onglet */
let sel = null, der = null, rep = 0, dir = ''; const visible = e => e.isConnected && !e.disabled && !e.closest('[hidden]') && e.getClientRects().length > 0, milieu = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; };
const liste = r => [...r.querySelectorAll('button,input')].filter(visible);
function prends(e) { if (sel === e) return; sel?.classList.remove('sel'); sel = e; if (e) { e.classList.add('sel'); e.scrollIntoView?.({block: 'nearest'}); der = milieu(e); } }
function va(L, d) { const [x, y, w, h] = milieu(sel), dx = d === 'd' ? 1 : d === 'g' ? -1 : 0, dy = d === 'b' ? 1 : d === 'h' ? -1 : 0; let b = null; for (const e of L) { if (e === sel) continue; const [X, Y, W, H] = milieu(e), av = (X - x) * dx + (Y - y) * dy; if (av < 6) continue; const co = dx ? Math.max(0, Math.abs(Y - y) - (h + H) * .7) : Math.max(0, Math.abs(X - x) - (w + W)), s = av + co * 3 + (dx ? Math.abs(Y - y) : Math.abs(X - x)) * .25; if (dx && co > 0) continue; if (!b || s < b.s) b = {s, e}; } if (b) prends(b.e); }
function menus(dt, racine, neuf, lx, ly, ry) {
  if (racine === 'intro') { if (neuf.some(i => i === B.A || i === B.B || i === B.MENU)) J.passe(); return; } if (racine === 'carte') { if (neuf.some(i => i === B.B || i === B.VUE || i === B.A || i === B.MENU)) J.carte(false); return; } if (racine === 'rien') return;
  const r = $(racine), L = liste(r); if (!L.length) return; if (!sel || !L.includes(sel)) { let b = null; if (der && sel) for (const e of L) { const m = milieu(e), s = Math.hypot(m[0] - der[0], m[1] - der[1]); if (!b || s < b.s) b = {s, e}; } const u = L.find(e => e.id === 'play' || e.id === 'again' || e.id === 'regR'); prends(b && b.s < 90 ? b.e : u || L[0]); }
  if (racine === 'reg') { const o = [...$('regO').children], i = o.findIndex(e => e.getAttribute('aria-pressed') === 'true'), d = neuf.includes(B.RB) ? 1 : neuf.includes(B.LB) ? -1 : 0; if (d) { o[(i + d + o.length) % o.length].click(); prends(o[(i + d + o.length) % o.length]); return; } if (neuf.includes(B.B) || neuf.includes(B.MENU)) { $('regR').click(); return; } }
  if (racine === 'planque' && neuf.includes(B.B)) { $('plX').click(); return; }
  if (neuf.includes(B.A)) { const e = sel; der = milieu(e); if (e.type !== 'range') e.click(); return; }
  const d = bas(B.HAUT) || ly < -.55 ? 'h' : bas(B.BAS) || ly > .55 ? 'b' : bas(B.GAUCHE) || lx < -.55 ? 'g' : bas(B.DROITE) || lx > .55 ? 'd' : ''; if (Math.abs(ry) > .2) (racine === 'reg' ? $('regC') : r).scrollTop += ry * 900 * dt;
  if (d !== dir) { dir = d; rep = .38; } else if (d && (rep -= dt) <= 0) rep = .11; else return; if (!d) return;
  if (sel.type === 'range' && (d === 'g' || d === 'd')) { const a = +sel.value; sel.value = a + (d === 'd' ? 1 : -1) * +sel.step * Math.max(1, Math.round((sel.max - sel.min) / sel.step / 30)); if (+sel.value !== a) sel.dispatchEvent(new Event('input', {bubbles: true})); return; } va(L, d);
}

/* les vibrations suivent ce qui arrive au héros */
let tirs = null, sec = 0, mal = 0; export function ressent(C, i) { if (tirs !== null && C.stat.tir > tirs) vibre([.35, .9, .25, 1][i] ?? .4, [.5, .8, .4, .7][i] ?? .4, [60, 150, 45, 180][i] ?? 60); else if (C.hurt > mal + .2) vibre(.8, .5, 170); else if (C.shake > sec + .2) vibre(Math.min(1, C.shake), .4, 160); tirs = C.stat.tir; sec = C.shake; mal = C.hurt; }
