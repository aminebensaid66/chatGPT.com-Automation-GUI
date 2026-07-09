// Type definitions for Electron API
export interface ElectronAPI {
  pickFolder: () => Promise<string | null>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
