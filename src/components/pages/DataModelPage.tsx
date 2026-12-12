import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import { DataQualityReport, DaxMeasures, SalesRecord } from '../../analytics/types';
import {
  DAX_MEASURE_DEFINITIONS,
  DIM_DATE_DAX_SCRIPT,
  POWER_QUERY_M_SCRIPT,
} from '../../analytics/powerBiArtifacts';
import { formatCurrency, formatInteger, formatPercent } from '../../analytics/formatters';
import { ChartCard } from '../ChartCard';

interface DataModelPageProps {
  filteredRecords: SalesRecord[];
  qualityReport: DataQualityReport;
  measures: DaxMeasures;
  datasetSize: number;
  onChangeDatasetSize: (size: number) => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onExportScripts: () => void;
}

const ROW_COUNTS = [20000, 25000, 35000, 50000];
const PAGE_SIZE = 25;

export const DataModelPage: React.FC<DataModelPageProps> = ({
  filteredRecords,
  qualityReport,
  measures,
  datasetSize,
  onChangeDatasetSize,
  onExportCsv,
  onExportExcel,
  onExportScripts,
}) => {
  const [scriptTab, setScriptTab] = useState<'pq' | 'date'>('pq');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tableSearch, setTableSearch] = useState('');
  const [page, setPage] = useState(1);

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  const searchedRecords = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return filteredRecords;
    return filteredRecords.filter(
      (r) =>
        r.orderId.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [filteredRecords, tableSearch]);

  const totalPages = Math.max(1, Math.ceil(searchedRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSlice = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return searchedRecords.slice(start, start + PAGE_SIZE);
  }, [searchedRecords, safePage]);

  return (
    <div className="space-y-5">
      {/* Dataset Generation & Export Controls */}
      <section className="bg-white border border-slate-200/90 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">
            Synthetic Dataset Generator & Power BI Export
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatInteger(qualityReport.cleanRowCount)} verified records · {qualityReport.dateRangeStart} to{' '}
            {qualityReport.dateRangeEnd} · {formatInteger(qualityReport.distinctOrders)} orders ·{' '}
            {formatInteger(qualityReport.distinctCustomers)} customers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md text-xs">
            <span className="px-2 text-slate-500 font-medium">Rows:</span>
            {ROW_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => {
                  onChangeDatasetSize(count);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded font-mono tabular-nums font-medium transition-colors whitespace-nowrap ${
                  datasetSize === count
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {count / 1000}K
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B57D0] hover:bg-[#0846AD] rounded-md transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={onExportScripts}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            M & DAX Script
          </button>
        </div>
      </section>

      {/* Power Query Preparation Audit Strip */}
      <section
        aria-label="Power Query data quality checks"
        className="bg-white border border-slate-200/90 rounded-lg px-5 py-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
      >
        <div>
          <div className="text-[11px] font-medium text-slate-500">Clean Records</div>
          <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
            {formatInteger(qualityReport.cleanRowCount)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Duplicates Removed</div>
          <div className="font-mono tabular-nums text-base font-semibold text-emerald-700 mt-0.5">
            {formatInteger(qualityReport.duplicatesRemoved)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Invalid Rows Removed</div>
          <div className="font-mono tabular-nums text-base font-semibold text-emerald-700 mt-0.5">
            {formatInteger(qualityReport.invalidRowsRemoved)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-medium text-slate-500">DimDate Calendar Days</div>
          <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
            {formatInteger(qualityReport.dateTableDays)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Distinct Products</div>
          <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
            {formatInteger(qualityReport.distinctProducts)}
          </div>
        </div>
        <div className="pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Currency & Types</div>
          <div className="text-xs font-medium text-emerald-700 mt-1.5">
            INR (₹) · Enforced
          </div>
        </div>
      </section>

      {/* Row 1: All 12 DAX Measures Table */}
      <ChartCard
        title="DAX Measures & Live Evaluated KPIs (12 Measures)"
        subtitle="Every measure updates dynamically with the active report slicers"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-slate-500 border-b border-slate-200">
                <th className="text-left py-2.5 pr-4 font-medium">Measure</th>
                <th className="text-left py-2.5 px-3 font-medium">Group</th>
                <th className="text-right py-2.5 px-3 font-medium">Live Value</th>
                <th className="text-left py-2.5 px-3 font-medium">Power BI DAX Expression</th>
                <th className="text-right py-2.5 pl-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DAX_MEASURE_DEFINITIONS.map((def) => {
                const isCopied = copiedId === def.id;
                return (
                  <tr key={def.id} className="hover:bg-slate-50/80 transition-colors align-top">
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-slate-900 whitespace-nowrap">{def.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 max-w-[230px]">
                        {def.description}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{def.group}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {def.getValueLabel(measures)}
                    </td>
                    <td className="py-2.5 px-3">
                      <pre className="font-mono text-[11px] text-slate-700 bg-slate-50 border border-slate-200/80 rounded px-2.5 py-1.5 whitespace-pre-wrap">
                        {def.formula}
                      </pre>
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopy(def.id, def.formula)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Row 2: Star Schema Data Model + Power Query M & DimDate Scripts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-5"
          title="Star Schema Data Model & Relationships"
          subtitle="Normalized fact-to-dimension cardinality for Power BI time intelligence"
        >
          <div className="space-y-4">
            {/* Fact Table */}
            <div className="border border-[#0B57D0]/40 bg-[#0B57D0]/[0.03] rounded-md p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#0B57D0]" aria-hidden="true" />
                  FactSales (Fact Table)
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {formatInteger(qualityReport.cleanRowCount)} rows
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600">
                <span>Order ID (Key)</span>
                <span>Date (FK → DimDate)</span>
                <span>Product (FK)</span>
                <span>Customer ID (FK)</span>
                <span>Quantity (Int64)</span>
                <span>Sales (Currency)</span>
                <span>Discount (Pct)</span>
                <span>Profit (Currency)</span>
              </div>
            </div>

            {/* Dimension Relationships */}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              {[
                {
                  dim: 'DimDate',
                  join: 'DimDate[Date] (1) → (*) FactSales[Date]',
                  cols: 'Date, Year, Quarter, MonthName, YearMonth, IsWeekend',
                  rows: `${formatInteger(qualityReport.dateTableDays)} days`,
                },
                {
                  dim: 'DimProduct',
                  join: 'DimProduct[Product] (1) → (*) FactSales[Product]',
                  cols: 'Product, Category, Sub-Category',
                  rows: `${qualityReport.distinctProducts} SKUs`,
                },
                {
                  dim: 'DimCustomer',
                  join: 'DimCustomer[Customer ID] (1) → (*) FactSales[Customer ID]',
                  cols: 'Customer ID, Customer Name, Segment',
                  rows: `${formatInteger(qualityReport.distinctCustomers)} accounts`,
                },
                {
                  dim: 'DimGeography',
                  join: 'DimGeography[City] (1) → (*) FactSales[City]',
                  cols: 'Region, State, City',
                  rows: '4 Zones · 23 Indian Cities',
                },
              ].map((rel) => (
                <div key={rel.dim} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{rel.dim}</span>
                    <span className="font-mono text-[11px] text-slate-500">{rel.rows}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#0B57D0] mt-1">{rel.join}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{rel.cols}</div>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-7"
          title="Power Query M & DimDate Preparation Scripts"
          subtitle="Paste directly into Power BI Desktop Advanced Editor or Calculated Table"
          action={
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-xs">
                <button
                  type="button"
                  onClick={() => setScriptTab('pq')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                    scriptTab === 'pq'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Power Query M
                </button>
                <button
                  type="button"
                  onClick={() => setScriptTab('date')}
                  className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                    scriptTab === 'date'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  DimDate DAX
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    scriptTab,
                    scriptTab === 'pq' ? POWER_QUERY_M_SCRIPT : DIM_DATE_DAX_SCRIPT
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                {copiedId === scriptTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
          }
        >
          <pre className="font-mono text-[11.5px] leading-relaxed text-slate-800 bg-slate-50 border border-slate-200/80 rounded-md p-4 overflow-x-auto max-h-[370px] overflow-y-auto">
            {scriptTab === 'pq' ? POWER_QUERY_M_SCRIPT : DIM_DATE_DAX_SCRIPT}
          </pre>
        </ChartCard>
      </div>

      {/* Row 3: Interactive Source Dataset Explorer */}
      <ChartCard
        title="Source Sales Dataset Preview"
        subtitle={`Browsing ${formatInteger(searchedRecords.length)} filtered records across all 16 schema columns`}
        action={
          <label className="relative min-w-[220px]">
            <span className="sr-only">Search dataset rows</span>
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => {
                setTableSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search order ID, customer, city..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/20 focus:border-[#0B57D0]"
            />
          </label>
        }
        footer={
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono tabular-nums">
              Page {formatInteger(safePage)} of {formatInteger(totalPages)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous dataset page"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next dataset page"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse whitespace-nowrap">
            <thead>
              <tr className="text-slate-500 border-b border-slate-200">
                <th className="text-left py-2 pr-3 font-medium">Order ID</th>
                <th className="text-left py-2 px-3 font-medium">Date</th>
                <th className="text-left py-2 px-3 font-medium">Customer</th>
                <th className="text-left py-2 px-3 font-medium">Segment</th>
                <th className="text-left py-2 px-3 font-medium">Region / State / City</th>
                <th className="text-left py-2 px-3 font-medium">Category / Sub-Category</th>
                <th className="text-left py-2 px-3 font-medium">Product</th>
                <th className="text-left py-2 px-3 font-medium">Payment</th>
                <th className="text-right py-2 px-3 font-medium">Qty</th>
                <th className="text-right py-2 px-3 font-medium">Disc.</th>
                <th className="text-right py-2 px-3 font-medium">Sales</th>
                <th className="text-right py-2 pl-3 font-medium">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageSlice.map((r) => (
                <tr key={`${r.orderId}-${r.product}`} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2 pr-3 font-mono tabular-nums text-slate-700">{r.orderId}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-slate-600">{r.date}</td>
                  <td className="py-2 px-3 text-slate-800">
                    {r.customerName} <span className="text-slate-400 font-mono text-[11px]">{r.customerId}</span>
                  </td>
                  <td className="py-2 px-3 text-slate-600">{r.segment}</td>
                  <td className="py-2 px-3 text-slate-600">
                    {r.region} · {r.city}, {r.state}
                  </td>
                  <td className="py-2 px-3 text-slate-600">
                    {r.category} / {r.subCategory}
                  </td>
                  <td className="py-2 px-3 font-medium text-slate-900 max-w-[220px] truncate">{r.product}</td>
                  <td className="py-2 px-3 text-slate-600">{r.paymentMode}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">{r.quantity}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                    {formatPercent(r.discount, 0)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {formatCurrency(r.sales, 2)}
                  </td>
                  <td
                    className={`py-2 pl-3 text-right font-mono tabular-nums font-medium ${
                      r.profit < 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(r.profit, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
};
