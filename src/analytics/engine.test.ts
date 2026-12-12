import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSalesDataset, prepareDataset } from './datasetGenerator';
import {
  computeDaxMeasures,
  computeDimensionBreakdown,
  computeDiscountImpact,
  computeProductPerformance,
  computeSegmentAnalysis,
  computeTimeSeries,
  DEFAULT_FILTERS,
  filterSalesRecords,
} from './daxEngine';
import { formatCompactCurrency, formatCurrency } from './formatters';
import { serializeSalesToCsv } from './powerBiArtifacts';
import { SalesRecord } from './types';

test('generateSalesDataset builds 25,000 clean Indian records with logical INR economics', () => {
  const { records, dateTable, qualityReport } = generateSalesDataset(25000);

  assert.equal(records.length, 25000);
  assert.equal(qualityReport.cleanRowCount, 25000);
  assert.equal(qualityReport.duplicatesRemoved, 0);
  assert.equal(qualityReport.invalidRowsRemoved, 0);
  assert.ok(qualityReport.distinctOrders < 25000 && qualityReport.distinctOrders > 12000);
  assert.equal(dateTable.length, 366 + 365 + 365);

  const validRegions = new Set(['West', 'South', 'North', 'East']);
  for (let i = 0; i < records.length; i += 250) {
    const r = records[i];
    assert.ok(r.orderId.startsWith('ORD-IN-'));
    assert.ok(r.product.length > 0);
    assert.ok(r.quantity > 0);
    assert.ok(r.sales > 0);
    assert.ok(Number.isFinite(r.profit));
    assert.match(r.date, /^202[4-6]-\d{2}-\d{2}$/);
    assert.ok(r.discount >= 0 && r.discount <= 0.45);
    assert.ok(r.customerId.startsWith('CUST-IN-'));
    assert.ok(validRegions.has(r.region));
    assert.ok(r.city.length > 0 && r.state.length > 0);
  }

  // Verify logical economic relationship: Deep discounts erode margin compared to 0% discount
  const discountBuckets = computeDiscountImpact(records);
  const zeroDiscount = discountBuckets[0];
  const deepDiscount = discountBuckets[discountBuckets.length - 1];
  assert.ok(zeroDiscount.profitMarginPct > deepDiscount.profitMarginPct);
  assert.ok(deepDiscount.profitMarginPct < 0);
});

test('prepareDataset removes duplicates and invalid records like Power Query', () => {
  const validRec: SalesRecord = {
    orderId: 'ORD-IN-2026-1',
    product: 'AeroSlim 14" Ultrabook',
    quantity: 2,
    sales: 171000,
    profit: 38500,
    date: '2026-03-15',
    category: 'Technology',
    subCategory: 'Laptops',
    customerId: 'CUST-IN-10001',
    customerName: 'Priya Nair',
    region: 'South',
    city: 'Bengaluru',
    state: 'Karnataka',
    discount: 0.05,
    paymentMode: 'UPI',
    segment: 'Corporate',
    year: 2026,
    quarter: 1,
    month: 3,
    yearMonth: '2026-03',
  };

  const duplicateRec = { ...validRec };
  const invalidSalesRec = { ...validRec, orderId: 'ORD-IN-2026-2', sales: -50 };
  const invalidDateRec = { ...validRec, orderId: 'ORD-IN-2026-3', date: 'bad-date' };

  const result = prepareDataset([validRec, duplicateRec, invalidSalesRec, invalidDateRec]);
  assert.equal(result.records.length, 1);
  assert.equal(result.qualityReport.duplicatesRemoved, 1);
  assert.equal(result.qualityReport.invalidRowsRemoved, 2);
});

