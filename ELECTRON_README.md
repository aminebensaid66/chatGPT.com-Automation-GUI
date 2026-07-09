# Electron Desktop App Setup

The GUI now supports running as a native macOS desktop app with **native Finder integration**!

## Quick Setup

### 1. Install Electron Dependencies

```bash
cd /Users/aminebensaid/Documents/projects/chatgpt-prompt-runner-gui
npm install
```

### 2. Run in Electron Mode

```bash
# This starts both Next.js and Electron
npm run electron-dev
```

That's it! A native macOS window will open with the app.

---

## What's Different in Electron Mode?

### ✅ Native Finder Integration

When you click **"Browse"** in the "Add Project" form:
- Opens the **native macOS Finder** dialog
- Select any folder
- The **full path auto-fills** automatically (no typing needed!)

### ✅ Better Performance

- No browser tabs needed
- Native window controls
- Faster file system access

### ✅ Still Works in Browser

The app also works in a regular browser:
```bash
npm run dev
```

But you'll need to type paths manually or use the Quick Select buttons.

---

## Building the Desktop App

To create a standalone `.app` file:

```bash
# Build the Next.js app
npm run build

# Build the Electron app
npm run electron-build
```

The `.app` will be in `dist/` folder.

---

## Troubleshooting

### "Cannot find electron"

Make sure you ran:
```bash
npm install
```

### "Port already in use"

Electron tries port 3000 first. If busy, Next.js will use 3001, 3002, etc.
The Electron app will automatically detect the correct port.

### "Security policy error"

In development, the app allows connections to localhost. This is normal.

---

## File Structure

```
chatgpt-prompt-runner-gui/
├── electron/
│   ├── main.js          # Electron main process
│   └── preload.js       # Bridge between web and Electron
├── src-tauri/           # Alternative Tauri setup (optional)
├── src/
│   ├── app/
│   ├── components/
│   │   └── ProjectSelector.tsx   # Now supports Electron API
│   └── types/
│       └── electron.d.ts         # TypeScript types
└── package.json
```

---

## How It Works

1. **Electron Main Process** (`electron/main.js`)
   - Creates the native window
   - Handles native dialogs (Finder)
   - Serves the Next.js app

2. **Preload Script** (`electron/preload.js`)
   - Safe bridge between web code and native APIs
   - Exposes `window.electronAPI.pickFolder()`

3. **React Component** (`ProjectSelector.tsx`)
   - Detects if running in Electron
   - Uses native picker when available
   - Falls back to manual entry in browser

---

## Running Both Versions

| Command | Mode | Browse Button |
|---------|------|---------------|
| `npm run dev` | Browser | Opens browser picker (limited) |
| `npm run electron-dev` | Desktop | Opens native Finder ✅ |

---

## Recommended Workflow

1. **Use Electron mode** (`npm run electron-dev`) for daily use
2. **Add projects** by clicking Browse → select folder in Finder
3. **Select features** and click Run
4. **Copy the command** and paste in terminal

The full path is automatically detected - no typing needed!
