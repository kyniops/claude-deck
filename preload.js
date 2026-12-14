// Pont sécurisé entre l'interface et le process principal.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deck', {
  info: () => ipcRenderer.invoke('app:info'),
  spawn: (opts) => ipcRenderer.invoke('pty:spawn', opts),
  write: (id, data) => ipcRenderer.send('pty:write', id, data),
  resize: (id, cols, rows) => ipcRenderer.send('pty:resize', id, cols, rows),
  kill: (id) => ipcRenderer.send('pty:kill', id),
  onData: (fn) => ipcRenderer.on('pty:data', (_e, id, data) => fn(id, data)),
  onExit: (fn) => ipcRenderer.on('pty:exit', (_e, id, code) => fn(id, code)),
  pickFolder: (start) => ipcRenderer.invoke('dialog:folder', start),
  openUrl: (url) => ipcRenderer.send('shell:open', url),
  setTitlebar: (color, symbolColor) => ipcRenderer.send('win:titlebar', color, symbolColor),
});
