const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Open native folder picker
  pickFolder: () => ipcRenderer.invoke('pick-folder'),

  // Load features from filesystem
  loadFeatures: (folderPath) => ipcRenderer.invoke('load-features', folderPath),

  // Validate project folder
  validateFeaturesFolder: (folderPath) => ipcRenderer.invoke('validate-features-folder', folderPath),

  // Run features directly
  runFeatures: (params) => ipcRenderer.invoke('run-features', params),

  // Stop running features
  stopRunner: () => ipcRenderer.invoke('stop-runner'),

  // Check if runner is active
  isRunnerActive: () => ipcRenderer.invoke('is-runner-active'),

  // Listen for runner output (status and data)
  onRunnerOutput: (callback) => {
    ipcRenderer.on('runner-output', (event, data) => callback(data));
  },

  onRunnerStatus: (callback) => {
    ipcRenderer.on('runner-status', (event, data) => callback(data));
  },

  // Remove listeners
  removeRunnerListeners: () => {
    ipcRenderer.removeAllListeners('runner-output');
    ipcRenderer.removeAllListeners('runner-status');
  }
});
