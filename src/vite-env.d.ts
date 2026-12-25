/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_VERSION: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface ElectronUpdaterStatus {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'up-to-date'
    | 'not-available'
    | 'progress'
    | 'downloading'
    | 'downloaded'
    | 'error';
  version?: string;
  progress?: number;
  percent?: number;
  transferred?: number;
  total?: number;
  bytesPerSecond?: number;
  releaseName?: string;
  releaseNotes?: string;
  releaseDate?: string;
  message?: string;
  reason?: string;
  timestamp?: number;
}

interface ElectronUpdaterCheckResult {
  available: boolean;
  version?: string;
  releaseName?: string;
  releaseNotes?: string;
  releaseDate?: string;
  reason?: string;
  error?: string;
}

interface ElectronUpdaterActionResult {
  started?: boolean;
  ok?: boolean;
  error?: string;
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

interface InstallerInitInfo {
  appVersion: string;
  sourceDir: string;
  currentUserDir: string;
  allUsersDir: string;
  isWindows: boolean;
  isPackaged: boolean;
}

interface InstallerProgressPayload {
  percent: number;
  stage: string;
  detail?: string;
}

interface InstallerRunOptions {
  scope: 'current_user' | 'all_users';
  installDir?: string;
  createDesktopShortcut: boolean;
  launchOnStartup: boolean;
}

interface InstallerRunResult {
  success: boolean;
  canceled?: boolean;
  installDir?: string;
  exePath?: string;
  error?: string;
}

interface UninstallerInitInfo {
  appVersion: string;
  installDir: string;
  scope: 'current_user' | 'all_users';
  appDataDir: string;
  isWindows: boolean;
}

interface UninstallerRunOptions {
  installDir?: string;
  scope?: 'current_user' | 'all_users';
  removeAppData: boolean;
}

interface UninstallerRunResult {
  success: boolean;
  canceled?: boolean;
  installDir?: string;
  removedAppData?: boolean;
  elevatedCleanupScheduled?: boolean;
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
  getUpdaterState?: () => Promise<ElectronUpdaterStatus>;
  checkForUpdates?: () => Promise<ElectronUpdaterCheckResult>;
  downloadUpdate?: () => Promise<boolean | ElectronUpdaterActionResult>;
  quitAndInstall?: () => Promise<void | ElectronUpdaterActionResult>;
  onUpdateStatus?: (callback: (payload: ElectronUpdaterStatus) => void) => () => void;
  getInstallerInfo?: () => Promise<InstallerInitInfo>;
  selectInstallDir?: (defaultPath?: string) => Promise<{ canceled: boolean; dir?: string; isProtected?: boolean }>;
  runInstaller?: (options: InstallerRunOptions) => Promise<InstallerRunResult>;
  launchInstalledApp?: (exePath: string) => Promise<boolean>;
  onInstallerProgress?: (callback: (payload: InstallerProgressPayload) => void) => () => void;
  getUninstallerInfo?: () => Promise<UninstallerInitInfo>;
  runUninstaller?: (options: UninstallerRunOptions) => Promise<UninstallerRunResult>;
  finalizeUninstall?: () => Promise<void>;
  onUninstallerProgress?: (callback: (payload: InstallerProgressPayload) => void) => () => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
