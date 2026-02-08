# Crossplane Explorer Web - Desktop Edition

This document summarizes all the changes made to convert the Crossplane Explorer Web from a server edition to a desktop edition.

> **Note**: This desktop edition is inspired by [crossview](https://github.com/corpobit/crossview) and adapted for single-user desktop use.

## Overview

The desktop edition is a standalone binary that runs locally without requiring PostgreSQL, user authentication, or complex setup. It auto-detects kubeconfig files and connects to your current Kubernetes context.

## Major Changes

### 1. Database Layer Removed

**Files Modified:**
- `crossview-go-server/lib/db.go` - Replaced with no-op implementation
- `crossview-go-server/commands/serve.go` - Removed database initialization
- `crossview-go-server/go.mod` - Removed PostgreSQL dependencies

**Impact:**
- No PostgreSQL required
- No GORM dependencies
- No database migrations
- Lighter binary

### 2. Authentication & User Management Removed

**Files Disabled:**
- `crossview-go-server/api/controllers/auth/` → `auth.disabled/`
- `crossview-go-server/api/controllers/user/` → `user.disabled/`
- `crossview-go-server/api/controllers/sso/` → `sso.disabled/`
- `crossview-go-server/api/routes/auth.go` → `auth.go.disabled`
- `crossview-go-server/api/routes/user.go` → `user.go.disabled`
- `crossview-go-server/api/routes/sso.go` → `sso.go.disabled`
- `crossview-go-server/services/sso_service.go` → `sso_service.go.disabled`

**Files Modified:**
- `crossview-go-server/api/routes/routes.go` - Removed auth, user, and SSO routes
- `crossview-go-server/api/controllers/controllers.go` - Removed auth, user, and SSO controllers
- `crossview-go-server/api/middlewares/middlewares.go` - Removed session middleware
- `crossview-go-server/services/services.go` - Removed SSO service

**Impact:**
- No login/registration required
- No session management
- No SSO configuration
- Direct access to all features
- Single-user mode

### 3. Authentication Middleware Removed from Routes

**Files Modified:**
- `crossview-go-server/api/routes/kubernetes.go` - Removed `authMiddleware.Handler()` from all routes

**Routes Now Public:**
- All `/api/kubernetes/*` endpoints
- All `/api/contexts/*` endpoints
- All `/api/resources/*` endpoints

### 4. Kubernetes Service Auto-Detection

**Files Modified:**
- `crossview-go-server/services/kubernetes_service.go` - Added auto-detection in `NewKubernetesService()`

**New Behavior:**
- Automatically loads kubeconfig from `~/.kube/config` or `$KUBECONFIG`
- Auto-detects and uses current context on startup
- Logs initialization status
- Gracefully handles missing kubeconfig

### 5. Configuration Updates

**Files Modified:**
- `crossview-go-server/lib/env.go` - Changed default CORS to `*` (allow all)
- `crossview-go-server/api/controllers/config/config_controller.go` - Returns desktop mode message

**Impact:**
- More permissive CORS for local development
- Config endpoint indicates desktop mode

### 6. Build System

**Files Created:**
- `Makefile` - Build automation with multiple targets
- `build.sh` - Comprehensive build script with validation
- `README.md` - Updated documentation
- `README.desktop.md` - Desktop-specific documentation
- `QUICKSTART.md` - Quick start guide
- `CHANGES.md` - This file

**Build Targets:**
- `make build` - Build for current platform
- `make build-linux` - Build for Linux
- `make build-macos` - Build for macOS (Intel & ARM)
- `make build-windows` - Build for Windows
- `make build-all` - Build for all platforms
- `make clean` - Clean build artifacts

### 7. Dependencies Cleanup

**go.mod Changes:**
- Removed: `github.com/gin-contrib/sessions`
- Removed: `golang.org/x/crypto`
- Removed: `gorm.io/driver/postgres`
- Removed: `gorm.io/driver/sqlite`
- Removed: `gorm.io/gorm`

**Remaining Core Dependencies:**
- `github.com/gin-gonic/gin` - Web framework
- `github.com/spf13/cobra` - CLI framework
- `github.com/spf13/viper` - Configuration
- `go.uber.org/fx` - Dependency injection
- `go.uber.org/zap` - Logging
- `k8s.io/client-go` - Kubernetes client
- `k8s.io/apimachinery` - Kubernetes API

## File Structure Changes

```
Before:                          After:
api/controllers/
  ├── auth/                     → auth.disabled/
  ├── user/                     → user.disabled/
  ├── sso/                      → sso.disabled/
  ├── config/                     config/
  ├── kubernetes/                 kubernetes/
  └── controllers.go              controllers.go

api/routes/
  ├── auth.go                   → auth.go.disabled
  ├── user.go                   → user.go.disabled
  ├── sso.go                    → sso.go.disabled
  ├── config.go                   config.go
  ├── kubernetes.go               kubernetes.go
  ├── frontend.go                 frontend.go
  ├── health.go                   health.go
  └── routes.go                   routes.go

services/
  ├── sso_service.go            → sso_service.go.disabled
  ├── kubernetes_service.go       kubernetes_service.go (modified)
  └── services.go                 services.go (modified)
```

## API Endpoints

### Removed Endpoints
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/register`
- `GET /api/auth/check`
- `GET /api/sso/*`
- `POST /api/sso/*`
- `GET /api/users/*`
- `POST /api/users/*`

### Public Endpoints (No Auth Required)
- `GET /api/health`
- `GET /api/kubernetes/status`
- `GET /api/kubernetes/contexts`
- `GET /api/kubernetes/context`
- `POST /api/kubernetes/context`
- `POST /api/kubernetes/kubeconfig`
- `GET /api/contexts`
- `GET /api/contexts/current`
- `POST /api/contexts/current`
- `POST /api/contexts/add`
- `DELETE /api/contexts`
- `GET /api/resources`
- `GET /api/resource`
- `GET /api/events`
- `GET /api/managed`
- `GET /api/watch`
- `GET /api/config/database`

## Startup Behavior

### Before (Server Edition)
1. Connect to PostgreSQL
2. Run database migrations
3. Create user table
4. Setup session middleware
5. Wait for user login
6. Load kubeconfig via UI

### After (Desktop Edition)
1. Log "Desktop mode" message
2. Auto-detect kubeconfig from `~/.kube/`
3. Load current context from kubeconfig
4. Initialize Kubernetes client with current context
5. Start server on port 3001
6. Ready to use immediately

## Testing the Changes

### Build Test
```bash
./build.sh
# Should complete successfully
```

### Run Test
```bash
./crossplane-explorer-web app:serve
# Should start without errors
# Should auto-detect kubeconfig
# Should connect to current context
```

### Access Test
```bash
# Open browser to http://localhost:3001
# Should see dashboard without login
# Should see current context connected
```

## Binary Size

- Frontend build: ~16 KB (CSS) + ~1.6 MB (JS)
- Go binary: ~50 MB (includes embedded assets)
- Total: ~52 MB

## Compatibility

### Supported Platforms
- macOS (Intel & Apple Silicon)
- Linux (amd64)
- Windows (amd64)

### Requirements
- Go 1.25.0+ (for building)
- Node.js 20.19.0+ (for building)
- kubectl configured with at least one context (for running)
- Crossplane installed in cluster (optional)

## Migration from Server Edition

If you're migrating from the server edition:

1. **Data**: No migration needed (no database in desktop edition)
2. **Users**: Not applicable (single-user mode)
3. **Kubeconfig**: Already stored in `~/.kube/config`
4. **Configuration**: Port and log level via environment variables

## Future Considerations

### Possible Enhancements
- [ ] Optional local config file for settings
- [ ] Multi-kubeconfig file support
- [ ] Context bookmarking/favorites
- [ ] Resource bookmarks
- [ ] Export/import resource definitions
- [ ] Offline mode with cached data
- [ ] Desktop notifications for resource changes

### Not Planned (Server Edition Features)
- Multi-user support
- Database persistence
- SSO integration
- RBAC/Authorization
- User management
- Audit logging

## Rollback Instructions

If you need to revert to server edition:

```bash
# Restore disabled files
cd crossview-go-server/api/controllers
mv auth.disabled auth
mv user.disabled user
mv sso.disabled sso

cd ../routes
mv auth.go.disabled auth.go
mv user.go.disabled user.go
mv sso.go.disabled sso.go

cd ../../services
mv sso_service.go.disabled sso_service.go
mv sso_service_test.go.disabled sso_service_test.go

# Restore original files from git
git checkout lib/db.go
git checkout commands/serve.go
git checkout lib/env.go
git checkout api/routes/routes.go
git checkout api/routes/kubernetes.go
git checkout api/controllers/controllers.go
git checkout api/middlewares/middlewares.go
git checkout services/services.go
git checkout services/kubernetes_service.go
git checkout go.mod

# Run go mod tidy
go mod tidy
```

## Summary

The desktop edition successfully removes all server-oriented features (database, authentication, multi-user) and provides a streamlined experience for local Crossplane resource exploration. The binary is self-contained, requires no setup beyond having a valid kubeconfig, and provides immediate access to all features.

---

**Version**: Desktop Edition v1.0
**Base Version**: Server Edition v3.4.0
**Date**: February 8, 2026
