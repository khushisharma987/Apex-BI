import { useCallback, useMemo, useState } from 'react';
import { generateSalesDataset } from './analytics/datasetGenerator';
import {
  computeDaxMeasures,
  DEFAULT_FILTERS,
  filterSalesRecords,
} from './analytics/daxEngine';
import {
  downloadDatasetCsv,
  downloadDatasetExcel,
  downloadPowerBiScriptsBundle,
} from './analytics/powerBiArtifacts';
import { FilterState, ReportPageId } from './analytics/types';
import { DashboardShell } from './components/DashboardShell';
import { EmptyFilterState } from './components/EmptyFilterState';
import { SalesOverviewPage } from './components/pages/SalesOverviewPage';
import { ProductPerformancePage } from './components/pages/ProductPerformancePage';
import { ProfitAnalysisPage } from './components/pages/ProfitAnalysisPage';
import { DataModelPage } from './components/pages/DataModelPage';

export default function App() {
  const [activePage, setActivePage] = useState<ReportPageId>('overview');
  const [datasetSize, setDatasetSize] = useState<number>(25000);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Generate deterministic synthetic dataset (25,000 rows by default; 20K–50K selectable)
  const dataset = useMemo(() => generateSalesDataset(datasetSize), [datasetSize]);

  // Records filtered by all slicers EXCEPT single-month cross-filter (for DAX PREVIOUSMONTH & YTD)
  const recordsWithoutMonthCrossFilter = useMemo(() => {
    if (!filters.selectedYearMonth) {
      return filterSalesRecords(dataset.records, filters);
    }
    return filterSalesRecords(dataset.records, { ...filters, selectedYearMonth: null });
  }, [dataset.records, filters]);

  const filteredRecords = useMemo(() => {
    if (!filters.selectedYearMonth) {
      return recordsWithoutMonthCrossFilter;
    }
    return recordsWithoutMonthCrossFilter.filter(
      (r) => r.yearMonth === filters.selectedYearMonth
    );
  }, [recordsWithoutMonthCrossFilter, filters.selectedYearMonth]);

  const measures = useMemo(
    () => computeDaxMeasures(filteredRecords, recordsWithoutMonthCrossFilter),
    [filteredRecords, recordsWithoutMonthCrossFilter]
  );

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleExportCsv = useCallback(() => {
    downloadDatasetCsv(dataset.records);
  }, [dataset.records]);

  const handleExportExcel = useCallback(() => {
    downloadDatasetExcel(dataset.records, dataset.dateTable, measures);
  }, [dataset.records, dataset.dateTable, measures]);

  const handleExportScripts = useCallback(() => {
    downloadPowerBiScriptsBundle();
  }, []);

  const isEmpty = filteredRecords.length === 0;

  return (
    <DashboardShell
      activePage={activePage}
      onSelectPage={setActivePage}
      filters={filters}
      onUpdateFilters={setFilters}
      onResetFilters={handleResetFilters}
      totalRecordCount={dataset.records.length}
      filteredRecordCount={filteredRecords.length}
      onExportCsv={handleExportCsv}
      onExportExcel={handleExportExcel}
      onExportScripts={handleExportScripts}
    >
      {activePage === 'model' ? (
        <DataModelPage
          filteredRecords={filteredRecords}
          qualityReport={dataset.qualityReport}
          measures={measures}
          datasetSize={datasetSize}
          onChangeDatasetSize={setDatasetSize}
          onExportCsv={handleExportCsv}
          onExportExcel={handleExportExcel}
          onExportScripts={handleExportScripts}
        />
      ) : isEmpty ? (
        <EmptyFilterState onReset={handleResetFilters} />
      ) : activePage === 'overview' ? (
        <SalesOverviewPage
          records={filteredRecords}
          measures={measures}
          filters={filters}
          onUpdateFilters={setFilters}
        />
      ) : activePage === 'products' ? (
        <ProductPerformancePage
          records={filteredRecords}
          allRecords={dataset.records}
          measures={measures}
          filters={filters}
          onUpdateFilters={setFilters}
        />
      ) : (
        <ProfitAnalysisPage
          records={filteredRecords}
          measures={measures}
          filters={filters}
          onUpdateFilters={setFilters}
        />
      )}
    </DashboardShell>
  );
}
