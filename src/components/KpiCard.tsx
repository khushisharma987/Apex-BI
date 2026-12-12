import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  deltaLabel?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral' | 'warning';
  secondaryText?: string;
  testId?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  deltaLabel,
  deltaTone = 'neutral',
  secondaryText,
  testId,
}) => {
  const toneClass =
    deltaTone === 'positive'
      ? 'text-emerald-700'
      : deltaTone === 'negative'
        ? 'text-red-700'
        : deltaTone === 'warning'
          ? 'text-amber-700'
          : 'text-slate-600';

  return (
    <div
      data-testid={testId}
      className="bg-white border border-slate-200/90 rounded-lg px-5 py-4 flex flex-col justify-between gap-2 transition-colors hover:border-slate-300"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-slate-500">{label}</span>
        {deltaLabel && (
          <span className={`font-mono tabular-nums text-xs font-medium whitespace-nowrap ${toneClass}`}>
            {deltaLabel}
          </span>
        )}
      </div>

      <div className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </div>

      {secondaryText && (
        <div className="text-xs text-slate-500 truncate">{secondaryText}</div>
      )}
    </div>
  );
};
