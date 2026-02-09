import {
  Box,
  Text,
  VStack,
  HStack,
  Input,
  Button,
  Select,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiChevronRight, FiChevronDown, FiCircle, FiRefreshCw } from 'react-icons/fi';
import { useAppContext } from '../providers/AppProvider.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';

export const DeploymentFlow = () => {
  const { kubernetesRepository, selectedContext } = useAppContext();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [treeData, setTreeData] = useState([]);
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [availableKinds, setAvailableKinds] = useState([]);
  const [allComposites, setAllComposites] = useState([]);
  const [allManagedResources, setAllManagedResources] = useState([]);

  const loadData = async () => {
    if (!selectedContext) {
      console.log('[DeploymentFlow] No context, skipping load');
      setLoading(false);
      return;
    }

    try {
      console.log('[DeploymentFlow] Starting to load data...');
      setLoading(true);
      setError(null);

      const contextName = typeof selectedContext === 'string' ? selectedContext : selectedContext.name || selectedContext;
      console.log('[DeploymentFlow] Context name:', contextName);

      // Fetch composites
      console.log('[DeploymentFlow] Fetching composites...');
      const { GetCompositeResourcesUseCase } = await import('../../domain/usecases/GetCompositeResourcesUseCase.js');
      const compositeUseCase = new GetCompositeResourcesUseCase(kubernetesRepository);
      const compositesResult = await compositeUseCase.execute(contextName, 200, null, null);
      const composites = compositesResult.items || [];
      console.log('[DeploymentFlow] Fetched composites:', composites.length);

      // Fetch managed resources
      console.log('[DeploymentFlow] Fetching managed resources...');
      const { GetManagedResourcesUseCase } = await import('../../domain/usecases/GetManagedResourcesUseCase.js');
      const managedUseCase = new GetManagedResourcesUseCase(kubernetesRepository);
      const managedResult = await managedUseCase.execute(contextName, null, false);
      const mrs = managedResult.items || [];
      console.log('[DeploymentFlow] Fetched managed resources:', mrs.length);

      setAllComposites(composites);
      setAllManagedResources(mrs);

      // Extract kinds
      const kinds = new Set();
      composites.forEach(c => kinds.add(c.kind));
      mrs.forEach(m => kinds.add(m.kind));
      setAvailableKinds(Array.from(kinds).sort());

      // Build tree
      console.log('[DeploymentFlow] Building tree...');
      const tree = buildTree(composites, mrs);
      console.log('[DeploymentFlow] Tree built with nodes:', tree.length);
      
      setTreeData(tree);
      
      // Start with all nodes collapsed/minimized
      setExpandedNodes(new Set());

      setLoading(false);
    } catch (err) {
      console.error('[DeploymentFlow] Error:', err);
      setError(err.message || 'Failed to load resource tree');
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('[DeploymentFlow] useEffect triggered, selectedContext:', selectedContext);
    loadData();
  }, [selectedContext, kubernetesRepository]);

  const buildTree = (composites, mrs) => {
    const tree = [];

    // Group by claimRef
    const claimsMap = new Map();
    composites.forEach(comp => {
      const claimRef = comp.claimRef;
      if (claimRef && claimRef.name && claimRef.namespace) {
        const key = `${claimRef.kind}|${claimRef.name}|${claimRef.namespace}`;
        if (!claimsMap.has(key)) {
          claimsMap.set(key, { claimRef, composites: [] });
        }
        claimsMap.get(key).composites.push(comp);
      }
    });

    // Create claim nodes
    for (const [key, { claimRef, composites: claimComps }] of claimsMap.entries()) {
      tree.push({
        id: `claim-${key}`,
        type: 'claim',
        label: `[Claim] ${claimRef.kind} / ${claimRef.name} (${claimRef.namespace})`,
        resource: claimRef,
        children: claimComps.map(c => buildXRNode(c, composites, mrs)),
        healthStatus: 'green'
      });
    }

    // Find orphan XRs
    const orphans = composites.filter(c => 
      !c.claimRef && (!c.ownerReferences || c.ownerReferences.length === 0)
    );

    orphans.forEach(xr => {
      tree.push(buildXRNode(xr, composites, mrs));
    });

    return tree;
  };

  const buildXRNode = (xr, allComposites, allMRs) => {
    const children = [];
    const refs = xr.resourceRefs || [];
    
    console.log(`[buildXRNode] XR: ${xr.kind}/${xr.name}, resourceRefs:`, refs.length);

    refs.forEach(ref => {
      console.log(`[buildXRNode] Processing ref:`, ref);
      const isComposite = ref.kind && ref.kind.startsWith('X');
      if (isComposite) {
        const childXR = allComposites.find(c => c.name === ref.name);
        console.log(`[buildXRNode] Looking for child XR ${ref.name}, found:`, !!childXR);
        if (childXR) {
          children.push(buildXRNode(childXR, allComposites, allMRs));
        }
      } else {
        console.log(`[buildXRNode] Looking for MR ${ref.kind}/${ref.name} in ${allMRs.length} MRs`);
        const mr = allMRs.find(m => {
          const nameMatch = m.name === ref.name;
          const namespaceMatch = !ref.namespace || m.namespace === ref.namespace;
          console.log(`[buildXRNode] Checking MR ${m.kind}/${m.name} (ns: ${m.namespace}), nameMatch: ${nameMatch}, namespaceMatch: ${namespaceMatch}`);
          return nameMatch && namespaceMatch;
        });
        console.log(`[buildXRNode] Found MR:`, !!mr);
        if (mr) {
          children.push({
            id: `mr-${mr.uid || mr.name}`,
            type: 'mr',
            label: `[MR] ${mr.kind} / ${mr.name}`,
            resource: mr,
            children: [],
            healthStatus: getHealthStatus(mr.conditions)
          });
        }
      }
    });

    console.log(`[buildXRNode] Built XR node with ${children.length} children`);

    return {
      id: `xr-${xr.uid}`,
      type: 'xr',
      label: `[XR] ${xr.kind} / ${xr.name}`,
      resource: xr,
      children,
      healthStatus: getHealthStatus(xr.conditions)
    };
  };

  const getHealthStatus = (conditions) => {
    if (!conditions || conditions.length === 0) return 'unknown';
    const hasFail = conditions.some(c => 
      (c.type === 'Ready' || c.type === 'Synced') && c.status !== 'True'
    );
    if (hasFail) return 'red';
    const hasTrue = conditions.some(c => 
      (c.type === 'Ready' || c.type === 'Synced') && c.status === 'True'
    );
    return hasTrue ? 'green' : 'unknown';
  };

  const handleToggle = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleResourceClick = (resource, type) => {
    // Create query parameters to open the resource detail panel
    const params = new URLSearchParams();
    
    if (type === 'claim') {
      // For claims, navigate to claims page with the resource selected
      params.set('name', resource.name);
      params.set('namespace', resource.namespace);
      params.set('kind', resource.kind);
      navigate(`/claims?${params.toString()}`);
    } else if (type === 'xr') {
      // For XRs, navigate to composite-resources page with the resource selected
      params.set('name', resource.name);
      params.set('kind', resource.kind);
      if (resource.apiVersion) {
        params.set('apiVersion', resource.apiVersion);
      }
      navigate(`/composite-resources?${params.toString()}`);
    } else if (type === 'mr') {
      // For MRs, navigate to managed-resources page with the resource selected
      params.set('name', resource.name);
      params.set('kind', resource.kind);
      if (resource.namespace) {
        params.set('namespace', resource.namespace);
      }
      if (resource.apiVersion) {
        params.set('apiVersion', resource.apiVersion);
      }
      navigate(`/managed-resources?${params.toString()}`);
    }
  };

  const getHealthIcon = (status) => {
    const colors = {
      red: '#E53E3E',
      orange: '#DD6B20',
      green: '#38A169',
      unknown: '#A0AEC0'
    };
    return (
      <Box as="span" style={{ color: colors[status] || colors.unknown }}>
        <FiCircle size={12} />
      </Box>
    );
  };

  const renderNode = (node, level = 0, isLast = false, prefix = '') => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;

    const rows = [];
    
    // Current node row
    rows.push(
      <Box
        key={node.id}
        position="relative"
        cursor="pointer"
        _hover={{ 
          bg: 'blue.50', 
          _dark: { bg: 'gray.700' },
          borderLeftColor: 'blue.400'
        }}
        transition="all 0.2s"
        onClick={() => handleResourceClick(node.resource, node.type)}
        borderLeft={level > 0 ? '3px solid' : 'none'}
        borderColor="gray.300"
        _dark={{ borderColor: 'gray.600' }}
        ml={level > 0 ? `${level * 28}px` : 0}
        borderBottom="1px solid"
        borderBottomColor="gray.100"
        _dark={{ borderBottomColor: 'gray.700' }}
        _last={{ borderBottom: 'none' }}
      >
        <HStack 
          spacing={3} 
          py={3} 
          px={4}
          align="center"
        >
          {/* Expand/Collapse Icon */}
          {hasChildren ? (
            <Box
              as="button"
              color="blue.600"
              _dark={{ color: 'blue.400' }}
              cursor="pointer"
              onClick={(e) => {
                e.stopPropagation();
                handleToggle(node.id);
              }}
              w="24px"
              h="24px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              borderRadius="md"
              bg="gray.100"
              _dark={{ bg: 'gray.700' }}
              _hover={{ 
                bg: 'blue.100', 
                _dark: { bg: 'blue.900' },
                transform: 'scale(1.1)'
              }}
              transition="all 0.2s"
            >
              {isExpanded ? <FiChevronDown size={16} /> : <FiChevronRight size={16} />}
            </Box>
          ) : (
            <Box w="24px" />
          )}

          {/* Health indicator */}
          <Box 
            w="20px" 
            h="20px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            borderRadius="full"
            bg={
              node.healthStatus === 'red' ? 'red.50' :
              node.healthStatus === 'orange' ? 'orange.50' :
              node.healthStatus === 'green' ? 'green.50' :
              'gray.50'
            }
            _dark={{
              bg: node.healthStatus === 'red' ? 'red.900' :
                  node.healthStatus === 'orange' ? 'orange.900' :
                  node.healthStatus === 'green' ? 'green.900' :
                  'gray.700'
            }}
          >
            {getHealthIcon(node.healthStatus)}
          </Box>

          {/* Resource label with type badge */}
          <HStack spacing={3} flex={1}>
            <Box
              px={2.5}
              py={1}
              borderRadius="md"
              fontWeight="semibold"
              fontSize="xs"
              textTransform="uppercase"
              letterSpacing="wide"
              bg={
                node.type === 'claim' ? 'purple.500' :
                node.type === 'xr' ? 'blue.500' :
                'green.500'
              }
              color="white"
              boxShadow="sm"
            >
              {node.type === 'claim' ? 'Claim' : node.type === 'xr' ? 'XR' : 'MR'}
            </Box>
            <VStack align="start" spacing={0} flex={1}>
              <Text 
                fontSize="sm" 
                fontWeight={level === 0 ? 'semibold' : 'medium'}
                color="gray.800"
                _dark={{ color: 'gray.100' }}
              >
                {node.label.replace(/^\[(Claim|XR|MR)\]\s*/, '').split(' / ')[1] || node.label.replace(/^\[(Claim|XR|MR)\]\s*/, '')}
              </Text>
              <Text 
                fontSize="xs" 
                color="gray.500"
                _dark={{ color: 'gray.400' }}
              >
                {node.label.replace(/^\[(Claim|XR|MR)\]\s*/, '').split(' / ')[0]}
              </Text>
            </VStack>
            {hasChildren && (
              <Box
                px={2}
                py={0.5}
                borderRadius="full"
                bg="gray.100"
                _dark={{ bg: 'gray.700' }}
              >
                <Text fontSize="xs" fontWeight="medium" color="gray.600" _dark={{ color: 'gray.300' }}>
                  {node.children.length}
                </Text>
              </Box>
            )}
          </HStack>
        </HStack>
      </Box>
    );

    // Render children if expanded
    if (isExpanded && hasChildren) {
      node.children.forEach((child, idx) => {
        const childRows = renderNode(
          child, 
          level + 1, 
          idx === node.children.length - 1,
          ''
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
        <Box p={6} bg="red.50" border="1px" borderColor="red.200" borderRadius="md" color="red.800">
          <Text fontWeight="bold" mb={2}>Error</Text>
          <Text>{error}</Text>
        </Box>
      </Box>
    );
  }

  const allRows = [];
  treeData.forEach((node, idx) => {
    const rows = renderNode(node, 0, idx === treeData.length - 1, '');
    allRows.push(...rows);
  });

  return (
    <Box h="100vh" display="flex" flexDirection="column" overflow="hidden">
      {/* Header */}
      <Box 
        px={6} 
        py={4} 
        borderBottom="1px" 
        borderColor="gray.200"
        _dark={{ borderColor: 'gray.700', bg: 'gray.800' }}
        bg="white"
        flexShrink={0}
      >
        <HStack justify="space-between" align="center">
          <VStack align="start" spacing={0.5}>
            <Text fontSize="2xl" fontWeight="bold">Resource Tree</Text>
            <Text fontSize="sm" color="gray.600" _dark={{ color: 'gray.400' }}>
              Hierarchical view of Claims → Composite Resources → Managed Resources
            </Text>
          </VStack>
          <Button 
            size="md"
            leftIcon={<FiRefreshCw />}
            onClick={loadData}
            isLoading={loading}
            colorScheme="blue"
            variant="outline"
          >
            Refresh
          </Button>
        </HStack>
      </Box>

      {/* Tree Content */}
      <Box 
        flex={1} 
        overflow="auto" 
        bg="gray.50"
        _dark={{ bg: 'gray.900' }}
      >
        {allRows.length > 0 ? (
          <Box 
            maxW="1400px" 
            mx="auto" 
            p={6}
          >
            <Box 
              bg="white" 
              _dark={{ bg: 'gray.800' }}
              border="1px" 
              borderColor="gray.200" 
              _dark={{ borderColor: 'gray.700' }}
              borderRadius="lg" 
              overflow="hidden"
              boxShadow="sm"
            >
              <VStack align="stretch" spacing={0}>
                {allRows}
              </VStack>
            </Box>
          </Box>
        ) : (
          <Box 
            maxW="1400px" 
            mx="auto" 
            p={6}
          >
            <Box 
              bg="white" 
              _dark={{ bg: 'gray.800' }}
              border="1px" 
              borderColor="gray.200" 
              _dark={{ borderColor: 'gray.700' }}
              borderRadius="lg" 
              p={12} 
              textAlign="center"
              boxShadow="sm"
            >
              <Box 
                w="64px" 
                h="64px" 
                bg="gray.100" 
                _dark={{ bg: 'gray.700' }}
                borderRadius="full" 
                display="flex" 
                alignItems="center" 
                justifyContent="center" 
                mx="auto" 
                mb={4}
              >
                <FiCircle size={32} color="gray.400" />
              </Box>
              <Text fontSize="lg" fontWeight="semibold" color="gray.700" _dark={{ color: 'gray.200' }} mb={3}>
                No resources found
              </Text>
              <VStack spacing={2} color="gray.500" _dark={{ color: 'gray.400' }} fontSize="sm">
                <Text>• No Claims with associated Composite Resources</Text>
                <Text>• No orphan Composite Resources (XRs without claimRef/ownerReferences)</Text>
              </VStack>
              <Button 
                mt={6}
                leftIcon={<FiRefreshCw />}
                onClick={loadData}
                colorScheme="blue"
                variant="outline"
                size="sm"
              >
                Refresh to check again
              </Button>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
