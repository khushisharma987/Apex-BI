import * as XLSX from 'xlsx';
import { DaxMeasures, DateDimensionRow, SalesRecord } from './types';
import { formatCurrency, formatInteger, formatPercent, formatSignedPercent } from './formatters';

export interface DaxMeasureDefinition {
  id: string;
  name: string;
  group: 'Core KPI' | 'Unit Economics' | 'Time Intelligence';
  formula: string;
  formatString: string;
  description: string;
  getValueLabel: (m: DaxMeasures) => string;
}

export const DAX_MEASURE_DEFINITIONS: DaxMeasureDefinition[] = [
  {
    id: 'total_sales',
    name: 'Total Sales',
    group: 'Core KPI',
    formula: `Total Sales = SUM ( FactSales[Sales] )`,
    formatString: '₹#,##0.00',
    description: 'Aggregate net revenue across all active filter contexts.',
    getValueLabel: (m) => formatCurrency(m.totalSales, 2),
  },
  {
    id: 'total_profit',
    name: 'Total Profit',
    group: 'Core KPI',
    formula: `Total Profit = SUM ( FactSales[Profit] )`,
    formatString: '₹#,##0.00',
    description: 'Net profit after cost of goods sold, discount erosion, and fulfillment.',
    getValueLabel: (m) => formatCurrency(m.totalProfit, 2),
  },
  {
    id: 'total_quantity',
    name: 'Total Quantity Sold',
    group: 'Core KPI',
    formula: `Total Quantity Sold = SUM ( FactSales[Quantity] )`,
    formatString: '#,##0',
    description: 'Total units shipped across all qualifying line items.',
    getValueLabel: (m) => formatInteger(m.totalQuantitySold),
  },
  {
    id: 'total_orders',
    name: 'Total Orders',
    group: 'Core KPI',
    formula: `Total Orders = DISTINCTCOUNT ( FactSales[Order ID] )`,
    formatString: '#,##0',
    description: 'Unique customer orders (multi-line orders counted once).',
    getValueLabel: (m) => formatInteger(m.totalOrders),
  },
  {
    id: 'aov',
    name: 'Average Order Value',
    group: 'Unit Economics',
    formula: `Average Order Value = DIVIDE ( [Total Sales], [Total Orders], 0 )`,
    formatString: '₹#,##0.00',
    description: 'Mean net revenue generated per distinct customer order.',
    getValueLabel: (m) => formatCurrency(m.averageOrderValue, 2),
  },
  {
    id: 'asp',
    name: 'Average Selling Price',
    group: 'Unit Economics',
    formula: `Average Selling Price = DIVIDE ( [Total Sales], [Total Quantity Sold], 0 )`,
    formatString: '₹#,##0.00',
    description: 'Blended net realized price per unit sold after discounts.',
    getValueLabel: (m) => formatCurrency(m.averageSellingPrice, 2),
  },
  {
    id: 'profit_margin',
    name: 'Profit Margin %',
    group: 'Unit Economics',
    formula: `Profit Margin % = DIVIDE ( [Total Profit], [Total Sales], 0 )`,
    formatString: '0.0%',
    description: 'Share of net revenue retained as operating profit.',
    getValueLabel: (m) => formatPercent(m.profitMarginPct, 1),
  },
  {
    id: 'monthly_sales',
    name: 'Monthly Sales',
    group: 'Time Intelligence',
    formula: `Monthly Sales =
VAR _LatestMonth = MAX ( DimDate[YearMonth] )
RETURN
    CALCULATE ( [Total Sales], DimDate[YearMonth] = _LatestMonth )`,
    formatString: '₹#,##0.00',
    description: 'Net sales in the latest month of the current date context.',
    getValueLabel: (m) => `${formatCurrency(m.monthlySales, 0)} (${m.latestMonthLabel})`,
  },
  {
    id: 'monthly_profit',
    name: 'Monthly Profit',
    group: 'Time Intelligence',
    formula: `Monthly Profit =
VAR _LatestMonth = MAX ( DimDate[YearMonth] )
RETURN
    CALCULATE ( [Total Profit], DimDate[YearMonth] = _LatestMonth )`,
    formatString: '₹#,##0.00',
    description: 'Net profit realized in the latest active calendar month.',
    getValueLabel: (m) => `${formatCurrency(m.monthlyProfit, 0)} (${m.latestMonthLabel})`,
  },
  {
    id: 'ytd_sales',
    name: 'Year-to-Date Sales',
    group: 'Time Intelligence',
    formula: `Year-to-Date Sales = TOTALYTD ( [Total Sales], DimDate[Date] )`,
    formatString: '₹#,##0.00',
    description: 'Cumulative revenue from Jan 1 through the latest selected date.',
    getValueLabel: (m) => `${formatCurrency(m.ytdSales, 0)} (FY ${m.ytdYear})`,
  },
  {
    id: 'prev_month_sales',
    name: 'Previous Month Sales',
    group: 'Time Intelligence',
    formula: `Previous Month Sales =
CALCULATE (
    [Total Sales],
    PREVIOUSMONTH ( DimDate[Date] )
)`,
    formatString: '₹#,##0.00',
    description: 'Prior calendar month revenue used as the baseline for MoM growth.',
    getValueLabel: (m) => `${formatCurrency(m.previousMonthSales, 0)} (${m.previousMonthLabel})`,
  },
  {
    id: 'sales_growth',
    name: 'Sales Growth %',
    group: 'Time Intelligence',
    formula: `Sales Growth % =
DIVIDE (
    [Monthly Sales] - [Previous Month Sales],
    [Previous Month Sales],
    BLANK ()
)`,
    formatString: '+0.0%;-0.0%;0.0%',
    description: 'Month-over-month percentage change in revenue.',
    getValueLabel: (m) => formatSignedPercent(m.salesGrowthPct, 1),
  },
];

