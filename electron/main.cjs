const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const http = require('http');

let mainWindow = null;
let serverStarted = false;

const SERVER_PORT = Number(process.env.PORT || 3000);
const APP_URL = `http://127.0.0.1:${SERVER_PORT}`;

function waitForServer(url, retries = 30, delayMs = 350) {
  return new Promise((resolve) => {
    let attempts = 0;
    const probe = () => {
      attempts += 1;
      const req = http.get(url, (res) => {
        res.resume();
        resolve(true);
      });
      req.on('error', () => {
        if (attempts >= retries) {
          resolve(false);
        } else {
          setTimeout(probe, delayMs);
        }
      });
      req.setTimeout(1000, () => {
        req.destroy();
      });
    };
    probe();
  });
}

async function ensureServerRunning() {
  if (serverStarted) return;
  const alreadyUp = await waitForServer(APP_URL, 2, 150);
  if (alreadyUp) {
    serverStarted = true;
    return;
  }

  try {
    process.env.NODE_ENV = 'production';
    process.env.PORT = String(SERVER_PORT);
    require(path.join(__dirname, '../dist/server.cjs'));
    serverStarted = true;
    await waitForServer(APP_URL, 30, 300);
  } catch (err) {
    console.error('Failed to start bundled server:', err);
  }
}

async function createWindow() {
  await ensureServerRunning();

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0b2f2d',
    icon: path.join(__dirname, '../public/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Enable Windows 11 Mica material when available (safely ignored on Windows 10)
  try {
    if (typeof mainWindow.setBackgroundMaterial === 'function') {
      mainWindow.setBackgroundMaterial('mica');
    }
  } catch {
    // Windows 10 fallback
  }

  mainWindow.setMenuBarVisibility(false);
  await mainWindow.loadURL(APP_URL);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

app.whenReady().then(() => {
  createWindow();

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
