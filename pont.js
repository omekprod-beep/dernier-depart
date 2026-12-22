const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('bureau', {quitter: () => ipcRenderer.send('quitter'), plein: () => ipcRenderer.send('plein'), relance: () => ipcRenderer.send('relance')});
/* une mise à jour est prête : un bouton discret, sur l'accueil seulement */
ipcRenderer.on('maj', (e, v) => {
  const b = document.createElement('button'); b.textContent = 'Version ' + v + ' prête, cliquer pour l\'installer';
  b.style.cssText = 'position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:50;padding:12px 22px;border:0;border-radius:12px;background:#54e6ff;color:#04202a;font:600 17px Jost,sans-serif;cursor:pointer';
  b.onclick = () => ipcRenderer.send('relance'); document.body.append(b); setInterval(() => { const m = document.getElementById('play'); b.style.display = m && m.offsetParent ? '' : 'none'; }, 500);
});
