import React, { useState, useRef, useEffect } from 'react';
import {
  BarChart3,
  ChevronDown,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Menu,
  Package,
  RotateCcw,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CategoryName,
  FilterState,
  RegionName,
  ReportPageId,
  SegmentName,
} from '../analytics/types';
import {
  ALL_CATEGORIES,
  ALL_REGIONS,
  ALL_SEGMENTS,
  ALL_YEARS,
  formatYearMonthLabel,
  hasActiveFilters,
} from '../analytics/daxEngine';
import { formatInteger } from '../analytics/formatters';

interface DashboardShellProps {
  activePage: ReportPageId;
  onSelectPage: (page: ReportPageId) => void;
  filters: FilterState;
  onUpdateFilters: (updater: (prev: FilterState) => FilterState) => void;
  onResetFilters: () => void;
  totalRecordCount: number;
  filteredRecordCount: number;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onExportScripts: () => void;
  children: React.ReactNode;
}

const PAGE_NAV_ITEMS: { id: ReportPageId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: '01. Sales Overview', shortLabel: 'Sales Overview', icon: BarChart3 },
  { id: 'products', label: '02. Product Performance', shortLabel: 'Product Performance', icon: Package },
  { id: 'profitability', label: '03. Profit & Revenue', shortLabel: 'Profit & Revenue', icon: TrendingUp },
];

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activePage,
  onSelectPage,
  filters,
  onUpdateFilters,
  onResetFilters,
  totalRecordCount,
  filteredRecordCount,
  onExportCsv,
  onExportExcel,
  onExportScripts,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filtersActive = hasActiveFilters(filters);

  const toggleYear = (year: number) => {
    onUpdateFilters((prev) => ({
      ...prev,
      selectedYearMonth: null,
      years: prev.years.includes(year)
        ? prev.years.filter((y) => y !== year)
        : [...prev.years, year],
    }));
  };

  const toggleCategory = (cat: CategoryName) => {
    onUpdateFilters((prev) => {
      const next = prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat];
      return {
        ...prev,
        categories: next,
        subCategory: next.length === 1 ? prev.subCategory : null,
      };
    });
  };

  const toggleRegion = (reg: RegionName) => {
    onUpdateFilters((prev) => {
      const next = prev.regions.includes(reg)
        ? prev.regions.filter((r) => r !== reg)
        : [...prev.regions, reg];
      return {
        ...prev,
        regions: next,
        state: next.length === 1 ? prev.state : null,
      };
    });
  };

  const toggleSegment = (seg: SegmentName) => {
    onUpdateFilters((prev) => ({
      ...prev,
      segments: prev.segments.includes(seg)
        ? prev.segments.filter((s) => s !== seg)
        : [...prev.segments, seg],
    }));
  };

  const currentPageTitle =
    activePage === 'overview'
      ? 'Sales Overview'
      : activePage === 'products'
        ? 'Product Performance'
        : activePage === 'profitability'
          ? 'Profit & Revenue Analysis'
          : 'Data Preparation, Model & DAX';

  // Active filter summary items for removable quick bar
  const activeFilterChips: { key: string; label: string; onClear: () => void }[] = [];
  if (filters.years.length > 0) {
    activeFilterChips.push({
      key: 'years',
      label: `Year: ${filters.years.slice().sort().join(', ')}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, years: [] })),
    });
  }
  if (filters.startDate || filters.endDate) {
    activeFilterChips.push({
      key: 'dates',
      label: `Dates: ${filters.startDate || 'Start'} to ${filters.endDate || 'End'}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, startDate: '', endDate: '' })),
    });
  }
  if (filters.selectedYearMonth) {
    activeFilterChips.push({
      key: 'ym',
      label: `Month: ${formatYearMonthLabel(filters.selectedYearMonth)}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, selectedYearMonth: null })),
    });
  }
  if (filters.categories.length > 0) {
    activeFilterChips.push({
      key: 'cats',
      label: `Category: ${filters.categories.join(', ')}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, categories: [], subCategory: null })),
    });
  }
  if (filters.subCategory) {
    activeFilterChips.push({
      key: 'subcat',
      label: `Sub-Category: ${filters.subCategory}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, subCategory: null })),
    });
  }
  if (filters.regions.length > 0) {
    activeFilterChips.push({
      key: 'regions',
      label: `Region: ${filters.regions.join(', ')}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, regions: [], state: null })),
    });
  }
  if (filters.state) {
    activeFilterChips.push({
      key: 'state',
      label: `State: ${filters.state}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, state: null })),
    });
  }
  if (filters.segments.length > 0) {
    activeFilterChips.push({
      key: 'segments',
      label: `Segment: ${filters.segments.join(', ')}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, segments: [] })),
    });
  }
  if (filters.selectedProduct) {
    activeFilterChips.push({
      key: 'product',
      label: `Product: ${filters.selectedProduct}`,
      onClear: () => onUpdateFilters((p) => ({ ...p, selectedProduct: null })),
    });
  }
  if (filters.productSearch.trim()) {
    activeFilterChips.push({
      key: 'search',
      label: `Search: "${filters.productSearch.trim()}"`,
      onClear: () => onUpdateFilters((p) => ({ ...p, productSearch: '' })),
    });
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand header */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Apex BI
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable sidebar body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Report Pages */}
        <nav aria-label="Report pages">
          <div className="px-2 mb-2 text-xs font-medium text-slate-400">
            Report Pages
          </div>
          <ul className="space-y-1">
            {PAGE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0B57D0]/10 text-[#0B57D0]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Workspace Model & Data */}
        <div className="pt-4 border-t border-slate-100">
          <div className="px-2 mb-2 text-xs font-medium text-slate-400">
            Model & Data
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectPage('model');
              setMobileMenuOpen(false);
            }}
            aria-current={activePage === 'model' ? 'page' : undefined}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap ${
              activePage === 'model'
                ? 'bg-[#0B57D0]/10 text-[#0B57D0]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span className="truncate">Data, DAX & Power Query</span>
          </button>
        </div>

        {/* Global Slicers (synced across all report pages) */}
        <div className="pt-4 border-t border-slate-200/80 space-y-5" aria-label="Global report slicers">
          <div className="flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Filter className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              Report Slicers
            </span>
            {filtersActive && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-[#0B57D0] hover:underline whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>

          {/* Year Slicer */}
          <div>
            <div className="px-1 mb-1.5 text-xs font-medium text-slate-500">Fiscal Year</div>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => onUpdateFilters((p) => ({ ...p, years: [], selectedYearMonth: null }))}
                className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  filters.years.length === 0
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              {ALL_YEARS.map((y) => {
                const active = filters.years.includes(y);
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleYear(y)}
                    aria-pressed={active}
                    className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0B57D0] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Range Slicer */}
          <div className="space-y-2">
            <div className="px-1 text-xs font-medium text-slate-500">Date Range</div>
            <div className="grid grid-cols-1 gap-2">
              <label className="block">
                <span className="sr-only">Start date</span>
                <input
                  type="date"
                  aria-label="Start date"
                  value={filters.startDate}
                  min="2024-01-01"
                  max="2026-12-31"
                  onChange={(e) =>
                    onUpdateFilters((p) => ({
                      ...p,
                      startDate: e.target.value,
                      selectedYearMonth: null,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/25 focus:border-[#0B57D0]"
                />
              </label>
              <label className="block">
                <span className="sr-only">End date</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={filters.endDate}
                  min="2024-01-01"
                  max="2026-12-31"
                  onChange={(e) =>
                    onUpdateFilters((p) => ({
                      ...p,
                      endDate: e.target.value,
                      selectedYearMonth: null,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B57D0]/25 focus:border-[#0B57D0]"
                />
              </label>
            </div>
          </div>

          {/* Category Slicer */}
          <div>
            <div className="px-1 mb-1.5 text-xs font-medium text-slate-500">Category</div>
            <div className="space-y-1">
              {ALL_CATEGORIES.map((cat) => {
                const checked = filters.categories.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                      checked ? 'bg-[#0B57D0]/8 text-slate-900 font-medium' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat)}
                      className="rounded border-slate-300 text-[#0B57D0] focus:ring-[#0B57D0]"
                    />
                    <span className="truncate">{cat}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Region Slicer */}
          <div>
            <div className="px-1 mb-1.5 text-xs font-medium text-slate-500">Region</div>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_REGIONS.map((reg) => {
                const active = filters.regions.includes(reg);
                return (
                  <button
                    key={reg}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRegion(reg)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0B57D0] border-[#0B57D0] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {reg}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Segment Slicer */}
          <div>
            <div className="px-1 mb-1.5 text-xs font-medium text-slate-500">Customer Segment</div>
            <div className="space-y-1">
              {ALL_SEGMENTS.map((seg) => {
                const checked = filters.segments.includes(seg);
                return (
                  <label
                    key={seg}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                      checked ? 'bg-[#0B57D0]/8 text-slate-900 font-medium' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSegment(seg)}
                      className="rounded border-slate-300 text-[#0B57D0] focus:ring-[#0B57D0]"
                    />
                    <span className="truncate">{seg}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quiet dataset metadata footer */}
      <div className="px-5 py-3 border-t border-slate-200 text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
        {formatInteger(filteredRecordCount)} / {formatInteger(totalRecordCount)} rows active
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full bg-white shadow-xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 1-row SaaS Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 sticky top-0 z-30 px-4 lg:px-7 flex items-center justify-between gap-4">
          {/* Left Zone: Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation and slicers"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">Sales Analysis</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentPageTitle}
              </h1>
            </div>
          </div>

          {/* Right Zone: Reset + Export Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {filtersActive && (
              <button
                type="button"
                onClick={onResetFilters}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset filters
              </button>
            )}

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((o) => !o)}
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-medium text-white bg-[#0B57D0] hover:bg-[#0846AD] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="sm:hidden">Export</span>
                <span className="hidden sm:inline">Export Dataset</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-40"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportCsv();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                  >
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <div className="font-medium text-slate-900">Download CSV Dataset</div>
                      <div className="text-[11px] text-slate-500">
                        {formatInteger(totalRecordCount)} rows · 16 columns
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportExcel();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-medium text-slate-900">Download Excel (.xlsx)</div>
                      <div className="text-[11px] text-slate-500">
                        FactSales + DimDate + DAX Measures
                      </div>
                    </div>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportScripts();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                  >
                    <Database className="w-4 h-4 text-[#0B57D0] shrink-0" />
                    <div>
                      <div className="font-medium text-slate-900">Power BI M & DAX Script</div>
                      <div className="text-[11px] text-slate-500">
                        Power Query M + DimDate + 12 DAX formulas
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Cross-Filter Context Strip (only when filters are applied) */}
        {activeFilterChips.length > 0 && (
          <div className="bg-white border-b border-slate-200/80 px-4 lg:px-7 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-slate-400 font-medium">Active context:</span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-[#0B57D0] transition-colors"
                  title={`Remove ${chip.label}`}
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3 text-slate-400 hover:text-[#0B57D0]" aria-hidden="true" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onResetFilters}
              className="sm:hidden text-xs font-medium text-[#0B57D0] hover:underline whitespace-nowrap shrink-0"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Main Scrollable Report Canvas */}
        <main className="flex-1 p-4 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        {/* Bottom Power BI-style Page Tab Switcher for rapid report page switching */}
        <footer className="bg-white border-t border-slate-200 px-4 lg:px-7 py-2 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-1" role="tablist" aria-label="Report page tabs">
            {PAGE_NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectPage(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={activePage === 'model'}
              onClick={() => onSelectPage('model')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'model'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Data & DAX Model
            </button>
          </div>
          <div className="hidden md:block text-[11px] text-slate-400 whitespace-nowrap shrink-0">
            Click any chart bar or month to cross-filter visuals across all pages
          </div>
        </footer>
      </div>
    </div>
  );
};
