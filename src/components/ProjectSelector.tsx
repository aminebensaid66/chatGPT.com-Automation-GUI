'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Trash2, FolderOpen, Folder, X, AlertCircle, FolderPlus, Pencil, Check } from 'lucide-react';
import { Project } from '@/types';

// Matches the CLI's UUID v4-ish conversation id pattern
// (kept in sync with chatgpt-prompt-runner/src/main.ts).
const CONVERSATION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidConversationId(value: string): boolean {
  return CONVERSATION_ID_PATTERN.test(value.trim());
}

interface ProjectSelectorProps {
  projects: Project[];
  selectedProject: Project | null;
  onSelect: (project: Project) => void;
  onAdd: (project: Omit<Project, 'id'>) => void;
  onRemove: (projectId: string) => void;
  onUpdate: (projectId: string, updates: Partial<Project>) => void;
  /** Bumped by the parent to ask the selector to open the inline session
   *  editor for the currently selected project. */
  editSessionRequest?: number;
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
  onUpdate,
  editSessionRequest,
}: ProjectSelectorProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', folderPath: '', conversationId: '' });
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [editingSessionFor, setEditingSessionFor] = useState<string | null>(null);
  const [editingSessionValue, setEditingSessionValue] = useState('');
  const [editingSessionError, setEditingSessionError] = useState('');
  // True right after a successful save, so we can flash "Saved" and
  // keep the editor open with the just-saved value as confirmation.
  const [justSavedSession, setJustSavedSession] = useState(false);
  // Ref the Cancel/Escape path sets, so the input's onBlur knows to skip
  // the auto-save and let the cancel go through cleanly.
  const cancelEditRef = useRef(false);

  // When the parent bumps editSessionRequest, open the editor for the
  // currently selected project. Effect-driven so the user can keep the sidebar
  // closed and still have it open via the "Add session" link in RunnerPanel.
  //
  // We track the last-handled request in a ref so that a re-render triggered
  // by an *unrelated* `selectedProject` reference change (e.g. after the
  // project is updated and the parent passes a new object) does NOT reopen
  // the editor right after the user just saved.
  const lastHandledEditRequest = useRef(0);
  useEffect(() => {
    if (editSessionRequest && editSessionRequest !== lastHandledEditRequest.current && selectedProject) {
      lastHandledEditRequest.current = editSessionRequest;
      cancelEditRef.current = false;
      setEditingSessionFor(selectedProject.id);
      setEditingSessionValue(selectedProject.conversationId ?? '');
      setEditingSessionError('');
      setJustSavedSession(false);
    }
  }, [editSessionRequest, selectedProject]);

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
      conversationId: '',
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

    // Optional conversation id, but if provided it must be a valid UUID
    const trimmedId = newProject.conversationId.trim();
    if (trimmedId && !isValidConversationId(trimmedId)) {
      setError('ChatGPT session ID must be a UUID (e.g. 6a4e65f1-09d4-83ea-9b97-91d8ce1ebdbb)');
      return;
    }

    onAdd({
      name: newProject.name.trim(),
      folderPath: path,
      conversationId: trimmedId || undefined,
    });

    setNewProject({ name: '', folderPath: '', conversationId: '' });
    setShowAddForm(false);
  };

  const startEditingSession = (project: Project) => {
    cancelEditRef.current = false;
    setEditingSessionFor(project.id);
    setEditingSessionValue(project.conversationId ?? '');
    setEditingSessionError('');
    setJustSavedSession(false);
  };

  const cancelEditingSession = () => {
    cancelEditRef.current = true;
    setEditingSessionFor(null);
    setEditingSessionValue('');
    setEditingSessionError('');
    setJustSavedSession(false);
  };

  // Save without closing the editor — used by Save button, Enter, and
  // input blur. Returns true on success.
  const commitSession = (): boolean => {
    if (!editingSessionFor) return false;
    const trimmed = editingSessionValue.trim();
    if (trimmed && !isValidConversationId(trimmed)) {
      setEditingSessionError('Must be a UUID (e.g. 6a4e65f1-09d4-83ea-9b97-91d8ce1ebdbb)');
      return false;
    }
    onUpdate(editingSessionFor, { conversationId: trimmed || undefined });
    // Sync the value shown in the input to the canonical (trimmed) form.
    setEditingSessionValue(trimmed);
    setEditingSessionError('');
    setJustSavedSession(true);
    return true;
  };

  // Save and auto-close after a brief "Saved!" flash. Used by Enter and the
  // explicit Save button — these are intentional saves where the user has
  // finished editing.
  const saveAndClose = () => {
    if (!commitSession()) return;
    setTimeout(() => {
      setEditingSessionFor(null);
      setJustSavedSession(false);
    }, 1200);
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

          <input
            type="text"
            placeholder="ChatGPT session ID (optional, e.g. 6a4e65f1-09d4-83ea-9b97-91d8ce1ebdbb)"
            value={newProject.conversationId}
            onChange={(e) => setNewProject({ ...newProject, conversationId: e.target.value })}
            className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none font-mono"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />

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
        {projects.map((project) => {
          const hasSession = !!project.conversationId;
          const isEditingSession = editingSessionFor === project.id;

          return (
            <div
              key={project.id}
              className={`group rounded-lg cursor-pointer transition-colors border ${
                selectedProject?.id === project.id
                  ? 'bg-blue-600/20 border-blue-500/30'
                  : 'hover:bg-gray-800 border-transparent'
              }`}
              onClick={() => onSelect(project)}
            >
              <div className="flex items-center gap-2 px-3 py-2">
                {selectedProject?.id === project.id ? (
                  <FolderOpen size={16} className="text-blue-400" />
                ) : (
                  <Folder size={16} className="text-gray-400" />
                )}
                <div className="flex-1 min-w-0">
                  <span className="block text-sm text-white truncate">{project.name}</span>
                  <span
                    className="block text-xs text-gray-500 truncate"
                    title={project.folderPath}
                  >
                    {project.folderPath}
                  </span>
                </div>

                {hasSession && !isEditingSession && (
                  <span
                    className="hidden group-hover:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded"
                    title={`Session: ${project.conversationId}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    session
                  </span>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEditingSession) {
                      cancelEditingSession();
                    } else {
                      startEditingSession(project);
                    }
                  }}
                  className="p-1 text-gray-500 hover:text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  title={hasSession ? 'Edit session ID' : 'Set session ID'}
                >
                  <Pencil size={14} />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(project.id);
                  }}
                  className="p-1 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove project"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {isEditingSession && (
                <div
                  className="px-3 pb-3 pt-1 space-y-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="block text-[10px] uppercase tracking-wider text-gray-500">
                    ChatGPT session ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={editingSessionValue}
                      onChange={(e) => {
                        setEditingSessionValue(e.target.value);
                        if (editingSessionError) setEditingSessionError('');
                        if (justSavedSession) setJustSavedSession(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveAndClose();
                        }
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          cancelEditingSession();
                        }
                      }}
                      onBlur={() => {
                        // Auto-save on blur so the value is never silently lost.
                        // Skip if the user is explicitly cancelling or if there's
                        // a validation error to surface.
                        if (cancelEditRef.current) return;
                        if (editingSessionError) return;
                        saveAndClose();
                      }}
                      placeholder="6a4e65f1-09d4-83ea-9b97-91d8ce1ebdbb"
                      className={`flex-1 px-2 py-1.5 bg-gray-900 rounded text-xs text-white placeholder-gray-500 focus:outline-none font-mono border transition-colors ${
                        justSavedSession
                          ? 'border-emerald-500'
                          : editingSessionError
                          ? 'border-amber-500'
                          : 'border-gray-700 focus:border-blue-500'
                      }`}
                      spellCheck={false}
                      autoCapitalize="off"
                      autoCorrect="off"
                    />
                    <button
                      onMouseDown={(e) => e.preventDefault() /* prevent input blur */}
                      onClick={saveAndClose}
                      className="px-2 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded transition-colors flex items-center gap-1"
                      title="Save (Enter)"
                    >
                      <Check size={12} />
                      Save
                    </button>
                    <button
                      onMouseDown={(e) => e.preventDefault() /* prevent input blur */}
                      onClick={cancelEditingSession}
                      className="px-2 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded transition-colors"
                      title="Cancel (Esc)"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  {justSavedSession && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 p-1.5 rounded">
                      <Check size={12} className="flex-shrink-0" />
                      <span>Session saved — closing…</span>
                    </div>
                  )}
                  {editingSessionValue.trim() && !justSavedSession && (
                    <button
                      onClick={() => {
                        setEditingSessionValue('');
                        setEditingSessionError('');
                      }}
                      className="text-[11px] text-gray-500 hover:text-red-300 transition-colors"
                    >
                      Clear session
                    </button>
                  )}
                  {editingSessionError && (
                    <div className="flex items-start gap-1.5 text-[11px] text-amber-300 bg-amber-400/10 p-1.5 rounded">
                      <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                      <span>{editingSessionError}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-4 text-sm text-gray-500">
          No projects yet. Click + to add one.
        </div>
      )}
    </div>
  );
}
