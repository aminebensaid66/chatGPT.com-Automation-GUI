'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, FolderOpen, Folder, X, AlertCircle, FolderPlus } from 'lucide-react';
import { Project } from '@/types';

interface ProjectSelectorProps {
  projects: Project[];
  selectedProject: Project | null;
  onSelect: (project: Project) => void;
  onAdd: (project: Omit<Project, 'id'>) => void;
  onRemove: (projectId: string) => void;
}

// Common project locations for quick access
const QUICK_PATHS = [
  { label: 'Tri Up (chatgpt-prompt-runner)', path: '/Users/aminebensaid/Documents/projects/chatgpt-prompt-runner' },
  { label: 'ROS2 Inspector', path: '/Users/aminebensaid/Documents/projects/inspector/ros2_inspector' },
  { label: 'Tri Up Details', path: '/Users/aminebensaid/Documents/projects/Tri Up/details' },
];

// Check if running in Electron
const isElectron = () => {
  if (typeof window === 'undefined') return false;
  return !!(window as any).electronAPI;
};

export function ProjectSelector({
  projects,
  selectedProject,
  onSelect,
  onAdd,
  onRemove,
}: ProjectSelectorProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', folderPath: '' });
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Native folder picker using Electron
  const handlePickFolder = async () => {
    setError('');

    try {
      if (isElectron()) {
        // Use Electron's native dialog
        const folderPath = await (window as any).electronAPI.pickFolder();
        if (folderPath) {
          const folderName = folderPath.split('/').pop() || '';
          setNewProject(prev => ({
            ...prev,
            name: prev.name || folderName,
            folderPath: folderPath,
          }));
        }
      } else {
        // Web fallback - try File System Access API
        // @ts-ignore
        if (typeof window !== 'undefined' && window.showDirectoryPicker) {
          // @ts-ignore
          const dirHandle = await window.showDirectoryPicker();
          const folderName = dirHandle.name;
          setNewProject(prev => ({
            ...prev,
            name: prev.name || folderName,
          }));
          setError(`Selected folder: "${folderName}". Please type the full absolute path above.`);
        } else {
          setError('Your browser does not support folder picker. Please use the Electron app or type the path manually.');
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      console.error('Error picking folder:', err);
      setError('Could not open folder picker. Please type the path manually.');
    }
  };

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = e.dataTransfer.items;
    if (items && items.length > 0) {
      const item = items[0];

      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          const relativePath = (file as any).webkitRelativePath;
          if (relativePath) {
            const folderName = relativePath.split('/')[0];
            setNewProject(prev => ({
              ...prev,
              name: prev.name || folderName
            }));
            setError(`Dropped folder: "${folderName}". Please type the full absolute path above.`);
          } else {
            setError('Drag & drop a folder (not a file). Full path will need to be typed manually due to browser security.');
          }
        }
      }
    }
  }, []);

  // Select a quick path
  const selectQuickPath = (path: string) => {
    const name = path.split('/').pop() || path;
    setNewProject({
      name: name.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      folderPath: path,
    });
    setError('');
  };

  const handleAdd = () => {
    setError('');
    if (!newProject.name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!newProject.folderPath.trim()) {
      setError('Folder path is required');
      return;
    }

    // Validate path format
    const path = newProject.folderPath.trim();
    if (!path.startsWith('/')) {
      setError('Please enter an absolute path starting with /');
      return;
    }

    onAdd({
      name: newProject.name.trim(),
      folderPath: path,
    });

    setNewProject({ name: '', folderPath: '' });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Projects</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
          title="Add Project"
        >
          <Plus size={18} />
        </button>
      </div>

      {showAddForm && (
        <div
          className={`p-3 bg-gray-800 rounded-lg border space-y-2 transition-colors ${
            isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-white">Add New Project</h3>
            <button
              onClick={() => {
                setShowAddForm(false);
                setError('');
              }}
              className="p-1 text-gray-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>

          <input
            type="text"
            placeholder="Project name (e.g., Tri Up)"
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
          />

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="/path/to/project/folder"
              value={newProject.folderPath}
              onChange={(e) => setNewProject({ ...newProject, folderPath: e.target.value })}
              className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              onClick={handlePickFolder}
              className="px-3 py-2 bg-gray-700 hover:bg-gray-600 border border-gray-600 rounded text-sm text-white transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <FolderOpen size={16} />
              Browse
            </button>
          </div>

          {/* Quick path suggestions */}
          <div className="pt-1">
            <p className="text-xs text-gray-500 mb-2">Quick select:</p>
            <div className="flex flex-wrap gap-1">
              {QUICK_PATHS.map((quick) => (
                <button
                  key={quick.path}
                  onClick={() => selectQuickPath(quick.path)}
                  className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                >
                  {quick.label}
                </button>
              ))}
            </div>
          </div>

          {isDragging && (
            <div className="text-center py-4 text-sm text-blue-400 border-2 border-dashed border-blue-500/50 rounded bg-blue-500/5">
              <FolderPlus size={24} className="mx-auto mb-1" />
              Drop folder here
            </div>
          )}

          {!isDragging && !error && (
            <p className="text-xs text-gray-500">
              {isElectron()
                ? 'Click Browse to open Finder and select your project folder.'
                : 'Tip: You can also drag & drop a folder here, or select from quick paths above.'}
            </p>
          )}

          {error && (
            <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-400/10 p-2 rounded">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={handleAdd}
              className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded transition-colors"
            >
              Add Project
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setError('');
              }}
              className="flex-1 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1">
        {projects.map((project) => (
          <div
            key={project.id}
            className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
              selectedProject?.id === project.id
                ? 'bg-blue-600/20 border border-blue-500/30'
                : 'hover:bg-gray-800 border border-transparent'
            }`}
            onClick={() => onSelect(project)}
          >
            {selectedProject?.id === project.id ? (
              <FolderOpen size={16} className="text-blue-400" />
            ) : (
              <Folder size={16} className="text-gray-400" />
            )}
            <div className="flex-1 min-w-0">
              <span className="block text-sm text-white truncate">{project.name}</span>
              <span className="block text-xs text-gray-500 truncate" title={project.folderPath}>
                {project.folderPath}
              </span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemove(project.id);
              }}
              className="p-1 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-4 text-sm text-gray-500">
          No projects yet. Click + to add one.
        </div>
      )}
    </div>
  );
}
