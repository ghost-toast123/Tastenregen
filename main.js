// Tastenregen – Hauptprozess (Fenster, Berechtigungen, Updates)
const { app, BrowserWindow, session, shell, ipcMain } = require('electron');
const path = require('path');

let win = null;
let updater = null;

// Nur eine Instanz: ein zweiter Start holt das bestehende Fenster nach vorne
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0d111c',
    title: 'Tastenregen',
    icon: path.join(__dirname, 'app', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Klang soll auch laufen, wenn das Fenster im Hintergrund ist
      backgroundThrottling: false
    }
  });

  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // Links (z. B. musescore.com) im normalen Browser öffnen, nie im App-Fenster
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    e.preventDefault();
    if (/^https:\/\//.test(url)) shell.openExternal(url);
  });

  win.on('closed', () => { win = null; });
}

// Mikrofon und MIDI-Keyboard erlauben, alles andere nicht
const ALLOWED = ['media', 'midi', 'midiSysex'];

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => {
    callback(ALLOWED.includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission) => ALLOWED.includes(permission));

  createWindow();
  setupUpdates();
});

app.on('window-all-closed', () => app.quit());

// Automatische Updates über GitHub Releases (nur in der installierten Version)
function setupUpdates() {
  if (!app.isPackaged) return;
  try {
    updater = require('electron-updater').autoUpdater;
  } catch (e) {
    return;
  }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.on('update-available', (info) => send({ state: 'downloading', version: info.version }));
  updater.on('update-downloaded', (info) => send({ state: 'ready', version: info.version }));
  updater.on('error', () => { /* offline oder GitHub nicht erreichbar: einfach still weiter */ });
  const check = () => updater.checkForUpdates().catch(() => {});
  setTimeout(check, 4000);
  setInterval(check, 6 * 60 * 60 * 1000);
}

function send(data) {
  if (win) win.webContents.send('update', data);
}

ipcMain.handle('app-version', () => app.getVersion());
ipcMain.on('install-update', () => {
  if (updater) updater.quitAndInstall(false, true);
});
