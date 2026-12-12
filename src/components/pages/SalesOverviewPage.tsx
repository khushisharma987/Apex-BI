import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft } from 'lucide-react';
import {
  CategoryName,
  DaxMeasures,
  FilterState,
  RegionName,
  SalesRecord,
  TimeGranularity,
} from '../../analytics/types';
import {
  buildDynamicContextLabel,
  computeDimensionBreakdown,
  computeTimeSeries,
} from '../../analytics/daxEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
  formatSignedPercent,
} from '../../analytics/formatters';
import { KpiCard } from '../KpiCard';
import { ChartCard, ChartTooltipBox } from '../ChartCard';

interface SalesOverviewPageProps {
  records: SalesRecord[];
  measures: DaxMeasures;
  filters: FilterState;
  onUpdateFilters: (updater: (prev: FilterState) => FilterState) => void;
}

const PRIMARY_BLUE = '#0B57D0';
const PROFIT_TEAL = '#0D9488';
const MUTED_BLUE = '#93C5FD';
const CATEGORY_PALETTE = ['#0B57D0', '#0D9488', '#334155', '#64748B'];

export const SalesOverviewPage: React.FC<SalesOverviewPageProps> = ({
  records,
  measures,
  filters,
  onUpdateFilters,
}) => {
  const [granularity, setGranularity] = useState<TimeGranularity>('month');
  const [comparisonMode, setComparisonMode] = useState<'time' | 'category'>('time');

  const contextLabel = useMemo(() => buildDynamicContextLabel(filters), [filters]);

  const timeSeries = useMemo(
    () => computeTimeSeries(records, granularity),
    [records, granularity]
  );

  // Drill-down: If a single category is selected, show its Sub-Categories
  const isCategoryDrilled = filters.categories.length === 1;
  const categoryBreakdown = useMemo(
    () => computeDimensionBreakdown(records, isCategoryDrilled ? 'subCategory' : 'category'),
    [records, isCategoryDrilled]
  );

  // Drill-down: If a single region is selected, show its States
  const isRegionDrilled = filters.regions.length === 1;
  const regionBreakdown = useMemo(
    () => computeDimensionBreakdown(records, isRegionDrilled ? 'state' : 'region'),
    [records, isRegionDrilled]
  );

  const categoryComparisonData = useMemo(
    () => computeDimensionBreakdown(records, 'category'),
    [records]
  );

  const handleTimePointClick = (key: string) => {
    if (granularity === 'month') {
      onUpdateFilters((prev) => ({
        ...prev,
        selectedYearMonth: prev.selectedYearMonth === key ? null : key,
      }));
    } else if (granularity === 'year') {
      const yearNum = Number(key);
      if (!Number.isNaN(yearNum)) {
        onUpdateFilters((prev) => ({
          ...prev,
          years: prev.years.length === 1 && prev.years[0] === yearNum ? [] : [yearNum],
          selectedYearMonth: null,
        }));
      }
    }
  };

  const handleCategoryClick = (name: string) => {
    if (!isCategoryDrilled) {
      onUpdateFilters((prev) => ({
        ...prev,
        categories: [name as CategoryName],
        subCategory: null,
      }));
    } else {
      onUpdateFilters((prev) => ({
        ...prev,
        subCategory: prev.subCategory === name ? null : name,
      }));
    }
  };

  const handleRegionClick = (name: string) => {
    if (!isRegionDrilled) {
      onUpdateFilters((prev) => ({
        ...prev,
        regions: [name as RegionName],
        state: null,
      }));
    } else {
      onUpdateFilters((prev) => ({
        ...prev,
        state: prev.state === name ? null : name,
      }));
    }
  };

  const growthTone =
    measures.salesGrowthPct === null
      ? 'neutral'
      : measures.salesGrowthPct >= 0
        ? 'positive'
        : 'negative';

  return (
    <div className="space-y-5">
      {/* Primary 4 KPI Cards */}
      <section aria-label="Primary sales KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          testId="kpi-total-sales"
          label="Total Sales"
          value={formatCurrency(measures.totalSales, 0)}
          deltaLabel={
            measures.salesGrowthPct !== null
              ? `${formatSignedPercent(measures.salesGrowthPct)} MoM`
              : undefined
          }
          deltaTone={growthTone}
          secondaryText={`YTD (${measures.ytdYear}): ${formatCompactCurrency(measures.ytdSales)}`}
        />
        <KpiCard
          testId="kpi-total-profit"
          label="Total Profit"
          value={formatCurrency(measures.totalProfit, 0)}
          deltaLabel={`${formatPercent(measures.profitMarginPct)} margin`}
          deltaTone={measures.profitMarginPct >= 0.15 ? 'positive' : measures.profitMarginPct >= 0 ? 'warning' : 'negative'}
          secondaryText={`${measures.latestMonthLabel}: ${formatCompactCurrency(measures.monthlyProfit)}`}
        />
        <KpiCard
          testId="kpi-total-orders"
          label="Total Orders"
          value={formatInteger(measures.totalOrders)}
          deltaLabel={`AOV ${formatCurrency(measures.averageOrderValue, 0)}`}
          deltaTone="neutral"
          secondaryText={`${formatInteger(measures.recordCount)} line items analyzed`}
        />
        <KpiCard
          testId="kpi-total-quantity"
          label="Total Quantity Sold"
          value={formatInteger(measures.totalQuantitySold)}
          deltaLabel={`ASP ${formatCurrency(measures.averageSellingPrice, 0)}`}
          deltaTone="neutral"
          secondaryText={`Avg discount: ${formatPercent(measures.averageDiscountPct)}`}
        />
      </section>

      {/* Secondary DAX Time-Intelligence & Unit Economics Ribbon (flat hairline strip) */}
      <section
        aria-label="DAX time intelligence measures"
        className="bg-white border border-slate-200/90 rounded-lg px-5 py-3.5 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-y-3 gap-x-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
      >
        <div className="pt-1 sm:pt-0 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">Monthly Sales ({measures.latestMonthLabel})</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-1">
            {formatCurrency(measures.monthlySales, 0)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">Prev Month ({measures.previousMonthLabel})</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-1">
            {formatCurrency(measures.previousMonthSales, 0)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">Sales Growth %</div>
          <div
            className={`font-mono tabular-nums text-sm font-semibold mt-1 ${
              growthTone === 'positive'
                ? 'text-emerald-700'
                : growthTone === 'negative'
                  ? 'text-red-700'
                  : 'text-slate-700'
            }`}
          >
            {formatSignedPercent(measures.salesGrowthPct)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">YTD Sales ({measures.ytdYear})</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-1">
            {formatCurrency(measures.ytdSales, 0)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">Average Order Value</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-1">
            {formatCurrency(measures.averageOrderValue, 2)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4 flex flex-col justify-between">
          <div className="text-[11px] font-medium text-slate-500 truncate">Average Selling Price</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-1">
            {formatCurrency(measures.averageSellingPrice, 2)}
          </div>
        </div>
      </section>

      {/* Row 1: Monthly Sales Trend + Category Sales Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-7"
          title={`${
            granularity === 'month' ? 'Monthly' : granularity === 'quarter' ? 'Quarterly' : 'Annual'
          } Sales Trend`}
          subtitle={`${contextLabel} · Click a point to cross-filter`}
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
              <AreaChart
                data={timeSeries}
                margin={{ top: 8, right: 28, left: 4, bottom: 0 }}
                onClick={(state) => {
                  const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : -1;
                  const pt = idx >= 0 ? timeSeries[idx] : undefined;
                  if (pt?.key) handleTimePointClick(pt.key);
                }}
              >
                <defs>
                  <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={PRIMARY_BLUE} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={PRIMARY_BLUE} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={pt.label}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(pt.sales, 0), color: PRIMARY_BLUE },
                          { name: 'Profit', formattedValue: formatCurrency(pt.profit, 0), color: PROFIT_TEAL },
                          { name: 'Orders', formattedValue: formatInteger(pt.orders) },
                          { name: 'Margin %', formattedValue: formatPercent(pt.profitMarginPct) },
                          { name: 'Period Growth', formattedValue: formatSignedPercent(pt.salesGrowthPct) },
                        ]}
                        note={granularity !== 'quarter' ? 'Click to cross-filter by this period' : undefined}
                      />
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke={PRIMARY_BLUE}
                  strokeWidth={2}
                  fill="url(#salesAreaGrad)"
                  activeDot={{ r: 5, fill: PRIMARY_BLUE, stroke: '#FFFFFF', strokeWidth: 2, cursor: 'pointer' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-5"
          title={
            isCategoryDrilled
              ? `Sub-Category Sales · ${filters.categories[0]}`
              : 'Category-wise Sales Analysis'
          }
          subtitle={
            isCategoryDrilled
              ? 'Click a sub-category to filter, or drill up'
              : 'Click any category bar to drill down into sub-categories'
          }
          action={
            isCategoryDrilled ? (
              <button
                type="button"
                onClick={() => onUpdateFilters((p) => ({ ...p, categories: [], subCategory: null }))}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                All Categories
              </button>
            ) : undefined
          }
        >
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 30, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={126}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.name}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(row.sales, 0), color: PRIMARY_BLUE },
                          { name: 'Profit', formattedValue: formatCurrency(row.profit, 0), color: PROFIT_TEAL },
                          { name: 'Sales Share', formattedValue: formatPercent(row.shareOfSalesPct) },
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct) },
                        ]}
                        note={isCategoryDrilled ? 'Click to toggle sub-category filter' : 'Click to drill down to sub-categories'}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sales"
                  radius={[0, 4, 4, 0]}
                  barSize={24}
                  cursor="pointer"
                  onClick={(data) => {
                    if (data?.name) handleCategoryClick(String(data.name));
                  }}
                >
                  {categoryBreakdown.map((entry, idx) => {
                    const isSelected = isCategoryDrilled && filters.subCategory === entry.name;
                    const fill = isCategoryDrilled
                      ? filters.subCategory && !isSelected
                        ? MUTED_BLUE
                        : PRIMARY_BLUE
                      : CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
                    return <Cell key={entry.name} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Sales vs Profit Comparison + Region-wise Sales Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-7"
          title="Sales vs Profit Comparison"
          subtitle={`${contextLabel} · Revenue bars paired with operating profit`}
          action={
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-xs">
              <button
                type="button"
                onClick={() => setComparisonMode('time')}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  comparisonMode === 'time'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Over Time
              </button>
              <button
                type="button"
                onClick={() => setComparisonMode('category')}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  comparisonMode === 'category'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Category
              </button>
            </div>
          }
          footer={
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B57D0]" /> Sales (₹)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0D9488]" /> Profit (₹)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-slate-800" /> Profit Margin (%)
              </span>
            </div>
          }
        >
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={
                  comparisonMode === 'time'
                    ? timeSeries.map((pt) => ({
                        xLabel: pt.label,
                        sales: pt.sales,
                        profit: pt.profit,
                        profitMarginPct: pt.profitMarginPct,
                      }))
                    : categoryComparisonData.map((d) => ({
                        xLabel: d.name,
                        sales: d.sales,
                        profit: d.profit,
                        profitMarginPct: d.profitMarginPct,
                      }))
                }
                margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="xLabel"
                  tick={{ fontSize: 11, fill: '#64748B' }}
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
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.xLabel ?? row.label ?? row.name}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(row.sales, 0), color: PRIMARY_BLUE },
                          { name: 'Profit', formattedValue: formatCurrency(row.profit, 0), color: PROFIT_TEAL },
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct), color: '#0F172A' },
                        ]}
                      />
                    );
                  }}
                />
                <Bar yAxisId="left" dataKey="sales" fill={PRIMARY_BLUE} radius={[3, 3, 0, 0]} maxBarSize={26} />
                <Bar yAxisId="left" dataKey="profit" fill={PROFIT_TEAL} radius={[3, 3, 0, 0]} maxBarSize={26} />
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
          title={
            isRegionDrilled
              ? `State Sales Distribution · ${filters.regions[0]}`
              : 'Region-wise Sales Distribution'
          }
          subtitle={
            isRegionDrilled
              ? 'Click a state to filter, or return to regions'
              : 'Click a region bar to drill down into state-level sales'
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
          <div className="h-[220px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regionBreakdown}
                margin={{ top: 6, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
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
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={row.name}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(row.sales, 0), color: PRIMARY_BLUE },
                          { name: 'Profit', formattedValue: formatCurrency(row.profit, 0), color: PROFIT_TEAL },
                          { name: 'Share of Sales', formattedValue: formatPercent(row.shareOfSalesPct) },
                          { name: 'Profit Margin', formattedValue: formatPercent(row.profitMarginPct) },
                        ]}
                        note={isRegionDrilled ? 'Click to toggle state filter' : 'Click to drill down to states'}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sales"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                  cursor="pointer"
                  onClick={(data) => {
                    if (data?.name) handleRegionClick(String(data.name));
                  }}
                >
                  {regionBreakdown.map((entry) => {
                    const isSelected = isRegionDrilled && filters.state === entry.name;
                    const fill =
                      isRegionDrilled && filters.state && !isSelected ? MUTED_BLUE : PRIMARY_BLUE;
                    return <Cell key={entry.name} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact regional breakdown summary table */}
          <div className="mt-4 pt-3 border-t border-slate-100 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 font-medium border-b border-slate-100">
                  <th className="text-left pb-1.5 font-medium">{isRegionDrilled ? 'State' : 'Region'}</th>
                  <th className="text-right pb-1.5 font-medium">Share</th>
                  <th className="text-right pb-1.5 font-medium">Sales</th>
                  <th className="text-right pb-1.5 font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regionBreakdown.slice(0, 5).map((r) => (
                  <tr
                    key={r.name}
                    onClick={() => handleRegionClick(r.name)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-1.5 font-medium text-slate-800">{r.name}</td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-slate-500">
                      {formatPercent(r.shareOfSalesPct)}
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums text-slate-900">
                      {formatCompactCurrency(r.sales)}
                    </td>
                    <td
                      className={`py-1.5 text-right font-mono tabular-nums font-medium ${
                        r.profitMarginPct >= 0.16
                          ? 'text-emerald-700'
                          : r.profitMarginPct >= 0.1
                            ? 'text-slate-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {formatPercent(r.profitMarginPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>
    </div>
  );
};
