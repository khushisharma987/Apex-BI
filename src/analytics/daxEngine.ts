import {
  CategoryName,
  DaxMeasures,
  DimensionBreakdown,
  DiscountBucketMetrics,
  FilterState,
  ProductMetrics,
  RegionName,
  SalesRecord,
  SegmentMetrics,
  SegmentName,
  TimeGranularity,
  TimeSeriesPoint,
} from './types';

export const DEFAULT_FILTERS: FilterState = {
  years: [],
  startDate: '',
  endDate: '',
  categories: [],
  subCategory: null,
  regions: [],
  state: null,
  segments: [],
  paymentModes: [],
  productSearch: '',
  selectedProduct: null,
  selectedYearMonth: null,
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatYearMonthLabel(ym: string): string {
  if (!ym || ym.length < 7) return ym;
  const year = ym.slice(0, 4);
  const monthIdx = Number(ym.slice(5, 7)) - 1;
  const mName = SHORT_MONTHS[monthIdx] ?? ym.slice(5, 7);
  return `${mName} ${year}`;
}

export function getPreviousYearMonth(ym: string): string {
  const year = Number(ym.slice(0, 4));
  const month = Number(ym.slice(5, 7));
  if (month === 1) {
    return `${year - 1}-12`;
  }
  const prevMonth = month - 1;
  return `${year}-${prevMonth < 10 ? `0${prevMonth}` : prevMonth}`;
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.years.length > 0 ||
    filters.startDate !== '' ||
    filters.endDate !== '' ||
    filters.categories.length > 0 ||
    filters.subCategory !== null ||
    filters.regions.length > 0 ||
    filters.state !== null ||
    filters.segments.length > 0 ||
    filters.paymentModes.length > 0 ||
    filters.productSearch.trim() !== '' ||
    filters.selectedProduct !== null ||
    filters.selectedYearMonth !== null
  );
}

/**
 * Applies all global slicers and active cross-filters in a single fast pass.
 */
export function filterSalesRecords(records: SalesRecord[], filters: FilterState): SalesRecord[] {
  const hasYears = filters.years.length > 0;
  const hasCats = filters.categories.length > 0;
  const hasRegions = filters.regions.length > 0;
  const hasSegments = filters.segments.length > 0;
  const hasPayments = filters.paymentModes.length > 0;
  const search = filters.productSearch.trim().toLowerCase();

  if (!hasActiveFilters(filters)) {
    return records;
  }

  const out: SalesRecord[] = [];
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (hasYears && !filters.years.includes(r.year)) continue;
    if (filters.startDate && r.date < filters.startDate) continue;
    if (filters.endDate && r.date > filters.endDate) continue;
    if (hasCats && !filters.categories.includes(r.category)) continue;
    if (filters.subCategory && r.subCategory !== filters.subCategory) continue;
    if (hasRegions && !filters.regions.includes(r.region)) continue;
    if (filters.state && r.state !== filters.state) continue;
    if (hasSegments && !filters.segments.includes(r.segment)) continue;
    if (hasPayments && !filters.paymentModes.includes(r.paymentMode)) continue;
    if (filters.selectedProduct && r.product !== filters.selectedProduct) continue;
    if (filters.selectedYearMonth && r.yearMonth !== filters.selectedYearMonth) continue;
    if (
      search &&
      !r.product.toLowerCase().includes(search) &&
      !r.subCategory.toLowerCase().includes(search) &&
      !r.category.toLowerCase().includes(search)
    ) {
      continue;
    }
    out.push(r);
  }
  return out;
}

/**
 * Evaluates all 12 required DAX measures against the filtered dataset.
 * Uses `contextForPriorMonth` (records filtered by non-month slicers) when a single month is cross-filtered
 * so Previous Month Sales & Sales Growth % still evaluate accurately like DAX PREVIOUSMONTH().
 */