export const POWER_QUERY_M_SCRIPT = `let
    Source = Csv.Document(
        File.Contents("india_sales_dataset_25000.csv"),
        [Delimiter=",", Columns=16, Encoding=65001, QuoteStyle=QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedColumns = Table.TransformColumnTypes(PromotedHeaders, {
        {"Order ID", type text},
        {"Date", type date},
        {"Customer ID", type text},
        {"Customer Name", type text},
        {"Segment", type text},
        {"Region", type text},
        {"State", type text},
        {"City", type text},
        {"Category", type text},
        {"Sub-Category", type text},
        {"Product", type text},
        {"Quantity", Int64.Type},
        {"Sales", Currency.Type},
        {"Discount", Percentage.Type},
        {"Profit", Currency.Type},
        {"Payment Mode", type text}
    }),
    CleanedStrings = Table.TransformColumns(TypedColumns, {
        {"Order ID", Text.Trim, type text},
        {"Product", Text.Trim, type text},
        {"Category", Text.Trim, type text},
        {"Region", Text.Trim, type text}
    }),
    FilteredValidRows = Table.SelectRows(
        CleanedStrings,
        each [Order ID] <> null and [Date] <> null and [Quantity] > 0 and [Sales] > 0
    ),
    DeduplicatedOrders = Table.Distinct(FilteredValidRows, {"Order ID", "Product"})
in
    DeduplicatedOrders`;

export const DIM_DATE_DAX_SCRIPT = `DimDate =
VAR MinDate = MIN ( FactSales[Date] )
VAR MaxDate = MAX ( FactSales[Date] )
RETURN
ADDCOLUMNS (
    CALENDAR ( DATE ( YEAR ( MinDate ), 1, 1 ), DATE ( YEAR ( MaxDate ), 12, 31 ) ),
    "Year", YEAR ( [Date] ),
    "Quarter", "Q" & FORMAT ( [Date], "Q" ),
    "QuarterYear", "Q" & FORMAT ( [Date], "Q" ) & " " & YEAR ( [Date] ),
    "MonthNumber", MONTH ( [Date] ),
    "MonthName", FORMAT ( [Date], "MMMM" ),
    "YearMonth", FORMAT ( [Date], "YYYY-MM" ),
    "DayOfWeek", FORMAT ( [Date], "dddd" ),
    "IsWeekend", WEEKDAY ( [Date], 2 ) > 5
)`;

