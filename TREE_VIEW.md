# Tree View for Composite Resources

## Overview

The Composite Resources page features a **CLI-style tree view** that mimics the `crossplane beta trace` command output. This provides a familiar, technical interface for visualizing parent-child relationships between composite resources.

## Inspired by Crossplane CLI

The tree view is inspired by the Crossplane CLI's `trace` command:

```bash
crossplane beta trace xpausable.example.io/dev-pausable1-hhz68
NAME                                                                  SYNCED   READY   STATUS
XPausable/dev-pausable1-hhz68                                         True     True    Available
├─ XChildPausable/dev-pausable1-hhz68                                 False    -       ReconcilePaused: ...
└─ XSlackNotification/dev-pausable1-hhz68-approval-needed             True     True    Available
   └─ DisposableRequest/dev-pausable1-hhz68-approval-needed-request   True     True    Available
```

## Parent-Child Relationships

### How it Works

Composite resources are organized into parent-child relationships based on the `ownerReferences` field in their metadata:

- **Parent Resources**: Composite resources with an empty `ownerReferences: []` array
- **Child Resources**: Composite resources with one or more owner references

### Owner References Structure

```yaml
ownerReferences:
  - apiVersion: example.io/v1alpha1
    blockOwnerDeletion: true
    controller: true
    kind: XPausable
    name: dev-pausable1-r5hzn
    uid: 53e457fe-5ff2-4afb-9fb4-42baf092c4fa
```

## Features

### Column Layout

The tree view uses a table-like layout with four columns:

| Column | Description | Values |
|--------|-------------|--------|
| **NAME** | Resource kind and name with tree structure | `XPausable/my-resource` |
| **SYNCED** | Synchronization status | `True`, `False`, or `-` |
| **READY** | Ready condition status | `True`, `False`, or `-` |
| **STATUS** | Detailed status message or reason | Condition messages or reasons |

### Tree Structure

- **ASCII Art**: Uses `├─`, `└─`, and `│` characters for visual hierarchy
- **Expandable Nodes**: Click `▶` to expand or `▼` to collapse children
- **Color Coding**:
  - Green: Both SYNCED and READY are True
  - Red: Either SYNCED or READY is False
  - Gray: Status unavailable (-)

### Interactive Features

- **Expand/Collapse**: Click the arrow icons (▶/▼) or the resource name to toggle
- **Resource Selection**: Click any row to view detailed information in the slideout
- **Monospace Font**: Uses monospace font for consistent alignment
- **Smart Status**: Extracts meaningful messages from resource conditions

## Use Cases

### Understanding Resource Composition

The tree view makes it easy to:

1. **Identify Root Resources**: Parents with no owner references are top-level
2. **Trace Dependencies**: Follow the tree structure to see relationships
3. **Spot Issues**: Red-colored False statuses highlight problems
4. **Navigate Hierarchies**: Visual tree structure makes complex compositions clear

### Example Output

```
NAME                                          SYNCED   READY   STATUS
XPausable/dev-pausable1-r5hzn                 True     True    Available
├─ ▶ XChildPausable/dev-pausable1-r5hzn-1     True     True    Ready
│  └─ XDatabase/child-db                      True     True    Available
└─ XChildPausable/dev-pausable1-r5hzn-2       False    False   ReconcilePaused: Reconciliation is paused
```

## Switching Between Views

### Tree View (Default)
- **Best for**: Understanding relationships and tracing issues
- **Format**: CLI-style table with ASCII tree structure
- **Columns**: NAME, SYNCED, READY, STATUS
- **Interaction**: Click to expand/collapse, click row for details

### Table View
- **Best for**: Bulk operations, filtering, and searching
- **Format**: Full-featured data table with pagination
- **Columns**: Name, Kind, Synced, Ready, Responsive, Composition, Claim Ref, etc.
- **Interaction**: Sort, filter, search, paginate

## Technical Details

### Status Extraction

The tree view intelligently extracts status information:

1. **SYNCED**: Checks for `Synced` condition, returns `True`/`False`/`-`
2. **READY**: Checks for `Ready` condition, returns `True`/`False`/`-`
3. **STATUS**: 
   - If any condition has `status: False`, shows its message
   - Otherwise, shows the reason from True conditions
   - Falls back to Ready/Synced text or `-`

### Tree Building

The algorithm:
1. Fetches all composite resources
2. Separates parents (empty ownerReferences) from children
3. Builds a UID-based map of children for each parent
4. Recursively renders the tree with proper ASCII art

### Performance

- Resources fetched once and cached for tree rendering
- Collapsed nodes don't render children (lazy rendering)
- Efficient UID-based lookups for parent-child relationships

## Tips

1. **Start with Tree View**: Get an overview of your resource architecture
2. **Expand Selectively**: Only expand nodes you need to investigate
3. **Check Colors**: Green is healthy, red needs attention
4. **Use Table View for Filtering**: When you need specific status/kind filters
5. **Read STATUS Column**: Contains valuable error messages and reasons

## Comparison with Crossplane CLI

| Feature | Crossplane CLI | Tree View |
|---------|---------------|-----------|
| Output Format | Terminal ASCII | Web-based table |
| Interactivity | Static output | Clickable, expandable |
| Resource Details | Separate commands | Slideout panel |
| Filtering | Command flags | Toggle to table view |
| Real-time | One-time snapshot | Updates on page refresh |

## Future Enhancements

Potential improvements:
- Real-time updates (auto-refresh)
- Search/filter within tree
- Export tree as text/image
- Show resource age in tree
- Highlight recently changed resources
- Multi-select for batch operations
