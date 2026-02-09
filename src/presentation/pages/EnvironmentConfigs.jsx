import {
  Box,
  Text,
  HStack,
} from '@chakra-ui/react';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../providers/AppProvider.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { ResourceDetails } from '../components/common/ResourceDetails.jsx';

export const EnvironmentConfigs = () => {
  const location = useLocation();
  const { kubernetesRepository, selectedContext } = useAppContext();
  const [loading, setLoading] = useState(true);
  const [selectedResource, setSelectedResource] = useState(null);
  const [navigationHistory, setNavigationHistory] = useState([]);
  const [useAutoHeight, setUseAutoHeight] = useState(false);
  const tableContainerRef = useRef(null);

  // Handle query parameters to auto-select resource and close on route changes
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const name = searchParams.get('name');
    const namespace = searchParams.get('namespace');
    
    if (name) {
      // Auto-select the resource from query params
      setSelectedResource({
        name,
        namespace: namespace || null,
        kind: 'EnvironmentConfig',
        apiVersion: 'apiextensions.crossplane.io/v1alpha1'
      });
    } else {
      // Close resource detail when route changes without params
      setSelectedResource(null);
      setNavigationHistory([]);
    }
  }, [location.pathname, location.search]);

  // Server-side pagination fetch function
  const fetchEnvironmentConfigs = useCallback(async (page, limit) => {
    console.log('[EnvironmentConfigs] fetchEnvironmentConfigs called', { page, limit, selectedContext });
    
    if (!selectedContext) {
      console.log('[EnvironmentConfigs] No selectedContext, returning empty');
      return { items: [], totalCount: 0 };
    }
    
    const contextName = typeof selectedContext === 'string' ? selectedContext : selectedContext.name || selectedContext;
    const apiVersion = 'apiextensions.crossplane.io/v1alpha1';
    const kind = 'EnvironmentConfig';
    
    console.log('[EnvironmentConfigs] Fetching with params:', { contextName, apiVersion, kind, limit });
    
    try {
      const result = await kubernetesRepository.getResources(apiVersion, kind, null, contextName, limit, null);
      console.log('[EnvironmentConfigs] Raw result from API:', result);
      
      const items = result.items || [];
      console.log('[EnvironmentConfigs] Items count:', items.length);
      
      // Transform items to match the expected format
      const transformedItems = items.map(config => ({
        name: config.metadata?.name || 'unknown',
        namespace: config.metadata?.namespace || null,
        uid: config.metadata?.uid || '',
        creationTimestamp: config.metadata?.creationTimestamp || '',
        labels: config.metadata?.labels || {},
        data: config.data || {},
        spec: config.spec || {},
        status: config.status || {},
        apiVersion: apiVersion,
        kind: kind,
      }));
      
      console.log('[EnvironmentConfigs] Transformed items:', transformedItems);
      
      // Estimate total count
      let estimatedTotal = null;
      if (result.remainingItemCount !== null && result.remainingItemCount !== undefined) {
        estimatedTotal = transformedItems.length + result.remainingItemCount;
      } else if (result.continueToken) {
        estimatedTotal = (page * limit) + 1;
      } else if (transformedItems.length === limit) {
        estimatedTotal = (page * limit) + 1;
      } else {
        estimatedTotal = (page - 1) * limit + transformedItems.length;
      }
      
      console.log('[EnvironmentConfigs] Returning:', { itemsCount: transformedItems.length, estimatedTotal });
      
      return {
        items: transformedItems,
        totalCount: estimatedTotal,
        continueToken: result.continueToken || null
      };
    } catch (err) {
      console.error('[EnvironmentConfigs] Error fetching:', err);
      throw new Error(`Failed to fetch environment configs: ${err.message}`);
    }
  }, [kubernetesRepository, selectedContext]);

  // Initial load
  useEffect(() => {
    if (!selectedContext) {
      setLoading(false);
      return;
    }
    setLoading(false);
  }, [selectedContext]);

  useEffect(() => {
    if (!selectedResource || !tableContainerRef.current) {
      setUseAutoHeight(false);
      return;
    }

    const checkTableHeight = () => {
      const container = tableContainerRef.current;
      if (!container) return;
      
      const viewportHeight = window.innerHeight;
      const halfViewport = (viewportHeight - 100) * 0.5;
      const tableHeight = container.scrollHeight;
      
      setUseAutoHeight(tableHeight > halfViewport);
    };

    checkTableHeight();
    const resizeObserver = new ResizeObserver(checkTableHeight);
    resizeObserver.observe(tableContainerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [selectedResource, loading]);

  const handleRowClick = (item) => {
    const clickedResource = {
      apiVersion: item.apiVersion || 'apiextensions.crossplane.io/v1alpha1',
      kind: item.kind || 'EnvironmentConfig',
      name: item.name,
      namespace: item.namespace || null,
    };

    if (selectedResource && 
        selectedResource.name === clickedResource.name &&
        selectedResource.kind === clickedResource.kind &&
        selectedResource.apiVersion === clickedResource.apiVersion &&
        selectedResource.namespace === clickedResource.namespace) {
      setSelectedResource(null);
      setNavigationHistory([]);
      return;
    }

    setNavigationHistory([]);
    setSelectedResource(clickedResource);
  };

  const handleClose = () => {
    setSelectedResource(null);
    setNavigationHistory([]);
  };

  const handleNavigate = (resource) => {
    setNavigationHistory(prev => [...prev, selectedResource]);
    setSelectedResource(resource);
  };

  const handleBack = () => {
    if (navigationHistory.length > 0) {
      const previous = navigationHistory.at(-1);
      setNavigationHistory(prev => prev.slice(0, -1));
      setSelectedResource(previous);
    } else {
      setSelectedResource(null);
    }
  };

  const columns = [
    {
      header: 'Name',
      accessor: 'name',
      minWidth: '200px',
    },
    {
      header: 'Namespace',
      accessor: 'namespace',
      minWidth: '150px',
      render: (row) => row.namespace || '-',
    },
    {
      header: 'Age',
      accessor: 'creationTimestamp',
      minWidth: '100px',
      render: (row) => {
        if (!row.creationTimestamp) return '-';
        const now = new Date();
        const created = new Date(row.creationTimestamp);
        const diffMs = now - created;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffDays > 0) return `${diffDays}d`;
        if (diffHours > 0) return `${diffHours}h`;
        if (diffMins > 0) return `${diffMins}m`;
        return '<1m';
      }
    },
  ];

  return (
    <Box
      display="flex"
      flexDirection="column"
      position="relative"
    >
      <HStack justify="space-between" mb={6}>
        <Text fontSize="2xl" fontWeight="bold">Environment Configs</Text>
      </HStack>

      <Box
        display="flex"
        flexDirection="column"
        gap={4}
      >
        <Box
          ref={tableContainerRef}
          flex={selectedResource ? (useAutoHeight ? '0 0 50%' : '0 0 auto') : '1'}
          display="flex"
          flexDirection="column"
          minH={0}
          maxH={selectedResource && useAutoHeight ? '50vh' : 'none'}
          overflowY={selectedResource && useAutoHeight ? 'auto' : 'visible'}
        >
          <DataTable
              data={[]}
              columns={columns}
              searchableFields={['name']}
              itemsPerPage={20}
              onRowClick={handleRowClick}
              fetchData={fetchEnvironmentConfigs}
              serverSidePagination={true}
              loading={loading}
            />
        </Box>
        
        {selectedResource && (
          <Box
            flex="1"
            display="flex"
            flexDirection="column"
            mb={8}
          >
            <ResourceDetails
                resource={selectedResource}
                onClose={handleClose}
                onNavigate={handleNavigate}
                onBack={navigationHistory.length > 0 ? handleBack : undefined}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
};
