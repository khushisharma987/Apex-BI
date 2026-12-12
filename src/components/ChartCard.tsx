import React from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  action,
  children,
  className = '',
  footer,
}) => {
  return (
    <section
      className={`bg-white border border-slate-200/90 rounded-lg p-5 flex flex-col min-w-0 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900 leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
      </div>

      <div className="flex-1 min-w-0">{children}</div>

      {footer && (
        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
          {footer}
        </div>
      )}
    </section>
  );
};

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  formattedValue?: string;
}

export const ChartTooltipBox: React.FC<{
  title: string;
  rows: TooltipEntry[];
  note?: string;
}> = ({ title, rows, note }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-md shadow-md px-3.5 py-2.5 text-xs min-w-[180px]">
      <div className="font-semibold text-slate-900 mb-1.5 pb-1 border-b border-slate-100">
        {title}
      </div>
      <div className="space-y-1">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              {row.color && (
                <span
                  className="inline-block w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: row.color }}
                />
              )}
              <span>{row.name}</span>
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {row.formattedValue ?? row.value}
            </span>
          </div>
        ))}
      </div>
      {note && <div className="mt-1.5 pt-1 border-t border-slate-100 text-[11px] text-slate-500">{note}</div>}
    </div>
  );
};
