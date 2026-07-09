# ChatGPT Prompt Runner - Pure Electron App

A **native macOS desktop app** for managing and running ChatGPT prompt features. Everything runs locally - no dev server, no HTTP requests, just native filesystem access!

## 🚀 Quick Start

```bash
cd /Users/aminebensaid/Documents/projects/chatgpt-prompt-runner-gui
./run-electron.sh
```

That's it! The script will:
1. Install dependencies (first time)
2. Build Next.js to static files (if needed)
3. Launch the Electron app

## 📁 Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Electron Main Process (Node.js)                      │
│  ├─ Native File System Access (read features.json)  │
│  ├─ Native Dialog (Finder folder picker)              │
│  └─ IPC Communication with Renderer                   │
└────────────────────────┬────────────────────────────────┘
                         │ IPC (inter-process communication)
┌────────────────────────▼────────────────────────────────┐
│  Electron Renderer Process                             │
│  ├─ React/Next.js App (static files)                  │
│  ├─ No HTTP server needed!                            │
│  └─ Calls Node.js APIs via window.electronAPI         │
└─────────────────────────────────────────────────────────┘
```

## 🎯 Key Features

### ✅ Pure Electron - No Dev Server
- **No `localhost:3000`** - Everything runs in Electron
- **No background processes** - Single app window
- **Faster startup** - Static files load instantly
- **Works offline** - No network needed

### ✅ Native File System Access
- Read `features.json` directly from disk
- No HTTP API routes needed
- No CORS issues
- Full access to your filesystem

### ✅ Native Finder Integration
- Click **Browse** → **Real macOS Finder opens**
- Select any folder
- Full path auto-fills
- No typing needed!

## 🛠️ Development

### First Time Setup
```bash
npm install
```

### Development Mode (with dev tools)
```bash
# Build once
npm run build

# Run Electron with DevTools
npm run electron
```

### Production Build (creates .app bundle)
```bash
npm run electron-build
```

This creates `release/ChatGPT Prompt Runner.dmg` you can distribute!

## 📂 Project Structure

```
chatgpt-prompt-runner-gui/
├── electron/
│   ├── main.js          # Main process - filesystem + dialogs
│   └── preload.js       # Bridge between main and renderer
├── dist/                # Built Next.js static files (auto-generated)
├── src/
│   ├── app/             # Next.js app (pages)
│   ├── components/      # React components
│   │   └── ProjectSelector.tsx  # Uses window.electronAPI
│   └── lib/
│       └── features.ts  # Calls Electron IPC instead of fetch()
└── package.json
```

## 🔧 How It Works

### Before (Dev Server Mode)
```
Browser → HTTP GET localhost:3000 → Next.js Dev Server
        → HTTP GET /api/features → API Route → fs.readFile
```

### After (Pure Electron Mode) ✅
```
Electron → IPC call load-features() → Main Process → fs.readFileSync
         ← Returns data directly ← No HTTP involved!
```

## 🎨 UI Features

- **Add Projects** via native Finder dialog
- **Quick Select** buttons for common projects
- **Drag & Drop** folder support
- **Track Feature Status** (pending/in-progress/completed/failed)
- **Filter & Search** features
- **Generate Run Commands** with selected features

## 📝 Workflow

1. **Add Project**
   - Click **+**
   - Click **Browse** (opens Finder)
   - Select project folder
   - Path auto-fills
   - Click **Add**

2. **Manage Features**
   - Browse features from loaded `features.json`
   - Click status icons to track progress
   - Filter by status/type
   - Search by keyword

3. **Run Features**
   - Select features with checkboxes
   - Enter optional ChatGPT conversation ID
   - Click **Copy Command**
   - Paste in terminal to run

## 🔒 Security

- **Context Isolation** enabled - renderer can't access Node.js directly
- **Preload Script** safely exposes only needed APIs
- **No Remote Modules** - all communication via IPC

## 🐛 Troubleshooting

### "Built files not found" error
Run `npm run build` first, then `npm run electron`

### "Cannot find electron" error
Run `npm install` to install dependencies

### White screen
Check the DevTools console (Cmd+Option+I) for errors

### Features not loading
Make sure `features.json` exists in the selected folder

## 📦 Building for Distribution

```bash
# Build the app
npm run electron-build

# Find the .dmg in:
ls release/
```

You can then:
- Double-click `.dmg` to install
- Move app to `/Applications`
- Share with others!

## 🎉 Advantages Over Browser Version

| Feature | Browser | Pure Electron |
|---------|---------|---------------|
| **Dev Server** | Required ❌ | Not needed ✅ |
| **HTTP Requests** | To localhost ❌ | None (IPC) ✅ |
| **File System** | Limited ❌ | Full access ✅ |
| **Folder Picker** | Web API (limited) ❌ | Native Finder ✅ |
| **Port Conflicts** | Possible ❌ | None ✅ |
| **Offline** | No ❌ | Yes ✅ |
| **Startup Speed** | Slow ❌ | Fast ✅ |
| **Distribution** | URL ❌ | .app file ✅ |

## 💡 Technical Notes

### IPC (Inter-Process Communication)

**Main Process** (Node.js):
```javascript
// electron/main.js
ipcMain.handle('load-features', async (event, folderPath) => {
  const content = await fs.readFile(
    path.join(folderPath, 'features.json'), 'utf-8'
  );
  return JSON.parse(content);
});
```

**Renderer Process** (React):
```javascript
// src/lib/features.ts
const features = await window.electronAPI.loadFeatures(folderPath);
```

### Static Export

Next.js is configured to export static HTML:
```javascript
// next.config.js
module.exports = {
  output: 'export',
  distDir: 'dist',
}
```

This creates `dist/index.html` + static assets that Electron loads directly.

## 📄 License

MIT
