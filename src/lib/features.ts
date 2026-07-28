import { Feature, FeatureType, FeatureState } from '@/types';
import { getProjectState } from './projects';

// Check if running in Electron
const isElectron = () => {
  if (typeof window === 'undefined') return false;
  return !!(window as any).electronAPI;
};

export async function loadFeatures(folderPath: string): Promise<Feature[]> {
  // In Electron, use IPC to read from filesystem
  if (isElectron()) {
    const result = await (window as any).electronAPI.loadFeatures(folderPath);

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.data;
  }

  // Fallback: HTTP API (for browser mode - not used in pure Electron)
  try {
    const response = await fetch(`/api/features?path=${encodeURIComponent(folderPath)}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to load features');
    }
    return await response.json();
  } catch {
    // Return mock features for demo
    return getMockFeatures();
  }
}

export function mergeFeaturesWithState(
  features: Feature[],
  projectId: string
): FeatureState[] {
  const state = getProjectState(projectId);

  return features.map((feature) => ({
    ...feature,
    status: state[feature.id]?.status || 'pending',
    completedAt: state[feature.id]?.completedAt,
    notes: state[feature.id]?.notes,
  }));
}

export function filterFeatures(
  features: FeatureState[],
  filters: {
    status?: string;
    type?: string;
    search?: string;
  }
): FeatureState[] {
  return features.filter((feature) => {
    if (filters.status && filters.status !== 'all' && feature.status !== filters.status) {
      return false;
    }
    if (filters.type && filters.type !== 'all' && feature.type !== filters.type) {
      return false;
    }
    if (filters.search) {
      const search = filters.search.toLowerCase();
      const matchTitle = feature.title.toLowerCase().includes(search);
      const matchDesc = feature.description.toLowerCase().includes(search);
      const matchId = feature.id.toLowerCase().includes(search);
      if (!matchTitle && !matchDesc && !matchId) return false;
    }
    return true;
  });
}

export function getTypeColor(type: FeatureType): string {
  switch (type) {
    case 'frontend':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'backend':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'both':
    case 'fullstack':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'infrastructure':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'documentation':
      return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    case 'in-progress':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'failed':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}

function getMockFeatures(): Feature[] {
  return [
    {
      id: 'triup-001',
      title: 'Product Catalog Backend API',
      description: 'Implement the complete backend API for the Product catalog module including CRUD endpoints.',
      type: 'backend',
      acceptanceCriteria: [
        'POST /products endpoint creates a new product',
        'GET /products returns paginated list',
        'Authorization guards ensure only FOUNDER role can create/update',
      ],
    },
    {
      id: 'triup-002',
      title: 'Product Management Frontend UI',
      description: 'Build the Founder-facing UI for managing the product catalog.',
      type: 'frontend',
      acceptanceCriteria: [
        'Products list page displays grid of products',
        'Create product button opens form',
        'Role-based access control redirects non-Founders',
      ],
    },
    {
      id: 'triup-003',
      title: 'Production Order Backend API',
      description: 'Implement the Production Order lifecycle API including order creation and state transitions.',
      type: 'backend',
      acceptanceCriteria: [
        'POST /orders creates order with productId',
        'Order status defaults to DRAFT on creation',
        'Validation ensures only one IN_PRODUCTION order per association',
      ],
    },
  ];
}
