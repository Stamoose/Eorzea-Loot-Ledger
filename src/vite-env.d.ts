/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_VERSION: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface ElectronUpdaterStatus {
  status: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error';
  version?: string;
  progress?: number;
  message?: string;
}

interface ElectronAPI {
  isElectron: boolean;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isMaximized: () => Promise<boolean>;
  getVersion?: () => Promise<string>;
  checkForUpdates?: () => Promise<{ available: boolean; version?: string; error?: string }>;
  downloadUpdate?: () => Promise<boolean>;
  quitAndInstall?: () => Promise<void>;
  onUpdateStatus?: (callback: (payload: ElectronUpdaterStatus) => void) => () => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
