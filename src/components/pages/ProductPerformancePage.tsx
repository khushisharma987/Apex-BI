import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownUp, ArrowLeft, Search } from 'lucide-react';
import { CategoryName, DaxMeasures, FilterState, SalesRecord } from '../../analytics/types';
import {
  ALL_CATEGORIES,
  buildDynamicContextLabel,
  computeDimensionBreakdown,
  computeProductPerformance,
} from '../../analytics/daxEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../../analytics/formatters';
import { ChartCard, ChartTooltipBox } from '../ChartCard';

interface ProductPerformancePageProps {
  records: SalesRecord[];
  allRecords: SalesRecord[];
  measures: DaxMeasures;
  filters: FilterState;
  onUpdateFilters: (updater: (prev: FilterState) => FilterState) => void;
}

type ProductSortKey = 'sales' | 'profit' | 'quantity' | 'profitMarginPct' | 'avgSellingPrice';

function truncateLabel(str: string, max = 23): string {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

const SingleLineYAxisTick = (props: { x?: number; y?: number; payload?: { value?: string } }) => {
  const { x = 0, y = 0, payload } = props;
  const label = truncateLabel(String(payload?.value ?? ''), 23);
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-6}
        y={0}
        dy={4}
        textAnchor="end"
        fill="#334155"
        fontSize={11}
        fontFamily="DM Sans, sans-serif"
      >
        {label}
      </text>
    </g>
  );
};

