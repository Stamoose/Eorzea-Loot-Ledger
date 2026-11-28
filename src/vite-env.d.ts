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

interface PluginSyncInfo {
  isPortable: boolean;
  linkedDir: string;
  bundledAvailable: boolean;
  bundledDir: string;
  lastSyncedAppVersion?: string;
  lastPluginSyncAt?: number;
}

interface PluginSyncResult {
  success: boolean;
  targetDir?: string;
  copiedFiles?: string[];
  appVersion?: string;
  error?: string;
}

interface ElectronAPI {
  isElectron: boolean;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isMaximized: () => Promise<boolean>;
  getVersion?: () => Promise<string>;
  isPortable?: () => Promise<boolean>;
  getPluginSyncInfo?: () => Promise<PluginSyncInfo>;
  selectPluginFolder?: () => Promise<{ canceled: boolean; dir?: string; syncResult?: PluginSyncResult }>;
  setPluginFolder?: (dir: string) => Promise<PluginSyncInfo>;
  clearPluginFolder?: () => Promise<PluginSyncInfo>;
  syncPluginNow?: (dir?: string) => Promise<PluginSyncResult>;
  onPluginAutoSynced?: (callback: (payload: PluginSyncResult) => void) => () => void;
  checkForUpdates?: () => Promise<{ available: boolean; version?: string; error?: string }>;
  downloadUpdate?: () => Promise<boolean>;
  quitAndInstall?: () => Promise<void>;
  onUpdateStatus?: (callback: (payload: ElectronUpdaterStatus) => void) => () => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
