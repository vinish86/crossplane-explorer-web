import {
  Box,
  Text,
  HStack,
  VStack,
  Button,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Grid,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { FiChevronRight, FiArrowLeft } from 'react-icons/fi';
import { useAppContext } from '../providers/AppProvider.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { ResourceDetails } from '../components/common/ResourceDetails.jsx';
import { getSyncedStatus, getReadyStatus } from '../utils/resourceStatus.js';

export const CompositeResourceDetail = () => {
  const { resourceId } = useParams(); // Will be the resource UID or name
  const navigate = useNavigate();
  const { kubernetesRepository, selectedContext } = useAppContext();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resource, setResource] = useState(null);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    loadResource();
  }, [resourceId, selectedContext]);

  const loadResource = async () => {
    if (!selectedContext || !resourceId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const contextName = typeof selectedContext === 'string' ? selectedContext : selectedContext.name || selectedContext;
      const { GetCompositeResourcesUseCase } = await import('../../domain/usecases/GetCompositeResourcesUseCase.js');
      const useCase = new GetCompositeResourcesUseCase(kubernetesRepository);
      
      // Fetch all resources to find the one we need and its children
      const result = await useCase.execute(contextName, 200, null, null);
      const allResources = result.items || [];

      // Find the resource by UID or name
      const foundResource = allResources.find(r => r.uid === resourceId || r.name === resourceId);
      
      if (!foundResource) {
        setError(`Resource not found: ${resourceId}`);
        setLoading(false);
        return;
      }

      setResource(foundResource);

      // Find children (resources that have this resource as owner)
      const resourceChildren = allResources.filter(r => {
        const ownerRefs = r.ownerReferences || [];
        return ownerRefs.some(owner => owner.uid === foundResource.uid);
      });

      setChildren(resourceChildren);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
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
    
    return ready?.text || synced?.text || '-';
  };

  const getStatusColor = (syncedValue, readyValue) => {
    if (syncedValue === 'True' && readyValue === 'True') return 'green.600';
    if (syncedValue === 'False' || readyValue === 'False') return 'red.600';
    return 'gray.600';
  };

  const handleChildClick = (child) => {
    // Navigate to the child's detail page
    navigate(`/composite-resources/detail/${child.uid}`);
  };

  if (loading) {
    return <LoadingSpinner message="Loading resource..." />;
  }

  if (error) {
    return (
      <Box>
        <Button
          leftIcon={<FiArrowLeft />}
          onClick={() => navigate('/composite-resources')}
          mb={4}
          variant="ghost"
        >
          Back to Composite Resources
        </Button>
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

  if (!resource) {
    return (
      <Box>
        <Button
          leftIcon={<FiArrowLeft />}
          onClick={() => navigate('/composite-resources')}
          mb={4}
          variant="ghost"
        >
          Back to Composite Resources
        </Button>
        <Text>Resource not found</Text>
      </Box>
    );
  }

  return (
    <Box>
      {/* Breadcrumb */}
      <HStack mb={4} spacing={4}>
        <Button
          leftIcon={<FiArrowLeft />}
          onClick={() => navigate('/composite-resources')}
          variant="ghost"
          size="sm"
        >
          Back
        </Button>
        <Breadcrumb separator={<FiChevronRight color="gray.500" />} fontSize="sm">
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/composite-resources">
              Composite Resources
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>
              {resource.kind}/{resource.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
      </HStack>

      {/* Resource Title */}
      <HStack mb={6}>
        <Text fontSize="2xl" fontWeight="bold">
          {resource.kind}/{resource.name}
        </Text>
      </HStack>

      <VStack spacing={6} align="stretch">
        {/* Resource Details */}
        <Box>
          <ResourceDetails
            resource={resource}
            onClose={() => {}}
            hideCloseButton
          />
        </Box>

        {/* Children Section */}
        {children.length > 0 && (
          <Box>
            <Text fontSize="lg" fontWeight="bold" mb={4}>
              Children ({children.length})
            </Text>
            
            <Box
              border="1px"
              borderColor="gray.200"
              _dark={{ borderColor: 'gray.700' }}
              borderRadius="md"
              overflow="hidden"
            >
              {/* Header */}
              <Grid
                templateColumns="minmax(300px, 2fr) 100px 100px 2fr"
                gap={4}
                bg="gray.50"
                _dark={{ bg: 'gray.700', borderColor: 'gray.600' }}
                p={3}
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

              {/* Children Rows */}
              {children.map((child) => {
                const syncedValue = getSyncedValue(child.conditions);
                const readyValue = getReadyValue(child.conditions);
                const statusMessage = getStatusMessage(child.conditions);
                const statusColor = getStatusColor(syncedValue, readyValue);

                return (
                  <Grid
                    key={child.uid}
                    templateColumns="minmax(300px, 2fr) 100px 100px 2fr"
                    gap={4}
                    cursor="pointer"
                    _hover={{
                      bg: 'gray.50',
                      _dark: { bg: 'gray.700' }
                    }}
                    p={3}
                    borderBottom="1px"
                    borderColor="gray.100"
                    _dark={{ borderColor: 'gray.700' }}
                    onClick={() => handleChildClick(child)}
                  >
                    <Text fontFamily="monospace" fontSize="sm" fontWeight="medium">
                      {child.kind}/{child.name}
                    </Text>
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
              })}
            </Box>
          </Box>
        )}

        {children.length === 0 && (
          <Box p={6} bg="gray.50" _dark={{ bg: 'gray.800' }} borderRadius="md" textAlign="center">
            <Text color="gray.600" _dark={{ color: 'gray.400' }}>
              This resource has no children
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
};
