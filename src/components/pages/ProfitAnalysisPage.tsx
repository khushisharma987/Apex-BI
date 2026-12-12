import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowLeft } from 'lucide-react';
import {
  DaxMeasures,
  FilterState,
  RegionName,
  SalesRecord,
  SegmentName,
  TimeGranularity,
} from '../../analytics/types';
import {
  buildDynamicContextLabel,
  computeDimensionBreakdown,
  computeDiscountImpact,
  computeProductPerformance,
  computeSegmentAnalysis,
  computeTimeSeries,
} from '../../analytics/daxEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../../analytics/formatters';
import { KpiCard } from '../KpiCard';
import { ChartCard, ChartTooltipBox } from '../ChartCard';

interface ProfitAnalysisPageProps {
  records: SalesRecord[];
  measures: DaxMeasures;
  filters: FilterState;
  onUpdateFilters: (updater: (prev: FilterState) => FilterState) => void;
}

const TARGET_MARGIN = 0.18;

const QUADRANT_COLORS: Record<string, string> = {
  'Star Performer': '#0D9488',
  'Volume Driver': '#0B57D0',
  'Margin Niche': '#64748B',
  'Profit Drain': '#DC2626',
};

export const ProfitAnalysisPage: React.FC<ProfitAnalysisPageProps> = ({
  records,
  measures,
  filters,
  onUpdateFilters,
}) => {
  const [granularity, setGranularity] = useState<TimeGranularity>('month');
  const [marginDim, setMarginDim] = useState<'category' | 'subCategory'>('subCategory');

  const contextLabel = useMemo(() => buildDynamicContextLabel(filters), [filters]);

  const timeSeries = useMemo(
    () => computeTimeSeries(records, granularity),
    [records, granularity]
  );

  const discountImpact = useMemo(() => computeDiscountImpact(records), [records]);

  const marginBreakdown = useMemo(
    () =>
      computeDimensionBreakdown(records, marginDim).sort(
        (a, b) => b.profitMarginPct - a.profitMarginPct
      ),
    [records, marginDim]
  );

  const isRegionDrilled = filters.regions.length === 1;
  const regionProfit = useMemo(
    () => computeDimensionBreakdown(records, isRegionDrilled ? 'state' : 'region'),
    [records, isRegionDrilled]
  );

  const segmentAnalysis = useMemo(() => computeSegmentAnalysis(records), [records]);
  const productMetrics = useMemo(() => computeProductPerformance(records), [records]);

  const discountedRevenueShare = useMemo(() => {
    let discSales = 0;
    for (let i = 0; i < records.length; i++) {
      if (records[i].discount > 0) discSales += records[i].sales;
    }
    return measures.totalSales > 0 ? discSales / measures.totalSales : 0;
  }, [records, measures.totalSales]);

  const quadrantCounts = useMemo(() => {
    const counts = {
      'Star Performer': 0,
      'Volume Driver': 0,
      'Margin Niche': 0,
      'Profit Drain': 0,
    };
    for (const p of productMetrics) counts[p.quadrant]++;
    return counts;
  }, [productMetrics]);

  const marginDeltaFromTarget = measures.profitMarginPct - TARGET_MARGIN;

  const handleRegionClick = (name: string) => {
    if (!isRegionDrilled) {
      onUpdateFilters((prev) => ({ ...prev, regions: [name as RegionName], state: null }));
    } else {
      onUpdateFilters((prev) => ({ ...prev, state: prev.state === name ? null : name }));
    }
  };

  const handleSegmentClick = (segment: SegmentName) => {
    onUpdateFilters((prev) => ({
      ...prev,
      segments: prev.segments.includes(segment) ? [] : [segment],
    }));
  };

  return (
    <div className="space-y-5">
      {/* Profitability KPI Row */}
      <section aria-label="Profitability KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Profit"
          value={formatCurrency(measures.totalProfit, 0)}
          deltaLabel={`Rev ${formatCompactCurrency(measures.totalSales)}`}
          deltaTone="neutral"
          secondaryText={`${measures.latestMonthLabel} profit: ${formatCompactCurrency(measures.monthlyProfit)}`}
        />
        <KpiCard
          label="Profit Margin %"
          value={formatPercent(measures.profitMarginPct)}
          deltaLabel={`${marginDeltaFromTarget >= 0 ? '+' : '−'}${Math.abs(marginDeltaFromTarget * 100).toFixed(1)}pp vs 18% goal`}
          deltaTone={marginDeltaFromTarget >= 0 ? 'positive' : 'warning'}
          secondaryText={`Avg profit/order: ${formatCurrency(measures.totalOrders > 0 ? measures.totalProfit / measures.totalOrders : 0, 2)}`}
        />
        <KpiCard
          label="Avg Discount"
          value={formatPercent(measures.averageDiscountPct)}
          deltaLabel={`${formatPercent(discountedRevenueShare, 0)} discounted`}
          deltaTone={measures.averageDiscountPct > 0.14 ? 'warning' : 'neutral'}
          secondaryText="Discounts >20% compress margin sharply"
        />
        <KpiCard
          label="SKU Health"
          value={`${quadrantCounts['Star Performer']} Stars`}
          deltaLabel={`${quadrantCounts['Profit Drain']} Profit Drains`}
          deltaTone={quadrantCounts['Profit Drain'] > 0 ? 'negative' : 'positive'}
          secondaryText={`${quadrantCounts['Volume Driver']} Volume Drivers · ${quadrantCounts['Margin Niche']} Niches`}
        />
      </section>

      {/* Row 1: Monthly Profit Trends + Discount Impact on Profit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-7"
          title={`${
            granularity === 'month' ? 'Monthly' : granularity === 'quarter' ? 'Quarterly' : 'Annual'
          } Profit & Margin Trends`}
          subtitle={`${contextLabel} · Net profit (₹) overlaid with profit margin (%)`}
          action={
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-xs">
              {(['month', 'quarter', 'year'] as TimeGranularity[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`px-2.5 py-1 rounded font-medium capitalize transition-colors whitespace-nowrap ${
                    granularity === g
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          }
        >
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeSeries} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  minTickGap={22}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={42}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={pt.label}
                        rows={[
                          { name: 'Profit', formattedValue: formatCurrency(pt.profit, 0), color: '#0D9488' },
                          { name: 'Revenue', formattedValue: formatCurrency(pt.sales, 0), color: '#0B57D0' },
                          { name: 'Profit Margin', formattedValue: formatPercent(pt.profitMarginPct), color: '#0F172A' },
                        ]}
                      />
                    );
                  }}
                />
                <Bar yAxisId="left" dataKey="profit" fill="#0D9488" radius={[3, 3, 0, 0]} maxBarSize={24} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="profitMarginPct"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#0F172A' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-5"
          title="Discount Impact on Profit"
          subtitle="Total profit & margin % across promotional discount tiers"
          footer="Deep discounts (>30%) systematically produce negative operating profit."
        >
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={discountImpact} margin={{ top: 10, right: 12, left: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 10, fill: '#334155' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={42}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={70}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <ReferenceLine yAxisId="left" y={0} stroke="#94A3B8" strokeDasharray="3 3" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.bucket}
                        rows={[
                          { name: 'Total Profit', formattedValue: formatCurrency(row.profit, 0), color: row.profit >= 0 ? '#0D9488' : '#DC2626' },
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct), color: '#0F172A' },
                          { name: 'Total Sales', formattedValue: formatCurrency(row.sales, 0) },
                          { name: 'Orders', formattedValue: formatInteger(row.orders) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar yAxisId="left" dataKey="profit" radius={[3, 3, 0, 0]} maxBarSize={36}>
                  {discountImpact.map((entry) => (
                    <Cell
                      key={entry.bucket}
                      fill={
                        entry.profit < 0
                          ? '#DC2626'
                          : entry.profitMarginPct < 0.1
                            ? '#D97706'
                            : '#0D9488'
                      }
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="profitMarginPct"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#0F172A' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Profit Margin Analysis + Region-wise Profitability */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-6"
          title="Profit Margin Analysis"
          subtitle={`Ranked margin % vs 18% target benchmark · ${contextLabel}`}
          action={
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-xs">
              <button
                type="button"
                onClick={() => setMarginDim('category')}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  marginDim === 'category'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Category
              </button>
              <button
                type="button"
                onClick={() => setMarginDim('subCategory')}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  marginDim === 'subCategory'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sub-Category
              </button>
            </div>
          }
        >
          <div className="h-[310px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={marginBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={122}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={false}
                />
                <ReferenceLine x={TARGET_MARGIN} stroke="#0F172A" strokeDasharray="3 3" />
                <ReferenceLine x={0} stroke="#94A3B8" />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.parent ? `${row.parent} / ${row.name}` : row.name}
                        rows={[
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct) },
                          { name: 'Total Profit', formattedValue: formatCurrency(row.profit, 0) },
                          { name: 'Total Sales', formattedValue: formatCurrency(row.sales, 0) },
                          { name: 'Avg Discount', formattedValue: formatPercent(row.avgDiscountPct) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="profitMarginPct" radius={[0, 3, 3, 0]} barSize={16}>
                  {marginBreakdown.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.profitMarginPct < 0
                          ? '#DC2626'
                          : entry.profitMarginPct < 0.1
                            ? '#D97706'
                            : entry.profitMarginPct >= TARGET_MARGIN
                              ? '#0D9488'
                              : '#0B57D0'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-6"
          title={
            isRegionDrilled
              ? `State-wise Revenue vs Profit · ${filters.regions[0]}`
              : 'Region-wise Profitability & Revenue Comparison'
          }
          subtitle={
            isRegionDrilled
              ? 'Click a state to filter, or drill back to all regions'
              : 'Click a region bar to drill down into state profitability'
          }
          action={
            isRegionDrilled ? (
              <button
                type="button"
                onClick={() => onUpdateFilters((p) => ({ ...p, regions: [], state: null }))}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                All Regions
              </button>
            ) : undefined
          }
        >
          <div className="h-[310px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={regionProfit} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={42}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.name}
                        rows={[
                          { name: 'Revenue', formattedValue: formatCurrency(row.sales, 0), color: '#0B57D0' },
                          { name: 'Profit', formattedValue: formatCurrency(row.profit, 0), color: '#0D9488' },
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct), color: '#0F172A' },
                          { name: 'Avg Discount', formattedValue: formatPercent(row.avgDiscountPct) },
                        ]}
                        note={isRegionDrilled ? 'Click to toggle state filter' : 'Click to drill into states'}
                      />
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="sales"
                  fill="#0B57D0"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                  cursor="pointer"
                  onClick={(data) => {
                    if (data?.name) handleRegionClick(String(data.name));
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="profit"
                  fill="#0D9488"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                  cursor="pointer"
                  onClick={(data) => {
                    if (data?.name) handleRegionClick(String(data.name));
                  }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="profitMarginPct"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#0F172A' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Customer Segment Analysis + High-Profit vs Low-Profit Product Quadrant */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-5"
          title="Customer Segment Analysis"
          subtitle="Click a segment row or bar to cross-filter"
        >
          <div className="h-[190px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={segmentAnalysis} margin={{ top: 6, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="segment"
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const s = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={`${s.segment} Segment`}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(s.sales, 0), color: '#0B57D0' },
                          { name: 'Profit', formattedValue: formatCurrency(s.profit, 0), color: '#0D9488' },
                          { name: 'Margin %', formattedValue: formatPercent(s.profitMarginPct) },
                          { name: 'Avg Order Value', formattedValue: formatCurrency(s.aov, 2) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sales"
                  fill="#0B57D0"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={32}
                  cursor="pointer"
                  onClick={(data) => {
                    const seg = (data?.payload as { segment?: SegmentName } | undefined)?.segment;
                    if (seg) handleSegmentClick(seg);
                  }}
                />
                <Bar
                  dataKey="profit"
                  fill="#0D9488"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={32}
                  cursor="pointer"
                  onClick={(data) => {
                    const seg = (data?.payload as { segment?: SegmentName } | undefined)?.segment;
                    if (seg) handleSegmentClick(seg);
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100">
                  <th className="text-left pb-1.5 font-medium">Segment</th>
                  <th className="text-right pb-1.5 font-medium">Orders</th>
                  <th className="text-right pb-1.5 font-medium">AOV</th>
                  <th className="text-right pb-1.5 font-medium">Profit</th>
                  <th className="text-right pb-1.5 font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {segmentAnalysis.map((s) => (
                  <tr
                    key={s.segment}
                    onClick={() => handleSegmentClick(s.segment)}
                    className={`cursor-pointer transition-colors ${
                      filters.segments.includes(s.segment) ? 'bg-[#0B57D0]/8' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 font-medium text-slate-900">{s.segment}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                      {formatInteger(s.orders)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(s.aov, 0)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-emerald-700 font-medium">
                      {formatCompactCurrency(s.profit)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatPercent(s.profitMarginPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-7"
          title="High-Profit vs Low-Profit Product Identification"
          subtitle="Revenue (X) vs Profit Margin % (Y) · Bubble size reflects units sold"
          footer={
            <div className="flex flex-wrap items-center gap-5">
              {Object.entries(QUADRANT_COLORS).map(([label, color]) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                  <span>{label}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    ({quadrantCounts[label as keyof typeof quadrantCounts]})
                  </span>
                </span>
              ))}
            </div>
          }
        >
          <div className="h-[310px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  type="number"
                  dataKey="sales"
                  name="Revenue"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  type="number"
                  dataKey="profitMarginPct"
                  name="Margin"
                  tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <ZAxis type="number" dataKey="quantity" range={[40, 260]} />
                <ReferenceLine y={0} stroke="#DC2626" strokeDasharray="3 3" />
                <ReferenceLine y={TARGET_MARGIN} stroke="#0D9488" strokeDasharray="3 3" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={p.product}
                        rows={[
                          { name: 'Classification', formattedValue: p.quadrant, color: QUADRANT_COLORS[p.quadrant] },
                          { name: 'Revenue', formattedValue: formatCurrency(p.sales, 0) },
                          { name: 'Profit', formattedValue: formatCurrency(p.profit, 0) },
                          { name: 'Profit Margin', formattedValue: formatPercent(p.profitMarginPct) },
                          { name: 'Avg Discount', formattedValue: formatPercent(p.avgDiscountPct) },
                        ]}
                      />
                    );
                  }}
                />
                <Scatter
                  data={productMetrics}
                  cursor="pointer"
                  onClick={(point) => {
                    const prod = (point?.payload as { product?: string } | undefined)?.product;
                    if (prod) {
                      onUpdateFilters((prev) => ({
                        ...prev,
                        selectedProduct: prev.selectedProduct === prod ? null : prod,
                      }));
                    }
                  }}
                >
                  {productMetrics.map((entry) => (
                    <Cell
                      key={entry.product}
                      fill={QUADRANT_COLORS[entry.quadrant]}
                      fillOpacity={0.82}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
};