const CSV_HEADERS = [
  'Order ID',
  'Date',
  'Customer ID',
  'Customer Name',
  'Segment',
  'Region',
  'State',
  'City',
  'Category',
  'Sub-Category',
  'Product',
  'Quantity',
  'Sales',
  'Discount',
  'Profit',
  'Payment Mode',
];

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeSalesToCsv(records: SalesRecord[]): string {
  const lines = new Array<string>(records.length + 1);
  lines[0] = CSV_HEADERS.join(',');
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    lines[i + 1] = [
      escapeCsvCell(r.orderId),
      r.date,
      r.customerId,
      escapeCsvCell(r.customerName),
      escapeCsvCell(r.segment),
      escapeCsvCell(r.region),
      escapeCsvCell(r.state),
      escapeCsvCell(r.city),
      escapeCsvCell(r.category),
      escapeCsvCell(r.subCategory),
      escapeCsvCell(r.product),
      r.quantity,
      r.sales.toFixed(2),
      r.discount.toFixed(2),
      r.profit.toFixed(2),
      escapeCsvCell(r.paymentMode),
    ].join(',');
  }
  return lines.join('\n');
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDatasetCsv(records: SalesRecord[]): void {
  const csv = serializeSalesToCsv(records);
  triggerTextDownload(`india_sales_dataset_${records.length}.csv`, csv, 'text/csv;charset=utf-8;');
}

export function downloadDatasetExcel(
  records: SalesRecord[],
  dateTable: DateDimensionRow[],
  measures: DaxMeasures
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: FactSales (full dataset)
  const factRows = records.map((r) => ({
    'Order ID': r.orderId,
    Date: r.date,
    'Customer ID': r.customerId,
    'Customer Name': r.customerName,
    Segment: r.segment,
    Region: r.region,
    State: r.state,
    City: r.city,
    Category: r.category,
    'Sub-Category': r.subCategory,
    Product: r.product,
    Quantity: r.quantity,
    Sales: r.sales,
    Discount: r.discount,
    Profit: r.profit,
    'Payment Mode': r.paymentMode,
  }));
  const wsFact = XLSX.utils.json_to_sheet(factRows);
  XLSX.utils.book_append_sheet(wb, wsFact, 'FactSales');

  // Sheet 2: DimDate
  const wsDate = XLSX.utils.json_to_sheet(
    dateTable.map((d) => ({
      Date: d.date,
      Year: d.year,
      Quarter: d.quarterLabel,
      Month: d.month,
      MonthName: d.monthName,
      YearMonth: d.yearMonth,
      DayOfWeek: d.dayOfWeek,
      IsWeekend: d.isWeekend,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsDate, 'DimDate');

  // Sheet 3: DAX_Measures_Reference
  const wsDax = XLSX.utils.json_to_sheet(
    DAX_MEASURE_DEFINITIONS.map((def) => ({
      Measure: def.name,
      Group: def.group,
      'Current Value': def.getValueLabel(measures),
      'DAX Formula': def.formula,
      Format: def.formatString,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsDax, 'DAX_Measures');

  XLSX.writeFile(wb, `india_sales_analysis_powerbi_${records.length}.xlsx`);
}

export function downloadPowerBiScriptsBundle(): void {
  const bundle = [
    '====================================================================',
    'MICROSOFT POWER BI — POWER QUERY M & DAX MODEL SCRIPT BUNDLE',
    '====================================================================',
    '',
    '--- 1. POWER QUERY M SCRIPT (FactSales) ---',
    POWER_QUERY_M_SCRIPT,
    '',
    '--- 2. CALCULATED DATE TABLE (DimDate) ---',
    DIM_DATE_DAX_SCRIPT,
    '',
    '--- 3. RELATIONSHIPS ---',
    'FactSales[Date] (*) --> (1) DimDate[Date] (Single-direction active)',
    '',
    '--- 4. DAX MEASURES ---',
    ...DAX_MEASURE_DEFINITIONS.map((d) => `\n// ${d.name} (${d.formatString})\n${d.formula}`),
    '',
  ].join('\n');

  triggerTextDownload('powerbi_model_dax_and_m_scripts.txt', bundle, 'text/plain;charset=utf-8;');
}
