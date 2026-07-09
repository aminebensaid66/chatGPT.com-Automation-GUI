import { Project } from '@/types';

// Default projects configuration
export const defaultProjects: Project[] = [
  {
    id: 'tri-up',
    name: 'Tri Up',
    folderPath: '/Users/aminebensaid/Documents/projects/chatgpt-prompt-runner',
  },
];

// LocalStorage keys
const STORAGE_KEY = 'prompt-runner-projects';
const STATE_KEY = 'prompt-runner-state';

export function getProjects(): Project[] {
  if (typeof window === 'undefined') return defaultProjects;

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    // Migrate old projects that used featuresPath to new structure
    return parsed.map((p: Project) => ({
      ...p,
      folderPath: p.folderPath || p.runnerPath || p.featuresPath?.replace('/features.json', '') || '',
      featuresPath: undefined, // Will be computed
      runnerPath: undefined,   // Will be computed
    }));
  }
  return defaultProjects;
}

export function saveProjects(projects: Project[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function addProject(project: Omit<Project, 'id'> & { id?: string }) {
  const projects = getProjects();
  const newProject: Project = {
    ...project,
    id: project.id || Date.now().toString(),
    // Store conversationId only when it's a non-empty trimmed string.
    conversationId: project.conversationId?.trim() || undefined,
  };
  projects.push(newProject);
  saveProjects(projects);
  return newProject;
}

export function removeProject(id: string) {
  const projects = getProjects().filter((p) => p.id !== id);
  saveProjects(projects);
}

export function updateProject(id: string, updates: Partial<Project>) {
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === id);
  if (index !== -1) {
    // Normalize conversationId: trim, treat empty as "unset".
    const normalizedUpdates: Partial<Project> = {
      ...updates,
      ...(updates.conversationId !== undefined
        ? { conversationId: updates.conversationId.trim() || undefined }
        : {}),
    };
    projects[index] = { ...projects[index], ...normalizedUpdates };
    saveProjects(projects);
  }
}

// Feature state management
export interface ProjectState {
  [featureId: string]: {
    status: 'pending' | 'in-progress' | 'completed' | 'failed';
    completedAt?: string;
    notes?: string;
  };
}

export function getProjectState(projectId: string): ProjectState {
  if (typeof window === 'undefined') return {};

  const stored = localStorage.getItem(`${STATE_KEY}-${projectId}`);
  if (stored) {
    return JSON.parse(stored);
  }
  return {};
}

export function saveFeatureState(
  projectId: string,
  featureId: string,
  status: 'pending' | 'in-progress' | 'completed' | 'failed',
  notes?: string
) {
  if (typeof window === 'undefined') return;

  const state = getProjectState(projectId);
  state[featureId] = {
    status,
    completedAt: status === 'completed' ? new Date().toISOString() : undefined,
    notes,
  };
  localStorage.setItem(`${STATE_KEY}-${projectId}`, JSON.stringify(state));
}

export function resetProjectState(projectId: string) {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(`${STATE_KEY}-${projectId}`);
}
