// Claude Deck — process principal Electron : fenêtre, pseudo-terminaux (node-pty), hooks Claude, mises à jour.
const { app, BrowserWindow, ipcMain, dialog, shell, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const crypto = require('crypto');
const pty = require('@lydell/node-pty');

if (process.env.DECK_USERDATA) app.setPath('userData', process.env.DECK_USERDATA);
app.setAppUserModelId('io.github.kyniops.claudedeck');

const REPO = 'kyniops/claude-deck';
const ptys = new Map(); // id -> { proc, buf, timer }
let win = null;

// Une seule instance : relancer l'app ramène la fenêtre existante.
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// ---------- Shell ----------
function findShell() {
  const candidates = [
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'PowerShell', '7', 'pwsh.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WindowsApps', 'pwsh.exe'),
  ];
  for (const c of candidates) if (c && fs.existsSync(c)) return c;
  return 'powershell.exe';
}
const SHELL = process.platform === 'win32' ? findShell() : (process.env.SHELL || '/bin/bash');

function shellArgs(cmd, profile) {
  if (process.platform !== 'win32') return cmd ? ['-lc', `${cmd}; exec ${SHELL}`] : [];
  const base = profile ? ['-NoLogo'] : ['-NoLogo', '-NoProfile'];
  return cmd ? [...base, '-NoExit', '-Command', cmd] : base;
}

// ---------- Hooks Claude Code ----------
// Chaque terminal Claude reçoit un fichier --settings dont les hooks HTTP
// renvoient ses événements (prompt envoyé, outil, permission, fin) à ce serveur local.
const HOOK_TOKEN = crypto.randomBytes(16).toString('hex');
const HOOK_EVENTS = ['UserPromptSubmit', 'PostToolUse', 'Notification', 'Stop', 'SessionEnd'];
let hookPort = 0;

const hookServer = http.createServer((req, res) => {
  const m = /^\/hook\/([\w-]+)\?t=([0-9a-f]+)$/.exec(req.url || '');
  if (req.method !== 'POST' || !m || m[2] !== HOOK_TOKEN) { res.writeHead(404); res.end(); return; }
  let body = '';
  req.on('data', (c) => { if (body.length < 1e6) body += c; });
  req.on('end', () => {
    res.writeHead(200); res.end();
    let j;
    try { j = JSON.parse(body); } catch { return; }
    send('claude:event', m[1], {
      event: j.hook_event_name,
      sessionId: j.session_id,
      type: j.notification_type || '',
      message: typeof j.message === 'string' ? j.message.slice(0, 300) : '',
      tool: j.tool_name || '',
    });
  });
});
hookServer.listen(0, '127.0.0.1', () => { hookPort = hookServer.address().port; });

function hookSettingsFile(id) {
  const dir = path.join(app.getPath('userData'), 'hooks');
  fs.mkdirSync(dir, { recursive: true });
  const url = `http://127.0.0.1:${hookPort}/hook/${id}?t=${HOOK_TOKEN}`;
  const hooks = {};
  for (const e of HOOK_EVENTS) hooks[e] = [{ hooks: [{ type: 'http', url, timeout: 3 }] }];
  const file = path.join(dir, `${id}.json`);
  fs.writeFileSync(file, JSON.stringify({ hooks }));
  return file;
}
const isClaudeCmd = (cmd) => /^claude(\s|$)/.test(cmd || '');
const psQuote = (s) => `'${String(s).replace(/'/g, "''")}'`;

// ---------- État de la fenêtre ----------
const winStateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadWinState() {
  try { return JSON.parse(fs.readFileSync(winStateFile(), 'utf8')); } catch { return { width: 1400, height: 880 }; }
}
function saveWinState() {
  if (!win || win.isDestroyed()) return;
  const b = win.getNormalBounds();
  try { fs.writeFileSync(winStateFile(), JSON.stringify({ ...b, maximized: win.isMaximized() })); } catch {}
}

