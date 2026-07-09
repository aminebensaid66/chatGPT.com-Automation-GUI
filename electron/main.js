const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;

// Set app name (shows in menu bar on macOS)
app.setName('ChatGPT Prompt Runner');

const isDev = !app.isPackaged;

let mainWindow;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    titleBarStyle: 'default',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      // Disable webSecurity to allow loading CSS from file:// protocol
      webSecurity: false,
      allowRunningInsecureContent: true,
    },
    show: false, // Don't show until ready
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Log any console messages from the renderer
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Renderer ${level}] ${message}`);
  });

  try {
    // Load the built Next.js static files
    const indexPath = path.join(__dirname, '../dist/index.html');
    console.log('Loading app from:', indexPath);

    // Check if file exists
    try {
      await fs.access(indexPath);
    } catch {
      throw new Error(`Built files not found at ${indexPath}. Please run "npm run build" first!`);
    }

    await mainWindow.loadFile(indexPath);
    console.log('App loaded successfully');

    // Open DevTools in development
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }

    // Show window once loaded
    mainWindow.show();

  } catch (error) {
    console.error('Failed to load app:', error);

    // Show error in window
    mainWindow.loadURL(`data:text/html,
      <html>
        <head>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 40px;
              background: #1a1a1a;
              color: white;
              line-height: 1.6;
            }
            h1 { color: #ff4444; }
            code {
              background: #333;
              padding: 2px 6px;
              border-radius: 3px;
              font-family: monospace;
            }
            button {
              padding: 10px 20px;
              margin-top: 20px;
              cursor: pointer;
              background: #3b82f6;
              color: white;
              border: none;
              border-radius: 5px;
              font-size: 14px;
            }
            button:hover { background: #2563eb; }
          </style>
        </head>
        <body>
          <h1>Failed to Load</h1>
          <p><strong>Error:</strong> ${error.message}</p>
          <p>You need to build the app first:</p>
          <ol>
            <li>Run <code>npm run build</code> to create the static files</li>
            <li>Then run <code>npm run electron</code> again</li>
          </ol>
          <button onclick="location.reload()">Retry</button>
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

// IPC handler for loading features from filesystem
ipcMain.handle('load-features', async (event, folderPath) => {
  try {
    const featuresPath = path.join(folderPath, 'features.json');

    // Check if file exists
    try {
      await fs.access(featuresPath);
    } catch {
      throw new Error(`features.json not found at ${featuresPath}`);
    }

    // Read and parse features.json
    const content = await fs.readFile(featuresPath, 'utf-8');
    const features = JSON.parse(content);

    // Validate it's an array
    if (!Array.isArray(features)) {
      throw new Error('features.json must contain an array of features');
    }

    return { success: true, data: features };
  } catch (error) {
    console.error('Failed to load features:', error);
    return { success: false, error: error.message };
  }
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
