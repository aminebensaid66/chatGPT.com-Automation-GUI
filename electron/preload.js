const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Open native folder picker
  pickFolder: () => ipcRenderer.invoke('pick-folder'),

  // Load features from filesystem (replaces HTTP API)
  loadFeatures: (folderPath) => ipcRenderer.invoke('load-features', folderPath),
});
