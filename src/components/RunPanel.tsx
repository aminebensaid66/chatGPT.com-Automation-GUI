'use client';

import { useState } from 'react';
import { Play, Copy, Check, Terminal, X, Code } from 'lucide-react';
import { FeatureState, Project } from '@/types';

const PROMPT_RUNNER_PATH = '/Users/aminebensaid/Documents/projects/chatgpt-prompt-runner';

interface RunPanelProps {
  selectedFeatures: FeatureState[];
  onClearSelection: () => void;
  selectedProject: Project | null;
}

export function RunPanel({ selectedFeatures, onClearSelection, selectedProject }: RunPanelProps) {
  const [conversationId, setConversationId] = useState('');
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showCommand, setShowCommand] = useState(false);

  const generateCommand = () => {
    const ids = selectedFeatures.map((f) => f.id).join(',');

    if (!selectedProject) {
      return `npm run start -- --ids ${ids}`;
    }

    const featuresPath = `${selectedProject.folderPath}/features.json`;
    const baseCommand = `cd "${PROMPT_RUNNER_PATH}" && npm run start -- --features "${featuresPath}"`;

    if (conversationId) {
      return `${baseCommand} --conversation "${conversationId}" --ids ${ids}`;
    }
    return `${baseCommand} --ids ${ids}`;
  };

  const generateExportData = () => {
    return {
      project: selectedProject?.name,
      projectPath: selectedProject?.folderPath,
      featureIds: selectedFeatures.map((f) => f.id),
      conversationId: conversationId || undefined,
      timestamp: new Date().toISOString(),
    };
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(generateCommand());
    setCopiedCommand(true);
    setTimeout(() => setCopiedCommand(false), 2000);
  };

  const copyExportJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(generateExportData(), null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  if (selectedFeatures.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 p-4 z-50 shadow-2xl">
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
              <input
                type="text"
                placeholder="ChatGPT conversation ID (optional)"
                value={conversationId}
                onChange={(e) => setConversationId(e.target.value)}
                className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none w-72"
              />
              <button
                onClick={() => setShowCommand(!showCommand)}
                className={`px-3 py-1.5 border rounded text-sm transition-colors flex items-center gap-1.5 ${
                  showCommand
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                }`}
              >
                <Terminal size={14} />
                {showCommand ? 'Hide' : 'Show'} Command
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyExportJson}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-white transition-colors flex items-center gap-2"
            >
              {copiedJson ? <Check size={16} className="text-emerald-400" /> : <Code size={16} />}
              Copy JSON
            </button>
            <button
              onClick={copyToClipboard}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-white transition-colors flex items-center gap-2"
            >
              {copiedCommand ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
              Copy Command
            </button>
            <button
              onClick={() => alert('In a future version, this will trigger the runner directly!\n\nFor now, copy the command and paste it in your terminal.')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors flex items-center gap-2"
            >
              <Play size={16} />
              Run
            </button>
          </div>
        </div>

        {showCommand && (
          <div className="mt-3 p-3 bg-gray-950 rounded-lg border border-gray-800">
            <code className="text-xs text-green-400 font-mono break-all">{generateCommand()}</code>
          </div>
        )}
      </div>
    </div>
  );
}
