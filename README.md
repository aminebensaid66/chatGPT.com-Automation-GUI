# ChatGPT Prompt Runner GUI

A local macOS desktop interface for organizing projects and reusable feature prompts. The application combines a statically exported Next.js interface with Electron's native filesystem and dialog APIs, so it runs without a local web server.

## Features

- Add and switch between local projects
- Select project folders through the native macOS dialog
- Read project feature definitions from local files
- Search and filter pending, active, completed, or failed work
- Select individual features or batches
- Generate commands for the companion prompt runner
- Run entirely through Electron IPC without an HTTP API

## Architecture

```mermaid
flowchart LR
    UI[Next.js / React renderer] <-->|isolated IPC| PRELOAD[Electron preload bridge]
    PRELOAD --> MAIN[Electron main process]
    MAIN --> FS[Local project files]
    MAIN --> DIALOG[Native folder dialog]
```

The renderer does not receive unrestricted Node.js access. The preload bridge exposes only the operations required by the interface.

## Requirements

- macOS
- Node.js 20+
- npm

## Development

```bash
git clone https://github.com/aminebensaid66/chatGPT.com-Automation-GUI.git
cd chatGPT.com-Automation-GUI
npm install
npm run build-and-run
```

Run the Next.js interface independently during UI development:

```bash
npm run dev
```

Run Electron after producing the static build:

```bash
npm run build
npm run electron
```

## Package the application

```bash
npm run electron-build
```

The packaged `.dmg` is written under `release/` for both Intel and Apple Silicon targets configured in `package.json`.

## Repository structure

```text
├── electron/       # Main process and preload bridge
├── src/            # Next.js application and components
├── src-tauri/      # Retained Tauri exploration
├── package.json
└── run-electron.sh
```

## Security

- Keep Electron context isolation enabled.
- Do not expose arbitrary filesystem or shell operations to the renderer.
- Review selected project files before generating or executing commands.
- This project is not affiliated with or endorsed by OpenAI.

## Related project

The companion [ChatGPT Prompt Runner](https://github.com/aminebensaid66/chatGPT.com-Automation) handles the browser-based, human-in-the-loop prompt workflow.

## Status

Experimental local developer tool. No telemetry or hosted backend is required.
