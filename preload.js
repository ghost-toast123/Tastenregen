// Kleine, sichere Brücke zwischen App-Fenster und Hauptprozess
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  version: () => ipcRenderer.invoke('app-version'),
  onUpdate: (cb) => ipcRenderer.on('update', (_e, data) => cb(data)),
  installUpdate: () => ipcRenderer.send('install-update')
});
