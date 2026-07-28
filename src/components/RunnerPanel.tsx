'use client';

import { useState, useEffect, useRef } from 'react';
import { Play, Square, Copy, Check, Terminal, X, RotateCcw, MessageSquare, AlertCircle } from 'lucide-react';
import { FeatureState, Project } from '@/types';
import { getProjects } from '@/lib/projects';

const PROMPT_RUNNER_PATH = '/Users/aminebensaid/Documents/projects/chatgpt-prompt-runner';

interface RunnerPanelProps {
  selectedFeatures: FeatureState[];
  onClearSelection: () => void;
  selectedProject: Project | null;
  onRequestEditSession?: () => void;
}

export function RunnerPanel({
  selectedFeatures,
  onClearSelection,
  selectedProject,
  onRequestEditSession,
}: RunnerPanelProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  // Source the conversation id from the selected project — it's project-scoped,
  // not run-scoped, so it lives next to the project config in localStorage.
  const conversationId = selectedProject?.conversationId?.trim() || '';
  const hasSession = !!conversationId;

  // Check if running in Electron
  const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;

  useEffect(() => {
    if (!isElectron) return;

    // Set up listeners
    const api = (window as any).electronAPI;

    api.onRunnerOutput((data: { type: string; data: string }) => {
      setOutput(prev => [...prev, `[${data.type.toUpperCase()}] ${data.data}`]);
    });

    api.onRunnerStatus((data: any) => {
      if (data.status === 'started') {
        setIsRunning(true);
        setOutput(prev => [
          ...prev,
          `▶ Started prompt runner in ${data.runnerPath || PROMPT_RUNNER_PATH}`,
          `Using features from ${data.featuresPath || `${data.projectPath}/features.json`}`,
        ]);
      } else if (data.status === 'completed') {
        setIsRunning(false);
        setOutput(prev => [
          ...prev,
          data.code === 0
            ? '✓ Runner completed successfully'
            : `✗ Runner exited with code ${data.code}`,
        ]);
      } else if (data.status === 'error') {
        setIsRunning(false);
        setOutput(prev => [...prev, `✗ Error: ${data.error}`]);
      }
    });

    return () => {
      api.removeRunnerListeners();
    };
  }, [isElectron]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const getSavedConversationId = () => {
    if (!selectedProject) return '';

    const latestProject = getProjects().find(
      (project) =>
        project.id === selectedProject.id ||
        project.folderPath === selectedProject.folderPath
    );

    return (latestProject?.conversationId || selectedProject.conversationId || '').trim();
  };

  const generateCommand = () => {
    const ids = selectedFeatures.map(f => f.id).join(',');
    const savedConversationId = getSavedConversationId();

    if (!selectedProject) {
      return `npm run start -- --ids ${ids}`;
    }

    const featuresPath = `${selectedProject.folderPath}/features.json`;
    const baseCommand = `cd "${PROMPT_RUNNER_PATH}" && npm run start -- --features "${featuresPath}"`;

    if (savedConversationId) {
      return `${baseCommand} --conversation "${savedConversationId}" --ids ${ids}`;
    }
    return `${baseCommand} --ids ${ids}`;
  };

  const handleRun = async () => {
    if (!isElectron || !selectedProject || selectedFeatures.length === 0) return;

    setOutput([]);
    setIsRunning(true);
    setShowTerminal(true);

    try {
      const savedConversationId = getSavedConversationId();
      if (!savedConversationId) {
        setIsRunning(false);
        setOutput([
          '✗ No ChatGPT session ID is saved for this project.',
          'Use Add session in the runner panel, then run again.',
        ]);
        onRequestEditSession?.();
        return;
      }

      const api = (window as any).electronAPI;
      const result = await api.runFeatures({
        projectPath: selectedProject.folderPath,
        featureIds: selectedFeatures.map(f => f.id),
        conversationId: savedConversationId,
      });

      if (!result.success && result.code === undefined) {
        setOutput(prev => [
          ...prev,
          `✗ Error: ${result.error || 'The runner could not be started.'}`,
        ]);
      }
    } catch (error) {
      setOutput(prev => [...prev, `✗ Error: ${error}`]);
      setIsRunning(false);
    }
  };

  const handleStop = async () => {
    if (!isElectron) return;

    try {
      const api = (window as any).electronAPI;
      await api.stopRunner();
      setOutput(prev => [...prev, `■ Stopped by user`]);
    } catch (error) {
      console.error('Failed to stop:', error);
    }
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(generateCommand());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearOutput = () => {
    setOutput([]);
  };

  if (selectedFeatures.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 shadow-2xl z-50">
      {/* Terminal Output Panel */}
      {showTerminal && (
        <div className="h-64 bg-gray-950 border-b border-gray-800 flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800">
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-gray-400" />
              <span className="text-xs font-medium text-gray-400">Runner Output</span>
              {isRunning && (
                <span className="text-xs text-amber-400 animate-pulse">● Running</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearOutput}
                className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded"
                title="Clear output"
              >
                <RotateCcw size={14} />
              </button>
              <button
                onClick={() => setShowTerminal(false)}
                className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <div
            ref={outputRef}
            className="flex-1 p-4 overflow-y-auto font-mono text-xs text-gray-300 space-y-1"
            style={{ scrollbarWidth: 'thin', scrollbarColor: '#4a5568 #1a202c' }}
          >
            {output.length === 0 ? (
              <span className="text-gray-600">Waiting to start...</span>
            ) : (
              output.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap break-all">
                  {line.startsWith('[STDOUT]') && (
                    <span className="text-green-400">{line}</span>
                  )}
                  {line.startsWith('[STDERR]') && (
                    <span className="text-yellow-400">{line}</span>
                  )}
                  {line.startsWith('▶') && (
                    <span className="text-blue-400 font-bold">{line}</span>
                  )}
                  {line.startsWith('✓') && (
                    <span className="text-emerald-400 font-bold">{line}</span>
                  )}
                  {line.startsWith('✗') && (
                    <span className="text-red-400 font-bold">{line}</span>
                  )}
                  {line.startsWith('■') && (
                    <span className="text-amber-400 font-bold">{line}</span>
                  )}
                  {!line.match(/^[\[▶✓✗■]/) && <span>{line}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Bottom Control Bar */}
      <div className="p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-medium text-white">
                  {selectedFeatures.length} feature{selectedFeatures.length !== 1 ? 's' : ''} selected
                </span>
                {selectedProject && (
                  <span className="text-xs text-gray-400">
                    from {selectedProject.name}
                  </span>
                )}
                <button
                  onClick={onClearSelection}
                  className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {hasSession ? (
                  <div
                    className="flex items-center gap-2 px-2.5 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded text-xs"
                    title={`Session: ${conversationId}`}
                  >
                    <MessageSquare size={12} className="text-emerald-300" />
                    <span className="text-emerald-200">Session</span>
                    <span className="font-mono text-emerald-100/80 truncate max-w-[200px]">
                      {conversationId}
                    </span>
                    {onRequestEditSession && (
                      <button
                        onClick={onRequestEditSession}
                        className="ml-1 text-emerald-200/70 hover:text-emerald-100 underline-offset-2 hover:underline"
                      >
                        edit
                      </button>
                    )}
                  </div>
                ) : selectedProject ? (
                  <div className="flex items-center gap-2 px-2.5 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded text-xs">
                    <AlertCircle size={12} className="text-amber-300" />
                    <span className="text-amber-200">No session set for this project</span>
                    {onRequestEditSession && (
                      <button
                        onClick={onRequestEditSession}
                        className="ml-1 text-amber-100 underline-offset-2 hover:underline font-medium"
                      >
                        Add session
                      </button>
                    )}
                  </div>
                ) : null}

                <button
                  onClick={() => setShowTerminal(!showTerminal)}
                  className={`px-3 py-1.5 border rounded text-sm transition-colors flex items-center gap-1.5 ${
                    showTerminal
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Terminal size={14} />
                  {showTerminal ? 'Hide' : 'Show'} Terminal
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-white transition-colors flex items-center gap-2"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                Copy Command
              </button>

              {isElectron ? (
                isRunning ? (
                  <button
                    onClick={handleStop}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2"
                  >
                    <Square size={16} fill="currentColor" />
                    Stop
                  </button>
                ) : (
                  <button
                    onClick={handleRun}
                    disabled={!selectedProject}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2"
                  >
                    <Play size={16} fill="currentColor" />
                    Run in Electron
                  </button>
                )
              ) : (
                <button
                  onClick={copyToClipboard}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2"
                >
                  <Play size={16} fill="currentColor" />
                  Copy & Run
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