function createWindow() {
  const st = loadWinState();
  win = new BrowserWindow({
    x: st.x, y: st.y, width: st.width, height: st.height,
    minWidth: 720, minHeight: 460,
    backgroundColor: '#000000',
    title: 'Claude Deck',
    icon: path.join(__dirname, 'build', 'icon.png'),
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#000000', symbolColor: '#8f8d84', height: 42 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.setMenuBarVisibility(false);
  win.removeMenu();
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveWinState);
  win.on('closed', () => { killAll(); win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Débogage : DECK_DEBUG=1 affiche la console de l'interface, DECK_SHOT=fichier.png capture puis quitte.
  if (process.env.DECK_DEBUG || process.env.DECK_SHOT) {
    win.webContents.on('console-message', (e) => console.log('[ui]', e.level, e.message, e.sourceId ? `${path.basename(e.sourceId)}:${e.lineNumber}` : ''));
  }
  if (process.env.DECK_SHOT) {
    win.webContents.once('did-finish-load', async () => {
      if (process.env.DECK_EVAL) {
        await new Promise((r) => setTimeout(r, 800));
        try { await win.webContents.executeJavaScript(process.env.DECK_EVAL); } catch (err) { console.log('[eval]', err.message); }
      }
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.DECK_SHOT, img.toPNG());
        app.quit();
      }, +(process.env.DECK_WAIT || 3500));
    });
  }
}

// ---------- PTY ----------
function send(channel, ...args) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
}

function flush(id) {
  const p = ptys.get(id);
  if (!p) return;
  p.timer = null;
  if (p.buf) { send('pty:data', id, p.buf); p.buf = ''; }
}

// Marque le dossier comme approuvé dans ~/.claude.json pour que Claude Code
// ne repose pas « Do you trust the files in this folder? » à chaque panneau.
// Claude Code utilise les deux formes de chemin (C:\x et C:/x) : on règle les deux.
function trustFolder(dir) {
  const file = path.join(os.homedir(), '.claude.json');
  let j;
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return; }
  if (!j || typeof j !== 'object') return;
  j.projects = j.projects || {};
  const keys = [...new Set([path.resolve(dir), path.resolve(dir).replace(/\\/g, '/')])];
  let changed = false;
  for (const k of keys) {
    const p = j.projects[k] || (j.projects[k] = {});
    if (p.hasTrustDialogAccepted !== true) { p.hasTrustDialogAccepted = true; changed = true; }
  }
  if (!changed) return;
  const tmp = `${file}.deck-${process.pid}.tmp`;
  try { fs.writeFileSync(tmp, JSON.stringify(j, null, 2)); fs.renameSync(tmp, file); }
  catch { try { fs.unlinkSync(tmp); } catch {} }
}

ipcMain.handle('pty:spawn', (_e, { id, cwd, cmd, profile, hooks, cols, rows }) => {
  kill(id);
  const dir = cwd && fs.existsSync(cwd) ? cwd : os.homedir();
  let line = cmd || '';
  if (isClaudeCmd(line)) trustFolder(dir);
  if (hooks && hookPort && isClaudeCmd(line) && process.platform === 'win32') {
    try { line += ` --settings ${psQuote(hookSettingsFile(id))}`; } catch {}
  }
  const proc = pty.spawn(SHELL, shellArgs(line, profile), {
    name: 'xterm-256color',
    cols: Math.max(cols || 80, 2),
    rows: Math.max(rows || 24, 2),
    cwd: dir,
    env: { ...process.env, COLORTERM: 'truecolor', TERM_PROGRAM: 'ClaudeDeck' },
    useConpty: true,
  });
  const entry = { proc, buf: '', timer: null };
  ptys.set(id, entry);
  // Regroupe les petits paquets de sortie pour limiter le trafic IPC.
  proc.onData((d) => {
    entry.buf += d;
    if (!entry.timer) entry.timer = setTimeout(() => flush(id), 6);
  });
  proc.onExit(({ exitCode }) => {
    flush(id);
    if (ptys.get(id) === entry) ptys.delete(id);
    send('pty:exit', id, exitCode);
  });
  return { pid: proc.pid, cwd: dir };
});

