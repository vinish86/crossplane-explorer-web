.PHONY: build build-frontend build-backend clean run install help

# Default target
.DEFAULT_GOAL := help

# Build everything
build: build-frontend build-backend ## Build both frontend and backend

# Build frontend
build-frontend: ## Build the React frontend
	@echo "Building frontend..."
	npm install
	npm run build

# Build backend binary
build-backend: build-frontend ## Build the Go backend binary
	@echo "Building backend..."
	cd crossview-go-server && go build -o ../crossplane-explorer-web -ldflags="-s -w" main.go
	@echo "Binary created: ./crossplane-explorer-web"

# Build for specific platforms
build-linux: build-frontend ## Build for Linux
	@echo "Building for Linux..."
	cd crossview-go-server && GOOS=linux GOARCH=amd64 go build -o ../crossplane-explorer-web-linux-amd64 -ldflags="-s -w" main.go
	@echo "Binary created: ./crossplane-explorer-web-linux-amd64"

build-macos: build-frontend ## Build for macOS
	@echo "Building for macOS (Intel)..."
	cd crossview-go-server && GOOS=darwin GOARCH=amd64 go build -o ../crossplane-explorer-web-darwin-amd64 -ldflags="-s -w" main.go
	@echo "Building for macOS (Apple Silicon)..."
	cd crossview-go-server && GOOS=darwin GOARCH=arm64 go build -o ../crossplane-explorer-web-darwin-arm64 -ldflags="-s -w" main.go
	@echo "Binaries created: ./crossplane-explorer-web-darwin-amd64 and ./crossplane-explorer-web-darwin-arm64"

build-windows: build-frontend ## Build for Windows
	@echo "Building for Windows..."
	cd crossview-go-server && GOOS=windows GOARCH=amd64 go build -o ../crossplane-explorer-web-windows-amd64.exe -ldflags="-s -w" main.go
	@echo "Binary created: ./crossplane-explorer-web-windows-amd64.exe"

build-all: build-linux build-macos build-windows ## Build for all platforms

# Install dependencies
install: ## Install dependencies for frontend and backend
	@echo "Installing frontend dependencies..."
	npm install
	@echo "Installing backend dependencies..."
	cd crossview-go-server && go mod download

# Clean build artifacts
clean: ## Clean build artifacts
	@echo "Cleaning build artifacts..."
	rm -rf dist/
	rm -f crossplane-explorer-web
	rm -f crossplane-explorer-web-*
	@echo "Clean complete"

# Run the application
run: build ## Build and run the application
	@echo "Starting crossplane-explorer-web on port 3001..."
	./crossplane-explorer-web app:serve

# Help
help: ## Show this help message
	@echo "Crossplane Explorer Web - Desktop Build"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-20s %s\n", $$1, $$2}'
