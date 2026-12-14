// Pont sécurisé entre l'interface et le process principal.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deck', {
  info: () => ipcRenderer.invoke('app:info'),
  spawn: (opts) => ipcRenderer.invoke('pty:spawn', opts),
  write: (id, data) => ipcRenderer.send('pty:write', id, data),
  resize: (id, cols, rows) => ipcRenderer.send('pty:resize', id, cols, rows),
  kill: (id) => ipcRenderer.send('pty:kill', id),
  forget: (id) => ipcRenderer.send('pty:forget', id),
  onData: (fn) => ipcRenderer.on('pty:data', (_e, id, data) => fn(id, data)),
  onExit: (fn) => ipcRenderer.on('pty:exit', (_e, id, code) => fn(id, code)),
  onClaude: (fn) => ipcRenderer.on('claude:event', (_e, id, ev) => fn(id, ev)),
  onFocusPane: (fn) => ipcRenderer.on('pane:focus', (_e, id) => fn(id)),
  notify: (n) => ipcRenderer.send('notify', n),
  flash: () => ipcRenderer.send('win:flash'),
  pickFolder: (start) => ipcRenderer.invoke('dialog:folder', start),
  openUrl: (url) => ipcRenderer.send('shell:open', url),
  setTitlebar: (color, symbolColor) => ipcRenderer.send('win:titlebar', color, symbolColor),
  update: {
    get: () => ipcRenderer.invoke('update:get'),
    check: () => ipcRenderer.send('update:check'),
    install: () => ipcRenderer.send('update:install'),
    onState: (fn) => ipcRenderer.on('update:state', (_e, s) => fn(s)),
  },
});
