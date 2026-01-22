
import React from 'react';
import { AspectRatio } from '../types';

interface AspectSelectorProps {
  current: AspectRatio;
  onChange: (ratio: AspectRatio) => void;
}

export const AspectSelector: React.FC<AspectSelectorProps> = ({ current, onChange }) => {
  const ratios: { label: string; value: AspectRatio }[] = [
    { label: 'Square (1:1)', value: '1:1' },
    { label: 'Portrait (3:4)', value: '3:4' },
    { label: 'Landscape (4:3)', value: '4:3' },
    { label: 'Reel (9:16)', value: '9:16' },
    { label: 'Desktop (16:9)', value: '16:9' },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {ratios.map((r) => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={`px-3 py-1.5 rounded-md text-sm transition-all border ${
            current === r.value 
              ? 'bg-blue-600 border-blue-500 text-white' 
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
};
