# Logs Feature Implementation - Complete ✅

## Overview

Added a "Logs" tab for **Functions** and **Providers** that displays container pod logs from the Crossplane system namespace.

## Features Implemented

### 1. Backend API Endpoint

**File**: `crossview-go-server/api/controllers/kubernetes/pod_logs_controller.go`

**Endpoint**: `GET /api/pods/logs`

**Query Parameters**:
- `resourceName` (required) - Name of the Function or Provider
- `kind` (required) - "Function" or "Provider"
- `context` (optional) - Kubernetes context name
- `tailLines` (optional) - Number of log lines (default: 500)

**Functionality**:
- Finds pods using label selectors:
  - Functions: `pkg.crossplane.io/function={resourceName}`
  - Providers: `pkg.crossplane.io/provider={resourceName}`
- Retrieves logs from pods in `crossplane-system` namespace
- Returns last 500 lines with timestamps

**Response**:
```json
{
  "logs": "...log content...",
  "podName": "function-auto-ready-23e6fdeb2c05-59c5d48d76-kqkhv",
  "containerName": "package-runtime",
  "namespace": "crossplane-system"
}
```

### 2. Frontend Logs Component

**File**: `src/presentation/components/common/ResourceLogs.jsx`

**Features**:
- Dark terminal-style log display
- **Refresh button** - Manually refresh logs
- **Copy button** - Copy logs to clipboard
- **Download button** - Download logs as .txt file
- Pod and container information display
- Shows last 500 lines
- Scrollable log view

### 3. Updated Components

#### ResourceTabs.jsx
- Added `showLogs` prop
- Shows "Logs" tab with file icon when `showLogs={true}`
- Tab appears only for Functions and Providers

#### ResourceDetails.jsx
- Imported ResourceLogs component
- Passes `showLogs` prop to ResourceTabs
- Shows logs tab when `resource.kind === 'Function' || resource.kind === 'Provider'`
- Renders ResourceLogs component when logs tab is active

#### Routes
**File**: `crossview-go-server/api/routes/kubernetes.go`
- Added route: `api.GET("/pods/logs", r.controller.GetPodLogs)`

## How It Works

### Pod Discovery

**For Functions**:
```bash
kubectl get pods -n crossplane-system -l pkg.crossplane.io/function=function-auto-ready
```

**For Providers**:
```bash
kubectl get pods -n crossplane-system -l pkg.crossplane.io/provider=provider-http
```

### Log Retrieval

1. Backend lists pods with appropriate label selector
2. Gets logs from first pod (most recent)
3. Retrieves last 500 lines with timestamps
4. Returns logs to frontend

### Frontend Display

1. User clicks on a Function or Provider
2. ResourceDetails opens with tabs: Overview, YAML, Status, **Logs**
3. User clicks "Logs" tab
4. Component fetches logs from `/api/pods/logs` endpoint
5. Displays logs in dark terminal-style view
6. User can refresh, copy, or download logs

## UI/UX

### Logs Tab Appearance

- **Icon**: File/document icon (FiFileText)
- **Color**: Blue when active, gray when inactive
- **Position**: After Events tab (or Status if no Events)
- **Visibility**: Only shown for Functions and Providers

### Log Viewer

- **Background**: Dark gray/black (terminal-style)
- **Text**: Monospace font, light colored
- **Scrollbar**: Custom styled for dark theme
- **Max Height**: 600px with scrolling
- **Line Wrapping**: Enabled for long lines

### Action Buttons

1. **Refresh** (Blue) - Reload logs from server
2. **Copy** (Gray → Green) - Copy logs to clipboard, shows "Copied!" feedback
3. **Download** (Gray) - Download as `.txt` file

## Testing

### Test the Logs Feature

1. Start the server:
   ```bash
   ./crossplane-explorer-web app:serve
   ```

2. Navigate to Functions or Providers page

3. Click on a Function or Provider card

4. Click the "Logs" tab

5. You should see:
   - Pod name and container name
   - Log content in dark terminal view
   - Action buttons (Refresh, Copy, Download)

### Example Usage

**For Function**:
```
Resource: function-auto-ready
Kind: Function
Labels: pkg.crossplane.io/function=function-auto-ready
Pod: function-auto-ready-23e6fdeb2c05-59c5d48d76-kqkhv
```

**For Provider**:
```
Resource: provider-http
Kind: Provider
Labels: pkg.crossplane.io/provider=provider-http
Pod: provider-http-a8e289607ee9-788d6d98f4-xxk2h
```

## Error Handling

### No Pods Found
- Shows error message: "No pods found for {Kind} '{Name}'"
- Suggests checking if resource is installed

### API Errors
- Displays error message in red box
- Shows specific error from backend

### Loading State
- Shows spinner with "Loading logs..." message

## Files Modified/Created

### Backend
✅ `crossview-go-server/api/controllers/kubernetes/pod_logs_controller.go` (NEW)
✅ `crossview-go-server/api/routes/kubernetes.go` (MODIFIED)

### Frontend
✅ `src/presentation/components/common/ResourceLogs.jsx` (NEW)
✅ `src/presentation/components/common/ResourceTabs.jsx` (MODIFIED)
✅ `src/presentation/components/common/ResourceDetails.jsx` (MODIFIED)

## Future Enhancements

Possible improvements:
- [ ] Auto-refresh logs (every 5-10 seconds)
- [ ] Follow mode (tail -f)
- [ ] Filter logs by keyword/regex
- [ ] Show logs from multiple containers
- [ ] Download logs from all pods
- [ ] Log level filtering (Error, Warn, Info)
- [ ] Timestamp filtering (date range)

---

**Status**: ✅ Complete and Ready to Use

**Restart server**: `./crossplane-explorer-web app:serve`

**Test**: Go to Functions or Providers → Click resource → Click "Logs" tab
