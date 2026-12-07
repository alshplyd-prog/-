/// <reference types="vite/client" />

export interface ElectronWindowAPI {
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  isMaximized?: () => Promise<boolean>;
  platform?: string;
}

declare global {
  interface Window {
    electronAPI?: ElectronWindowAPI;
  }
}
