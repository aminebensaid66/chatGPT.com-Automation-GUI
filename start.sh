#!/bin/bash

# ChatGPT Prompt Runner GUI Startup Script

echo "🚀 Starting ChatGPT Prompt Runner GUI..."
echo ""

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Start the dev server
echo "🌐 Opening http://localhost:3000"
echo ""
echo "Features:"
echo "  - Add your projects via the sidebar"
echo "  - Point to your features.json files"
echo "  - Select features and copy commands to run"
echo ""

npm run dev
