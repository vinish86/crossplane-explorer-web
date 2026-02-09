# Resource Tree - Hierarchical Claim → XR → MR View

## Overview

The **Resource Tree** section provides a hierarchical view of Crossplane resources, showing the natural flow from **Claims** → **Composite Resources (XRs)** → **Managed Resources (MRs)**. This matches the output of the `crossplane beta trace` CLI command and the VSCode Crossplane Explorer extension.

## Inspired By

This feature is inspired by:
1. **Crossplane CLI** - `crossplane beta trace` command
2. **Crossplane VSCode Extension** - https://github.com/vinish86/crossplane-explorer

## Visual Structure

```
NAME                                          SYNCED   READY   STATUS
Pausable/dev-pausable1                        True     True    Available
├─ XPausable/dev-pausable1-hhz68              True     True    Available
   ├─ XChildPausable/dev-pausable1-hhz68      False    -       ReconcilePaused: ...
   └─ XSlackNotification/approval-needed      True     True    Available
      └─ DisposableRequest/approval-request   True     True    Available
```

## How It Works

### 1. Data Collection

The Resource Tree fetches three types of resources in parallel:
- **Claims** - User-facing resource requests
- **XRs (Composite Resources)** - Compositions instantiated from claims
- **MRs (Managed Resources)** - Actual infrastructure resources

### 2. Tree Building Algorithm

```javascript
For each Claim:
  ├─ Find XRs where claimRef matches this claim
  │  ├─ For each XR:
  │  │  ├─ Find child XRs (ownerReferences point to this XR)
  │  │  └─ Find MRs (from resourceRefs)
  │  │     └─ Recursively build child XR subtrees
```

### 3. Relationship Detection

- **Claim → XR**: Matched by `xr.claimRef.name` and `xr.claimRef.namespace`
- **XR → Child XR**: Matched by `childXR.ownerReferences[].uid === parentXR.uid`
- **XR → MR**: Matched by `xr.resourceRefs[]` containing the MR name/namespace

## Features

### ASCII Tree Structure
- Uses `├─`, `└─`, and `│` characters for visual hierarchy
- Familiar format matching CLI tools and VSCode extension
- Clear parent-child relationships at a glance

### Status Columns

| Column | Description | Values |
|--------|-------------|--------|
| **NAME** | Resource kind and name | `Kind/Name` |
| **SYNCED** | Sync status from conditions | `True`, `False`, `-` |
| **READY** | Ready status from conditions | `True`, `False`, `-` |
| **STATUS** | Detailed condition message | Error messages or reasons |

### Color Coding
- **Green**: SYNCED=True AND READY=True (healthy)
- **Red**: SYNCED=False OR READY=False (issues)
- **Gray**: Status unknown (-)

### Interactive Elements
- **Expand/Collapse**: Click chevron icons to show/hide children
- **Clickable Rows**: Click any resource to navigate to its section:
  - Claims → Claims page
  - XRs → Composite Resources page
  - MRs → Managed Resources page

## Example Use Cases

### 1. Tracing Resource Creation

**Scenario**: User creates a claim, want to see what got created

```
Resource Tree shows:
Pausable/my-app                              [Claim created by user]
└─ XPausable/my-app-abc123                   [XR created from claim]
   ├─ XDatabase/my-app-db                    [Child XR for database]
   │  └─ CloudSQLInstance/prod-db            [MR - actual GCP resource]
   ├─ XVirtualMachine/my-app-vm              [Child XR for VM]
   │  ├─ ComputeInstance/vm-1                [MR - actual GCP VM]
   │  └─ Disk/vm-disk                        [MR - actual disk]
   └─ XNetwork/my-app-net                    [Child XR for network]
      └─ VPC/app-vpc                         [MR - actual network]
```

### 2. Troubleshooting Failed Resources

**Scenario**: Something failed, need to find root cause

```
Pausable/my-app                          True    True   Available
└─ XPausable/my-app-abc123               True    False  ChildNotReady ⚠️
   ├─ XDatabase/my-app-db                True    True   Available ✓
   └─ XVirtualMachine/my-app-vm          False   False  ReconcileFailed ❌
      ├─ ComputeInstance/vm-1            False   False  QuotaExceeded ❌ ← Root cause!
      └─ Disk/vm-disk                    True    -      Pending
```

