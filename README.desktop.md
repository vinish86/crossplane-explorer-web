# Crossplane Explorer Web - Desktop Edition

A desktop application for exploring and managing Crossplane resources in your Kubernetes clusters. This version runs as a standalone binary without requiring PostgreSQL or user authentication.

> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview), adapted for desktop use with simplified deployment and no authentication requirements.

## Features

- 🚀 **Single Binary**: No database or complex setup required
- 🔍 **Auto-detection**: Automatically detects kubeconfig files from `~/.kube/`
- 🎯 **Current Context**: Uses your current kubeconfig context by default
- 🌐 **Web Interface**: Access via browser at http://localhost:3001
- 🔓 **No Authentication**: Runs in single-user desktop mode

## Prerequisites

- **Go**: 1.25.0 or higher
- **Node.js**: 20.19.0 or higher
- **npm**: 10.0.0 or higher
- **kubectl**: Configured with at least one context

## Quick Start

### Option 1: Using the build script (Recommended)

```bash
./build.sh
./crossplane-explorer-web app:serve
```

### Option 2: Using Make

```bash
make build
make run
```

### Option 3: Manual build

```bash
# Build frontend
npm install
npm run build

# Build backend
cd crossview-go-server
go build -o ../crossplane-explorer-web main.go
cd ..

# Run
./crossplane-explorer-web app:serve
```

## Building for Different Platforms

### Linux
```bash
make build-linux
```
This creates: `crossplane-explorer-web-linux-amd64`

### macOS
```bash
make build-macos
```
This creates: 
- `crossplane-explorer-web-darwin-amd64` (Intel)
- `crossplane-explorer-web-darwin-arm64` (Apple Silicon)

### Windows
```bash
make build-windows
```
This creates: `crossplane-explorer-web-windows-amd64.exe`

### All Platforms
```bash
make build-all
```

## Usage

1. **Start the application**:
   ```bash
   ./crossplane-explorer-web app:serve
   ```

2. **Open your browser**:
   Navigate to http://localhost:3001

3. **View your Crossplane resources**:
   The application will automatically connect to your current Kubernetes context

## Configuration

### Port Configuration
By default, the application runs on port 3001. You can change this by setting the `PORT` environment variable:

```bash
PORT=8080 ./crossplane-explorer-web app:serve
```

### Kubeconfig Location
The application automatically detects kubeconfig from:
1. `$KUBECONFIG` environment variable
2. `~/.kube/config` (default)

You can also:
- Switch contexts through the web interface
- Add new kubeconfig files via the UI

## Desktop Mode Features

This desktop edition has the following differences from the server edition:

- ✅ No PostgreSQL database required
- ✅ No user authentication/registration
- ✅ No SSO configuration needed
- ✅ Auto-detection of kubeconfig files
- ✅ Direct access to all features
- ✅ Single-user mode optimized for local development

## Troubleshooting

### No kubeconfig found
```bash
# Make sure you have a valid kubeconfig
kubectl config view

# Or set KUBECONFIG explicitly
export KUBECONFIG=/path/to/your/kubeconfig
./crossplane-explorer-web app:serve
```

### Context connection failed
```bash
# Check your current context
kubectl config current-context

# Test the connection
kubectl get nodes

# Switch context if needed
kubectl config use-context <context-name>
```

### Port already in use
```bash
# Use a different port
PORT=8080 ./crossplane-explorer-web app:serve
```

## Development

### Project Structure
```
.
├── crossview-go-server/     # Go backend
│   ├── api/                 # API controllers and routes
│   ├── services/            # Kubernetes service layer
│   ├── lib/                 # Core libraries
│   └── main.go             # Entry point
├── src/                     # React frontend
├── dist/                    # Built frontend (generated)
├── Makefile                 # Build automation
└── build.sh                # Build script
```

### Clean Build
```bash
make clean
make build
```

## Architecture Changes from Server Edition

This desktop edition includes the following modifications:

1. **Database Layer**: Replaced PostgreSQL with a no-op implementation
2. **Authentication**: Removed all auth, SSO, and session management
3. **Routes**: All API routes are now publicly accessible
4. **Auto-initialization**: Kubernetes service auto-detects and connects to current context
5. **Single Binary**: Frontend is embedded and served by the Go backend

## License

Apache-2.0

## Support

For issues and questions, please refer to the main Crossplane Explorer Web documentation or create an issue in the repository.

---

**Note**: This is the desktop edition optimized for local development and testing. For production deployments with multi-user support, authentication, and database persistence, please use the server edition.