test('computeDaxMeasures computes all 12 DAX KPIs accurately and formats INR in Lakhs/Crores', () => {
  const fixture: SalesRecord[] = [
    {
      orderId: 'ORD-IN-1',
      product: 'Item A',
      quantity: 2,
      sales: 20000,
      profit: 5000,
      date: '2026-01-10',
      category: 'Technology',
      subCategory: 'Laptops',
      customerId: 'CUST-IN-1',
      customerName: 'Aarav Sharma',
      region: 'West',
      city: 'Mumbai',
      state: 'Maharashtra',
      discount: 0,
      paymentMode: 'UPI',
      segment: 'Consumer',
      year: 2026,
      quarter: 1,
      month: 1,
      yearMonth: '2026-01',
    },
    {
      orderId: 'ORD-IN-1',
      product: 'Item B',
      quantity: 3,
      sales: 30000,
      profit: 6000,
      date: '2026-01-10',
      category: 'Office Supplies',
      subCategory: 'Paper',
      customerId: 'CUST-IN-1',
      customerName: 'Aarav Sharma',
      region: 'West',
      city: 'Mumbai',
      state: 'Maharashtra',
      discount: 0.1,
      paymentMode: 'UPI',
      segment: 'Consumer',
      year: 2026,
      quarter: 1,
      month: 1,
      yearMonth: '2026-01',
    },
    {
      orderId: 'ORD-IN-2',
      product: 'Item A',
      quantity: 5,
      sales: 75000,
      profit: 19000,
      date: '2026-02-14',
      category: 'Technology',
      subCategory: 'Laptops',
      customerId: 'CUST-IN-2',
      customerName: 'Rohan Deshmukh',
      region: 'South',
      city: 'Hyderabad',
      state: 'Telangana',
      discount: 0,
      paymentMode: 'NEFT / RTGS',
      segment: 'Corporate',
      year: 2026,
      quarter: 1,
      month: 2,
      yearMonth: '2026-02',
    },
  ];

  const m = computeDaxMeasures(fixture);
  assert.equal(m.totalSales, 125000);
  assert.equal(m.totalProfit, 30000);
  assert.equal(m.totalQuantitySold, 10);
  assert.equal(m.totalOrders, 2);
  assert.equal(m.averageOrderValue, 62500);
  assert.equal(m.averageSellingPrice, 12500);
  assert.ok(Math.abs(m.profitMarginPct - 0.24) < 1e-9);
  assert.equal(m.monthlySales, 75000);
  assert.equal(m.monthlyProfit, 19000);
  assert.equal(m.previousMonthSales, 50000);
  assert.equal(m.ytdSales, 125000);
  assert.ok(m.salesGrowthPct !== null && Math.abs(m.salesGrowthPct - 0.5) < 1e-9);

  assert.equal(formatCompactCurrency(15_400_000), '₹1.54Cr');
  assert.equal(formatCompactCurrency(425_000), '₹4.3L');
  assert.equal(formatCurrency(125000, 0), '₹1,25,000');
});

test('slicers, time series, breakdowns, products, segments, and CSV serializer work end-to-end', () => {
  const { records } = generateSalesDataset(5000);
  const southTech = filterSalesRecords(records, {
    ...DEFAULT_FILTERS,
    regions: ['South'],
    categories: ['Technology'],
    years: [2026],
  });

  assert.ok(southTech.length > 0 && southTech.length < records.length);
  for (const r of southTech) {
    assert.equal(r.region, 'South');
    assert.equal(r.category, 'Technology');
    assert.equal(r.year, 2026);
  }

  const monthly = computeTimeSeries(southTech, 'month');
  assert.equal(monthly.length, 12);

  const subCats = computeDimensionBreakdown(southTech, 'subCategory');
  assert.ok(subCats.length >= 4);

  const products = computeProductPerformance(records);
  assert.ok(products.length >= 40);
  assert.ok(products[0].sales >= products[1].sales);

  const segments = computeSegmentAnalysis(records);
  assert.equal(segments.length, 3);

  const csv = serializeSalesToCsv(records.slice(0, 5));
  const lines = csv.split('\n');
  assert.equal(lines.length, 6);
  assert.ok(lines[0].startsWith('Order ID,Date,Customer ID'));
});
