/* Dernier Départ : le son. Vrais bruits enregistrés (Kenney et OpenGameArt, CC0) et la musique originale d'Omek Production. Aucun écho ajouté. */
let AC = null, master, musG, sfxG, ambG, VO = {general: 1, musique: .8, effets: 1, ambiance: .8}, noise, mute = false;
const B = {}, NP = {}, gain = v => { const g = AC.createGain(); g.gain.value = v; return g; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
const filt = (type, f, q = .7) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, R = (a, b) => a + Math.random() * (b - a);
const pause = () => new Promise(r => setTimeout(r)), tranches = async s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer; const N = 262144, L = []; let n = 0; for (let i = 0; i < s.length; i += N) { const b = atob(s.slice(i, i + N)), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); L.push(a); n += a.length; await pause(); } const o = new Uint8Array(n); n = 0; for (const a of L) { o.set(a, n); n += a.length; } return o.buffer; };
const octets = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }, lire = s => AC.decodeAudioData(octets(s));
const json = n => fetch('a/' + n + '.json').then(r => r.json());
let brut = null; export const charge = () => brut ||= json('bruits').catch(() => null);

export function init() {
  if (AC) { AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; master = gain(0); chain(master, comp, AC.destination);
  musG = gain(0); musG.connect(master); sfxG = gain(1); sfxG.connect(master); ambG = gain(1); ambG.connect(master); volumes(VO);
  noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  charge().then(async j => { if (!j) return; for (const k in j) if (k !== '_') { B[k] = []; j[k].forEach((s, i) => lire(s).then(b => { B[k][i] = b; }).catch(() => {})); } for (const k in j._) lire(j._[k]).then(b => fond(k, b)).catch(() => {}); });
}
export function toggle() { mute = !mute; volumes(VO); return mute; }
/* volumes choisis dans les réglages, de 0 à 1 */
export function volumes(o) { VO = {general: o.general, musique: o.musique, effets: o.effets, ambiance: o.ambiance}; if (!AC) return; const t = AC.currentTime; master.gain.setTargetAtTime(mute ? 0 : VO.general, t, .06); musG.gain.setTargetAtTime(VO.musique * 1.2, t, .15); sfxG.gain.setTargetAtTime(VO.effets, t, .06); ambG.gain.setTargetAtTime(VO.ambiance * 1.2, t, .1); }

/* un bruit au hasard dans sa famille, jamais deux fois le même de suite, hauteur et force un peu différentes */
const dern = {};
function joue(k, v = 1, o = {}) { const L = B[k]; if (!AC || !L?.length || AC.state !== 'running') return null; let i = o.i ?? Math.random() * L.length | 0; if (o.i === undefined && L.length > 1 && i === dern[k]) i = (i + 1) % L.length; dern[k] = i; if (!L[i]) return null; const t = AC.currentTime + (o.d || 0), s = AC.createBufferSource(), g = gain(v * R(.86, 1.08)); s.buffer = L[i]; s.playbackRate.value = (o.p || 1) * R(.95, 1.05); let n = s; if (o.lp) { const f = filt('lowpass', o.lp); n.connect(f); n = f; } if (o.hp) { const f = filt('highpass', o.hp); n.connect(f); n = f; } n.connect(g); if (o.pan !== undefined && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(k === 'loin' ? ambG : sfxG); } else g.connect(sfxG); s.start(t); if (o.t) { g.gain.setValueAtTime(g.gain.value, t + o.t); g.gain.linearRampToValueAtTime(0, t + o.t + (o.fin || .15)); s.stop(t + o.t + (o.fin || .15) + .02); } return s; }
/* coup sourd, très court, pour donner du poids */
function sourd(f0, f1, d, v) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = gain(0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); chain(o, g, sfxG); o.start(t); o.stop(t + d + .02); }
/* petit signal pur et sec, pour les repères de jeu */
function bip(f, d, v, at = 0) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = gain(0); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); chain(o, filt('lowpass', 2400), g, sfxG); o.start(t); o.stop(t + d + .02); }

