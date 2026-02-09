# Deployment Flow - Hierarchical Resource View

## Overview

The **Deployment Flow** page provides a complete hierarchical view of Crossplane resources, showing how user Claims flow through Composite Resources (XRs) to Managed Resources (MRs). This implementation is inspired by the [Crossplane Explorer VSCode extension](https://github.com/vinish86/crossplane-explorer) and matches the `crossplane beta trace` CLI command output.

## Visual Structure

```
NAME                                          HEALTH
[claim] | pausable.example.io | dev-pausable1 | default     🟢
├─ [XR] | XPausable | dev-pausable1-hhz68                     🟢
   ├─ [XR] | XChildPausable | dev-pausable1-hhz68             🔴
   └─ [XR] | XSlackNotification | approval-needed             🟢
      └─ [MR] | DisposableRequest | approval-request          🟢
```

## Resource Hierarchy

### 1. Claims (Top Level)
- **Definition**: User-facing resource requests
- **Identification**: Appear as `[claim]` prefix
- **Relationship**: Link to XRs via `claimRef`
- **Example**: `[claim] | pausable.example.io | my-app | default`

### 2. Composite Resources - XRs
- **Parent XRs**: No `claimRef` and empty `ownerReferences`
- **Child XRs**: Have `ownerReferences` pointing to parent XR
- **Identification**: Appear as `[XR]` prefix
- **Relationship**: 
  - Link to parent via `ownerReferences`
  - Link to children via `resourceRefs`
- **Example**: `[XR] | XPausable | dev-pausable1-hhz68`

### 3. Managed Resources - MRs
- **Definition**: Actual infrastructure resources
- **Identification**: Appear as `[MR]` prefix
- **Relationship**: Referenced in XR's `resourceRefs`
- **Example**: `[MR] | DisposableRequest | my-request`

## Health Status Indicators

### Color Coding

| Color | Meaning | Criteria |
|-------|---------|----------|
| 🔴 **Red** | Resource is failing | SYNCED=False OR READY=False |
| 🟠 **Orange** | Descendant is failing | Resource is healthy but child has red status |
| 🟢 **Green** | All healthy | SYNCED=True AND READY=True |
| ⚪ **Gray** | Unknown | No conditions available |

### Health Propagation

Health status propagates up the tree:

```
[claim] my-app                    🟠 ← Orange (child has red)
└─ [XR] XApp/my-app               🟠 ← Orange (child has red)
   ├─ [XR] XDatabase/db           🟢 ← Green (healthy)
   └─ [XR] XVM/vm                 🔴 ← Red (READY=False)
      └─ [MR] Instance/vm-1       🔴 ← Red (failed)
```

The algorithm:
1. Check resource's own conditions
2. Recursively check all descendants
3. If any descendant is red, mark parent as orange
4. If resource itself is failing, mark as red

## Features

### 1. Lazy Loading
- Children are loaded only when a node is expanded
- Improves performance for large resource trees
- First expansion fetches all composites once

### 2. Filtering

#### Name Filter (Recursive)
- Search for resources by name
- Shows matches AND their ancestors
- Example: Search "approval" shows the full path from claim to DisposableRequest

#### Kind Filter (Cutoff)
- Acts as a "stop at this kind" filter
- When a kind is selected, nodes of that kind become leaves (no children shown)
- Useful for focusing on specific resource types
- Example: Filter by "XDatabase" shows only the path to XDatabase nodes

### 3. Interactive Elements
- **Expand/Collapse**: Click chevron icons (▶/▼)
- **Resource Click**: Click row to navigate to resource's page
- **Refresh**: Reload the entire tree
- **Filters**: Text search and kind dropdown

## Implementation Details

### Data Flow

```
Page Loads
    ↓
Fetch all Composites and MRs in parallel
    ↓
Build tree structure:
  1. Group composites by claimRef → Create claim nodes
  2. Find orphan XRs (no claim, no owner) → Create parent XR nodes
  3. Store composites in claim nodes for lazy loading
    ↓
Auto-expand claims
    ↓
User expands claim:
  → Load XRs for that claim
  → Check health status recursively
  → Apply kind filter cutoff
    ↓
User expands XR:
  → Load children from resourceRefs
  → Separate into child XRs and MRs
  → Apply kind filter cutoff
  → Render with health indicators
```

### Tree Building Algorithm

```javascript
// Phase 1: Initial tree (claims and orphan XRs)
for each composite:
  if has claimRef:
    add to claimsMap[claimRef]
  else if no ownerReferences:
    add as parent-xr node

// Phase 2: Expand claim (on demand)
for each composite in claim:
  create XR node
  check if kindFilter includes xr.kind → stop here (no children)
  check health recursively → set health indicator

// Phase 3: Expand XR (on demand)
if kindFilter includes xr.kind:
  return [] (cutoff)
  
for each ref in xr.resourceRefs:
  if ref.kind starts with 'X':
    create child XR node (recursive)
  else:
    create MR node (leaf)
```

### Health Propagation Algorithm

```javascript
async function hasAnyDescendantRed(composite, allXRs, allMRs):
  for each ref in composite.resourceRefs:
    if ref is XR:
      childXR = find in allXRs
      if childXR has failing conditions:
        return true
      if childXR has descendant red (recursive):
        return true
    else:
      mr = find in allMRs
      if mr has failing conditions:
        return true
  return false
```

## Use Cases

### 1. Trace Resource Creation

**Scenario**: User creates a claim, wants to see what was provisioned

```
[claim] | pausable | my-app | default
└─ [XR] | XPausable | my-app-abc123
   ├─ [XR] | XDatabase | my-app-db
   │  └─ [MR] | CloudSQLInstance | prod-db
   └─ [XR] | XVM | my-app-vm
      ├─ [MR] | ComputeInstance | vm-1
      └─ [MR] | Disk | vm-disk
```

**Insight**: One claim created 1 parent XR, 2 child XRs, and 3 MRs

### 2. Troubleshooting Failures

**Scenario**: Resource is failing, need to find root cause

```
[claim] | app | my-app | default          🟠 ← Has failing descendant
└─ [XR] | XApp | my-app-123               🟠 ← Has failing descendant  
   ├─ [XR] | XDatabase | db               🟢 ← Healthy
   └─ [XR] | XVM | vm                     🔴 ← FAILING
      └─ [MR] | Instance | vm-1           🔴 ← QuotaExceeded ← ROOT CAUSE
```

**Insight**: Follow the red/orange dots to find the failing resource

### 3. Understanding Composition Structure

**Scenario**: Learning what a composition provisions

Use kind filter to see specific resources:
- Filter by "XDatabase" to see only database paths
- Filter by "CloudSQLInstance" to see only SQL instances

## Comparison with VSCode Extension

| Feature | VSCode Extension | Web Implementation |
|---------|-----------------|-------------------|
| **Structure** | Claim → XR → MR | ✅ Same |
| **Health Indicators** | Red/Orange/Green circles | ✅ Same |
| **Lazy Loading** | On node expansion | ✅ Same |
| **Name Filter** | Recursive search | ✅ Same |
| **Kind Filter** | Cutoff filtering | ✅ Same |
| **Orphan XRs** | Show as parents | ✅ Same |
| **UI** | VSCode tree view | Web table with ASCII tree |

## Comparison with CLI

### CLI Command
```bash
$ crossplane beta trace xpausable.example.io/dev-pausable1
NAME                                   SYNCED   READY   STATUS
XPausable/dev-pausable1                True     True    Available
├─ XChildPausable/child                False    -       ReconcilePaused
└─ XNotification/notification          True     True    Available
   └─ DisposableRequest/request        True     True    Available
```

### Web UI (Deployment Flow)
- Same ASCII tree structure (`├─`, `└─`, `│`)
- Same columns (NAME, SYNCED, READY, STATUS)
- Additional: Health indicators (colored circles)
- Additional: Interactive expand/collapse
- Additional: Filtering capabilities
- Additional: Shows ALL claims at once (not just one)

## Technical Implementation

### Files Created
- **`src/presentation/pages/DeploymentFlow.jsx`**: Main deployment flow component

### Files Modified
- **`src/presentation/components/layout/Sidebar.jsx`**: Added "Deployment Flow" menu item
- **`src/presentation/App.jsx`**: Added `/deployment-flow` route

### Key Functions

1. **`buildDeploymentFlowTree(composites, mrs)`**
   - Groups composites by claimRef
   - Identifies orphan XRs
   - Returns initial tree structure

2. **`expandClaimNode(claimNode)`**
   - Loads XRs for a claim
   - Applies kind filter cutoff
   - Calculates health status

3. **`expandXRNode(xrNode)`**
   - Loads children from resourceRefs
   - Separates child XRs from MRs
   - Applies kind filter cutoff

4. **`hasAnyDescendantRedByComposite(xr, allXRs, allMRs)`**
   - Recursively checks descendants for failures
   - Used for orange/green health indicator
   - Caches allXRs and allMRs for performance

### Performance Optimizations

- **Single fetch**: All composites fetched once on page load
- **Lazy expansion**: Children loaded only when expanded
- **Cached resources**: Store allComposites and allMRs in state
- **Parallel fetching**: Fetch composites and MRs simultaneously

## Tips

1. **Start with Overview**: Expand a few claims to understand the structure
2. **Follow Health Indicators**: Red/orange circles show where problems are
3. **Use Name Filter**: Search for specific resources across the entire tree
4. **Use Kind Filter**: Focus on specific resource types (e.g., only databases)
5. **Click to Investigate**: Click any row to navigate to that resource type's page

## Benefits

✅ **Complete Traceability**: See exact flow from claim to infrastructure  
✅ **Visual Health**: Color-coded indicators show problems instantly  
✅ **Lazy Loading**: Fast initial load, load children on demand  
✅ **Powerful Filtering**: Find resources by name or focus on specific kinds  
✅ **Familiar Format**: Matches CLI and VSCode extension  
✅ **Interactive**: Expand/collapse and click for more details  

This is the most powerful view for understanding and troubleshooting Crossplane resource relationships!
