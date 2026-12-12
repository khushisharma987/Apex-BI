export type CategoryName =
  | 'Technology'
  | 'Furniture'
  | 'Office Supplies'
  | 'Industrial Equipment';

export type RegionName = 'West' | 'South' | 'North' | 'East';

export type SegmentName = 'Consumer' | 'Corporate' | 'MSME';

export type PaymentMode =
  | 'UPI'
  | 'Credit Card'
  | 'Corporate GST Invoice'
  | 'NEFT / RTGS'
  | 'Debit Card';

export type ReportPageId = 'overview' | 'products' | 'profitability' | 'model';

export type TimeGranularity = 'month' | 'quarter' | 'year';

export interface SalesRecord {
  orderId: string;
  product: string;
  quantity: number;
  sales: number;
  profit: number;
  date: string; // ISO YYYY-MM-DD
  category: CategoryName;
  subCategory: string;
  customerId: string;
  customerName: string;
  region: RegionName;
  city: string;
  state: string;
  discount: number; // 0 to 0.45 decimal
  paymentMode: PaymentMode;
  segment: SegmentName;
  // Pre-derived date keys for fast analytical slicing
  year: number;
  quarter: number; // 1..4
  month: number; // 1..12
  yearMonth: string; // YYYY-MM
}

export interface DateDimensionRow {
  date: string;
  year: number;
  quarter: number;
  quarterLabel: string;
  month: number;
  monthName: string;
  yearMonth: string;
  dayOfWeek: string;
  isWeekend: boolean;
}

export interface DataQualityReport {
  rawRowCount: number;
  cleanRowCount: number;
  duplicatesRemoved: number;
  invalidRowsRemoved: number;
  distinctOrders: number;
  distinctProducts: number;
  distinctCustomers: number;
  dateRangeStart: string;
  dateRangeEnd: string;
  dateTableDays: number;
}

export interface FilterState {
  years: number[]; // empty means all
  startDate: string; // YYYY-MM-DD or ''
  endDate: string; // YYYY-MM-DD or ''
  categories: CategoryName[];
  subCategory: string | null;
  regions: RegionName[];
  state: string | null;
  segments: SegmentName[];
  paymentModes: PaymentMode[];
  productSearch: string;
  selectedProduct: string | null;
  selectedYearMonth: string | null; // cross-filter from time charts
}

export interface DaxMeasures {
  totalSales: number;
  totalProfit: number;
  totalQuantitySold: number;
  totalOrders: number;
  averageOrderValue: number;
  averageSellingPrice: number;
  profitMarginPct: number; // 0..1 ratio (e.g. 0.184 -> 18.4%)
  monthlySales: number;
  monthlyProfit: number;
  ytdSales: number;
  previousMonthSales: number;
  salesGrowthPct: number | null; // MoM growth ratio, null if previous month is 0
  latestMonthLabel: string;
  previousMonthLabel: string;
  ytdYear: number;
  averageDiscountPct: number;
  recordCount: number;
}

export interface TimeSeriesPoint {
  key: string; // YYYY-MM or YYYY-Q1 or YYYY
  label: string;
  sales: number;
  profit: number;
  quantity: number;
  orders: number;
  profitMarginPct: number;
  salesGrowthPct: number | null;
}

export interface DimensionBreakdown {
  name: string;
  parent?: string;
  sales: number;
  profit: number;
  quantity: number;
  orders: number;
  profitMarginPct: number;
  avgDiscountPct: number;
  shareOfSalesPct: number;
}

export interface ProductMetrics {
  product: string;
  category: CategoryName;
  subCategory: string;
  sales: number;
  profit: number;
  quantity: number;
  orders: number;
  avgSellingPrice: number;
  profitMarginPct: number;
  avgDiscountPct: number;
  quadrant: 'Star Performer' | 'Volume Driver' | 'Margin Niche' | 'Profit Drain';
}

export interface DiscountBucketMetrics {
  bucket: string;
  minDiscount: number;
  maxDiscount: number;
  sales: number;
  profit: number;
  orders: number;
  profitMarginPct: number;
  avgProfitPerOrder: number;
}

export interface SegmentMetrics {
  segment: SegmentName;
  sales: number;
  profit: number;
  orders: number;
  quantity: number;
  aov: number;
  profitMarginPct: number;
  shareOfSalesPct: number;
}