You can immediately see:
1. The Claim is failing because the XR is not ready
2. The XR is not ready because XVirtualMachine failed
3. XVirtualMachine failed because ComputeInstance hit a quota limit
4. **Root cause**: Quota exceeded on ComputeInstance

### 3. Understanding Composition Structure

**Scenario**: Learning how a composition works

The tree shows the exact structure defined in your Composition:
- Which XRs are created
- Which MRs each XR provisions
- The nested hierarchy of child XRs

## Comparison with Other Views

| Feature | Resource Tree | Composite Resources (Tree) | Claims/XRs/MRs Pages |
|---------|---------------|---------------------------|---------------------|
| **Starting Point** | Claims | All XRs | Specific resource type |
| **Hierarchy** | Claim → XR → MR | All XRs with children | Flat list |
| **Best For** | Tracing flow | XR relationships | Filtering/searching |
| **Format** | CLI-style table | Expandable tree | Data table |

## Technical Implementation

### Data Fetching
```javascript
// Parallel fetching for performance
const [claims, xrs, mrs] = await Promise.all([
  fetchClaims(contextName),
  fetchCompositeResources(contextName),
  fetchManagedResources(contextName)
]);
```

### Tree Building
- **O(n)** complexity using Map-based lookups
- Handles deep nesting (5+ levels)
- Supports multiple children per parent
- Gracefully handles missing relationships

### Performance
- Fetches up to 200 resources of each type
- Only expanded nodes render children
- UID-based matching for reliability
- Single API call per resource type

## Navigation Flow

```
[Resource Tree Sidebar Click]
         ↓
[Resource Tree Page Loads]
         ↓
[Fetches Claims, XRs, MRs in parallel]
         ↓
[Builds tree structure]
         ↓
[Renders with expand/collapse]
         ↓
[User clicks resource]
         ↓
[Navigates to appropriate page]
    ↓           ↓           ↓
 Claims    Composite    Managed
  Page      Resources   Resources
            Page         Page
```

## Tips

1. **Start Here**: Use Resource Tree as your starting point to understand what exists
2. **Expand Selectively**: Only expand the branches you're investigating
3. **Follow the Colors**: Red = problems, green = healthy
4. **Click to Investigate**: Click any row to see full details in the appropriate section
5. **Compare with CLI**: Output matches `crossplane beta trace` for familiarity

## Future Enhancements

- **Search**: Filter tree by resource name or kind
- **Auto-expand**: Automatically expand resources with errors
- **Refresh**: Auto-refresh every N seconds
- **Export**: Download tree as text or diagram
- **Metrics**: Show resource counts per branch
- **Deep Links**: URL parameters to auto-expand specific paths

## Comparison with Crossplane CLI

### CLI Command
```bash
$ crossplane beta trace xpausable.example.io/dev-pausable1-hhz68
NAME                                          SYNCED   READY   STATUS
XPausable/dev-pausable1-hhz68                 True     True    Available
├─ XChildPausable/dev-pausable1-hhz68         False    -       ReconcilePaused
└─ XSlackNotification/approval-needed         True     True    Available
   └─ DisposableRequest/approval-request      True     True    Available
```

### Web UI (Resource Tree)
- **Same format**: ASCII tree with NAME, SYNCED, READY, STATUS columns
- **Interactive**: Click to expand/collapse and navigate
- **All Claims**: Shows all claims at once, not just one
- **Real-time**: Auto-updates when you refresh
- **Visual**: Color-coded status for quick scanning

## Benefits

✅ **Familiar**: Matches CLI output and VSCode extension  
✅ **Intuitive**: Natural flow from claim → composition → infrastructure  
✅ **Efficient**: See entire hierarchy without running multiple commands  
✅ **Visual**: Color coding makes problems obvious  
✅ **Complete**: Shows all relationships in one view  
✅ **Interactive**: Click to drill down and investigate  

The Resource Tree is the fastest way to understand what Crossplane has created in response to user claims!