/* ---------- ce qui dure : vent, pluie, néons, feux ---------- */
const F = {}; function fond(k, b) { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const g = gain(0); let n = s; if (k === 'pluie') n = chain(s, filt('lowpass', 5200)); if (k === 'vent') n = chain(s, filt('lowpass', 1500)); if (k === 'bourdon') n = chain(s, filt('lowpass', 900)); chain(n, g, ambG); s.start(0, Math.random() * b.duration); F[k] = g; }
const regle = (k, v, c = .6) => { if (F[k]) F[k].gain.setTargetAtTime(v, AC.currentTime, c); };
let craq = 0, loinT = 0;
export function weather(storm, gust, neon = 0, feu = 0) {
  if (!AC) return; const t = AC.currentTime; regle('vent', .10 + .13 * gust); regle('pluie', .10 * Math.max(0, storm - .1)); regle('bourdon', .11 * neon, .25);
  /* crépitement des feux tout proches */
  if (feu > .03 && t > craq) { craq = t + R(.03, .26); const s = AC.createBufferSource(), g = gain(0), d = R(.006, .028); s.buffer = noise; g.gain.setValueAtTime(feu * R(.05, .24), t); g.gain.exponentialRampToValueAtTime(.0001, t + d); chain(s, filt('bandpass', R(900, 3800), 1.4), g, sfxG); s.start(t, Math.random() * 1.8); s.stop(t + d + .01); }
  /* la ville morte travaille au loin : grincements, tôles qui tombent */
  if (t > loinT) { if (loinT) { if (Math.random() < .3) loinTir(R(-.9, .9)); else joue('loin', R(.05, .13), {p: R(.42, .7), lp: R(420, 1000), pan: R(-.9, .9)}); } loinT = t + R(12, 32); }
}

/* ---------- musique : quatre morceaux d'Omek Production : « Abandoned Horizons » (exploration), « Abandoned Sector 7 » (tension), « Extraction Protocol » (combat), « Abandoned Sector » (portes ouvertes et décollage) ; un seul joue à la fois ---------- */
const PI = {}, FORCE = {explo: .62, tension: .72, combat: .95, final: .85}; let zik = 0, ch = 0, tn = 0, urg = 0, joueT = '', tCombat = -99, tTension = -99, tChange = -99;
function musique() { zik = 1; const un = n => json('zik-' + n).then(j => tranches(j.ogg).then(o => AC.decodeAudioData(o)).then(b => { PI[n] = {b, A: j.a, B: j.b, D: j.d, pos: 0, s: null}; })); un('explo').then(() => { zik = 2; return Promise.all([un('tension'), un('combat'), un('final')]); }).catch(() => { zik = PI.explo ? 2 : 3; }); }
/* passer d'un morceau à l'autre, ou au silence : la musique ne joue que si quelqu'un te cherche */
function morceau(n, t) {
  const vieux = PI[joueT], q = PI[n]; tChange = t; joueT = n;
  if (vieux?.s) { const d = n === 'combat' ? .5 : n ? 1.6 : 3; vieux.g.gain.cancelScheduledValues(t); vieux.g.gain.setTargetAtTime(0, t, d); vieux.s.stop(t + d * 6); let p = vieux.pos + t - vieux.t0; if (p > vieux.B) p = vieux.A + (p - vieux.A) % (vieux.B - vieux.A); vieux.pos = p; vieux.vu = t; vieux.s = null; }
  if (!q) return; const s = AC.createBufferSource(), g = gain(0); s.buffer = q.b; s.loop = true; s.loopStart = q.A; s.loopEnd = q.B; const p = n === 'explo' || q.vu > t - 60 ? q.pos : q.D ? q.D[Math.random() * q.D.length | 0] : 0; chain(s, g, musG); s.start(t, p); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(FORCE[n], t, n === 'combat' ? .25 : 1.5); Object.assign(q, {s, g, t0: t, pos: p});
}
/* u : 0 au début de la partie, 1 au décollage ; lit : l'hélicoptère part */
export function music(h, lit, u = 0, menu = false) {
  if (!AC || AC.state !== 'running') return; if (!zik) musique(); if (zik !== 2) return; const t = AC.currentTime; if (t < ch) return; ch = t + .2; urg = u;
  if (tn > .45) tCombat = t; if (tn > .12) tTension = t; let n = menu ? 'explo' : lit ? 'final' : t - tCombat < 9 ? 'combat' : t - tTension < 12 ? 'tension' : ''; if (n && !PI[n]) n = PI.tension && n === 'combat' ? 'tension' : '';
  if (n !== joueT && (!joueT || n === 'combat' || menu || lit || t - tChange > (n ? 3 : 8))) morceau(n, t);
}
export function tension(v) { tn = v; }

