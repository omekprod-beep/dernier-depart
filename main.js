/* Dernier Départ, application Windows : ouvre le jeu en plein écran sur la carte graphique puissante et le met à jour toute seule. */
const {app, BrowserWindow, protocol, net, ipcMain, Menu, shell} = require('electron');
const fs = require('fs'), fsp = fs.promises, path = require('path'), crypto = require('crypto'), {execFile} = require('child_process');
const LIVRE = path.join(__dirname, 'jeu'), DOSSIER = path.join(app.getPath('userData'), 'maj'), SOURCE = !app.isPackaged && process.env.MAJ || require('./source.json').url;
const verifie = process.argv.find(a => a.startsWith('--verifie=')), test = verifie || process.argv.includes('--essai');
if (verifie) { app.commandLine.appendSwitch('use-angle', 'swiftshader'); app.commandLine.appendSwitch('enable-unsafe-swiftshader'); }

app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=4096');
protocol.registerSchemesAsPrivileged([{scheme: 'jeu', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);

const TYPE = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8'};
const lire = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const bon = p => typeof p === 'string' && /^[\w-]+(\/[\w-]+)*(\.[\w-]+)+$/.test(p);
/* la version la plus récente entre celle livrée avec l'application et celle téléchargée */
function racine() {
  const a = lire(path.join(LIVRE, 'version.json')), c = lire(path.join(DOSSIER, 'actuelle.json')), d = c && path.join(DOSSIER, 'v' + Number(c.version)), b = d && lire(path.join(d, 'version.json'));
  return b && b.version > a.version ? {dir: d, m: b} : {dir: LIVRE, m: a};
}
let ici = null, fenetre = null;

/* mise à jour : on compare les empreintes, on ne télécharge que ce qui a changé, et la nouvelle version ne sert qu'une fois complète et vérifiée */
async function maj() {
  if (app.isPackaged && !SOURCE.startsWith('https://')) return null;
  const va = async p => { const r = await net.fetch(SOURCE + p + '?t=' + Date.now(), {cache: 'no-store'}); if (!r.ok) throw new Error(p + ' ' + r.status); return Buffer.from(await r.arrayBuffer()); };
  const m = JSON.parse((await va('version.json')).toString('utf8'));
  if (!Number.isInteger(m.version) || m.version <= ici.m.version) return null;
  if (!m.fichiers || !Object.keys(m.fichiers).every(bon) || !m.fichiers['index.html']) throw new Error('liste illisible');
  const tmp = path.join(DOSSIER, 'v' + m.version); await fsp.rm(tmp, {recursive: true, force: true});
  for (const [f, h] of Object.entries(m.fichiers)) {
    const cible = path.join(tmp, f), avant = path.join(ici.dir, f); await fsp.mkdir(path.dirname(cible), {recursive: true});
    let b = ici.m.fichiers[f] === h ? await fsp.readFile(avant).catch(() => null) : null; if (!b || sha(b) !== h) b = await va(f);
    if (sha(b) !== h) throw new Error('fichier abîmé : ' + f); await fsp.writeFile(cible, b);
  }
  await fsp.writeFile(path.join(tmp, 'version.json'), JSON.stringify(m)); await fsp.writeFile(path.join(DOSSIER, 'actuelle.json'), JSON.stringify({version: m.version}));
  for (const d of await fsp.readdir(DOSSIER)) if (/^v\d+$/.test(d) && d !== 'v' + m.version && path.join(DOSSIER, d) !== ici.dir) await fsp.rm(path.join(DOSSIER, d), {recursive: true, force: true});
  return m.version;
}

/* Windows : demande la carte graphique la plus puissante pour ce jeu, le même réglage que Paramètres, Affichage, Graphiques */
function carteRapide() { if (process.platform === 'win32') execFile('reg', ['add', 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', '/v', process.execPath, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f'], () => {}); }

function ouvre() {
  fenetre = new BrowserWindow({width: verifie ? 640 : 1600, height: verifie ? 360 : 900, fullscreen: !test, show: false, backgroundColor: '#05090c', title: 'Dernier Départ', autoHideMenuBar: true, icon: path.join(__dirname, 'icone.png'), webPreferences: {preload: path.join(__dirname, 'pont.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: true, spellcheck: false}});
  fenetre.once('ready-to-show', () => fenetre.show());
  fenetre.webContents.setWindowOpenHandler(({url}) => { if (url.startsWith('https://')) shell.openExternal(url); return {action: 'deny'}; });
  fenetre.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('jeu://app/')) e.preventDefault(); });
  fenetre.webContents.session.setPermissionRequestHandler((w, p, ok) => ok(['pointerLock', 'fullscreen', 'keyboardLock'].includes(p)));
  fenetre.loadURL('jeu://app/index.html');
  if (verifie) controle(verifie.slice(10));
}
/* contrôle automatique sur la machine de fabrication : le jeu installé doit charger jusqu'au bouton Jouer, puis entrer en partie */
async function controle(dossier) {
  const js = c => fenetre.webContents.executeJavaScript(c).catch(e => String(e)), dort = t => new Promise(r => setTimeout(r, t)), dit = o => fs.writeFileSync(path.join(dossier, 'controle.json'), JSON.stringify(o));
  const erreurs = []; fenetre.webContents.on('console-message', e => { if (e.level === 'error') erreurs.push(e.message); });
  let pret = false; for (let i = 0; i < 150 && !pret; i++) { await dort(1000); pret = await js("if(window.__phare&&!window.fige){window.fige=1;window.requestAnimationFrame=()=>0}!!window.__phare && !document.getElementById('play').disabled") === true; }
  if (!pret) { dit({ok: false, erreurs}); return app.exit(1); }
  await js("__phare.W.cran(4);__phare.W.draw();__phare.W.draw();0");
  fs.writeFileSync(path.join(dossier, 'accueil.png'), (await fenetre.webContents.capturePage()).toPNG());
  const partie = await js("__phare.start();__phare.skip();for(let i=0;i<20;i++)__phare.upd(.05);__phare.state"); dit({ok: partie === 'play', partie, version: ici.m.version, carte: await js('__phare.W.carte'), erreurs}); app.exit(partie === 'play' ? 0 : 1);
}
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (fenetre) { if (fenetre.isMinimized()) fenetre.restore(); fenetre.focus(); } });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null); carteRapide(); ici = racine();
    protocol.handle('jeu', q => { const p = decodeURIComponent(new URL(q.url).pathname).slice(1) || 'index.html', f = path.normalize(path.join(ici.dir, p)); if (!f.startsWith(ici.dir + path.sep)) return new Response('', {status: 403}); return fsp.readFile(f).then(b => new Response(b, {headers: {'content-type': TYPE[path.extname(f)] || 'application/octet-stream'}}), () => new Response('', {status: 404})); });
    ipcMain.on('quitter', () => app.quit()); ipcMain.on('plein', () => fenetre && fenetre.setFullScreen(!fenetre.isFullScreen()));
    ipcMain.on('relance', () => { ici = racine(); fenetre.loadURL('jeu://app/index.html'); });
    ouvre();
    maj().then(v => { if (v) { const dit = () => fenetre && fenetre.webContents.send('maj', v); fenetre.webContents.isLoading() ? fenetre.webContents.once('did-finish-load', dit) : dit(); } }).catch(e => console.log('mise à jour :', e.message));
  });
  app.on('window-all-closed', () => app.quit());
}
