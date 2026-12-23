/* Dernier Départ V23 : l'écran de chargement. Vues du jeu en deux plans qui glissent l'un devant l'autre, présentation des lieux,
   astuces avec les vraies touches du joueur et barre d'avancement. Tout bouge en CSS : le film continue pendant que le jeu travaille. */
import {nom} from './reglages.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const VUES = [['avenue', 'L\'avenue de la fusée', 'Au bout de la rue, la dernière fusée. Elle part ce soir, avec quatre places.', 'avance'],
  ['luna', 'Luna Park', 'La grande roue tourne encore. Personne ne sait qui paie l\'électricité.', 'gauche'],
  ['epaves', 'Le cimetière des fusées', 'Celles qui n\'ont pas décollé. On y trouve toujours de quoi réparer la suivante.', 'droite'],
  ['marche', 'Le marché', 'Tout s\'y vend, sauf un billet pour Aube.', 'gauche'],
  ['centrale', 'La centrale', 'Elle alimente les néons de toute la ville. Les pillards la gardent bien.', 'avance'],
  ['obs', 'L\'observatoire', 'D\'ici, on capte Radio Aube, la voix de la station.', 'droite'],
  ['nuit', 'Le quartier des néons', 'La nuit, les lumières guident tout le monde, les amis comme les rivaux.', 'avance']];
const ASTUCES = [['', 'Au départ, tu arrives du ciel. Vise le quartier où tu veux te poser.'], ['sauter', 'Saute contre une voiture ou une caisse pour grimper dessus.'], ['', 'Musique originale : Omek Production.'], ['', 'Un noyau est ton billet. Sans lui, la passerelle reste fermée.'], ['sauter', 'Appuie une deuxième fois en l\'air pour un double saut.'], ['glisser', 'En pleine course, glisse sous les tirs.'], ['', 'Ton butin ne compte que si tu montes à bord. Pars à temps.'],
  ['esquiver', 'Une esquive au bon moment évite n\'importe quel coup.'], ['grenade', 'Une grenade près d\'un baril fait deux explosions.'], ['', 'La fumée rouge annonce une capsule de ravitaillement. Les rivaux la voient aussi.'], ['plaque', 'Pose une plaque sur ton gilet avant le prochain combat.'], ['', 'Gris, vert, bleu, violet, orange : plus la couleur monte, plus l\'arme frappe fort.'], ['agir', 'Appelle un chien : il te suit, flaire les coffres et mord tes ennemis.'], ['tactique', 'Un fumigène te cache, une flash aveugle, une paralysante fige.'], ['glisser', 'Pendant l\'arrivée, plonge tête la première pour te poser avant les autres.'], ['agir', 'Un buggy au bord de la route ? Monte, et traverse la ville en trente secondes.'],
  ['carte', 'La carte montre les noyaux et les coffres repérés.'], ['', 'La ferraille rapportée améliore ton héros dans la planque.'], ['agir', 'Reste appuyé devant la passerelle pour embarquer.'], ['', 'Un rival abattu laisse tomber son noyau.']];
const melange = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const TV = 7, TA = 6, film = (n, t, id) => `@keyframes ${id}{0%{opacity:0}${(1.2 / n / t * 100).toFixed(2)}%{opacity:1}${(100 / n).toFixed(2)}%{opacity:1}${((t + 1.2) / n / t * 100).toFixed(2)}%{opacity:0}100%{opacity:0}}`;
const boite = $('ch'), A = ASTUCES.map(([a, t]) => [a && nom(a), t]).filter(([a]) => a !== 'aucune');
const css = el('style'); css.textContent = film(VUES.length, TV, 'chV') + film(A.length, TA, 'chA'); document.head.append(css);
/* la première vue est toujours l'avenue, déjà demandée par la page */
[VUES[0], ...melange(VUES.slice(1))].forEach(([id, lieu, texte, sens], i) => {
  const v = el('div', 'v ' + sens), c = el('div', 'li'); v.style.animation = `chV ${VUES.length * TV}s linear ${i * TV - 1.2}s infinite both`;
  for (const p of ['f', 'p']) { const m = el('img', p); m.alt = ''; m.decoding = 'async'; m.src = `a/vue-${id}-${p}.webp`; m.onerror = () => m.remove(); m.style.animationDuration = VUES.length * TV + 's'; m.style.animationDelay = i * TV - 1.2 + 's'; v.append(m); }
  c.append(el('b', '', lieu), el('span', '', texte)); c.style.animation = v.style.animation; $('chV').append(v); $('chL').append(c);
});
[A[0], ...melange(A.slice(1))].forEach(([t, x], i) => { const p = el('p'); p.style.animation = `chA ${A.length * TA}s linear ${i * TA - 1.2}s infinite both`; if (t) p.append(el('kbd', '', t)); p.append(x); $('chA').append(p); });
let v = 0, but = 0, clos = false; const montre = () => { $('chB').style.transform = `scaleX(${v})`; $('chP').textContent = Math.round(v * 100) + ' %'; boite.setAttribute('aria-valuenow', Math.round(v * 100)); };
/* n entre 0 et 1, ne recule jamais */
export function etape(n, t) { if (clos) return; if (n > v) { v = Math.min(1, n); montre(); } if (t) $('chT').textContent = t; }
export function fini(ok = true) { if (clos) return; if (ok) etape(1, 'Prêt'); clos = true; setTimeout(() => boite.classList.add('part'), ok && !window.__vite ? 450 : 0); setTimeout(() => boite.remove(), window.__vite ? 0 : 1700); }
montre(); setTimeout(() => etape(.03), 60);
