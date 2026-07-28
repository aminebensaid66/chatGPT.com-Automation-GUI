'use client';

import { useState, useEffect, useMemo } from 'react';
import { Menu, RefreshCw, RotateCcw, AlertCircle } from 'lucide-react';
import { Project, FeatureState } from '@/types';
import { getProjects, saveProjects, addProject, removeProject, updateProject, getProjectState, saveFeatureState, resetProjectState } from '@/lib/projects';
import { filterFeatures, mergeFeaturesWithState, loadFeatures } from '@/lib/features';
import { ProjectSelector } from '@/components/ProjectSelector';
import { FeatureCard } from '@/components/FeatureCard';
import { FilterBar } from '@/components/FilterBar';
import { Stats } from '@/components/Stats';
import { RunnerPanel } from '@/components/RunnerPanel';

async function findInitialProject(projects: Project[]): Promise<Project | null> {
  if (projects.length === 0) return null;
  if (typeof window === 'undefined' || !window.electronAPI?.validateFeaturesFolder) {
    return projects[0];
  }

  for (const project of projects) {
    const result = await window.electronAPI.validateFeaturesFolder(project.folderPath);
    if (result.success) {
      return project;
    }
  }

  return null;
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [features, setFeatures] = useState<FeatureState[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // Counter the RunnerPanel bumps to ask the ProjectSelector to open its
  // inline session editor. We use a counter (not a boolean) so repeated
  // clicks on the same project re-trigger the effect.
  const [editSessionRequest, setEditSessionRequest] = useState(0);

  const handleRequestEditSession = () => {
    setSidebarOpen(true);
    setEditSessionRequest((n) => n + 1);
  };

  // Load projects on mount
  useEffect(() => {
    let cancelled = false;

    const loaded = getProjects();
    setProjects(loaded);

    findInitialProject(loaded).then((project) => {
      if (!cancelled) {
        setSelectedProject(project);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load features when project changes
  useEffect(() => {
    if (!selectedProject) return;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const loadedFeatures = await loadFeatures(selectedProject.folderPath);
        const merged = mergeFeaturesWithState(loadedFeatures, selectedProject.id);
        setFeatures(merged);
      } catch (err) {
        console.error('Failed to load features:', err);
        setError((err as Error).message);
        setFeatures([]);
      } finally {
        setLoading(false);
      }
    };

    load();
    setSelectedIds(new Set());
  }, [selectedProject]);

  const filteredFeatures = useMemo(
    () => filterFeatures(features, { status: statusFilter, type: typeFilter, search }),
    [features, statusFilter, typeFilter, search]
  );

  const selectedFeatures = useMemo(
    () => features.filter((f) => selectedIds.has(f.id)),
    [features, selectedIds]
  );

  const handleProjectSelect = (project: Project) => {
    setSelectedProject(project);
    setError(null);
  };

  const handleAddProject = (project: Omit<Project, 'id'>) => {
    const newProject = addProject(project);
    setProjects(getProjects());
    setSelectedProject(newProject);
    setError(null);
  };

  const handleRemoveProject = (id: string) => {
    removeProject(id);
    const remaining = getProjects();
    setProjects(remaining);
    if (selectedProject?.id === id) {
      setSelectedProject(remaining[0] || null);
      setFeatures([]);
    }
  };

  const handleUpdateProject = (id: string, updates: Partial<Project>) => {
    updateProject(id, updates);
    const refreshed = getProjects();
    setProjects(refreshed);
    // Keep selectedProject in sync so RunnerPanel sees the new conversationId
    // immediately, without needing a re-select.
    if (selectedProject?.id === id) {
      const updated = refreshed.find((p) => p.id === id);
      if (updated) setSelectedProject(updated);
    }
  };

  const handleSelectFeature = (id: string, selected: boolean) => {
    const newSet = new Set(selectedIds);
    if (selected) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedIds(newSet);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredFeatures.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredFeatures.map((f) => f.id)));
    }
  };

  const handleStatusChange = (id: string, status: 'pending' | 'in-progress' | 'completed' | 'failed') => {
    if (!selectedProject) return;

    saveFeatureState(selectedProject.id, id, status);
    setFeatures((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              status,
              completedAt: status === 'completed' ? new Date().toISOString() : f.completedAt,
            }
          : f
      )
    );
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleResetAll = () => {
    if (!selectedProject || !confirm('Reset all feature statuses to pending?')) return;
    resetProjectState(selectedProject.id);
    setFeatures((prev) => prev.map((f) => ({ ...f, status: 'pending', completedAt: undefined })));
  };

  const handleRetryLoad = () => {
    if (selectedProject) {
      const load = async () => {
        setLoading(true);
        setError(null);
        try {
          const loadedFeatures = await loadFeatures(selectedProject.folderPath);
          const merged = mergeFeaturesWithState(loadedFeatures, selectedProject.id);
          setFeatures(merged);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setLoading(false);
        }
      };
      load();
    }
  };

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-xl font-bold text-white">ChatGPT Prompt Runner</h1>
          {selectedProject && (
            <span className="ml-auto text-sm text-gray-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              {selectedProject.name}
            </span>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="w-72 flex-shrink-0">
            <ProjectSelector
              projects={projects}
              selectedProject={selectedProject}
              onSelect={handleProjectSelect}
              onAdd={handleAddProject}
              onRemove={handleRemoveProject}
              onUpdate={handleUpdateProject}
              editSessionRequest={editSessionRequest}
            />
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {selectedProject ? (
            <div className="space-y-6">
              {/* Stats */}
              <Stats features={features} />

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-900/20 border border-red-700/50 rounded-lg flex items-start gap-3">
                  <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={18} />
                  <div className="flex-1">
                    <p className="text-sm text-red-200">{error}</p>
                    <button
                      onClick={handleRetryLoad}
                      className="mt-2 text-xs text-red-300 hover:text-red-100 underline"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              )}

              {/* Filters */}
              <div className="flex items-center justify-between">
                <FilterBar
                  search={search}
                  onSearchChange={setSearch}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  typeFilter={typeFilter}
                  onTypeFilterChange={setTypeFilter}
                  totalCount={features.length}
                  filteredCount={filteredFeatures.length}
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    disabled={filteredFeatures.length === 0}
                    className="px-3 py-1.5 text-sm text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                  >
                    {selectedIds.size === filteredFeatures.length ? 'Deselect All' : 'Select All'}
                  </button>
                  <button
                    onClick={handleResetAll}
                    disabled={features.length === 0}
                    className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors disabled:opacity-50"
                    title="Reset all statuses"
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
              </div>

              {/* Features List */}
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw size={24} className="animate-spin text-blue-500" />
                </div>
              ) : error ? (
                <div className="text-center py-12 text-gray-500">
                  Could not load features. Check the folder path and ensure features.json exists.
                </div>
              ) : filteredFeatures.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  {features.length === 0
                    ? 'No features found. Add a project folder containing features.json'
                    : 'No features match your filters'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredFeatures.map((feature) => (
                    <FeatureCard
                      key={feature.id}
                      feature={feature}
                      isSelected={selectedIds.has(feature.id)}
                      onSelect={(selected) => handleSelectFeature(feature.id, selected)}
                      onStatusChange={(status) => handleStatusChange(feature.id, status)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg mb-4">Welcome to ChatGPT Prompt Runner</p>
              <p className="text-sm">Click the + button in the sidebar to add your first project.</p>
              <p className="text-sm mt-2 text-gray-600">
                Just provide a name and the folder path to your project (where features.json lives).
              </p>
            </div>
          )}
        </main>
      </div>

      {/* Runner Panel */}
      <RunnerPanel
        selectedFeatures={selectedFeatures}
        onClearSelection={handleClearSelection}
        selectedProject={selectedProject}
        onRequestEditSession={handleRequestEditSession}
      />

      {/* Bottom padding for fixed panel */}
      <div className="h-32" />
    </div>
  );
}