export function computeDaxMeasures(
  filteredRecords: SalesRecord[],
  allRecordsWithoutMonthCrossFilter?: SalesRecord[]
): DaxMeasures {
  if (filteredRecords.length === 0) {
    return {
      totalSales: 0,
      totalProfit: 0,
      totalQuantitySold: 0,
      totalOrders: 0,
      averageOrderValue: 0,
      averageSellingPrice: 0,
      profitMarginPct: 0,
      monthlySales: 0,
      monthlyProfit: 0,
      ytdSales: 0,
      previousMonthSales: 0,
      salesGrowthPct: null,
      latestMonthLabel: '—',
      previousMonthLabel: '—',
      ytdYear: 2026,
      averageDiscountPct: 0,
      recordCount: 0,
    };
  }

  let totalSales = 0;
  let totalProfit = 0;
  let totalQuantitySold = 0;
  let discountSum = 0;
  const orderSet = new Set<string>();
  let latestYM = '';
  let latestYear = 0;

  const monthlySalesMap = new Map<string, number>();
  const monthlyProfitMap = new Map<string, number>();

  for (let i = 0; i < filteredRecords.length; i++) {
    const r = filteredRecords[i];
    totalSales += r.sales;
    totalProfit += r.profit;
    totalQuantitySold += r.quantity;
    discountSum += r.discount;
    orderSet.add(r.orderId);

    if (r.yearMonth > latestYM) {
      latestYM = r.yearMonth;
    }
    if (r.year > latestYear) {
      latestYear = r.year;
    }

    monthlySalesMap.set(r.yearMonth, (monthlySalesMap.get(r.yearMonth) ?? 0) + r.sales);
    monthlyProfitMap.set(r.yearMonth, (monthlyProfitMap.get(r.yearMonth) ?? 0) + r.profit);
  }

  const totalOrders = orderSet.size;
  const averageOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
  const averageSellingPrice = totalQuantitySold > 0 ? totalSales / totalQuantitySold : 0;
  const profitMarginPct = totalSales > 0 ? totalProfit / totalSales : 0;
  const averageDiscountPct = discountSum / filteredRecords.length;

  const monthlySales = monthlySalesMap.get(latestYM) ?? 0;
  const monthlyProfit = monthlyProfitMap.get(latestYM) ?? 0;

  const prevYM = getPreviousYearMonth(latestYM);
  let previousMonthSales = monthlySalesMap.get(prevYM) ?? 0;

  // If a single month was cross-filtered, look up previous month & YTD in the un-cross-filtered set
  const timeIntelligenceSource = allRecordsWithoutMonthCrossFilter ?? filteredRecords;
  if (previousMonthSales === 0 && timeIntelligenceSource !== filteredRecords) {
    for (let i = 0; i < timeIntelligenceSource.length; i++) {
      const r = timeIntelligenceSource[i];
      if (r.yearMonth === prevYM) {
        previousMonthSales += r.sales;
      }
    }
  }

  // Year-to-Date Sales: sum of Sales in latestYear up through latestYM
  let ytdSales = 0;
  for (let i = 0; i < timeIntelligenceSource.length; i++) {
    const r = timeIntelligenceSource[i];
    if (r.year === latestYear && r.yearMonth <= latestYM) {
      ytdSales += r.sales;
    }
  }

  const salesGrowthPct =
    previousMonthSales > 0 ? (monthlySales - previousMonthSales) / previousMonthSales : null;

  return {
    totalSales,
    totalProfit,
    totalQuantitySold,
    totalOrders,
    averageOrderValue,
    averageSellingPrice,
    profitMarginPct,
    monthlySales,
    monthlyProfit,
    ytdSales,
    previousMonthSales,
    salesGrowthPct,
    latestMonthLabel: formatYearMonthLabel(latestYM),
    previousMonthLabel: formatYearMonthLabel(prevYM),
    ytdYear: latestYear,
    averageDiscountPct,
    recordCount: filteredRecords.length,
  };
}

/**
 * Aggregates records over Month, Quarter, or Year for Trend & Sales vs Profit charts.
 */
export function computeTimeSeries(
  records: SalesRecord[],
  granularity: TimeGranularity
): TimeSeriesPoint[] {
  const buckets = new Map<
    string,
    { label: string; sales: number; profit: number; quantity: number; orders: Set<string> }
  >();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    let key: string;
    let label: string;

    if (granularity === 'year') {
      key = `${r.year}`;
      label = `${r.year}`;
    } else if (granularity === 'quarter') {
      key = `${r.year}-Q${r.quarter}`;
      label = `Q${r.quarter} ${r.year}`;
    } else {
      key = r.yearMonth;
      label = formatYearMonthLabel(r.yearMonth);
    }

    let entry = buckets.get(key);
    if (!entry) {
      entry = { label, sales: 0, profit: 0, quantity: 0, orders: new Set<string>() };
      buckets.set(key, entry);
    }
    entry.sales += r.sales;
    entry.profit += r.profit;
    entry.quantity += r.quantity;
    entry.orders.add(r.orderId);
  }

  const sortedKeys = Array.from(buckets.keys()).sort();
  const points: TimeSeriesPoint[] = [];

  for (let i = 0; i < sortedKeys.length; i++) {
    const key = sortedKeys[i];
    const b = buckets.get(key)!;
    const prevSales = i > 0 ? points[i - 1].sales : 0;
    points.push({
      key,
      label: b.label,
      sales: Math.round(b.sales * 100) / 100,
      profit: Math.round(b.profit * 100) / 100,
      quantity: b.quantity,
      orders: b.orders.size,
      profitMarginPct: b.sales > 0 ? b.profit / b.sales : 0,
      salesGrowthPct: prevSales > 0 ? (b.sales - prevSales) / prevSales : null,
    });
  }

  return points;
}

