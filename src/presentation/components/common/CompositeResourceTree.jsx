import {
  Box,
  Text,
  Grid,
} from '@chakra-ui/react';
import { useState } from 'react';
import { getSyncedStatus, getReadyStatus } from '../../utils/resourceStatus.js';

export const CompositeResourceTree = ({ resources, onResourceClick, selectedResource }) => {
  const [expandedNodes, setExpandedNodes] = useState(new Set());

  // Build parent-child relationship map
  const buildTree = () => {
    const parents = [];
    const childrenMap = new Map();

    // Separate parents and children
    resources.forEach(resource => {
      const ownerRefs = resource.ownerReferences || [];
      
      if (ownerRefs.length === 0) {
        // This is a parent (no owner references)
        parents.push(resource);
        if (!childrenMap.has(resource.uid)) {
          childrenMap.set(resource.uid, []);
        }
      } else {
        // This is a child - add to its parent's children
        ownerRefs.forEach(owner => {
          if (!childrenMap.has(owner.uid)) {
            childrenMap.set(owner.uid, []);
          }
          childrenMap.get(owner.uid).push(resource);
        });
      }
    });

    return { parents, childrenMap };
  };

  const { parents, childrenMap } = buildTree();

  const toggleNode = (uid, e) => {
    e.stopPropagation();
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(uid)) {
        newSet.delete(uid);
      } else {
        newSet.add(uid);
      }
      return newSet;
    });
  };

  const getSyncedValue = (conditions) => {
    const synced = getSyncedStatus(conditions);
    if (!synced) return '-';
    return synced.text === 'Synced' ? 'True' : 'False';
  };

  const getReadyValue = (conditions) => {
    const ready = getReadyStatus(conditions);
    if (!ready) return '-';
    return ready.text === 'Ready' ? 'True' : 'False';
  };

  const getStatusMessage = (conditions) => {
    const ready = getReadyStatus(conditions);
    const synced = getSyncedStatus(conditions);
    
    // Look for a condition with a message
    if (conditions && conditions.length > 0) {
      for (const cond of conditions) {
        if (cond.status === 'False' && cond.message) {
          return cond.message;
        }
      }
      // If no error messages, show positive status
      for (const cond of conditions) {
        if (cond.status === 'True' && cond.reason) {
          return cond.reason;
        }
      }
    }
    
    return ready?.text || synced?.text || '-';
  };

  const getStatusColor = (syncedValue, readyValue) => {
    if (syncedValue === 'True' && readyValue === 'True') return 'green.600';
    if (syncedValue === 'False' || readyValue === 'False') return 'red.600';
    return 'gray.600';
  };

  const isSelected = (resource) => {
    if (!selectedResource) return false;
    return selectedResource.name === resource.name &&
           selectedResource.kind === resource.kind &&
           selectedResource.uid === resource.uid;
  };

  const renderTreeRow = (resource, level = 0, isLast = false, prefix = '') => {
    const children = childrenMap.get(resource.uid) || [];
    const hasChildren = children.length > 0;
    const isExpanded = expandedNodes.has(resource.uid);
    const selected = isSelected(resource);
    
    const syncedValue = getSyncedValue(resource.conditions);
    const readyValue = getReadyValue(resource.conditions);
    const statusMessage = getStatusMessage(resource.conditions);
    const statusColor = getStatusColor(syncedValue, readyValue);

    // Build the tree prefix (like ├─ or └─)
    let treePrefix = '';
    if (level > 0) {
      treePrefix = prefix + (isLast ? '└─ ' : '├─ ');
    }

    const rows = [];
    
    // Current row
    rows.push(
      <Grid
        key={resource.uid}
        templateColumns="minmax(300px, 2fr) 100px 100px 2fr"
        gap={4}
        cursor="pointer"
        bg={selected ? 'blue.50' : 'transparent'}
        _hover={{
          bg: selected ? 'blue.100' : 'gray.50',
          _dark: { bg: selected ? 'blue.900' : 'gray.700' }
        }}
        _dark={{
          bg: selected ? 'blue.900' : 'transparent',
          borderColor: 'gray.700'
        }}
        p={2}
        borderBottom="1px"
        borderColor="gray.100"
        onClick={() => onResourceClick(resource)}
      >
        <Box
          fontFamily="monospace"
          fontSize="sm"
          whiteSpace="pre"
          onClick={hasChildren ? (e) => toggleNode(resource.uid, e) : undefined}
        >
          <Text as="span" color="gray.400" _dark={{ color: 'gray.500' }}>
            {treePrefix}
          </Text>
          <Text as="span" color={hasChildren ? 'blue.600' : 'inherit'} _dark={{ color: hasChildren ? 'blue.400' : 'inherit' }}>
            {hasChildren && (isExpanded ? '▼ ' : '▶ ')}
          </Text>
          <Text as="span" fontWeight={level === 0 ? 'bold' : 'normal'}>
            {resource.kind}/{resource.name}
          </Text>
        </Box>
        <Text fontFamily="monospace" fontSize="sm" textAlign="center" color={statusColor} _dark={{ color: statusColor }}>
          {syncedValue}
        </Text>
        <Text fontFamily="monospace" fontSize="sm" textAlign="center" color={statusColor} _dark={{ color: statusColor }}>
          {readyValue}
        </Text>
        <Text fontSize="sm" color={statusColor} _dark={{ color: statusColor }} noOfLines={2}>
          {statusMessage}
        </Text>
      </Grid>
    );

    // Render children if expanded
    if (hasChildren && isExpanded) {
      const childPrefix = prefix + (isLast ? '   ' : '│  ');
      children.forEach((child, idx) => {
        const childRows = renderTreeRow(
          child,
          level + 1,
          idx === children.length - 1,
          childPrefix
        );
        rows.push(...childRows);
      });
    }

    return rows;
  };

  if (resources.length === 0) {
    return (
      <Box p={8} textAlign="center">
        <Text color="gray.500" fontSize="lg">
          No composite resources found
        </Text>
      </Box>
    );
  }

  if (parents.length === 0) {
    return (
      <Box p={8} textAlign="center">
        <Text color="gray.500" fontSize="lg">
          All resources have parent references. Unable to build tree structure.
        </Text>
        <Text color="gray.400" fontSize="sm" mt={2}>
          Please ensure at least one resource has an empty ownerReferences array.
        </Text>
      </Box>
    );
  }

  const allRows = [];
  parents.forEach((parent, idx) => {
    const rows = renderTreeRow(parent, 0, idx === parents.length - 1, '');
    allRows.push(...rows);
  });

  return (
    <Box overflowX="auto">
      {/* Header */}
      <Grid
        templateColumns="minmax(300px, 2fr) 100px 100px 2fr"
        gap={4}
        bg="gray.50"
        _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}
        p={2}
        borderBottom="2px"
        borderColor="gray.300"
        fontWeight="bold"
        fontSize="xs"
        textTransform="uppercase"
      >
        <Text fontFamily="monospace">NAME</Text>
        <Text fontFamily="monospace" textAlign="center">SYNCED</Text>
        <Text fontFamily="monospace" textAlign="center">READY</Text>
        <Text fontFamily="monospace">STATUS</Text>
      </Grid>
      
      {/* Rows */}
      <Box>
        {allRows}
      </Box>
    </Box>
  );
};
