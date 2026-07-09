export type FeatureType = 'frontend' | 'backend' | 'both';

export interface Feature {
  id: string;
  title: string;
  description: string;
  type: FeatureType;
  acceptanceCriteria: string[];
}

export interface Project {
  id: string;
  name: string;
  folderPath: string;        // Root folder of the project (e.g., /Users/.../chatgpt-prompt-runner)
  featuresPath?: string;     // Computed: folderPath + '/features.json'
  runnerPath?: string;       // Computed: same as folderPath
}

export type FeatureStatus = 'pending' | 'in-progress' | 'completed' | 'failed';

export interface FeatureState extends Feature {
  status: FeatureStatus;
  completedAt?: string;
  notes?: string;
}

export interface Selection {
  featureIds: string[];
  conversationId?: string;
}
