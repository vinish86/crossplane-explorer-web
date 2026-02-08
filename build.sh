#!/bin/bash

set -e

echo "============================================"
echo "Crossplane Explorer Web - Desktop Build"
echo "============================================"
echo ""
echo "Inspired by crossview"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 20.19.0 or higher"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo -e "${RED}Error: Go is not installed${NC}"
    echo "Please install Go 1.25.0 or higher"
    exit 1
fi

echo -e "${GREEN}✓ Prerequisites check passed${NC}"
echo ""

# Build frontend
echo "Building frontend..."
npm install
npm run build

if [ ! -d "dist" ]; then
    echo -e "${RED}Error: Frontend build failed - dist directory not found${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Frontend build complete${NC}"
echo ""

# Build backend
echo "Building backend..."
cd crossview-go-server

# Get the OS and architecture
OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)

# Map architecture names
if [ "$ARCH" = "x86_64" ]; then
    ARCH="amd64"
elif [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
    ARCH="arm64"
fi

BINARY_NAME="../crossplane-explorer-web"

# Set extension for Windows
if [ "$OS" = "mingw"* ] || [ "$OS" = "msys"* ] || [ "$OS" = "cygwin"* ]; then
    BINARY_NAME="${BINARY_NAME}.exe"
fi

echo "Building for ${OS}/${ARCH}..."
go build -o "$BINARY_NAME" -ldflags="-s -w" main.go

cd ..

if [ ! -f "crossplane-explorer-web" ] && [ ! -f "crossplane-explorer-web.exe" ]; then
    echo -e "${RED}Error: Backend build failed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Backend build complete${NC}"
echo ""

echo "============================================"
echo -e "${GREEN}Build successful!${NC}"
echo "============================================"
echo ""
echo "Binary location: ./crossplane-explorer-web"
echo ""
echo "To run the application:"
echo "  ./crossplane-explorer-web app:serve"
echo ""
echo "The application will:"
echo "  - Auto-detect kubeconfig from ~/.kube/config"
echo "  - Use the current context from your kubeconfig"
echo "  - Start on http://localhost:3001"
echo "  - Run in single-user mode (no authentication)"
echo ""
