const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const { spawn } = require('child_process');

// Set app name (shows in menu bar on macOS)
app.setName('ChatGPT Prompt Runner');

const isDev = !app.isPackaged;

let mainWindow;
let activeRunner = null; // Track running process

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
      webSecurity: false,
      allowRunningInsecureContent: true,
    },
    show: false,
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    // Kill any running process
    if (activeRunner) {
      activeRunner.kill();
      activeRunner = null;
    }
  });

  mainWindow.webContents.on('console-message', (event, level, message) => {
    console.log(`[Renderer ${level}] ${message}`);
  });

  try {
    const indexPath = path.join(__dirname, '../dist/index.html');
    console.log('Loading app from:', indexPath);

    try {
      await fs.access(indexPath);
    } catch {
      throw new Error(`Built files not found at ${indexPath}. Please run "npm run build" first!`);
    }

    await mainWindow.loadFile(indexPath);
    console.log('App loaded successfully');

    if (isDev) {
      mainWindow.webContents.openDevTools();
    }

    mainWindow.show();

  } catch (error) {
    console.error('Failed to load app:', error);
    mainWindow.loadURL(`data:text/html,
      <html>
        <head>
          <style>
            body { font-family: -apple-system, sans-serif; padding: 40px; background: #1a1a1a; color: white; }
            h1 { color: #ff4444; }
            code { background: #333; padding: 2px 6px; border-radius: 3px; }
            button { padding: 10px 20px; margin-top: 20px; cursor: pointer; background: #3b82f6; color: white; border: none; border-radius: 5px; }
          </style>
        </head>
        <body>
          <h1>Failed to Load</h1>
          <p><strong>Error:</strong> ${error.message}</p>
          <p>Run <code>npm run build</code> first!</p>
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
    try {
      await fs.access(featuresPath);
    } catch {
      throw new Error(`features.json not found at ${featuresPath}`);
    }

    const content = await fs.readFile(featuresPath, 'utf-8');
    const features = JSON.parse(content);

    if (!Array.isArray(features)) {
      throw new Error('features.json must contain an array of features');
    }

    return { success: true, data: features };
  } catch (error) {
    console.error('Failed to load features:', error);
    return { success: false, error: error.message };
  }
});

// IPC handler for running features
ipcMain.handle('run-features', async (event, { projectPath, featureIds, conversationId }) => {
  return new Promise((resolve) => {
    if (activeRunner) {
      resolve({ success: false, error: 'A runner is already active. Please wait or stop it first.' });
      return;
    }

    // Build command
    const idsString = featureIds.join(',');
    let command = `npm run start -- --ids ${idsString}`;

    if (conversationId) {
      command += ` --conversation "${conversationId}"`;
    }

    console.log('Running command:', command);
    console.log('In directory:', projectPath);

    // Spawn the process
    const child = spawn('npm', ['run', 'start', '--', '--ids', idsString, ...(conversationId ? ['--conversation', conversationId] : [])], {
      cwd: projectPath,
      env: { ...process.env, FORCE_COLOR: '1' },
      shell: true,
    });

    activeRunner = child;
    let output = '';
    let errorOutput = '';

    // Send initial status
    mainWindow.webContents.send('runner-status', {
      status: 'started',
      command,
      projectPath
    });

    child.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      console.log('[Runner stdout]', text);

      // Send output to renderer
      mainWindow.webContents.send('runner-output', {
        type: 'stdout',
        data: text
      });
    });

    child.stderr.on('data', (data) => {
      const text = data.toString();
      errorOutput += text;
      console.error('[Runner stderr]', text);

      // Send error output to renderer
      mainWindow.webContents.send('runner-output', {
        type: 'stderr',
        data: text
      });
    });

    child.on('close', (code) => {
      activeRunner = null;
      console.log(`Runner exited with code ${code}`);

      mainWindow.webContents.send('runner-status', {
        status: 'completed',
        code,
        output,
        errorOutput
      });

      resolve({
        success: code === 0,
        code,
        output,
        errorOutput
      });
    });

    child.on('error', (error) => {
      activeRunner = null;
      console.error('Failed to start runner:', error);

      mainWindow.webContents.send('runner-status', {
        status: 'error',
        error: error.message
      });

      resolve({
        success: false,
        error: error.message
      });
    });
  });
});

// IPC handler for stopping the runner
ipcMain.handle('stop-runner', async () => {
  if (activeRunner) {
    activeRunner.kill('SIGTERM');

    // Force kill after 5 seconds if still running
    setTimeout(() => {
      if (activeRunner) {
        activeRunner.kill('SIGKILL');
        activeRunner = null;
      }
    }, 5000);

    return { success: true };
  }
  return { success: false, error: 'No runner is active' };
});

// IPC handler to check if runner is active
ipcMain.handle('is-runner-active', () => {
  return activeRunner !== null;
});

app.whenReady().then(() => {
  console.log('Electron app ready, creating window...');
  createWindow();
});

app.on('window-all-closed', () => {
  if (activeRunner) {
    activeRunner.kill();
    activeRunner = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
