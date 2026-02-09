export class GetEnvironmentConfigsUseCase {
  constructor(kubernetesRepository) {
    this.kubernetesRepository = kubernetesRepository;
  }

  async execute(context = null) {
    try {
      const apiVersion = 'apiextensions.crossplane.io/v1alpha1';
      const kind = 'EnvironmentConfig';
      const plural = 'environmentconfigs';
      
      const result = await this.kubernetesRepository.getResources(
        apiVersion,
        kind,
        null,
        context,
        null,
        null,
        plural
      );
      
      const items = result.items || result;
      const itemsArray = Array.isArray(items) ? items : [];
      
      return {
        items: itemsArray.map(item => ({
          name: item.metadata?.name || 'unknown',
          namespace: item.metadata?.namespace || null,
          uid: item.metadata?.uid || '',
          kind: kind,
          apiVersion: apiVersion,
          plural: plural,
          creationTimestamp: item.metadata?.creationTimestamp || '',
          labels: item.metadata?.labels || {},
          status: item.status || {},
          conditions: item.status?.conditions || [],
          spec: item.spec || {},
          data: item.data || {}
        })),
        continueToken: null
      };
    } catch (error) {
      if (error.message?.includes('500') || error.message?.includes('not found')) {
        return { items: [] };
      }
      throw new Error(`Failed to get environment configs: ${error.message}`);
    }
  }
}
