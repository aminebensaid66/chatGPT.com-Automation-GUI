const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const net = require('net');

// Set app name (shows in menu bar on macOS)
app.setName('ChatGPT Prompt Runner');

const isDev = !app.isPackaged;

let mainWindow;

// Wait for Next.js dev server to be ready
function waitForDevServer(port, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const checkPort = () => {
      const socket = new net.Socket();

      socket.setTimeout(1000);

      socket.on('connect', () => {
        socket.destroy();
        resolve(true);
      });

      socket.on('error', () => {
        socket.destroy();
        if (Date.now() - startTime > timeout) {
          reject(new Error('Timeout waiting for dev server'));
        } else {
          setTimeout(checkPort, 500);
        }
      });

      socket.on('timeout', () => {
        socket.destroy();
        if (Date.now() - startTime > timeout) {
          reject(new Error('Timeout waiting for dev server'));
        } else {
          setTimeout(checkPort, 500);
        }
      });

      socket.connect(port, 'localhost');
    };

    checkPort();
  });
}

async function createWindow() {
  // Show loading window first
  const loadingWindow = new BrowserWindow({
    width: 400,
    height: 200,
    frame: false,
    alwaysOnTop: true,
    transparent: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  loadingWindow.loadURL(`data:text/html,
    <html>
      <body style="font-family: -apple-system, sans-serif; padding: 40px; background: #1a1a1a; color: white; text-align: center; margin: 0; display: flex; flex-direction: column; justify-content: center; height: 100vh; box-sizing: border-box;">
        <h2 style="margin: 0 0 10px 0; font-size: 18px;">ChatGPT Prompt Runner</h2>
        <p style="margin: 0; color: #888; font-size: 14px;">Loading...</p>
        <div style="margin-top: 20px; width: 40px; height: 40px; border: 3px solid #333; border-top-color: #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin-left: auto; margin-right: auto;"></div>
        <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
      </body>
    </html>
  `);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false, // Allow loading local files in dev
    },
    show: false, // Don't show until ready
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Log any console messages from the renderer
  mainWindow.webContents.on('console-message', (event, level, message) => {
    console.log(`[Renderer ${level}] ${message}`);
  });

  // Log failed loads
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  try {
    if (isDev) {
      console.log('Development mode - waiting for Next.js dev server...');

      // Try ports 3000-3010
      let serverPort = null;
      for (let port = 3000; port <= 3010; port++) {
        try {
          await waitForDevServer(port, 5000);
          serverPort = port;
          console.log(`Found Next.js dev server on port ${port}`);
          break;
        } catch {
          // Continue to next port
        }
      }

      if (!serverPort) {
        throw new Error('Could not find Next.js dev server on ports 3000-3010. Make sure "npm run dev" is running!');
      }

      const url = `http://localhost:${serverPort}`;
      console.log('Loading URL:', url);

      await mainWindow.loadURL(url);

      // Open DevTools in development
      mainWindow.webContents.openDevTools();
    } else {
      // Production mode
      const indexPath = path.join(__dirname, '../out/index.html');
      console.log('Production mode - loading:', indexPath);
      await mainWindow.loadFile(indexPath);
    }

    // Close loading window and show main window
    loadingWindow.close();
    mainWindow.show();

  } catch (error) {
    console.error('Failed to load app:', error);

    // Close loading window
    loadingWindow.close();

    // Show error in window
    mainWindow.loadURL(`data:text/html,
      <html>
        <body style="font-family: sans-serif; padding: 40px; background: #1a1a1a; color: white;">
          <h1 style="color: #ff4444;">Failed to Load</h1>
          <p>${error.message}</p>
          <p>Make sure to run <code>npm run dev</code> in another terminal first!</p>
          <button onclick="location.reload()" style="padding: 10px 20px; margin-top: 20px; cursor: pointer;">Retry</button>
        </body>
      </html>
    `);

    mainWindow.show();
  }
}

// IPC handler for opening folder picker
ipcMain.handle('pick-folder', async () => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Project Folder',
    message: 'Choose the folder containing your features.json file',
    buttonLabel: 'Select Folder',
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

app.whenReady().then(() => {
  console.log('Electron app ready, creating window...');
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle certificate errors in development
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  if (isDev) {
    event.preventDefault();
    callback(true);
  } else {
    callback(false);
  }
});
