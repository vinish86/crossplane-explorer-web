# Branding Changes - Crossplane Explorer Web

This document summarizes the branding changes made to remove Corpobit references and properly attribute the inspiration from crossview.

## Changes Made

### 1. Package Name
**File**: `package.json`
- Changed: `"name": "crossview"` → `"name": "crossplane-explorer-web"`

### 2. User Interface (Sidebar)
**File**: `src/presentation/components/layout/Sidebar.jsx`

**Before**:
```jsx
Open-source project maintained by Corpobit
<a href="https://github.com/corpobit/crossview">GitHub</a>
```

**After**:
```jsx
Inspired by crossview
<a href="https://github.com/crossplane/crossplane">GitHub</a>
```

The GitHub link now points to the official Crossplane project.

### 3. Documentation

All documentation files have been updated with the attribution:

> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview)

**Files Updated**:
- `README.md` - Main documentation
- `README.desktop.md` - Desktop-specific documentation
- `QUICKSTART.md` - Quick start guide
- `COMPARISON.md` - Server vs Desktop comparison
- `DESKTOP_MODE.md` - Desktop mode details
- `CHANGES.md` - Changes summary
- `build.sh` - Build script

### 4. Attribution Format

The standard attribution format used throughout the project:

```markdown
> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview), 
> adapted for desktop use with simplified deployment and no authentication requirements.
```

Or the shorter version:
```markdown
> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview).
```

## What Was NOT Changed

The following were intentionally left unchanged as they are part of the original crossview codebase or infrastructure references:

### Go Module Name
**File**: `crossview-go-server/go.mod`
```go
module crossview-go-server
```

**Reason**: Changing this would require updating all import paths across the Go codebase. Since this is internal naming and not user-facing, it was left as-is.

### Directory Structure
```
crossview-go-server/
├── api/
├── services/
└── ...
```

**Reason**: Internal directory names don't affect the user experience or branding.

### Container Images & Helm Charts
**Files**: 
- `k8s/deployment.yaml`
- `helm/crossview/values.yaml`
- `.github/workflows/*`

**Reason**: These are for the server edition deployment (Docker/Kubernetes). The desktop edition doesn't use these files, as it's a standalone binary.

### Configuration Files
**Files**:
- `config/config.yaml.example`
- Various deployment configurations

**Reason**: These are for server edition configuration and not used in desktop mode.

## Visual Changes in UI

When users open the application, they will now see:

**Sidebar Footer**:
```
Inspired by crossview
[GitHub] → links to https://github.com/crossplane/crossplane
```

This clearly attributes the inspiration while directing users to the official Crossplane project.

## For Future Reference

If you want to change the branding further:

### To Update Application Name in UI
Look for instances of:
- "Crossplane Explorer Web" in JSX files
- Title tags in HTML
- Header components

### To Update Go Module Name (if needed)
1. Update `crossview-go-server/go.mod`
2. Find and replace all import paths:
   ```bash
   find . -name "*.go" -exec sed -i 's/crossview-go-server/new-name/g' {} +
   ```
3. Run `go mod tidy`

### To Update Binary Name
1. Update Makefile targets
2. Update build.sh script
3. Update documentation referencing the binary name

## Summary

✅ Removed all "maintained by Corpobit" references from user-facing UI
✅ Changed package name to "crossplane-explorer-web"
✅ Added proper attribution: "Inspired by crossview"
✅ Updated GitHub links to point to Crossplane project
✅ Updated all user-facing documentation
✅ Kept internal naming (Go modules, directories) unchanged for stability

The application now properly attributes its inspiration from crossview while establishing its own identity as "Crossplane Explorer Web - Desktop Edition".

---

**Version**: Desktop Edition v1.0
**Date**: February 8, 2026