/* ---------- le héros ---------- */
export const step = (run, sol = 'beton') => { joue(sol, (sol === 'sable' ? .22 : .19) * (run ? 1.35 : 1), {p: run ? 1.04 : .96}); if (run && Math.random() < .3) joue('tissu', .05); };
export const reception = sol => { joue(sol, .5, {p: .82}); sourd(90, 42, .13, .22); joue('tissu', .1); };
export const saut = () => { joue('saut', .16); joue('fend', .12, {p: .8, lp: 2200}); };
export const swing = i => { joue('fend', i === 2 ? .5 : .36, {p: i === 2 ? .74 : 1 + i * .06}); if (i === 2) sourd(120, 55, .14, .12); };
export const impact = d => { joue('chair', d > 2 ? .6 : .42, {p: d > 2 ? .85 : 1}); joue('tole', d > 2 ? .34 : .2, {p: R(.85, 1.1)}); sourd(d > 2 ? 130 : 160, 45, d > 2 ? .2 : .13, d > 2 ? .5 : .3); };
export const garde = () => { joue('garde', .16, {t: .28}); };
/* ---------- armes à feu ---------- */
const TIRS = [['tirf', .34, 1, 170], ['tirc', .55, .92, 120], ['tirp', .27, 1.18, 200], ['tirc', .5, 1.25, 110], ['tirp', .36, .92, 180]];
/* avec un silencieux : un souffle étouffé et le bruit de la culasse */
export const tir = (i, silence) => { const [k, v, p, f] = TIRS[i]; if (silence) { joue(k, v * .42, {p: p * .85, lp: 1500}); joue('charge', .1, {i: 1, p: 1.8, t: .08}); sourd(f, 60, .07, .16); return; } joue(k, v, {p}); sourd(f, 48, i === 1 || i === 3 ? .2 : .09, i === 1 || i === 3 ? .55 : .26); if (i === 1) joue('pompe', .22, {d: .38, p: .85}); if (i === 3) { joue('tirf', .3, {p: .7}); joue('pompe', .2, {d: .5}); } };
/* un tir ennemi : plus sourd et plus faible de loin, placé à gauche ou à droite */
export const tirE = (t, d, pan, a = 0) => { const v = Math.max(.05, 1 - d / 70), [k, , p] = TIRS[a] || TIRS[0]; joue(k, (a === 1 || a === 3 ? .34 : .24) * v, {p: p * .94, pan, lp: 900 + 7000 * v}); };
export const recharge = i => { joue('charge', .34, {i: i === 1 ? 0 : 1, p: i === 2 ? 1.12 : 1}); joue('verrou', .2, {d: [1.35, 1.7, 1.1, 1.9, .9][i] ?? 1.2, p: .8}); };
export const sec = () => joue('sec', .3, {p: 1.3});
export const touche = c => { joue('balle', c ? .3 : .22, {i: 0, p: c ? 1.35 : 1.05}); if (c) bip(1480, .07, .1); };
export const ricochet = d => joue('balle', .16 * Math.max(.1, 1 - d / 60), {i: 1, p: R(.8, 1.3)});
export const siffle = () => joue('fend', .13, {p: 2.1, hp: 1500, pan: R(-.6, .6)});
export const elimine = () => {};
export const plaque = () => joue('lame', .22, {p: R(.9, 1.3)});
export const brise = () => { joue('lame', .5, {p: 1.7}); joue('champ', .3, {p: .7, t: .4}); };
export const munitions = () => { joue('charge', .22, {i: 0, p: 1.25}); };
export const soin = () => { joue('verrou', .2, {p: 1.2}); [523, 659, 784].forEach((f, i) => bip(f, .22, .07, i * .07)); };
export const glisse = sol => { joue(sol, .4, {p: .6}); joue('tissu', .3, {p: .7}); joue('fend', .2, {p: .55, lp: 1500}); };
/* un cocktail Molotov : le verre éclate, puis le souffle du feu */
export const verre = d => { const v = Math.max(.08, 1 - d / 60); joue('casse', .4 * v, {p: 1.9}); joue('lame', .25 * v, {p: 2, d: .03}); joue('fend', .4 * v, {p: .5, d: .05}); sourd(120, 45, .3, .4 * v); };
export const radio = n => { joue('ordi', .16, {p: .8, t: .6, lp: 3000}); bip([392, 494, 587][n % 3], .3, .09, .1); };
export const dodge = () => { joue('fend', .26, {p: .7, lp: 2600}); joue('tissu', .22); };
export const hurt = () => { joue('chair', .6, {p: .8}); joue('tissu', .3); sourd(95, 38, .28, .5); };