/**
 * Generic breakdown by Category, Sub-Category, Region, State, or Payment Mode.
 */
export function computeDimensionBreakdown(
  records: SalesRecord[],
  dimension: 'category' | 'subCategory' | 'region' | 'state' | 'paymentMode'
): DimensionBreakdown[] {
  const map = new Map<
    string,
    { parent?: string; sales: number; profit: number; quantity: number; orders: Set<string>; discountSum: number; count: number }
  >();
  let grandTotalSales = 0;

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    grandTotalSales += r.sales;
    const key = r[dimension];
    const parent =
      dimension === 'subCategory'
        ? r.category
        : dimension === 'state'
          ? r.region
          : undefined;

    let entry = map.get(key);
    if (!entry) {
      entry = { parent, sales: 0, profit: 0, quantity: 0, orders: new Set<string>(), discountSum: 0, count: 0 };
      map.set(key, entry);
    }
    entry.sales += r.sales;
    entry.profit += r.profit;
    entry.quantity += r.quantity;
    entry.orders.add(r.orderId);
    entry.discountSum += r.discount;
    entry.count++;
  }

  return Array.from(map.entries())
    .map(([name, d]) => ({
      name,
      parent: d.parent,
      sales: Math.round(d.sales * 100) / 100,
      profit: Math.round(d.profit * 100) / 100,
      quantity: d.quantity,
      orders: d.orders.size,
      profitMarginPct: d.sales > 0 ? d.profit / d.sales : 0,
      avgDiscountPct: d.count > 0 ? d.discountSum / d.count : 0,
      shareOfSalesPct: grandTotalSales > 0 ? d.sales / grandTotalSales : 0,
    }))
    .sort((a, b) => b.sales - a.sales);
}

/**
 * Aggregates full Product-level performance metrics + profitability quadrant classification.
 */
export function computeProductPerformance(records: SalesRecord[]): ProductMetrics[] {
  const map = new Map<
    string,
    {
      category: CategoryName;
      subCategory: string;
      sales: number;
      profit: number;
      quantity: number;
      orders: Set<string>;
      discountSum: number;
      count: number;
    }
  >();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    let entry = map.get(r.product);
    if (!entry) {
      entry = {
        category: r.category,
        subCategory: r.subCategory,
        sales: 0,
        profit: 0,
        quantity: 0,
        orders: new Set<string>(),
        discountSum: 0,
        count: 0,
      };
      map.set(r.product, entry);
    }
    entry.sales += r.sales;
    entry.profit += r.profit;
    entry.quantity += r.quantity;
    entry.orders.add(r.orderId);
    entry.discountSum += r.discount;
    entry.count++;
  }

  const rawList = Array.from(map.entries()).map(([product, d]) => ({
    product,
    category: d.category,
    subCategory: d.subCategory,
    sales: Math.round(d.sales * 100) / 100,
    profit: Math.round(d.profit * 100) / 100,
    quantity: d.quantity,
    orders: d.orders.size,
    avgSellingPrice: d.quantity > 0 ? d.sales / d.quantity : 0,
    profitMarginPct: d.sales > 0 ? d.profit / d.sales : 0,
    avgDiscountPct: d.count > 0 ? d.discountSum / d.count : 0,
  }));

  if (rawList.length === 0) return [];

  // Median sales threshold for quadrant classification
  const sortedSales = rawList.map((p) => p.sales).sort((a, b) => a - b);
  const medianSales = sortedSales[Math.floor(sortedSales.length / 2)] ?? 0;

  return rawList
    .map((p) => {
      let quadrant: ProductMetrics['quadrant'];
      if (p.profitMarginPct < 0.05) {
        quadrant = 'Profit Drain';
      } else if (p.sales >= medianSales && p.profitMarginPct >= 0.18) {
        quadrant = 'Star Performer';
      } else if (p.sales >= medianSales) {
        quadrant = 'Volume Driver';
      } else {
        quadrant = 'Margin Niche';
      }
      return { ...p, quadrant };
    })
    .sort((a, b) => b.sales - a.sales);
}

