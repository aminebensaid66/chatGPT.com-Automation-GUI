// Type definitions for Electron API
export interface ElectronAPI {
  pickFolder: () => Promise<string | null>;
  loadFeatures: (folderPath: string) => Promise<{
    success: boolean;
    data?: any[];
    error?: string;
  }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