/* une plaque glissée dans le gilet : tissu, clic, choc sourd */
export const pose = () => { joue('plaque', .34, {p: .8}); joue('verrou', .26, {p: 1.15, d: .06}); sourd(140, 60, .09, .2); };
/* prendre un objet : du tissu, un petit choc */
export const prend = () => { joue('charge', .16, {i: 1, p: 1.2}); joue('tissu', .2); };
/* un objet posé au sol */
export const tombe = () => joue('tole', .1, {p: R(1.5, 2.1), t: .2});
/* ---------- grenades ---------- */
export const fumee = d => { const v = Math.max(.05, 1 - d / 60); joue('verrou', .3 * v, {p: .8}); joue('feu', .35 * v, {p: 2.2, hp: 900, t: 2.4, fin: 1.6}); };
export const eclat = d => { const v = Math.max(.08, 1 - d / 80); joue('tirc', .8 * v, {p: 1.7}); joue('casse', .3 * v, {p: 1.6}); if (d < 14) { bip(3100, 2.2 * (1 - d / 14) + .3, .1 * (1 - d / 16), .05); } };
export const brule = d => { const v = Math.max(.05, 1 - d / 50); joue('feu', .55 * v, {p: 1.5, t: 3, fin: 1}); joue('fend', .3 * v, {p: .6}); };
/* ---------- le buggy : un moteur continu, dont la hauteur suit le régime ---------- */
let mot = null; export function moteur(r, c = 0, d = 0) { if (!AC) return; const t = AC.currentTime; if (r === null) { if (mot) { mot.g.gain.setTargetAtTime(0, t, .12); mot.L.forEach(o => o.stop(t + 1)); mot = null; } return; }
  if (!mot) { const g = gain(0), f = filt('lowpass', 500, .9), a = AC.createOscillator(), b = AC.createOscillator(), s = AC.createBufferSource(), sg = gain(0), sf = filt('bandpass', 900, .6), w = AC.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.4); w.curve = cv; a.type = 'sawtooth'; b.type = 'square'; const bg = gain(.35); s.buffer = noise; s.loop = true; a.connect(w); chain(b, bg, w); chain(w, f, g, sfxG); chain(s, sf, sg, g); a.start(); b.start(); s.start(); mot = {g, f, a, b, sg, L: [a, b, s]}; joue('moteur', .3, {p: 1.2, t: .9, fin: .4}); }
  const h = 42 + 92 * r; mot.a.frequency.setTargetAtTime(h, t, .06); mot.b.frequency.setTargetAtTime(h * .5, t, .06); mot.f.frequency.setTargetAtTime(280 + 900 * r + 700 * c, t, .08); mot.g.gain.setTargetAtTime(.1 + .1 * c + .05 * r, t, .1); mot.sg.gain.setTargetAtTime(.25 * d + .12 * r, t, .08); }
