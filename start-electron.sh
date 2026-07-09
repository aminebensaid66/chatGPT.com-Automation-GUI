#!/bin/bash

# ChatGPT Prompt Runner - Electron Desktop App Launcher

echo "🚀 Starting ChatGPT Prompt Runner Desktop App..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies"
        exit 1
    fi
fi

# Check if electron is installed
if [ ! -d "node_modules/electron" ]; then
    echo "${YELLOW}📦 Installing Electron...${NC}"
    npm install electron --save-dev
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install Electron"
        exit 1
    fi
fi

echo "${BLUE}🖥️  Starting Electron app...${NC}"
echo "${GREEN}✓ A loading screen will appear first${NC}"
echo "${GREEN}✓ Then the main window will open${NC}"
echo "${GREEN}✓ Native Finder integration is ready!${NC}"
echo ""

# Run the Electron dev command
npm run electron-dev
