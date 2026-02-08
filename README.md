# Crossplane Explorer Web - Desktop Edition

A desktop application for exploring and managing Crossplane resources in your Kubernetes clusters. This version runs as a standalone binary without requiring PostgreSQL or user authentication.

> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview), adapted for desktop use with simplified deployment and no authentication requirements.

![Crossplane Explorer](./public/images/readme-logo.png)

## 🚀 Features

- **Single Binary**: No database or complex setup required
- **Auto-detection**: Automatically detects kubeconfig files from `~/.kube/`
- **Current Context**: Uses your current kubeconfig context by default
- **Web Interface**: Access via browser at http://localhost:3001
- **No Authentication**: Runs in single-user desktop mode
- **Crossplane Resources**: View XRDs, Compositions, Claims, and Managed Resources
- **Real-time Updates**: WebSocket-based resource updates
- **Resource Visualization**: Interactive graphs and relationship views

## 📋 Prerequisites

- **Go**: 1.25.0 or higher
- **Node.js**: 20.19.0 or higher
- **npm**: 10.0.0 or higher
- **kubectl**: Configured with at least one context
- **Crossplane**: Installed in your Kubernetes cluster (optional, but required for full functionality)

## 🏃 Quick Start

### Option 1: Using the build script (Recommended)

```bash
chmod +x build.sh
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

## 📦 Building for Different Platforms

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

## 🎯 Usage

1. **Start the application**:
   ```bash
   ./crossplane-explorer-web app:serve
   ```

2. **Open your browser**:
   Navigate to http://localhost:3001

3. **View your Crossplane resources**:
   The application will automatically connect to your current Kubernetes context

## ⚙️ Configuration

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

### Log Level
Control logging verbosity:
```bash
LOG_LEVEL=debug ./crossplane-explorer-web app:serve
```

Available levels: `debug`, `info`, `warn`, `error`, `fatal`, `panic`

## 🎨 Desktop Mode Features

This desktop edition has the following differences from the server edition:

| Feature | Server Edition | Desktop Edition |
|---------|----------------|-----------------|
| Database | PostgreSQL required | ❌ Not needed |
| Authentication | User accounts & SSO | ✅ No auth - direct access |
| Multi-user | ✅ Yes | ❌ Single user |
| User Management | ✅ Admin panel | ❌ Not applicable |
| Deployment | Docker/K8s | ✅ Single binary |
| Kubeconfig | Manual upload | ✅ Auto-detected |

## 🔧 Troubleshooting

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

### Binary won't execute (macOS)
```bash
# If macOS blocks the binary, you may need to allow it
xattr -d com.apple.quarantine ./crossplane-explorer-web
```

## 🛠 Development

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
├── build.sh                # Build script
└── README.md               # This file
```

### Development Mode

For active development, you can run frontend and backend separately:

```bash
# Terminal 1: Start frontend dev server
npm run dev

# Terminal 2: Start backend (will use dev frontend on port 5173)
cd crossview-go-server
go run main.go app:serve
```

### Clean Build
```bash
make clean
make build
```

## 📊 What Can You Do?

- **Dashboard**: Overview of all Crossplane resources
- **XRDs (Composite Resource Definitions)**: View and explore your XRDs
- **Compositions**: Browse Compositions and their configurations
- **Claims**: Monitor Composite Resource Claims
- **Managed Resources**: View all managed infrastructure resources
- **Resource Details**: Detailed YAML views and events
- **Relationships**: Visualize resource relationships and dependencies
- **Search**: Global search across all resources
- **Real-time**: Live updates via WebSocket connections

## 🏗 Architecture Changes from Server Edition

This desktop edition includes the following modifications:

1. **Database Layer**: Replaced PostgreSQL with a no-op implementation
2. **Authentication**: Removed all auth, SSO, and session management code
3. **Routes**: All API routes are now publicly accessible (no middleware)
4. **Auto-initialization**: Kubernetes service auto-detects and connects to current context on startup
5. **Single Binary**: Frontend is embedded and served by the Go backend
6. **Simplified Deployment**: No Docker, Kubernetes, or Helm charts needed

## 📝 License

Apache-2.0

## 🤝 Contributing

This is a desktop edition of Crossplane Explorer. For the full server edition with multi-user support, please see the main repository.

## 📚 Documentation

For more information about Crossplane, visit:
- [Crossplane Documentation](https://docs.crossplane.io/)
- [Crossplane GitHub](https://github.com/crossplane/crossplane)

---

**Note**: This is the desktop edition optimized for local development and testing. For production deployments with multi-user support, authentication, and database persistence, please use the server edition.

## 🌟 Screenshot

![Dashboard](./public/images/dashboard.png)

*Dashboard showing Crossplane resource overview*
