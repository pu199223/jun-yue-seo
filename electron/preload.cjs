const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('seoDesktop', {
  login: (request) => ipcRenderer.invoke('auth:login', request),
  register: (request) => ipcRenderer.invoke('auth:register', request),
  getSession: () => ipcRenderer.invoke('auth:session'),
  logout: () => ipcRenderer.invoke('auth:logout'),
  scan: (request) => ipcRenderer.invoke('seo:scan', request),
  queryTrends: (request) => ipcRenderer.invoke('trends:query', request),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  exportReport: (request) => ipcRenderer.invoke('report:export', request),
})
