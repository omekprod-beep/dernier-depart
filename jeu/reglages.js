/* Dernier Départ V20 : les réglages. Touches au choix, souris, son, image. Tout est gardé sur l'ordinateur du joueur. */
const $ = id => document.getElementById(id);
const DEFAUT = {souris: 1, visee: .8, inverse: false, bascule: false, general: 1, musique: .8, effets: 1, ambiance: .8, champ: 60, secousses: true, chiffres: true};
const BASE = {avancer: 'KeyW', reculer: 'KeyS', gauche: 'KeyA', droite: 'KeyD', courir: 'ShiftLeft', sauter: 'Space', glisser: 'ControlLeft', tirer: 'Mouse0', viser: 'Mouse2', recharger: 'KeyR', a1: 'Digit1', a2: 'Digit2', a3: 'Digit3', a4: 'Digit4', a5: 'Digit5', suivante: 'KeyX', agir: 'KeyE', esquiver: 'KeyQ', bouclier: 'KeyC', p1: 'KeyF', p2: 'KeyG', p3: 'KeyV', grenade: 'KeyT', carte: 'Semicolon', aide: 'KeyH'};
const NOMS = {avancer: 'Avancer', reculer: 'Reculer', gauche: 'Aller à gauche', droite: 'Aller à droite', courir: 'Courir', sauter: 'Sauter, deux fois en l\'air', glisser: 'Glisser, s\'accroupir', tirer: 'Tirer, frapper', viser: 'Viser', recharger: 'Recharger', a1: 'Fusil d\'assaut', a2: 'Fusil à pompe', a3: 'Mitraillette', a4: 'Fusil de précision', a5: 'Lame à arc', suivante: 'Arme suivante', agir: 'Parler, lire, prendre', esquiver: 'Esquiver', bouclier: 'Bouclier d\'énergie', p1: 'Pouvoir Plasma', p2: 'Pouvoir Champ', p3: 'Pouvoir Arc', grenade: 'Lancer une grenade', carte: 'Carte', aide: 'Voir les touches'};
const lit = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
export const O = {...DEFAUT, ...lit('depart-options')}; for (const k in DEFAUT) if (typeof O[k] !== typeof DEFAUT[k]) O[k] = DEFAUT[k];
/* les lettres du clavier du joueur : lues dans le navigateur quand c'est possible, sinon clavier français */
const LET = {KeyQ: 'A', KeyW: 'Z', KeyA: 'Q', KeyZ: 'W', Semicolon: 'M', KeyM: ',', Comma: ';', Period: ':', Slash: '!', Quote: 'Ù', BracketLeft: '^', BracketRight: '$', Backslash: '*', IntlBackslash: '<', Backquote: '²', Minus: ')', Equal: '='};
const FIXE = {Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', CapsLock: 'Verr. Maj', Enter: 'Entrée', Backspace: 'Retour', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: 'Clic gauche', Mouse1: 'Clic molette', Mouse2: 'Clic droit', Mouse3: 'Souris 4', Mouse4: 'Souris 5'};
const code = c => FIXE[c] || LET[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Pavé ');
let T = {...BASE}, perso = lit('depart-touches'); const pose = () => { T = {...BASE, ...perso}; inv = {}; for (const a in T) if (T[a]) inv[T[a]] = a; }; let inv = {}; pose();
export const nom = a => T[a] ? code(T[a]) : 'aucune', action = c => inv[c];
navigator.keyboard?.getLayoutMap?.().then(m => { for (const [c, k] of m) if (/^Key|Semicolon|Comma|Period|Slash|Quote|Bracket|Backslash|Backquote|Minus|Equal/.test(c)) LET[c] = k.toUpperCase(); if (m.get('KeyM') === 'm') BASE.carte = 'KeyM'; pose(); touches(); }).catch(() => {});
export const enregistre = () => { try { localStorage.setItem('depart-options', JSON.stringify(O)); localStorage.setItem('depart-touches', JSON.stringify(perso)); } catch (e) {} };

let attend = null, ouvert = false, jeu = false, onglet = 'souris', img = null; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const menu = {quand: null, change: null, recommence: null, quitte: null,
  image(Q, lire, mettre) { img = [Q, lire, mettre]; },
  ouvre(o, enJeu) { onglet = o || onglet; jeu = enJeu; ouvert = true; $('reg').hidden = false; $('regT').textContent = jeu ? 'Pause' : 'Réglages'; $('regR').textContent = jeu ? 'Reprendre' : 'Fermer'; $('regN').hidden = $('regQ').hidden = !jeu; sur(false); touches(); dessine(); this.quand?.(true, jeu); },
  ferme() { if (!ouvert) return; ouvert = false; attend = null; $('reg').hidden = true; enregistre(); this.quand?.(false, jeu); },
  get ouvert() { return ouvert; },
  /* une touche tapée pendant que le menu est ouvert ; vrai si elle est prise */
  touche(e) { if (!ouvert) return false; if (attend) { e.preventDefault(); if (e.code !== 'Escape') lie(attend, e.code); attend = null; dessine(); return true; } if (e.code === 'Escape') { e.preventDefault(); this.ferme(); } return true; }};
function lie(a, c) { const b = inv[c], v = T[a]; if (b && b !== a) perso[b] = v; perso[a] = c; pose(); enregistre(); touches(); }
const change = () => { enregistre(); menu.change?.(); };
function glissiere(k, t, a, b, p, f) { const l = el('label', 'gl'), s = el('span', '', t), i = el('input'), v = el('em', '', f(O[k])); i.type = 'range'; i.min = a; i.max = b; i.step = p; i.value = O[k]; i.id = 'o-' + k; i.oninput = () => { O[k] = +i.value; v.textContent = f(O[k]); i.style.setProperty('--p', (O[k] - a) / (b - a) * 100 + '%'); change(); }; i.style.setProperty('--p', (O[k] - a) / (b - a) * 100 + '%'); l.append(s, i, v); return l; }
function choix(t, L, val, f) { const d = el('div', 'gl'), g = el('div', 'ch'); d.append(el('span', '', t), g); for (const [v, n] of L) { const b = el('button', '', n); b.setAttribute('aria-pressed', v === val()); b.onclick = () => { f(v); change(); [...g.children].forEach((q, i) => q.setAttribute('aria-pressed', L[i][0] === val())); b.blur(); }; g.append(b); } return d; }
const ON = [[true, 'Oui'], [false, 'Non']], pc = v => Math.round(v * 100) + ' %';
function dessine() {
  const c = $('regC'); c.textContent = ''; for (const b of $('regO').children) b.setAttribute('aria-pressed', b.dataset.o === onglet); c.className = onglet;
  if (onglet === 'souris') c.append(glissiere('souris', 'Sensibilité', .1, 3, .05, v => v.toFixed(2)), glissiere('visee', 'Sensibilité en visant', .2, 2, .05, v => v.toFixed(2)), choix('Inverser haut et bas', ON, () => O.inverse, v => { O.inverse = v; }), choix('Viser', [[false, 'Maintenir'], [true, 'Appuyer une fois']], () => O.bascule, v => { O.bascule = v; }));
  if (onglet === 'son') c.append(glissiere('general', 'Volume général', 0, 1, .05, pc), glissiere('musique', 'Musique', 0, 1, .05, pc), glissiere('effets', 'Armes et bruitages', 0, 1.5, .05, pc), glissiere('ambiance', 'Vent, pluie, ville', 0, 1.5, .05, pc));
  if (onglet === 'image') { if (img) c.append(choix('Qualité', Object.entries(img[0]).map(([k, v]) => [k, v[0]]), img[1], img[2])); c.append(glissiere('champ', 'Champ de vision', 48, 78, 1, v => Math.round(Math.atan(Math.tan(v * Math.PI / 360) * 16 / 9) * 360 / Math.PI) + '°'), choix('Secousses de l\'image', ON, () => O.secousses, v => { O.secousses = v; }), choix('Dégâts affichés', ON, () => O.chiffres, v => { O.chiffres = v; })); }
  if (onglet === 'touches') { for (const a in BASE) { const d = el('div', 'to'), b = el('button', attend === a ? 'att' : '', attend === a ? 'Appuie…' : nom(a)); b.dataset.a = a; b.onclick = () => { attend = attend === a ? null : a; b.blur(); dessine(); }; d.append(el('span', '', NOMS[a]), b); c.append(d); } const r = el('button', 'alt', 'Remettre les touches d\'origine'); r.onclick = () => { perso = {}; attend = null; pose(); enregistre(); touches(); dessine(); }; c.append(r); }
}
function touches() { const f = (i, t) => { const e = $(i); if (e) e.textContent = t; }; f('actK', nom('agir')); f('ctl', `${['avancer', 'gauche', 'reculer', 'droite'].map(nom).join(' ')} pour bouger, ${nom('courir')} pour courir, ${nom('sauter')} pour sauter deux fois, ${nom('glisser')} pour glisser, clic gauche pour tirer.`); }
/* un bouton de souris choisi comme touche */
addEventListener('mousedown', e => { if (!ouvert || !attend) return; if (e.button === 0 && e.target.closest?.('#regC .to button, #regO, #regR')) return; e.preventDefault(); e.stopPropagation(); lie(attend, 'Mouse' + e.button); attend = null; dessine(); }, true);
for (const b of $('regO').children) b.onclick = () => { onglet = b.dataset.o; attend = null; b.blur(); dessine(); };
$('regR').onclick = () => menu.ferme(); $('regN').onclick = () => { menu.ferme(); menu.recommence?.(); };
/* quitter demande un deuxième clic : le butin de la partie est perdu */
let surQ = false; function sur(v) { surQ = v; $('regQ').textContent = v ? 'Oui, abandonner la partie' : 'Quitter la partie'; } $('regQ').onclick = e => { e.currentTarget.blur(); if (!surQ) { sur(true); return; } jeu = false; menu.ferme(); menu.quitte?.(); }; touches();
