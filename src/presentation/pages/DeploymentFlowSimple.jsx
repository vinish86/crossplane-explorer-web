import { Box, Text, Button, HStack } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useAppContext } from '../providers/AppProvider.jsx';

export const DeploymentFlow = () => {
  console.log('[DeploymentFlow] Component rendering');
  
  const { selectedContext } = useAppContext();
  const [message, setMessage] = useState('Initializing...');
  
  console.log('[DeploymentFlow] selectedContext:', selectedContext);
  
  useEffect(() => {
    console.log('[DeploymentFlow] useEffect triggered');
    if (selectedContext) {
      setMessage(`Context: ${selectedContext} - Component is working!`);
    } else {
      setMessage('No context selected');
    }
  }, [selectedContext]);
  
  console.log('[DeploymentFlow] About to render with message:', message);
  
  return (
    <Box p={6}>
      <Text fontSize="2xl" fontWeight="bold" mb={4}>Deployment Flow</Text>
      <Text>{message}</Text>
      <Button mt={4} onClick={() => window.location.reload()}>
        Refresh
      </Button>
    </Box>
  );
};