ipcMain.on('pty:write', (_e, id, data) => { ptys.get(id)?.proc.write(data); });
ipcMain.on('pty:resize', (_e, id, cols, rows) => {
  try { ptys.get(id)?.proc.resize(Math.max(cols, 2), Math.max(rows, 2)); } catch {}
});
ipcMain.on('pty:kill', (_e, id) => kill(id));
ipcMain.on('pty:forget', (_e, id) => {
  kill(id);
  try { fs.rmSync(path.join(app.getPath('userData'), 'hooks', `${id}.json`), { force: true }); } catch {}
});

function kill(id) {
  const p = ptys.get(id);
  if (!p) return;
  ptys.delete(id);
  clearTimeout(p.timer);
  try { p.proc.kill(); } catch {}
}
function killAll() { for (const id of [...ptys.keys()]) kill(id); }

// ---------- Notifications ----------
ipcMain.on('notify', (_e, { title, body, paneId }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: path.join(__dirname, 'build', 'icon.png'), silent: false });
  n.on('click', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show(); win.focus();
    send('pane:focus', paneId);
  });
  n.show();
});
ipcMain.on('win:flash', () => { if (win && !win.isFocused()) win.flashFrame(true); });

// ---------- Mises à jour ----------
// Installeur NSIS : electron-updater télécharge et installe depuis les releases GitHub.
// Version portable : pas d'auto-installation, on signale la nouvelle version avec un lien.
let upd = { state: 'idle' };
let autoUpdater = null;
const isPortable = () => !!process.env.PORTABLE_EXECUTABLE_DIR;
function setUpd(s) { upd = { ...s }; send('update:state', upd); }
const newer = (a, b) => {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};

async function checkUpdates(manual = false) {
  if (!app.isPackaged) { if (manual) setUpd({ state: 'dev' }); return; }
  if (isPortable()) {
    setUpd({ state: 'checking' });
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'ClaudeDeck' } });
      const j = await r.json();
      const v = String(j.tag_name || '').replace(/^v/, '');
      if (v && newer(v, app.getVersion())) setUpd({ state: 'portable', version: v, url: j.html_url });
      else setUpd({ state: 'latest' });
    } catch (err) { setUpd({ state: 'error', message: err.message }); }
    return;
  }
  if (!autoUpdater) {
    autoUpdater = require('electron-updater').autoUpdater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('checking-for-update', () => setUpd({ state: 'checking' }));
    autoUpdater.on('update-not-available', () => setUpd({ state: 'latest' }));
    autoUpdater.on('update-available', (i) => setUpd({ state: 'downloading', version: i.version, percent: 0 }));
    autoUpdater.on('download-progress', (p) => setUpd({ ...upd, state: 'downloading', percent: Math.round(p.percent) }));
    autoUpdater.on('update-downloaded', (i) => setUpd({ state: 'ready', version: i.version }));
    autoUpdater.on('error', (err) => setUpd({ state: 'error', message: String(err?.message || err).split('\n')[0] }));
  }
  try { await autoUpdater.checkForUpdates(); } catch {}
}
ipcMain.handle('update:get', () => upd);
ipcMain.on('update:check', () => checkUpdates(true));
ipcMain.on('update:install', () => { if (autoUpdater && upd.state === 'ready') { killAll(); autoUpdater.quitAndInstall(); } });

// ---------- Divers ----------
ipcMain.handle('app:info', () => ({ home: os.homedir(), shell: path.basename(SHELL), platform: process.platform, version: app.getVersion(), portable: isPortable() }));

ipcMain.handle('dialog:folder', async (_e, start) => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choisir un dossier',
    defaultPath: start || os.homedir(),
    properties: ['openDirectory'],
  });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.on('shell:open', (_e, url) => {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
});

ipcMain.on('win:titlebar', (_e, color, symbolColor) => {
  try { win?.setTitleBarOverlay({ color, symbolColor, height: 42 }); } catch {}
});

app.whenReady().then(() => {
  createWindow();
  setTimeout(() => checkUpdates(), 5000);
  setInterval(() => checkUpdates(), 6 * 3600 * 1000);
});
app.on('window-all-closed', () => { killAll(); app.quit(); });
