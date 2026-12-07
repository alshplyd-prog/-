const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');

if (process.platform === 'win32') {
  app.setAppUserModelId('com.alkarrar.desktop');
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

let mainWindow = null;
let serverStarted = false;
let activePort = Number(process.env.PORT || 3000);

function getLogFilePath() {
  try {
    return path.join(app.getPath('userData'), 'alkarrar-desktop.log');
  } catch {
    return path.join(process.cwd(), 'alkarrar-desktop.log');
  }
}

function writeLog(msg) {
  try {
    const line = `[${new Date().toISOString()}] ${msg}\n`;
    fs.appendFileSync(getLogFilePath(), line, 'utf8');
  } catch {
    // ignore
  }
}

process.on('uncaughtException', (err) => {
  writeLog(`uncaughtException: ${err && err.stack ? err.stack : String(err)}`);
});

process.on('unhandledRejection', (reason) => {
  writeLog(`unhandledRejection: ${reason && reason.stack ? reason.stack : String(reason)}`);
});

function getFreePort(preferredPort = 3000) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => {
      const fallback = net.createServer();
      fallback.once('error', () => resolve(3456));
      fallback.listen(0, '127.0.0.1', () => {
        const addr = fallback.address();
        const freePort = typeof addr === 'object' && addr ? addr.port : 3456;
        fallback.close(() => resolve(freePort));
      });
    });
    tester.listen(preferredPort, '127.0.0.1', () => {
      tester.close(() => resolve(preferredPort));
    });
  });
}

function resolveDistDir() {
  const unpackedDir = __dirname.includes('app.asar')
    ? __dirname.replace('app.asar', 'app.asar.unpacked')
    : __dirname;

  let appPathDist = '';
  try {
    appPathDist = path.join(app.getAppPath(), 'dist');
  } catch {
    // ignore
  }

  const candidates = [
    path.join(__dirname, '../dist'),
    path.join(unpackedDir, '../dist'),
    appPathDist,
    path.join(process.resourcesPath || '', 'app', 'dist'),
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'dist'),
    path.join(process.cwd(), 'dist'),
  ];

  for (const dir of candidates) {
    try {
      if (dir && fs.existsSync(path.join(dir, 'index.html'))) {
        return dir;
      }
    } catch {
      // ignore
    }
  }
  return path.join(__dirname, '../dist');
}

function resolveIconPath() {
  const names = process.platform === 'win32' ? ['icon.ico', 'icon.png'] : ['icon.png', 'icon.ico'];
  const dirs = [
    __dirname,
    __dirname.replace('app.asar', 'app.asar.unpacked'),
    path.join(process.resourcesPath || '', 'app', 'electron'),
  ];
  for (const dir of dirs) {
    for (const name of names) {
      const p = path.join(dir, name);
      try {
        if (fs.existsSync(p)) return p;
      } catch {
        // ignore
      }
    }
  }
  return undefined;
}

function waitForServer(url, retries = 45, delayMs = 300) {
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
  if (serverStarted) return { ok: true, port: activePort };

  const port = await getFreePort(Number(process.env.PORT || 3000));
  activePort = port;
  const distDir = resolveDistDir();
  const serverCandidates = [
    path.join(__dirname, '../dist/server.cjs'),
    path.join(distDir, 'server.cjs'),
    path.join(process.cwd(), 'dist', 'server.cjs'),
  ];
  const serverEntry = serverCandidates.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  }) || path.join(__dirname, '../dist/server.cjs');

  let dataDir;
  try {
    dataDir = path.join(app.getPath('userData'), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
  } catch {
    dataDir = path.join(process.cwd(), 'data');
  }

  process.env.NODE_ENV = 'production';
  process.env.ELECTRON_EMBEDDED = '1';
  process.env.PORT = String(port);
  process.env.APP_DIST_DIR = distDir;
  process.env.APP_DATA_DIR = dataDir;

  writeLog(`Starting embedded server on port ${port}, distDir=${distDir}, serverEntry=${serverEntry}`);

  if (!fs.existsSync(serverEntry)) {
    const errMsg = `Missing server bundle at: ${serverEntry}`;
    writeLog(errMsg);
    return { ok: false, port, distDir, error: errMsg };
  }

  try {
    require(serverEntry);
    serverStarted = true;
    const ready = await waitForServer(`http://127.0.0.1:${port}/`, 45, 300);
    writeLog(`Embedded server ready=${ready} on port ${port}`);
    return { ok: ready, port, distDir, error: ready ? null : 'Server startup timeout' };
  } catch (err) {
    const errMsg = err && err.stack ? err.stack : String(err);
    writeLog(`Failed to start embedded server: ${errMsg}`);
    return { ok: false, port, distDir, error: errMsg };
  }
}

function buildErrorHtml(errorText) {
  const safeErr = String(errorText || 'Unknown startup error')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><title>خطأ في تشغيل النظام</title></head>
<body style="margin:0;font-family:system-ui;background:#0b2f2d;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;padding:24px;text-align:center">
  <div style="max-width:540px;background:#134e4a;border:2px solid #2dd4bf;border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.4)">
    <h2 style="margin:0 0 10px">تعذر تشغيل الخادم المحلي للبرنامج</h2>
    <p style="font-size:13px;color:#ccfbf1;margin:0 0 14px">يرجى إعادة تشغيل البرنامج. التفاصيل التقنية:</p>
    <pre style="text-align:left;direction:ltr;background:#072220;padding:12px;border-radius:10px;overflow:auto;max-height:220px;font-size:11px;color:#99f6e4">${safeErr}</pre>
  </div>
</body></html>`)}`;
}

async function createWindow() {
  const serverResult = await ensureServerRunning();
  const iconPath = resolveIconPath();

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    backgroundColor: '#0b2f2d',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.setMenu(null);

  // Enable Windows 11 Mica material when available (safely ignored on Windows 10)
  try {
    if (typeof mainWindow.setBackgroundMaterial === 'function') {
      mainWindow.setBackgroundMaterial('mica');
    }
  } catch {
    // Windows 10 fallback
  }

  const targetUrl = `http://127.0.0.1:${serverResult.port}`;

  if (serverResult.ok) {
    let retries = 0;
    mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
      writeLog(`did-fail-load (${errorCode}): ${errorDescription}`);
      if (retries < 5 && mainWindow && !mainWindow.isDestroyed()) {
        retries += 1;
        setTimeout(() => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.loadURL(targetUrl).catch(() => {});
          }
        }, 800);
      } else if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(buildErrorHtml(`${errorCode}: ${errorDescription}`));
      }
    });

    await mainWindow.loadURL(targetUrl).catch(async (err) => {
      writeLog(`Initial loadURL failed: ${err}`);
      await waitForServer(targetUrl, 15, 400);
      if (mainWindow && !mainWindow.isDestroyed()) {
        await mainWindow.loadURL(targetUrl).catch((e) => {
          mainWindow.loadURL(buildErrorHtml(e));
        });
      }
    });
  } else {
    await mainWindow.loadURL(buildErrorHtml(serverResult.error));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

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

if (gotSingleInstanceLock) {
  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
