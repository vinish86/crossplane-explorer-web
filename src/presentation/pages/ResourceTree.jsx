import {
  Box,
  Text,
  VStack,
  HStack,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiChevronRight, FiChevronDown } from 'react-icons/fi';
import { useAppContext } from '../providers/AppProvider.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { getSyncedStatus, getReadyStatus } from '../utils/resourceStatus.js';

export const ResourceTree = () => {
  const { kubernetesRepository, selectedContext } = useAppContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [treeData, setTreeData] = useState([]);
  const [expandedNodes, setExpandedNodes] = useState(new Set());

  useEffect(() => {
    loadResourceTree();
  }, [selectedContext]);

  const loadResourceTree = async () => {
    if (!selectedContext) {
      setTreeData([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const contextName = typeof selectedContext === 'string' ? selectedContext : selectedContext.name || selectedContext;

      // Fetch Claims, XRs, and MRs in parallel
      const [claimsResult, xrsResult, mrsResult] = await Promise.all([
        fetchClaims(contextName),
        fetchCompositeResources(contextName),
        fetchManagedResources(contextName)
      ]);

      const claims = claimsResult || [];
      const xrs = xrsResult || [];
      const mrs = mrsResult || [];

      // Build tree structure: Claims -> XRs -> MRs
      const tree = buildTree(claims, xrs, mrs);
      
      console.log('Resource Tree Debug:', {
        claimsCount: claims.length,
        xrsCount: xrs.length,
        mrsCount: mrs.length,
        treeNodes: tree.length,
        firstClaim: claims[0] ? {
          name: claims[0].name,
          namespace: claims[0].namespace
        } : null,
        firstXR: xrs[0] ? {
          name: xrs[0].name,
          claimRef: xrs[0].claimRef,
          ownerReferences: xrs[0].ownerReferences,
          resourceRefs: xrs[0].resourceRefs
        } : null
      });
      
      setTreeData(tree);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const fetchClaims = async (contextName) => {
    try {
      const { GetClaimsUseCase } = await import('../../domain/usecases/GetClaimsUseCase.js');
      const useCase = new GetClaimsUseCase(kubernetesRepository);
      const result = await useCase.execute(contextName, 200, null);
      return result.items || [];
    } catch (error) {
      console.warn('Failed to fetch claims:', error);
      return [];
    }
  };

  const fetchCompositeResources = async (contextName) => {
    try {
      const { GetCompositeResourcesUseCase } = await import('../../domain/usecases/GetCompositeResourcesUseCase.js');
      const useCase = new GetCompositeResourcesUseCase(kubernetesRepository);
      const result = await useCase.execute(contextName, 200, null, null);
      return result.items || [];
    } catch (error) {
      console.warn('Failed to fetch composite resources:', error);
      return [];
    }
  };

  const fetchManagedResources = async (contextName) => {
    try {
      const { GetManagedResourcesUseCase } = await import('../../domain/usecases/GetManagedResourcesUseCase.js');
      const useCase = new GetManagedResourcesUseCase(kubernetesRepository);
      const result = await useCase.execute(contextName, 200, null);
      return result.items || [];
    } catch (error) {
      console.warn('Failed to fetch managed resources:', error);
      return [];
    }
  };

  const buildTree = (claims, xrs, mrs) => {
    const tree = [];

    // Process each claim
    claims.forEach(claim => {
      const claimNode = {
        id: `claim-${claim.uid}`,
        type: 'claim',
        resource: claim,
        children: []
      };

      // Find XRs that reference this claim
      const claimXRs = xrs.filter(xr => {
        const claimRef = xr.claimRef;
        return claimRef && claimRef.name === claim.name && claimRef.namespace === claim.namespace;
      });

      // Build XR subtrees
      claimXRs.forEach(xr => {
        const xrNode = buildXRNode(xr, xrs, mrs);
        claimNode.children.push(xrNode);
      });

      tree.push(claimNode);
    });

    // Auto-expand all claims by default
    const autoExpand = new Set();
    tree.forEach(claimNode => {
      autoExpand.add(claimNode.id);
    });
    setExpandedNodes(autoExpand);

    return tree;
  };

  const buildXRNode = (xr, allXRs, allMRs) => {
    const xrNode = {
      id: `xr-${xr.uid}`,
      type: 'xr',
      resource: xr,
      children: []
    };

    // Find child XRs (those that have this XR as owner)
    const childXRs = allXRs.filter(childXR => {
      const ownerRefs = childXR.ownerReferences || [];
      return ownerRefs.some(owner => owner.uid === xr.uid);
    });

    // Find MRs (from resourceRefs)
    const resourceRefs = xr.resourceRefs || [];
    const mrs = allMRs.filter(mr => {
      return resourceRefs.some(ref => 
        ref.name === mr.name && 
        (!ref.namespace || ref.namespace === mr.namespace)
      );
    });

    // Debug logging for first XR
    if (xr.name && xr.name.includes('r5hzn')) {
      console.log('Building XR Node:', {
        xrName: xr.name,
        xrUid: xr.uid,
        ownerReferences: xr.ownerReferences,
        resourceRefs: xr.resourceRefs,
        foundChildXRs: childXRs.length,
        childXRNames: childXRs.map(c => c.name),
        foundMRs: mrs.length,
        mrNames: mrs.map(m => m.name),
        allXRsCount: allXRs.length,
        allMRsCount: allMRs.length
      });
    }

    // Add child XRs
    childXRs.forEach(childXR => {
      const childNode = buildXRNode(childXR, allXRs, allMRs);
      xrNode.children.push(childNode);
    });

    // Add MRs
    mrs.forEach(mr => {
      xrNode.children.push({
        id: `mr-${mr.uid}`,
        type: 'mr',
        resource: mr,
        children: []
      });
    });

    return xrNode;
  };

  const toggleNode = (nodeId, e) => {
    e?.stopPropagation();
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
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
    if (conditions && conditions.length > 0) {
      for (const cond of conditions) {
        if (cond.status === 'False' && cond.message) {
          return cond.message;
        }
      }
      for (const cond of conditions) {
        if (cond.status === 'True' && cond.reason) {
          return cond.reason;
        }
      }
    }
    
    const ready = getReadyStatus(conditions);
    const synced = getSyncedStatus(conditions);
    return ready?.text || synced?.text || '-';
  };

  const getStatusColor = (syncedValue, readyValue) => {
    if (syncedValue === 'True' && readyValue === 'True') return 'green.600';
    if (syncedValue === 'False' || readyValue === 'False') return 'red.600';
    return 'gray.600';
  };

  const handleResourceClick = (resource, type) => {
    // Navigate to appropriate detail view based on type
    if (type === 'claim') {
      navigate(`/claims`);
    } else if (type === 'xr') {
      navigate(`/composite-resources`);
    } else if (type === 'mr') {
      navigate(`/managed-resources`);
    }
  };

  const renderTreeNode = (node, level = 0, isLast = false, prefix = '') => {
    const { resource, children, type, id } = node;
    const hasChildren = children && children.length > 0;
    const isExpanded = expandedNodes.has(id);

    const syncedValue = getSyncedValue(resource.conditions);
    const readyValue = getReadyValue(resource.conditions);
    const statusMessage = getStatusMessage(resource.conditions);
    const statusColor = getStatusColor(syncedValue, readyValue);

    // Build tree prefix
    let treePrefix = '';
    if (level > 0) {
      treePrefix = prefix + (isLast ? '└─ ' : '├─ ');
    }

    const rows = [];

    // Current row
    rows.push(
      <Box
        key={id}
        cursor="pointer"
        _hover={{ bg: 'gray.50', _dark: { bg: 'gray.700' } }}
        onClick={() => handleResourceClick(resource, type)}
      >
        <HStack
          spacing={2}
          py={2}
          px={3}
          fontFamily="monospace"
          fontSize="sm"
        >
          {/* Tree structure */}
          <Text as="span" color="gray.400" _dark={{ color: 'gray.500' }} minW="20px">
            {treePrefix}
          </Text>

          {/* Expand/Collapse */}
          {hasChildren && (
            <Box
              as="span"
              color="blue.600"
              _dark={{ color: 'blue.400' }}
              cursor="pointer"
              onClick={(e) => toggleNode(id, e)}
              minW="20px"
            >
              {isExpanded ? <FiChevronDown /> : <FiChevronRight />}
            </Box>
          )}
          {!hasChildren && <Box minW="20px" />}

          {/* Resource name */}
          <Text as="span" fontWeight={level === 0 ? 'bold' : 'normal'} flex={1}>
            {resource.kind}/{resource.name}
          </Text>

          {/* Status indicators */}
          <HStack spacing={4} fontFamily="monospace" fontSize="xs">
            <Text color={statusColor} _dark={{ color: statusColor }} minW="50px" textAlign="center">
              {syncedValue}
            </Text>
            <Text color={statusColor} _dark={{ color: statusColor }} minW="50px" textAlign="center">
              {readyValue}
            </Text>
            <Text color={statusColor} _dark={{ color: statusColor }} minW="150px" noOfLines={1}>
              {statusMessage}
            </Text>
          </HStack>
        </HStack>
      </Box>
    );

    // Render children if expanded
    if (hasChildren && isExpanded) {
      const childPrefix = prefix + (isLast ? '   ' : '│  ');
      children.forEach((child, idx) => {
        const childRows = renderTreeNode(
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

  if (loading) {
    return <LoadingSpinner message="Loading resource tree..." />;
  }

  if (error) {
    return (
      <Box p={6}>
        <Box
          p={6}
          bg="red.50"
          _dark={{ bg: 'red.900', borderColor: 'red.700', color: 'red.100' }}
          border="1px"
          borderColor="red.200"
          borderRadius="md"
          color="red.800"
        >
          <Text fontWeight="bold" mb={2}>Error</Text>
          <Text>{error}</Text>
        </Box>
      </Box>
    );
  }

  if (treeData.length === 0) {
    return (
      <Box p={6} textAlign="center">
        <Text color="gray.500">No claims found</Text>
      </Box>
    );
  }

  const allRows = [];
  treeData.forEach((node, idx) => {
    const rows = renderTreeNode(node, 0, idx === treeData.length - 1, '');
    allRows.push(...rows);
  });

  return (
    <Box>
      <Text fontSize="2xl" fontWeight="bold" mb={6}>Resource Tree</Text>

      {/* Header */}
      <HStack
        spacing={2}
        py={2}
        px={3}
        bg="gray.50"
        _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}
        borderBottom="2px"
        borderColor="gray.300"
        fontFamily="monospace"
        fontSize="xs"
        fontWeight="bold"
        textTransform="uppercase"
      >
        <Text minW="20px"></Text>
        <Text minW="20px"></Text>
        <Text flex={1}>NAME</Text>
        <HStack spacing={4}>
          <Text minW="50px" textAlign="center">SYNCED</Text>
          <Text minW="50px" textAlign="center">READY</Text>
          <Text minW="150px">STATUS</Text>
        </HStack>
      </HStack>

      {/* Tree rows */}
      <VStack align="stretch" spacing={0}>
        {allRows}
      </VStack>
    </Box>
  );
};
