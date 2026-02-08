import { Box, Text, Button, HStack, VStack, Code, Spinner, Badge } from '@chakra-ui/react';
import { FiCopy, FiDownload, FiPause, FiPlay } from 'react-icons/fi';
import { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../providers/AppProvider.jsx';

export const ResourceLogs = ({ resource }) => {
  const { kubernetesRepository, selectedContext } = useAppContext();
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [podInfo, setPodInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const logContainerRef = useRef(null);
  const intervalRef = useRef(null);

  const fetchLogs = async (isInitial = false) => {
    if (isPaused && !isInitial) return;
    
    if (!selectedContext || !resource) {
      setLoading(false);
      return;
    }

    try {
      if (isInitial) {
        setLoading(true);
      }
      setError(null);

      const contextName = typeof selectedContext === 'string' ? selectedContext : selectedContext.name || selectedContext;
      
      // API endpoint
      const params = new URLSearchParams({
        resourceName: resource.name,
        kind: resource.kind,
        context: contextName,
        tailLines: '500' // Last 500 lines
      });

      const response = await fetch(`/api/pods/logs?${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch logs');
      }

      setLogs(data.logs || '');
      setPodInfo({
        podName: data.podName,
        containerName: data.containerName,
        namespace: data.namespace
      });
      
      // Auto-scroll to bottom if enabled
      if (isAutoScrollEnabled && logContainerRef.current && !isInitial) {
        setTimeout(() => {
          if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
          }
        }, 100);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
      setError(err.message);
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchLogs(true);

    // Set up auto-refresh every 3 seconds
    if (!isPaused) {
      intervalRef.current = setInterval(() => {
        fetchLogs(false);
      }, 3000);
    }

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [resource, selectedContext, isPaused, isAutoScrollEnabled]);

  const handlePauseToggle = () => {
    setIsPaused(!isPaused);
    if (isPaused) {
      // Resuming - fetch immediately
      fetchLogs(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(logs);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([logs], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${resource.kind.toLowerCase()}-${resource.name}-logs.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleScroll = () => {
    if (!logContainerRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = logContainerRef.current;
    const isAtBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
    
    // Enable auto-scroll only if user is at the bottom
    setIsAutoScrollEnabled(isAtBottom);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minH="300px">
        <VStack spacing={3}>
          <Spinner size="lg" color="blue.500" />
          <Text color="gray.600" _dark={{ color: 'gray.400' }}>
            Loading logs...
          </Text>
        </VStack>
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={6}>
        <Box
          p={6}
          bg="red.50"
          _dark={{ bg: 'red.900', borderColor: 'red.700' }}
          border="1px"
          borderColor="red.200"
          borderRadius="md"
        >
          <Text fontWeight="bold" color="red.800" _dark={{ color: 'red.200' }} mb={2}>
            Error loading logs
          </Text>
          <Text color="red.700" _dark={{ color: 'red.300' }}>
            {error}
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box p={4}>
      <VStack align="stretch" spacing={4}>
        {/* Pod Info and Actions */}
        <HStack justify="space-between" align="center">
          <VStack align="start" spacing={1}>
            {podInfo && (
              <>
                <HStack spacing={2}>
                  <Text fontSize="sm" color="gray.600" _dark={{ color: 'gray.400' }}>
                    Pod:
                  </Text>
                  <Code fontSize="sm" px={2} py={1} borderRadius="md">
                    {podInfo.podName}
                  </Code>
                </HStack>
                <HStack spacing={2}>
                  <Text fontSize="sm" color="gray.600" _dark={{ color: 'gray.400' }}>
                    Container:
                  </Text>
                  <Code fontSize="sm" px={2} py={1} borderRadius="md">
                    {podInfo.containerName}
                  </Code>
                  {!isPaused && (
                    <Badge colorScheme="green" fontSize="xs">
                      <HStack spacing={1}>
                        <Box
                          as="span"
                          display="inline-block"
                          w="6px"
                          h="6px"
                          borderRadius="full"
                          bg="green.500"
                          animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                          css={{
                            '@keyframes pulse': {
                              '0%, 100%': {
                                opacity: 1,
                              },
                              '50%': {
                                opacity: 0.5,
                              },
                            },
                          }}
                        />
                        <Text>Live</Text>
                      </HStack>
                    </Badge>
                  )}
                  {isPaused && (
                    <Badge colorScheme="gray" fontSize="xs">
                      Paused
                    </Badge>
                  )}
                </HStack>
              </>
            )}
          </VStack>
          <HStack spacing={2}>
            <Button
              size="sm"
              leftIcon={isPaused ? <FiPlay /> : <FiPause />}
              onClick={handlePauseToggle}
              colorScheme={isPaused ? 'green' : 'orange'}
              variant="outline"
            >
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              size="sm"
              leftIcon={<FiCopy />}
              onClick={handleCopy}
              colorScheme={copied ? 'green' : 'gray'}
              variant="outline"
            >
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button
              size="sm"
              leftIcon={<FiDownload />}
              onClick={handleDownload}
              colorScheme="gray"
              variant="outline"
            >
              Download
            </Button>
          </HStack>
        </HStack>

        {/* Logs Display */}
        <Box
          bg="gray.900"
          _dark={{ bg: 'gray.950' }}
          borderRadius="md"
          border="1px"
          borderColor="gray.700"
          overflow="hidden"
        >
          <Box
            ref={logContainerRef}
            p={4}
            maxH="600px"
            overflowY="auto"
            fontFamily="monospace"
            fontSize="sm"
            onScroll={handleScroll}
            css={{
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                background: '#1a202c',
              },
              '&::-webkit-scrollbar-thumb': {
                background: '#4a5568',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb:hover': {
                background: '#718096',
              },
            }}
          >
            {logs ? (
              <pre style={{ margin: 0, color: '#e2e8f0', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {logs}
              </pre>
            ) : (
              <Text color="gray.500" fontFamily="monospace">
                No logs available
              </Text>
            )}
          </Box>
        </Box>

        <HStack justify="space-between">
          <Text fontSize="xs" color="gray.500" _dark={{ color: 'gray.600' }}>
            Showing last 500 lines • {isPaused ? 'Auto-refresh paused' : 'Auto-refresh every 3 seconds'}
          </Text>
          {!isAutoScrollEnabled && !isPaused && (
            <Text fontSize="xs" color="orange.500" _dark={{ color: 'orange.400' }}>
              Auto-scroll disabled (scroll to bottom to enable)
            </Text>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};
