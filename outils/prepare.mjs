/* prépare le dossier du jeu pour l'application : node prepare.mjs <sources du jeu> <paquet three> <sortie> <version> */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const [src, three, out, version] = process.argv.slice(2); fs.rmSync(out, {recursive: true, force: true}); fs.mkdirSync(out, {recursive: true});
for (const f of fs.readdirSync(src)) if (f !== 'outils') fs.cpSync(path.join(src, f), path.join(out, f), {recursive: true});
let h = fs.readFileSync(path.join(out, 'index.html'), 'utf8'); const n = h.length;
h = h.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', './three/build/three.module.js').replace('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/', './three/examples/jsm/');
/* chaque version a ses propres adresses de modules : sinon, après une mise à jour sans fermer l'application, Chromium ressort les anciens fichiers gardés en mémoire */
const mods = fs.readdirSync(src).filter(f => f.endsWith('.js')), carte = mods.map(f => `"./${f}":"./${f}?v=${version}"`).join(','); h = h.replace('{"imports":{', '{"imports":{' + carte + ','); for (const f of mods) h = h.replace(`src="${f}"`, `src="${f}?v=${version}"`);
if (!h.includes(`src="jeu.js?v=${version}"`) || !h.includes(`"./jeu.js":"./jeu.js?v=${version}"`)) throw new Error('modules sans numéro de version');
if (/https?:\/\/cdn/.test(h) || h.length === n) throw new Error('adresse extérieure restante'); fs.writeFileSync(path.join(out, 'index.html'), h);
/* seulement les modules de three.js que le jeu utilise */
const vus = new Set(), prends = f => { if (vus.has(f)) return; vus.add(f); const t = fs.readFileSync(path.join(three, f), 'utf8'), c = path.join(out, 'three', f); fs.mkdirSync(path.dirname(c), {recursive: true}); fs.writeFileSync(c, t); for (const m of t.matchAll(/from\s+'(\.[^']+)'/g)) prends(path.join(path.dirname(f), m[1])); };
prends('build/three.module.js'); for (const f of fs.readdirSync(src)) if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(src, f), 'utf8').matchAll(/'three\/addons\/([^']+)'/g)) prends('examples/jsm/' + m[1]);
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(out, 'three', 'LICENSE.txt'));
const fichiers = {}, tour = d => { for (const f of fs.readdirSync(path.join(out, d)).sort()) { const p = d ? d + '/' + f : f; if (fs.statSync(path.join(out, p)).isDirectory()) tour(p); else fichiers[p] = crypto.createHash('sha256').update(fs.readFileSync(path.join(out, p))).digest('hex'); } }; tour('');
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({version: +version, fichiers}, null, 1)); console.log(Object.keys(fichiers).length, 'fichiers', [...vus].length, 'modules three');
