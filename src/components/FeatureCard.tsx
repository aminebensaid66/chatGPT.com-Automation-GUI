'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Check, Play, RotateCcw, X } from 'lucide-react';
import { FeatureState } from '@/types';
import { getTypeColor, getStatusColor } from '@/lib/features';

interface FeatureCardProps {
  feature: FeatureState;
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onStatusChange: (status: 'pending' | 'in-progress' | 'completed' | 'failed') => void;
}

export function FeatureCard({ feature, isSelected, onSelect, onStatusChange }: FeatureCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const statusActions = [
    { status: 'completed' as const, icon: Check, label: 'Mark Complete', color: 'text-emerald-400 hover:text-emerald-300' },
    { status: 'in-progress' as const, icon: Play, label: 'Mark In Progress', color: 'text-amber-400 hover:text-amber-300' },
    { status: 'pending' as const, icon: RotateCcw, label: 'Reset to Pending', color: 'text-gray-400 hover:text-gray-300' },
    { status: 'failed' as const, icon: X, label: 'Mark Failed', color: 'text-red-400 hover:text-red-300' },
  ];

  return (
    <div
      className={`relative rounded-lg border transition-all duration-200 ${
        isSelected
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-gray-500">{feature.id}</span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getTypeColor(
                  feature.type
                )}`}
              >
                {feature.type}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getStatusColor(
                  feature.status
                )}`}
              >
                {feature.status}
              </span>
            </div>
            <h3 className="mt-1 font-semibold text-white">{feature.title}</h3>
            <p className="mt-1 text-sm text-gray-400 line-clamp-2">{feature.description}</p>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-gray-400 hover:text-white transition-colors"
          >
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {/* Status Actions */}
        <div className="mt-3 flex items-center gap-1">
          {statusActions.map((action) => (
            <button
              key={action.status}
              onClick={() => onStatusChange(action.status)}
              title={action.label}
              className={`p-1.5 rounded transition-colors ${
                feature.status === action.status ? 'bg-gray-700' : 'hover:bg-gray-700/50'
              } ${action.color}`}
            >
              <action.icon size={16} />
            </button>
          ))}
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-gray-700 px-4 py-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
            Acceptance Criteria
          </h4>
          <ul className="space-y-1.5">
            {feature.acceptanceCriteria.map((criterion, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-gray-300">
                <span className="text-gray-500 mt-0.5">•</span>
                <span>{criterion}</span>
              </li>
            ))}
          </ul>
          {feature.completedAt && (
            <div className="mt-3 text-xs text-gray-500">
              Completed: {new Date(feature.completedAt).toLocaleString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
