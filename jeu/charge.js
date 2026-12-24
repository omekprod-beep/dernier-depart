/* Dernier Départ V32 : l'écran de chargement. Vues du jeu en deux plans qui glissent l'un devant l'autre, présentation des lieux,
   astuces avec les vraies touches du joueur et barre d'avancement. Tout bouge en CSS : le film continue pendant que le jeu travaille. */
import {nom} from './reglages.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const VUES = [['avenue', 'L\'avenue', 'Au bout de la rue, la zone d\'évacuation. Le dernier hélicoptère part ce soir, avec quatre places.', 'avance'],
  ['luna', 'La fête foraine', 'Les manèges se sont arrêtés le jour de l\'évacuation. Quelqu\'un dort encore dans la grande roue.', 'gauche'],
  ['epaves', 'La casse', 'Les Ferrailleurs y démontent tout ce qui roule. Ils n\'aiment pas les visiteurs.', 'droite'],
  ['marche', 'Le marché', 'On y échangeait des conserves contre des balles. Il ne reste que les balles.', 'gauche'],
  ['centrale', 'La centrale', 'C\'est ici que tout a commencé. Les Déserteurs gardent la porte.', 'avance'],
  ['obs', 'L\'observatoire', 'Le point le plus haut de la ville. Un guetteur y a une très bonne vue.', 'droite'],
  ['nuit', 'La ville, la nuit', 'Quelques enseignes marchent encore. Elles guident tout le monde, amis et ennemis.', 'avance']];
const ASTUCES = [['', 'Tu arrives en parachute. Vise le quartier où tu veux te poser.'], ['sauter', 'Saute contre une voiture ou un muret pour grimper dessus.'], ['', 'Musique originale : Omek Production.'], ['', 'Une balise est ton billet. Sans elle, l\'équipage ne te laisse pas monter.'], ['agir', 'Un placard, une voiture, un sac : reste appuyé pour fouiller. Pendant ce temps, tu ne vois rien venir.'], ['glisser', 'Baissé, tes pas ne s\'entendent pas. En courant, si.'], ['', 'Des oiseaux s\'envolent d\'un coup ? Quelqu\'un marche là-bas.'], ['frapper', 'Un cadenas se crochète en silence. Le frapper va plus vite, et réveille la rue.'], ['', 'Ton butin ne compte que si tu montes à bord. Pars à temps.'],
  ['soin', 'Tu saignes ? Un bandage arrête le sang. La vie ne revient jamais toute seule.'], ['grenade', 'Une grenade près d\'un baril fait deux explosions.'], ['', 'La fumée rouge annonce un largage de matériel. Les autres survivants la voient aussi.'], ['plaque', 'Pose une plaque sur ton gilet avant le prochain combat.'], ['', 'Usée, correcte, soignée, militaire : une arme en meilleur état frappe plus fort et recule moins.'], ['agir', 'Ramasser une arme remplace celle que tu tiens. L\'ancienne reste au sol.'], ['tactique', 'Un fumigène te cache, une flash aveugle, une paralysante fige.'], ['glisser', 'Pendant la descente, replie la voile pour te poser avant les autres.'], ['agir', 'Un pick-up au bord de la route ? Il roule encore. Tout le monde l\'entend aussi.'],
  ['viser', 'Une rafale fait monter le canon. Tire par petits coups pour rester précis.'], ['', 'Les ennemis se mettent à couvert et te contournent. Change souvent de place.'],
  ['carte', 'La carte montre les balises et les pick-up.'], ['', 'Les provisions rapportées améliorent ton survivant dans la planque.'], ['agir', 'Reste appuyé près de l\'hélicoptère pour embarquer.'], ['', 'Un survivant abattu laisse tomber sa balise.']];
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
