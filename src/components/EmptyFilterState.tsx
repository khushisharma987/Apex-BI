import React from 'react';
import { RotateCcw } from 'lucide-react';

interface EmptyFilterStateProps {
  onReset: () => void;
}

export const EmptyFilterState: React.FC<EmptyFilterStateProps> = ({ onReset }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-lg mx-auto my-8">
      <h2 className="text-base font-semibold text-slate-900">
        No sales records match the active filters
      </h2>
      <p className="text-sm text-slate-500 mt-2 leading-relaxed">
        The current combination of date range, category, region, segment, or product slicers
        returned zero transactions. Reset filters to restore the full dataset.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0B57D0] hover:bg-[#0846AD] rounded-md transition-colors whitespace-nowrap"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        Reset all filters
      </button>
    </div>
  );
};
