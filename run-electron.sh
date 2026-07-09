#!/bin/bash

# ChatGPT Prompt Runner - Pure Electron App Launcher
# This script builds Next.js and runs Electron with static files

echo "🚀 ChatGPT Prompt Runner - Pure Electron App"
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo "${RED}❌ Failed to install dependencies${NC}"
        exit 1
    fi
fi

# Check if dist folder exists (built files)
if [ ! -d "dist" ] || [ ! -f "dist/index.html" ]; then
    echo "${YELLOW}🏗️  Building Next.js app...${NC}"
    npm run build
    if [ $? -ne 0 ]; then
        echo "${RED}❌ Build failed${NC}"
        exit 1
    fi
    echo "${GREEN}✅ Build complete!${NC}"
    echo ""
fi

echo "${BLUE}🖥️  Starting Electron app...${NC}"
echo "${GREEN}✓ No dev server needed${NC}"
echo "${GREEN}✓ Native filesystem access enabled${NC}"
echo "${GREEN}✓ Native Finder integration ready${NC}"
echo ""

# Run Electron
npm run electron
