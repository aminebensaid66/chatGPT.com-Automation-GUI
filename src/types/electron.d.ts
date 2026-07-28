// Type definitions for Electron API
export interface ElectronAPI {
  pickFolder: () => Promise<string | null>;
  loadFeatures: (folderPath: string) => Promise<{
    success: boolean;
    data?: any[];
    error?: string;
  }>;
  validateFeaturesFolder: (folderPath: string) => Promise<{
    success: boolean;
    featuresPath?: string;
    error?: string;
  }>;
  runFeatures: (params: {
    projectPath: string;
    featureIds: string[];
    conversationId?: string;
  }) => Promise<{
    success: boolean;
    code?: number;
    output?: string;
    errorOutput?: string;
    error?: string;
  }>;
  stopRunner: () => Promise<{ success: boolean; error?: string }>;
  isRunnerActive: () => Promise<boolean>;
  onRunnerOutput: (callback: (data: { type: string; data: string }) => void) => void;
  onRunnerStatus: (callback: (data: any) => void) => void;
  removeRunnerListeners: () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
