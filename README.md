# ChatGPT Prompt Runner GUI

A visual dashboard for managing and running ChatGPT prompt features across multiple projects.

## Features

- 📂 **Multi-Project Support**: Manage features from different codebases
- 🔍 **Search & Filter**: Quickly find features by status, type, or keyword
- ✅ **Status Tracking**: Mark features as pending, in-progress, completed, or failed
- 📊 **Statistics Dashboard**: Track progress at a glance
- 🎯 **Batch Selection**: Select multiple features and generate run commands
- 💾 **LocalStorage Persistence**: Projects and feature states are saved locally

## Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### 1. Add a Project

Click the `+` button in the Projects sidebar and enter:
- **Project name**: Display name for the project
- **Features path**: Absolute path to your `features.json` file

Example paths:
```
/Users/aminebensaid/Documents/projects/chatgpt-prompt-runner/features.json
/Users/aminebensaid/Documents/projects/my-project/features.json
```

### 2. Browse Features

- Use the search bar to filter by title, description, or ID
- Filter by status (pending, in-progress, completed, failed)
- Filter by type (frontend, backend, both)
- Expand any feature to see acceptance criteria

### 3. Track Progress

Click the status icons on any feature card:
- ⏳ Pending (default)
- ▶️ In Progress
- ✅ Completed
- ❌ Failed

Progress is automatically saved to LocalStorage.

### 4. Select & Run Features

1. Check the boxes next to features you want to run
2. Enter an optional ChatGPT conversation ID to continue an existing chat
3. Click **Copy Command** to copy the CLI command
4. Click **Copy JSON** to export the selection as JSON
5. Paste the command in your terminal to run

### 5. Command Generation

The GUI generates commands like:

```bash
# With conversation ID
cd "/path/to/project" && npm run start -- --conversation "abc-123" --ids triup-001,triup-002

# Without conversation ID (new chat)
npm run start -- --ids triup-001,triup-002
```

## Project Structure

```
chatgpt-prompt-runner-gui/
├── src/
│   ├── app/
│   │   ├── api/features/     # API route for loading features
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx          # Main dashboard
│   ├── components/
│   │   ├── FeatureCard.tsx   # Individual feature display
│   │   ├── FilterBar.tsx     # Search and filter controls
│   │   ├── ProjectSelector.tsx
│   │   ├── RunPanel.tsx      # Bottom action panel
│   │   └── Stats.tsx         # Statistics overview
│   ├── lib/
│   │   ├── features.ts       # Feature loading & filtering logic
│   │   └── projects.ts       # Project management
│   └── types/
│       └── index.ts          # TypeScript types
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Future Enhancements

- [ ] Direct runner integration (spawn subprocess instead of copy command)
- [ ] Import/export project configurations
- [ ] Drag-and-drop feature reordering
- [ ] Feature dependencies and auto-sorting
- [ ] Dark/light theme toggle
- [ ] Keyboard shortcuts
- [ ] Bulk status updates

## Notes

- Projects and feature states are stored in your browser's LocalStorage
- The API route for loading features runs server-side for security
- You may need to adjust CORS or file permissions for local file access