/* le groupe électrogène qui démarre */
export const moteur1 = () => { joue('verrou', .3); joue('moteur', .4, {p: .8, d: .15, t: 2.2, fin: 1.4}); };
export const choc = v => { joue('tole', .5 * v, {p: .7}); joue('casse', .3 * v, {p: .8}); sourd(110, 40, .16, .5 * v); };

/* ---------- les ennemis ---------- */
export const lunge = (k = 1) => { joue('tissu', .16, {p: R(.8, 1.1)}); joue('fend', k > 1.5 ? .4 : .28, {p: k > 1.5 ? .5 : .7}); };
/* un corps tombe : vêtements, choc sourd, et l'arme qui claque au sol */
export const vanish = (loin = 0) => { const v = Math.max(.06, 1 - loin / 45); joue('tissu', .34 * v, {p: .75}); joue('chair', .26 * v, {p: .7, d: .3, lp: 1500}); joue('tole', .1 * v, {p: 1.7, d: .42, t: .2}); sourd(100, 42, .14, .22 * v); };
export const pas = (k, v) => joue('beton', v * 1.2, {p: k > 1.5 ? .75 : .95, lp: 1600});

export const ignite = () => { joue('verrou', .3); joue('champ', .17, {p: .8, t: .8, fin: .3}); };
export const clic = () => joue('verrou', .14, {p: 1.3, i: 1});
export const voice = who => { joue('ordi', .035, {p: who === 'hanna' ? 1.3 : .9, t: .22, lp: 2600}); };
const DO = [[220, 330], [247, 370], [294, 440, 587]];
/* ---------- survivre : la fouille, les serrures, l'alarme, le cœur ---------- */
export const fouille = k => { if (k === 'serrure') { joue('verrou', R(.1, .18), {p: R(1.2, 1.7), lp: 4200}); if (Math.random() < .5) joue('sec', .08, {p: 1.9, d: .25}); return; } joue('tissu', R(.16, .28), {p: R(.8, 1.2)}); if (k !== 'sac' && k !== 'corps') joue('tole', R(.03, .08), {p: R(1.1, 1.8), t: .25, d: R(0, .4), lp: 2600}); };
export const deverrouille = () => { joue('verrou', .3, {p: 1}); joue('verrou', .16, {p: 1.5, d: .14}); };
export const porteM = k => k === 'sac' || k === 'valise' ? joue('tissu', .3, {p: .8}) : joue('porte', .2, {p: k === 'frigo' ? .9 : 1.35, t: .7, lp: 3200});
export const force = () => { joue('casse', .45, {p: 1.1}); joue('tole', .5, {p: .8}); joue('porte', .3, {p: 1.4, t: .4}); sourd(130, 45, .2, .5); };
/* l'alarme d'une voiture : deux coups de klaxon, encore et encore */
export function alarme(d) { if (!AC) return; const v = .16 * Math.max(.06, 1 - d / 90), t = AC.currentTime, g = gain(0), f = filt('lowpass', 700 + 2600 * Math.max(0, 1 - d / 60)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + .3); g.gain.linearRampToValueAtTime(0, t + .34); for (const h of [415, 523]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + .36); } chain(f, g, sfxG); }
export const coeur = () => { sourd(62, 40, .13, .4); setTimeout(() => sourd(54, 36, .16, .28), 190); };
export const bande = d => { joue('tissu', .3, {p: 1.2}); joue('tissu', .24, {p: .9, d: d * .35}); joue('tissu', .28, {p: 1.05, d: d * .68}); };
/* ---------- la ville autour : on entend avant de voir ---------- */
export const loinTir = pan => { const n = 1 + Math.random() * 5 | 0, k = Math.random() < .6 ? 'tirf' : 'tirp', dt = R(.12, .5), v = R(.03, .07); for (let i = 0; i < n; i++) joue(k, v * R(.7, 1.1), {p: R(.6, .75), lp: 620, pan, d: i * dt * R(.8, 1.3)}); };
export const pasE = (d, pan, course) => { const v = Math.max(0, 1 - d / 24); if (v > .02) joue('beton', .3 * v * v * (course ? 1.5 : 1), {p: R(.82, .95), lp: 700 + 3600 * v, pan}); };
/* un talkie-walkie qui grésille à la ceinture de quelqu'un */
export function talkie(d, pan) { if (!AC || AC.state !== 'running') return; const v = .07 * Math.max(0, 1 - d / 30); if (v < .003) return; const t0 = AC.currentTime, n = 3 + Math.random() * 5 | 0, p = AC.createStereoPanner(), bp = filt('bandpass', 1500, 1.6), g = gain(1), s = AC.createBufferSource(), sg = gain(0); p.pan.value = pan; chain(bp, g, p, ambG); s.buffer = noise; s.loop = true; chain(s, sg, bp); sg.gain.setValueAtTime(v * 1.6, t0); let t = t0 + .06; const o = AC.createOscillator(), og = gain(0); o.type = 'sawtooth'; chain(o, og, bp); const f0 = R(95, 150); o.frequency.value = f0; for (let i = 0; i < n; i++) { const d2 = R(.07, .19); o.frequency.setTargetAtTime(f0 * R(.85, 1.25), t, .03); og.gain.setTargetAtTime(v * R(1.6, 3), t, .015); og.gain.setTargetAtTime(0, t + d2, .02); sg.gain.setValueAtTime(v * .7, t); t += d2 + R(.03, .13); } sg.gain.setValueAtTime(v * 1.8, t); sg.gain.setTargetAtTime(0, t + .07, .01); o.start(t0); s.start(t0, Math.random()); o.stop(t + .3); s.stop(t + .3); }
/* un vol de corbeaux qui part : battements d'ailes et quelques cris */
export function envol(d, pan) { if (!AC || AC.state !== 'running') return; const v = Math.max(0, 1 - d / 75); if (v < .03) return; for (let i = 0; i < 14; i++) joue('tissu', .2 * v * (1 - i / 18), {p: R(1.5, 2.3), d: i * R(.05, .085), pan, hp: 500}); const t0 = AC.currentTime; for (let i = 0; i < 3; i++) { const t = t0 + .15 + i * R(.3, .5), o = AC.createOscillator(), m = AC.createOscillator(), mg = gain(130), g = gain(0), p = AC.createStereoPanner(); p.pan.value = pan; o.type = 'sawtooth'; o.frequency.setValueAtTime(R(560, 640), t); o.frequency.linearRampToValueAtTime(R(430, 480), t + .22); m.type = 'square'; m.frequency.value = R(62, 80); chain(m, mg, o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .26); chain(o, filt('bandpass', 1350, 1.8), g, p, ambG); o.start(t); m.start(t); o.stop(t + .28); m.stop(t + .28); } }