export const ProductPerformancePage: React.FC<ProductPerformancePageProps> = ({
  records,
  allRecords,
  measures,
  filters,
  onUpdateFilters,
}) => {
  const [sortKey, setSortKey] = useState<ProductSortKey>('sales');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [catChartLevel, setCatChartLevel] = useState<'auto' | 'subCategory'>('auto');

  const contextLabel = useMemo(() => buildDynamicContextLabel(filters), [filters]);

  const allProductNames = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < allRecords.length; i++) set.add(allRecords[i].product);
    return Array.from(set).sort();
  }, [allRecords]);

  const products = useMemo(() => computeProductPerformance(records), [records]);

  const top10BySales = useMemo(() => products.slice(0, 10), [products]);

  const top10ByQuantity = useMemo(
    () => [...products].sort((a, b) => b.quantity - a.quantity).slice(0, 10),
    [products]
  );

  const mostProfitable = useMemo(
    () => [...products].sort((a, b) => b.profit - a.profit).slice(0, 6),
    [products]
  );

  const leastProfitable = useMemo(
    () => [...products].sort((a, b) => a.profit - b.profit).slice(0, 6),
    [products]
  );

  const lossMakingCount = useMemo(
    () => products.filter((p) => p.profit < 0).length,
    [products]
  );

  const showSubCategories = catChartLevel === 'subCategory' || filters.categories.length === 1;
  const catSubBreakdown = useMemo(
    () => computeDimensionBreakdown(records, showSubCategories ? 'subCategory' : 'category'),
    [records, showSubCategories]
  );

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    copy.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
    return copy;
  }, [products, sortKey, sortDir]);

  const maxProductSales = products[0]?.sales ?? 1;

  const toggleSort = (key: ProductSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const toggleProductSelect = (productName: string) => {
    onUpdateFilters((prev) => ({
      ...prev,
      selectedProduct: prev.selectedProduct === productName ? null : productName,
    }));
  };

  return (
    <div className="space-y-5">
      {/* Page-Specific Product & Category Filter Toolbar */}
      <section
        aria-label="Product and category filters"
        className="bg-white border border-slate-200/90 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <label className="relative flex-1 min-w-[200px] max-w-xs">
            <span className="sr-only">Search products or sub-categories</span>
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.productSearch}
              onChange={(e) => onUpdateFilters((p) => ({ ...p, productSearch: e.target.value }))}
              placeholder="Search products or sub-categories..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/20 focus:border-[#0B57D0]"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span className="whitespace-nowrap">Product:</span>
            <select
              aria-label="Filter by product"
              value={filters.selectedProduct ?? ''}
              onChange={(e) =>
                onUpdateFilters((p) => ({
                  ...p,
                  selectedProduct: e.target.value || null,
                }))
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 max-w-[220px] focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/20 focus:border-[#0B57D0]"
            >
              <option value="">All Products ({allProductNames.length})</option>
              {allProductNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span className="whitespace-nowrap">Category:</span>
            <select
              aria-label="Filter by category"
              value={filters.categories.length === 1 ? filters.categories[0] : ''}
              onChange={(e) =>
                onUpdateFilters((p) => ({
                  ...p,
                  categories: e.target.value ? [e.target.value as CategoryName] : [],
                  subCategory: null,
                }))
              }
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/20 focus:border-[#0B57D0]"
            >
              <option value="">All Categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Quiet inline summary metadata */}
        <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
          <span>{products.length} SKUs</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>ASP {formatCurrency(measures.averageSellingPrice, 0)}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className={lossMakingCount > 0 ? 'text-red-700 font-medium' : 'text-emerald-700'}>
            {lossMakingCount} loss-making
          </span>
        </div>
      </section>

      {/* Row 1: Top 10 Best-Selling Products & Quantity Sold by Product */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ChartCard
          title="Top 10 Best-Selling Products"
          subtitle={`${contextLabel} · Ranked by net sales (click to cross-filter)`}
        >
          <div className="h-[340px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10BySales}
                layout="vertical"
                margin={{ top: 4, right: 32, left: 4, bottom: 0 }}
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
                  dataKey="product"
                  width={158}
                  tick={<SingleLineYAxisTick />}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={p.product}
                        rows={[
                          { name: 'Category', formattedValue: `${p.category} / ${p.subCategory}` },
                          { name: 'Sales', formattedValue: formatCurrency(p.sales, 0), color: '#0B57D0' },
                          { name: 'Profit', formattedValue: formatCurrency(p.profit, 0), color: p.profit >= 0 ? '#0D9488' : '#DC2626' },
                          { name: 'Margin %', formattedValue: formatPercent(p.profitMarginPct) },
                          { name: 'Units Sold', formattedValue: formatInteger(p.quantity) },
                        ]}
                        note="Click bar to cross-filter by product"
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sales"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                  cursor="pointer"
                  onClick={(data) => {
                    const product = (data?.payload as { product?: string } | undefined)?.product;
                    if (product) toggleProductSelect(product);
                  }}
                >
                  {top10BySales.map((entry) => (
                    <Cell
                      key={entry.product}
                      fill={
                        filters.selectedProduct && filters.selectedProduct !== entry.product
                          ? '#93C5FD'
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
          title="Quantity Sold by Product (Top 10)"
          subtitle={`${contextLabel} · Unit volume leaders`}
        >
          <div className="h-[340px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10ByQuantity}
                layout="vertical"
                margin={{ top: 4, right: 32, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatInteger}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  type="category"
                  dataKey="product"
                  width={158}
                  tick={<SingleLineYAxisTick />}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <ChartTooltipBox
                        title={p.product}
                        rows={[
                          { name: 'Units Sold', formattedValue: formatInteger(p.quantity), color: '#0D9488' },
                          { name: 'Total Sales', formattedValue: formatCurrency(p.sales, 0) },
                          { name: 'Avg Selling Price', formattedValue: formatCurrency(p.avgSellingPrice, 2) },
                          { name: 'Profit', formattedValue: formatCurrency(p.profit, 0) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="quantity"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                  cursor="pointer"
                  onClick={(data) => {
                    const product = (data?.payload as { product?: string } | undefined)?.product;
                    if (product) toggleProductSelect(product);
                  }}
                >
                  {top10ByQuantity.map((entry) => (
                    <Cell
                      key={entry.product}
                      fill={
                        filters.selectedProduct && filters.selectedProduct !== entry.product
                          ? '#99F6E4'
                          : '#0D9488'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Category & Sub-Category Analysis + Most vs Least Profitable Products */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-6"
          title={showSubCategories ? 'Sub-Category Revenue & Profit' : 'Category & Sub-Category Analysis'}
          subtitle={`${contextLabel} · Paired sales and profit by hierarchy`}
          action={
            <div className="flex items-center gap-2">
              {filters.categories.length === 1 && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters((p) => ({ ...p, categories: [], subCategory: null }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  All Categories
                </button>
              )}
              {filters.categories.length !== 1 && (
                <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-xs">
                  <button
                    type="button"
                    onClick={() => setCatChartLevel('auto')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                      catChartLevel === 'auto'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatChartLevel('subCategory')}
                    className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                      catChartLevel === 'subCategory'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sub-Category
                  </button>
                </div>
              )}
            </div>
          }
        >
          <div className="h-[310px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={catSubBreakdown.slice(0, 10)}
                margin={{ top: 8, right: 12, left: 4, bottom: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  interval={0}
                  angle={showSubCategories ? -25 : 0}
                  textAnchor={showSubCategories ? 'end' : 'middle'}
                  height={showSubCategories ? 54 : 30}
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
                        title={row.parent ? `${row.parent} / ${row.name}` : row.name}
                        rows={[
                          { name: 'Sales', formattedValue: formatCurrency(row.sales, 0), color: '#0B57D0' },
                          { name: 'Profit', formattedValue: formatCurrency(row.profit, 0), color: '#0D9488' },
                          { name: 'Margin %', formattedValue: formatPercent(row.profitMarginPct) },
                          { name: 'Avg Discount', formattedValue: formatPercent(row.avgDiscountPct) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sales"
                  fill="#0B57D0"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                  cursor="pointer"
                  onClick={(data) => {
                    if (!data?.name) return;
                    if (!showSubCategories) {
                      onUpdateFilters((p) => ({
                        ...p,
                        categories: [data.name as CategoryName],
                        subCategory: null,
                      }));
                    } else {
                      onUpdateFilters((p) => ({
                        ...p,
                        subCategory: p.subCategory === data.name ? null : String(data.name),
                      }));
                    }
                  }}
                />
                <Bar dataKey="profit" fill="#0D9488" radius={[3, 3, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-6"
          title="Most Profitable vs Least Profitable Products"
          subtitle="Direct earnings leaders compared against margin-eroded SKUs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
            {/* Most Profitable */}
            <div>
              <div className="text-xs font-semibold text-emerald-800 pb-2 border-b border-slate-100 mb-2">
                Most Profitable (Top 6)
              </div>
              <ul className="divide-y divide-slate-100">
                {mostProfitable.map((p) => (
                  <li key={p.product}>
                    <button
                      type="button"
                      onClick={() => toggleProductSelect(p.product)}
                      className="w-full py-2 text-left hover:bg-slate-50 rounded px-1 -mx-1 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 truncate">{p.product}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.subCategory} · {formatPercent(p.profitMarginPct)} margin
                        </div>
                      </div>
                      <div className="font-mono tabular-nums text-xs font-semibold text-emerald-700 shrink-0">
                        +{formatCompactCurrency(p.profit)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Least Profitable */}
            <div>
              <div className="text-xs font-semibold text-red-800 pb-2 border-b border-slate-100 mb-2">
                Least Profitable (Bottom 6)
              </div>
              <ul className="divide-y divide-slate-100">
                {leastProfitable.map((p) => (
                  <li key={p.product}>
                    <button
                      type="button"
                      onClick={() => toggleProductSelect(p.product)}
                      className="w-full py-2 text-left hover:bg-slate-50 rounded px-1 -mx-1 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 truncate">{p.product}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.subCategory} · {formatPercent(p.avgDiscountPct)} avg disc.
                        </div>
                      </div>
                      <div
                        className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                          p.profit < 0 ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {formatCompactCurrency(p.profit)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Full Product-wise Revenue and Profit Matrix */}
      <ChartCard
        title="Product-wise Revenue and Profit Matrix"
        subtitle={`Showing ${sortedProducts.length} products · Click column headers to sort or click a row to cross-filter`}
      >
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-white z-10 border-b border-slate-200">
              <tr className="text-slate-500">
                <th className="text-left py-2.5 pr-4 font-medium">Product</th>
                <th className="text-left py-2.5 px-3 font-medium">Category / Sub-Category</th>
                <th className="text-right py-2.5 px-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('quantity')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Units <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('avgSellingPrice')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    ASP <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right py-2.5 px-3 font-medium">Avg Disc.</th>
                <th className="text-right py-2.5 px-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('sales')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Revenue <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right py-2.5 px-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('profit')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Profit <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right py-2.5 pl-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('profitMarginPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Margin % <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedProducts.map((p) => {
                const isSelected = filters.selectedProduct === p.product;
                const barWidth = Math.max(4, Math.round((p.sales / maxProductSales) * 100));
                return (
                  <tr
                    key={p.product}
                    onClick={() => toggleProductSelect(p.product)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#0B57D0]/8' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-medium text-slate-900 max-w-[260px]">
                      <div className="truncate">{p.product}</div>
                      <div className="mt-1 h-1 w-28 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0B57D0]/70 rounded-full" style={{ width: `${barWidth}%` }} />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                      {p.category} · {p.subCategory}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatInteger(p.quantity)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(p.avgSellingPrice, 2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                      {formatPercent(p.avgDiscountPct)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(p.sales, 0)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                        p.profit < 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatCurrency(p.profit, 0)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono tabular-nums font-medium ${
                        p.profitMarginPct < 0
                          ? 'text-red-700'
                          : p.profitMarginPct < 0.1
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {formatPercent(p.profitMarginPct)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
};
