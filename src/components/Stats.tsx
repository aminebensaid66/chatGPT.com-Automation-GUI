'use client';

import { FeatureState } from '@/types';
import { CheckCircle, Clock, AlertCircle, Circle, BarChart3 } from 'lucide-react';

interface StatsProps {
  features: FeatureState[];
}

export function Stats({ features }: StatsProps) {
  const stats = {
    total: features.length,
    completed: features.filter((f) => f.status === 'completed').length,
    inProgress: features.filter((f) => f.status === 'in-progress').length,
    pending: features.filter((f) => f.status === 'pending').length,
    failed: features.filter((f) => f.status === 'failed').length,
  };

  const items = [
    { label: 'Total', value: stats.total, icon: BarChart3, color: 'text-gray-400' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'text-emerald-400' },
    { label: 'In Progress', value: stats.inProgress, icon: Clock, color: 'text-amber-400' },
    { label: 'Pending', value: stats.pending, icon: Circle, color: 'text-gray-400' },
    { label: 'Failed', value: stats.failed, icon: AlertCircle, color: 'text-red-400' },
  ];

  return (
    <div className="grid grid-cols-5 gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="p-3 bg-gray-800/50 border border-gray-700 rounded-lg"
        >
          <div className="flex items-center gap-2">
            <item.icon size={16} className={item.color} />
            <span className="text-xs text-gray-400">{item.label}</span>
          </div>
          <div className="mt-1 text-2xl font-bold text-white">{item.value}</div>
        </div>
      ))}
    </div>
  );
}