/**
 * Computes Discount Impact on Profit across clean business discount bands.
 */
export function computeDiscountImpact(records: SalesRecord[]): DiscountBucketMetrics[] {
  const defs = [
    { bucket: 'No Discount (0%)', min: 0, max: 0.0001 },
    { bucket: 'Low (1%–10%)', min: 0.0001, max: 0.1001 },
    { bucket: 'Moderate (11%–20%)', min: 0.1001, max: 0.2001 },
    { bucket: 'High (21%–30%)', min: 0.2001, max: 0.3001 },
    { bucket: 'Deep (>30%)', min: 0.3001, max: 1.0 },
  ];

  const accum = defs.map((d) => ({
    ...d,
    sales: 0,
    profit: 0,
    orders: new Set<string>(),
  }));

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    for (let j = 0; j < accum.length; j++) {
      if (r.discount >= accum[j].min && r.discount < accum[j].max) {
        accum[j].sales += r.sales;
        accum[j].profit += r.profit;
        accum[j].orders.add(r.orderId);
        break;
      }
    }
  }

  return accum.map((a) => {
    const orderCount = a.orders.size;
    return {
      bucket: a.bucket,
      minDiscount: a.min,
      maxDiscount: a.max,
      sales: Math.round(a.sales * 100) / 100,
      profit: Math.round(a.profit * 100) / 100,
      orders: orderCount,
      profitMarginPct: a.sales > 0 ? a.profit / a.sales : 0,
      avgProfitPerOrder: orderCount > 0 ? a.profit / orderCount : 0,
    };
  });
}

/**
 * Customer Segment profitability & AOV breakdown.
 */
export function computeSegmentAnalysis(records: SalesRecord[]): SegmentMetrics[] {
  const map = new Map<
    SegmentName,
    { sales: number; profit: number; quantity: number; orders: Set<string> }
  >();
  let totalSales = 0;

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    totalSales += r.sales;
    let entry = map.get(r.segment);
    if (!entry) {
      entry = { sales: 0, profit: 0, quantity: 0, orders: new Set<string>() };
      map.set(r.segment, entry);
    }
    entry.sales += r.sales;
    entry.profit += r.profit;
    entry.quantity += r.quantity;
    entry.orders.add(r.orderId);
  }

  return Array.from(map.entries())
    .map(([segment, d]) => ({
      segment,
      sales: Math.round(d.sales * 100) / 100,
      profit: Math.round(d.profit * 100) / 100,
      orders: d.orders.size,
      quantity: d.quantity,
      aov: d.orders.size > 0 ? d.sales / d.orders.size : 0,
      profitMarginPct: d.sales > 0 ? d.profit / d.sales : 0,
      shareOfSalesPct: totalSales > 0 ? d.sales / totalSales : 0,
    }))
    .sort((a, b) => b.sales - a.sales);
}

/**
 * Builds a concise dynamic context subtitle for Power BI-style dynamic chart titles.
 */
export function buildDynamicContextLabel(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.years.length > 0) {
    parts.push(filters.years.slice().sort().join(', '));
  } else if (filters.startDate || filters.endDate) {
    parts.push(`${filters.startDate || 'Start'} to ${filters.endDate || 'End'}`);
  } else {
    parts.push('2024–2026');
  }

  if (filters.categories.length === 1) {
    parts.push(filters.subCategory ? `${filters.categories[0]} / ${filters.subCategory}` : filters.categories[0]);
  } else if (filters.categories.length > 1) {
    parts.push(`${filters.categories.length} Categories`);
  }

  if (filters.regions.length === 1) {
    parts.push(filters.state ? `${filters.regions[0]} / ${filters.state}` : `${filters.regions[0]} Region`);
  } else if (filters.regions.length > 1) {
    parts.push(`${filters.regions.length} Regions`);
  }

  if (filters.segments.length === 1) {
    parts.push(filters.segments[0]);
  }

  if (filters.selectedProduct) {
    parts.push(filters.selectedProduct);
  }

  if (filters.selectedYearMonth) {
    parts.push(formatYearMonthLabel(filters.selectedYearMonth));
  }

  return parts.join(' · ');
}

export const ALL_CATEGORIES: CategoryName[] = [
  'Technology',
  'Furniture',
  'Office Supplies',
  'Industrial Equipment',
];

export const ALL_REGIONS: RegionName[] = ['West', 'South', 'North', 'East'];

export const ALL_SEGMENTS: SegmentName[] = ['Consumer', 'Corporate', 'MSME'];

export const ALL_YEARS: number[] = [2024, 2025, 2026];
