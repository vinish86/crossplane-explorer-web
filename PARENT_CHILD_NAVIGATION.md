# Parent-Child Navigation for Composite Resources

## Overview

The Composite Resources section now features a **drill-down navigation pattern** that shows parent resources in the sidebar and allows users to navigate through the parent-child hierarchy.

## How It Works

### 1. Sidebar Navigation

**Left Sidebar → Composite Resources:**
- Displays only **parent composite resources** (resources with empty `ownerReferences[]`)
- Each parent shows as: `{Kind}/{Name}`
- Clicking a parent navigates to its detail page

### 2. Resource Detail Page

When you click a parent resource, you see:

1. **Breadcrumb** navigation back to Composite Resources
2. **Resource Details** section showing the parent's full configuration
3. **Children Section** listing all child resources in a table format:
   - NAME (Kind/Name)
   - SYNCED (True/False/-)
   - READY (True/False/-)
   - STATUS (Condition messages)
4. **Clickable Children** - clicking any child navigates to that child's detail page

### 3. Drill-Down Pattern

```
Sidebar                    →    Detail Page
─────────────────────────────────────────────────────
Composite Resources             [Breadcrumb: Composite Resources > XPausable/my-app]
├─ XPausable/my-app        →    
│                               Resource Details:
│                               - apiVersion, kind, metadata...
│                               
│                               Children (2):
│                               ┌────────────────────────────────────────────────────┐
│                               │ NAME                           SYNCED  READY  STATUS│
│                               ├────────────────────────────────────────────────────┤
│                               │ XChildPausable/child-1         True    True   Ready │ ← Click
│                               │ XSlackNotification/notification True    True   Ready │
│                               └────────────────────────────────────────────────────┘
```

### 4. Navigating Children

When you click a child (e.g., `XChildPausable/child-1`):
- URL changes to `/composite-resources/detail/{child-uid}`
- Page shows the child's details
- If the child has its own children, they appear in the Children section
- You can continue drilling down through the hierarchy

## Example User Flow

### Scenario: Investigating a Failed Resource

1. **Start in Sidebar**:
   ```
   Composite Resources
   ├─ XPausable/dev-pausable1-hhz68 [SYNCED: True, READY: False] ⚠️
   └─ XPausable/prod-pausable2-xyz
   ```

2. **Click the failing parent** (`dev-pausable1-hhz68`):
   ```
   [Detail Page]
   
   XPausable/dev-pausable1-hhz68
   ├─ Resource Details: {...}
   
   Children (3):
   NAME                                    SYNCED   READY   STATUS
   ├─ XChildPausable/child-resource        True     True    Available
   ├─ XVirtualMachine/vm-instance          False    False   Reconcile failed ⚠️
   └─ XSlackNotification/alert             True     True    Available
   ```

3. **Click the failing child** (`vm-instance`):
   ```
   [Detail Page for XVirtualMachine/vm-instance]
   
   XVirtualMachine/vm-instance
   ├─ Resource Details: {...error details...}
   
   Children (1):
   NAME                       SYNCED   READY   STATUS
   └─ XDisk/vm-disk           False    False   Volume creation failed ❌ ← Root cause!
   ```

4. **Click the root cause** (`vm-disk`) to see full error details

## UI Components

### Sidebar List
- **Shows**: Only parent resources (empty ownerReferences)
- **Format**: `Kind/Name` (e.g., `XPausable/my-app`)
- **Limit**: First 100 parent resources (for performance)
- **Loading**: Spinner shown while fetching

### Detail Page

#### Header Section
- **Back Button**: Returns to Composite Resources overview
- **Breadcrumb**: Shows navigation path
- **Title**: `Kind/Name` of current resource

#### Resource Details Section
- Full resource details slideout (same as clicking in tree view)
- Shows YAML, spec, status, conditions, etc.

#### Children Table (if children exist)
- **Column**: NAME - `Kind/Name` format
- **Column**: SYNCED - `True`/`False`/`-`
- **Column**: READY - `True`/`False`/`-`
- **Column**: STATUS - Condition messages
- **Color Coding**:
  - Green: Healthy (SYNCED=True, READY=True)
  - Red: Issues (SYNCED=False or READY=False)
  - Gray: Unknown status (-)
- **Click any row** to navigate to that child's detail page

#### No Children Message
- If resource has no children: "This resource has no children"

## Technical Implementation

### Files Created
- **`src/presentation/pages/CompositeResourceDetail.jsx`**: Detail page component

### Files Modified
- **`src/presentation/components/layout/Sidebar.jsx`**: 
  - Changed from fetching resource kinds to fetching parent resources
  - Updated submenu to show `Kind/Name` instead of just `Kind`
  - Links point to `/composite-resources/detail/{uid}`
  
- **`src/presentation/App.jsx`**:
  - Added route: `/composite-resources/detail/:resourceId`
  - Imports `CompositeResourceDetail` component

### Data Flow

1. **Sidebar loads**:
   - Fetches all composite resources (up to 100)
   - Filters for parents: `ownerReferences.length === 0`
   - Displays in submenu

2. **User clicks parent**:
   - Navigates to `/composite-resources/detail/{uid}`
   - `CompositeResourceDetail` page loads

3. **Detail page loads**:
   - Fetches all composite resources
   - Finds resource matching UID from URL
   - Finds children: resources where `ownerReferences[].uid === parent.uid`
   - Renders resource details + children table

4. **User clicks child**:
   - Navigates to `/composite-resources/detail/{child-uid}`
   - Page reloads with child as the main resource
   - Process repeats for child's children

### Performance Considerations

- **Sidebar**: Fetches max 100 resources to keep sidebar responsive
- **Detail Page**: Fetches max 200 resources (enough for most hierarchies)
- **Caching**: Resources fetched once per page load
- **UID-based**: Uses UIDs for reliable parent-child matching

## Benefits

### 1. **Intuitive Navigation**
- Start with high-level parents
- Drill down to find specific issues
- Natural flow matches how users think about resources

### 2. **Context Preservation**
- Always see the current resource in full detail
- Children shown in context of parent
- Breadcrumb shows where you are in hierarchy

### 3. **Efficient Troubleshooting**
- Start at parent, drill down to failing child
- Color-coded status makes issues obvious
- Each level shows full details when needed

### 4. **Scalability**
- Sidebar only shows parents (not overwhelming)
- Details load on-demand
- Works with deep hierarchies (5+ levels)

## Comparison with Tree View

| Feature | Parent-Child Navigation | Tree View |
|---------|------------------------|-----------|
| **Sidebar** | Shows parent instances | Shows resource kinds |
| **Main Page** | Individual resource details | All resources in tree |
| **Children** | Table below parent details | Expandable tree nodes |
| **Navigation** | Click to drill down | Expand/collapse in place |
| **Best For** | Investigating specific resources | Overview of all relationships |

## Tips

1. **Start with Overview**: Use Composite Resources page (tree view) to see all relationships
2. **Drill Down**: Click specific resources in sidebar to investigate
3. **Follow the Red**: Color-coded status helps identify problem resources quickly
4. **Use Breadcrumb**: Quickly return to composite resources list
5. **Deep Hierarchies**: Keep clicking children to explore nested structures

## Future Enhancements

- Add "View in Tree" button to jump to resource in tree view
- Show parent in detail page (breadcrumb trail of ancestry)
- Add sibling navigation (previous/next child buttons)
- Cache resources globally to avoid repeated fetches
- Add search/filter in sidebar parent list
- Show child count badge in sidebar
