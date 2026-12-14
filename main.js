// Claude Deck — process principal Electron : fenêtre, pseudo-terminaux (node-pty), dialogues.
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const pty = require('@lydell/node-pty');

if (process.env.DECK_USERDATA) app.setPath('userData', process.env.DECK_USERDATA);

const ptys = new Map(); // id -> { proc, buf, timer }
let win = null;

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
    backgroundColor: '#0b0c0f',
    title: 'Claude Deck',
    icon: path.join(__dirname, 'build', 'icon.png'),
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0b0c0f', symbolColor: '#8b8f9a', height: 42 },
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
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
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

ipcMain.handle('pty:spawn', (_e, { id, cwd, cmd, profile, cols, rows }) => {
  kill(id);
  let dir = cwd && fs.existsSync(cwd) ? cwd : os.homedir();
  const proc = pty.spawn(SHELL, shellArgs(cmd, profile), {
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

function kill(id) {
  const p = ptys.get(id);
  if (!p) return;
  ptys.delete(id);
  clearTimeout(p.timer);
  try { p.proc.kill(); } catch {}
}
function killAll() { for (const id of [...ptys.keys()]) kill(id); }

// ---------- Divers ----------
ipcMain.handle('app:info', () => ({ home: os.homedir(), shell: path.basename(SHELL), platform: process.platform }));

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

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { killAll(); app.quit(); });
