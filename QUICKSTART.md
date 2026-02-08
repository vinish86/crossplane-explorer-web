# Quick Start Guide - Crossplane Explorer Web (Desktop)

> **Note**: This project is inspired by [crossview](https://github.com/corpobit/crossview).

## Installation & Setup (5 minutes)

### Step 1: Download or Build

**Option A: Build from source**
```bash
./build.sh
```

**Option B: Download pre-built binary** (if available)
```bash
# Download the appropriate binary for your platform
chmod +x crossplane-explorer-web
```

### Step 2: Verify Kubeconfig

Make sure you have a valid kubeconfig:

```bash
kubectl config view
kubectl config current-context
```

### Step 3: Run the Application

```bash
./crossplane-explorer-web app:serve
```

You should see output like:
```
Desktop mode: Auto-detecting kubeconfig from ~/.kube/
Auto-detected current context: my-cluster
Successfully initialized with context: my-cluster
Running server on port 3001
```

### Step 4: Open in Browser

Navigate to: **http://localhost:3001**

That's it! You're ready to explore your Crossplane resources.

## Common Usage Scenarios

### Scenario 1: Switch Kubernetes Context

1. In the web interface, click the context selector in the top navigation
2. Select a different context from the dropdown
3. The application will reconnect to the new context automatically

### Scenario 2: Add a New Kubeconfig

1. Click "Add Context" in the context menu
2. Paste your kubeconfig YAML
3. The new contexts will be added to your `~/.kube/config`

### Scenario 3: View Crossplane Resources

1. **Dashboard**: Get an overview of all resources
2. **XRDs**: Click "XRDs" to see all Composite Resource Definitions
3. **Compositions**: View all Compositions
4. **Claims**: Monitor all Claims
5. **Managed**: See all Managed Resources

### Scenario 4: Inspect Resource Details

1. Click on any resource from the list
2. View YAML definition
3. See related events
4. Explore resource relationships

## Environment Variables

```bash
# Custom port
PORT=8080 ./crossplane-explorer-web app:serve

# Custom kubeconfig
KUBECONFIG=/path/to/kubeconfig ./crossplane-explorer-web app:serve

# Debug logging
LOG_LEVEL=debug ./crossplane-explorer-web app:serve

# Custom CORS origin (for development)
CORS_ORIGIN=http://localhost:5173 ./crossplane-explorer-web app:serve
```

## Troubleshooting

### Problem: "No kubeconfig found"

**Solution:**
```bash
# Check if kubeconfig exists
ls -la ~/.kube/config

# Or set KUBECONFIG
export KUBECONFIG=/path/to/your/kubeconfig
./crossplane-explorer-web app:serve
```

### Problem: "Context connection failed"

**Solution:**
```bash
# Test your kubectl connection
kubectl get nodes

# Check if context is valid
kubectl config get-contexts

# Switch to a working context
kubectl config use-context <working-context>
```

### Problem: "Port 3001 already in use"

**Solution:**
```bash
# Use a different port
PORT=8080 ./crossplane-explorer-web app:serve
```

### Problem: Binary shows "permission denied"

**Solution:**
```bash
chmod +x crossplane-explorer-web

# On macOS, if quarantined
xattr -d com.apple.quarantine ./crossplane-explorer-web
```

## Tips & Tricks

### Tip 1: Keep the binary in your PATH

```bash
# Move to a directory in your PATH
sudo mv crossplane-explorer-web /usr/local/bin/

# Now you can run it from anywhere
crossplane-explorer-web app:serve
```

### Tip 2: Create an alias

```bash
# Add to your ~/.bashrc or ~/.zshrc
alias cpe='crossplane-explorer-web app:serve'

# Now just run
cpe
```

### Tip 3: Run in background

```bash
# Start in background
./crossplane-explorer-web app:serve &

# Check if running
ps aux | grep crossplane-explorer-web

# Stop it
pkill crossplane-explorer-web
```

### Tip 4: Create a systemd service (Linux)

```bash
# Create service file
sudo nano /etc/systemd/system/crossplane-explorer.service

# Add:
[Unit]
Description=Crossplane Explorer Web
After=network.target

[Service]
Type=simple
User=yourusername
ExecStart=/path/to/crossplane-explorer-web app:serve
Restart=on-failure

[Install]
WantedBy=multi-user.target

# Enable and start
sudo systemctl enable crossplane-explorer
sudo systemctl start crossplane-explorer
```

## Next Steps

- Explore the Dashboard for an overview
- Check out XRDs and Compositions
- Monitor your Claims and Managed Resources
- Use the global search to find specific resources
- View resource events and relationships

## Need Help?

- Check the main README.md for detailed information
- Review Crossplane documentation: https://docs.crossplane.io/
- Verify your Kubernetes connection with kubectl

Enjoy exploring your Crossplane resources! 🚀
