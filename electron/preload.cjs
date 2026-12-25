const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  getVersion: () => ipcRenderer.invoke('app-get-version'),
  isPortable: () => ipcRenderer.invoke('app-is-portable'),
  getPluginSyncInfo: () => ipcRenderer.invoke('plugin-get-sync-info'),
  selectPluginFolder: () => ipcRenderer.invoke('plugin-select-folder'),
  setPluginFolder: (dir) => ipcRenderer.invoke('plugin-set-folder', dir),
  clearPluginFolder: () => ipcRenderer.invoke('plugin-clear-folder'),
  syncPluginNow: (dir) => ipcRenderer.invoke('plugin-sync-now', dir),
  onPluginAutoSynced: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('plugin-auto-synced', handler);
    return () => ipcRenderer.removeListener('plugin-auto-synced', handler);
  },
  getUpdaterState: () => ipcRenderer.invoke('updater-get-state'),
  checkForUpdates: () => ipcRenderer.invoke('updater-check'),
  downloadUpdate: () => ipcRenderer.invoke('updater-download'),
  quitAndInstall: () => ipcRenderer.invoke('updater-install'),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('updater-status', handler);
    return () => ipcRenderer.removeListener('updater-status', handler);
  },
  getInstallerInfo: () => ipcRenderer.invoke('installer-get-info'),
  selectInstallDir: (defaultPath) => ipcRenderer.invoke('installer-select-dir', defaultPath),
  runInstaller: (options) => ipcRenderer.invoke('installer-run', options),
  launchInstalledApp: (exePath) => ipcRenderer.invoke('installer-launch-app', exePath),
  onInstallerProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('installer-progress', handler);
    return () => ipcRenderer.removeListener('installer-progress', handler);
  },
  getUninstallerInfo: () => ipcRenderer.invoke('uninstaller-get-info'),
  runUninstaller: (options) => ipcRenderer.invoke('uninstaller-run', options),
  finalizeUninstall: () => ipcRenderer.invoke('uninstaller-finalize'),
  onUninstallerProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('uninstaller-progress', handler);
    return () => ipcRenderer.removeListener('uninstaller-progress', handler);
  },
  isElectron: true,
});