/* ---------- repères ---------- */
export const chime = n => { joue('champ', .2, {p: 1.1, t: 1, fin: .5}); (DO[n] || DO[0]).forEach((f, i) => bip(f, .5, .09, i * .09)); };
export const note = m => bip(440 * 2 ** ((m - 81) / 12), .28, .12);
export const thunder = close => joue('grave', close ? .4 : .2, {p: .55, lp: close ? 700 : 260});
export const horn = () => { joue('moteur', .3, {p: .7, lp: 700, t: 2.6, fin: 1.2}); };
/* explosion : claquement, coup très grave, puis débris */
export const explosion = d => { const v = Math.max(.08, 1 - d / 120); joue('tirc', .75 * v, {p: .45, lp: 600 + 6000 * v}); joue('grave', .85 * v, {p: .9, t: 1.6, fin: 1, lp: 400 + 3000 * v}); joue('casse', .5 * v, {p: .7, d: .06}); joue('pierre', .35 * v, {d: .35, p: .8}); sourd(110, 24, .6 * v + .1, .95 * v); };
export const casse = () => { joue('casse', .4, {p: 1.2}); joue('porte', .2, {p: 1.5, t: .3}); };
export const lance = () => joue('fend', .3, {p: .9});
export const rebond = () => joue('tole', .16, {p: 1.8, t: .2});
export const porte = () => { joue('porte', .5, {p: .6}); };
export const doom = () => { joue('vide', .5, {p: .7}); joue('grave', .5, {p: .6, lp: 900}); sourd(80, 28, .9, .5); };
export const swell = () => { joue('monte', .4, {p: .7}); joue('champ', .3, {p: .5}); };
/* la descente en parachute : le vent dans les oreilles, plus fort quand on plonge */
let prop = null; export function propulse(v) { if (!AC) return; const t = AC.currentTime; if (prop) { prop.g.gain.setTargetAtTime(0, t, .15); prop.s.stop(t + 1); prop = null; } if (!v) return; const s = AC.createBufferSource(), f = filt('lowpass', 500), g = gain(0); s.buffer = noise; s.loop = true; chain(s, f, g, sfxG); s.start(); g.gain.setTargetAtTime(.16, t, .3); prop = {s, f, g}; }
export function pousse(k) { if (!prop) return; const t = AC.currentTime; prop.g.gain.setTargetAtTime(.12 + .22 * Math.max(0, k), t, .1); prop.f.frequency.setTargetAtTime(420 + 900 * Math.max(0, k), t, .1); }
/* l'hélicoptère : le souffle grave des pales, haché une quinzaine de fois par seconde, et le sifflement de la turbine */
let hel = null; export function helico(v, k = 1, pan = 0) { if (!AC) return; const t = AC.currentTime; if (!v) { if (hel) { hel.g.gain.setTargetAtTime(0, t, .3); hel.L.forEach(o => o.stop(t + 2)); hel = null; } return; }
  if (!hel) { const g = gain(0), p = AC.createStereoPanner(), f = filt('lowpass', 420), h = gain(.35), s = AC.createBufferSource(), o = AC.createOscillator(), m = gain(.6), w = AC.createOscillator(), wg = gain(.012), a = AC.createOscillator(), ag = gain(.5), fs = filt('bandpass', 2600, .8), sg = gain(.1); s.buffer = noise; s.loop = true; o.type = 'sawtooth'; o.frequency.value = 14.5; w.type = 'sawtooth'; w.frequency.value = 880; a.type = 'sine'; a.frequency.value = 43; chain(o, m, h.gain); chain(s, f, h, g); chain(a, ag, h); chain(s, fs, sg, g); chain(w, filt('lowpass', 1800), wg, g); chain(g, p, sfxG); for (const n of [s, o, w, a]) n.start(); hel = {g, p, f, o, w, wg, L: [s, o, w, a]}; }
  hel.g.gain.setTargetAtTime(.75 * v, t, .12); hel.p.pan.setTargetAtTime(pan, t, .1); hel.f.frequency.setTargetAtTime(160 + 520 * v, t, .15); hel.o.frequency.setTargetAtTime(6 + 8.5 * k, t, .2); hel.w.frequency.setTargetAtTime(380 + 500 * k, t, .3); hel.wg.gain.setTargetAtTime(.012 * v, t, .2); }
