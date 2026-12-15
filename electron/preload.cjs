// Ponte mínima e fixa entre a página e o app desktop: só estas duas ações.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('frogu', {
  alternarMini: () => ipcRenderer.invoke('mini:alternar'),
  abrirPrincipal: () => ipcRenderer.invoke('principal:abrir'),
});
