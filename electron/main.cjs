const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const http = require('http');

let mainWindow = null;
let serverProcess = null;

const PORT = 3000;
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Helper to check if server is up
function waitForServer(url, timeout = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    function check() {
      http.get(url, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 500) {
          resolve(true);
        } else {
          retry();
        }
      }).on('error', () => {
        retry();
      });
    }

    function retry() {
      if (Date.now() - start > timeout) {
        reject(new Error('Server start timed out'));
      } else {
        setTimeout(check, 250);
      }
    }

    check();
  });
}

function startBackendServer() {
  // If running in development with external server, skip starting built server
  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    try {
      // Load bundled server
      const serverPath = path.join(__dirname, '..', 'dist', 'server.cjs');
      process.env.NODE_ENV = 'production';
      require(serverPath);
      resolve();
    } catch (err) {
      console.error('Failed to require bundled server.cjs, trying fallback:', err);
      resolve();
    }
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#06080F',
    title: 'Eorzea Loot Ledger - FFXIV Inventory & Utility Tracker',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
  });

  // Open links with default system browser instead of inside Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const loadUrl = `http://localhost:${PORT}`;

  try {
    await waitForServer(loadUrl, 15000);
    await mainWindow.loadURL(loadUrl);
  } catch (e) {
    console.error('Failed to connect to local server:', e);
    await mainWindow.loadURL(loadUrl).catch(() => {});
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await startBackendServer();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
