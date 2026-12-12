import {
  CategoryName,
  DataQualityReport,
  DateDimensionRow,
  PaymentMode,
  RegionName,
  SalesRecord,
  SegmentName,
} from './types';

interface ProductSpec {
  name: string;
  category: CategoryName;
  subCategory: string;
  unitPrice: number;
  baseMargin: number; // margin at 0% discount (can go negative under steep discount)
  weight: number; // demand weight
  discountProne: number; // multiplier for promotional discounting
}

interface LocationSpec {
  region: RegionName;
  state: string;
  city: string;
  weight: number;
  discountBias: number;
}

const PRODUCT_CATALOG: ProductSpec[] = [
  // Technology (INR realistic enterprise & retail pricing)
  { name: 'ProBook 16" Enterprise Workstation', category: 'Technology', subCategory: 'Laptops', unitPrice: 124990, baseMargin: 0.28, weight: 4.2, discountProne: 0.7 },
  { name: 'AeroSlim 14" Ultrabook', category: 'Technology', subCategory: 'Laptops', unitPrice: 89990, baseMargin: 0.26, weight: 5.0, discountProne: 0.8 },
  { name: 'ThinkCore Dual-Display USB-C Dock', category: 'Technology', subCategory: 'Accessories', unitPrice: 18490, baseMargin: 0.36, weight: 6.2, discountProne: 0.6 },
  { name: 'UltraView 34" Curved Monitor', category: 'Technology', subCategory: 'Monitors', unitPrice: 48990, baseMargin: 0.29, weight: 5.4, discountProne: 0.85 },
  { name: 'OptiColor 27" 4K Studio Display', category: 'Technology', subCategory: 'Monitors', unitPrice: 36990, baseMargin: 0.27, weight: 5.8, discountProne: 0.8 },
  { name: 'ClearWave ANC Conference Headset', category: 'Technology', subCategory: 'Accessories', unitPrice: 14990, baseMargin: 0.39, weight: 7.4, discountProne: 0.6 },
  { name: 'MeshPro Wi-Fi 7 Enterprise Router', category: 'Technology', subCategory: 'Networking', unitPrice: 28990, baseMargin: 0.34, weight: 4.8, discountProne: 0.65 },
  { name: 'NetSwitch 24-Port Managed Hub', category: 'Technology', subCategory: 'Networking', unitPrice: 24500, baseMargin: 0.31, weight: 4.1, discountProne: 0.75 },
  { name: 'LaserJet Pro Duplex Workgroup Printer', category: 'Technology', subCategory: 'Machines', unitPrice: 41990, baseMargin: 0.14, weight: 3.6, discountProne: 1.55 },
  { name: 'ScanFast High-Speed Document Scanner', category: 'Technology', subCategory: 'Machines', unitPrice: 29990, baseMargin: 0.22, weight: 3.3, discountProne: 1.1 },
  { name: 'TactilePro Mechanical Keyboard', category: 'Technology', subCategory: 'Accessories', unitPrice: 9490, baseMargin: 0.42, weight: 8.0, discountProne: 0.55 },
  { name: 'SmartConf 4K Boardroom Video Bar', category: 'Technology', subCategory: 'Networking', unitPrice: 64990, baseMargin: 0.33, weight: 3.4, discountProne: 0.7 },

  // Furniture (Indian commercial & studio furniture pricing in INR)
  { name: 'ErgoFlex Mesh Executive Chair', category: 'Furniture', subCategory: 'Chairs', unitPrice: 32500, baseMargin: 0.29, weight: 5.2, discountProne: 0.9 },
  { name: 'Aura Orthopaedic Task Chair', category: 'Furniture', subCategory: 'Chairs', unitPrice: 18900, baseMargin: 0.27, weight: 5.8, discountProne: 0.95 },
  { name: 'Apex Electric Height-Adjustable Desk', category: 'Furniture', subCategory: 'Desks', unitPrice: 46500, baseMargin: 0.26, weight: 4.4, discountProne: 1.0 },
  { name: 'Sheesham Modular Conference Table', category: 'Furniture', subCategory: 'Tables', unitPrice: 78500, baseMargin: 0.11, weight: 2.8, discountProne: 1.7 },
  { name: 'Compact Folding Training Table', category: 'Furniture', subCategory: 'Tables', unitPrice: 21500, baseMargin: 0.10, weight: 3.4, discountProne: 1.65 },
  { name: 'Architectural 5-Tier Steel Bookcase', category: 'Furniture', subCategory: 'Bookcases', unitPrice: 26400, baseMargin: 0.12, weight: 3.1, discountProne: 1.6 },
  { name: 'Teak Finish Lateral Credenza Cabinet', category: 'Furniture', subCategory: 'Bookcases', unitPrice: 38900, baseMargin: 0.15, weight: 2.9, discountProne: 1.45 },
  { name: 'Acoustic Felt Workstation Partition', category: 'Furniture', subCategory: 'Furnishings', unitPrice: 12900, baseMargin: 0.34, weight: 4.6, discountProne: 0.75 },
  { name: 'Halo Architect LED Desk Lamp', category: 'Furniture', subCategory: 'Furnishings', unitPrice: 6850, baseMargin: 0.38, weight: 6.4, discountProne: 0.65 },
  { name: 'Studio Drafting High Stool', category: 'Furniture', subCategory: 'Chairs', unitPrice: 14200, baseMargin: 0.25, weight: 4.0, discountProne: 1.0 },
  { name: 'L-Shaped Corner Executive Desk', category: 'Furniture', subCategory: 'Desks', unitPrice: 42900, baseMargin: 0.19, weight: 3.5, discountProne: 1.3 },
  { name: 'Heavy-Duty Steel Mobile Pedestal', category: 'Furniture', subCategory: 'Furnishings', unitPrice: 15800, baseMargin: 0.24, weight: 4.3, discountProne: 1.05 },

  // Office Supplies (High frequency B2B/MSME stationery in INR)
  { name: 'A4 Archival Copy Paper Carton (10 Reams)', category: 'Office Supplies', subCategory: 'Paper', unitPrice: 3450, baseMargin: 0.32, weight: 10.5, discountProne: 0.8 },
  { name: 'Executive Metal Rollerball Pen Set', category: 'Office Supplies', subCategory: 'Writing', unitPrice: 2650, baseMargin: 0.44, weight: 8.8, discountProne: 0.5 },
  { name: 'Heavy-Duty Lever Arch Files (12-Pack)', category: 'Office Supplies', subCategory: 'Binders', unitPrice: 2490, baseMargin: 0.13, weight: 7.2, discountProne: 1.7 },
  { name: 'Thermal Courier Labels Roll (6-Pack)', category: 'Office Supplies', subCategory: 'Labels', unitPrice: 2190, baseMargin: 0.43, weight: 9.2, discountProne: 0.55 },
  { name: 'Modular Stackable Archive Crates', category: 'Office Supplies', subCategory: 'Storage', unitPrice: 4650, baseMargin: 0.28, weight: 6.8, discountProne: 0.9 },
  { name: 'Fireproof Legal Document Safe Box', category: 'Office Supplies', subCategory: 'Storage', unitPrice: 11800, baseMargin: 0.26, weight: 4.5, discountProne: 0.95 },
  { name: 'Precision Gel Pen Corporate Box (36ct)', category: 'Office Supplies', subCategory: 'Writing', unitPrice: 1850, baseMargin: 0.46, weight: 9.8, discountProne: 0.5 },
  { name: 'Conference Flipchart Easel Pad Set', category: 'Office Supplies', subCategory: 'Paper', unitPrice: 3290, baseMargin: 0.35, weight: 6.5, discountProne: 0.75 },
  { name: 'Commercial Cross-Cut Paper Shredder', category: 'Office Supplies', subCategory: 'Appliances', unitPrice: 15490, baseMargin: 0.24, weight: 4.2, discountProne: 1.1 },
  { name: 'Thermal Laminator Pro A3', category: 'Office Supplies', subCategory: 'Appliances', unitPrice: 10490, baseMargin: 0.29, weight: 4.6, discountProne: 0.85 },
  { name: 'Magnetic Glass Whiteboard 4x3 ft', category: 'Office Supplies', subCategory: 'Art & Boards', unitPrice: 12490, baseMargin: 0.31, weight: 4.8, discountProne: 0.9 },
  { name: 'Recycled Kraft Envelopes Bulk (500ct)', category: 'Office Supplies', subCategory: 'Paper', unitPrice: 2390, baseMargin: 0.37, weight: 7.6, discountProne: 0.7 },

  // Industrial Equipment (Indian warehouse & manufacturing gear in INR)
  { name: 'Precision Digital Torque Wrench Kit', category: 'Industrial Equipment', subCategory: 'Tools', unitPrice: 22900, baseMargin: 0.35, weight: 4.1, discountProne: 0.65 },
  { name: 'Laser Distance & Level Meter Pro', category: 'Industrial Equipment', subCategory: 'Instruments', unitPrice: 17900, baseMargin: 0.38, weight: 4.5, discountProne: 0.6 },
  { name: 'Heavy-Duty Steel Platform Trolley', category: 'Industrial Equipment', subCategory: 'Material Handling', unitPrice: 24900, baseMargin: 0.13, weight: 3.0, discountProne: 1.55 },
  { name: 'Industrial Thermal Barcode Printer', category: 'Industrial Equipment', subCategory: 'Packaging', unitPrice: 34500, baseMargin: 0.33, weight: 3.8, discountProne: 0.7 },
  { name: 'BIS-Certified Industrial Safety Kit', category: 'Industrial Equipment', subCategory: 'Safety', unitPrice: 11200, baseMargin: 0.37, weight: 5.5, discountProne: 0.6 },
  { name: 'Hydraulic Pallet Truck 2500 kg', category: 'Industrial Equipment', subCategory: 'Material Handling', unitPrice: 41500, baseMargin: 0.14, weight: 2.5, discountProne: 1.5 },
  { name: 'Digital Infrared Thermal Imager', category: 'Industrial Equipment', subCategory: 'Instruments', unitPrice: 58900, baseMargin: 0.36, weight: 2.9, discountProne: 0.6 },
  { name: 'Heavy-Gauge Stretch Wrap Dispenser', category: 'Industrial Equipment', subCategory: 'Packaging', unitPrice: 8950, baseMargin: 0.31, weight: 5.0, discountProne: 0.8 },
];

const LOCATIONS: LocationSpec[] = [
  // West (32% share, financial & industrial hub, strong margins)
  { region: 'West', state: 'Maharashtra', city: 'Mumbai', weight: 9.8, discountBias: 0.75 },
  { region: 'West', state: 'Maharashtra', city: 'Pune', weight: 6.8, discountBias: 0.8 },
  { region: 'West', state: 'Maharashtra', city: 'Nagpur', weight: 3.2, discountBias: 0.9 },
  { region: 'West', state: 'Gujarat', city: 'Ahmedabad', weight: 6.2, discountBias: 0.82 },
  { region: 'West', state: 'Gujarat', city: 'Surat', weight: 4.2, discountBias: 0.88 },
  { region: 'West', state: 'Goa', city: 'Panaji', weight: 2.2, discountBias: 0.8 },

  // South (29% share, IT & enterprise hub, solid corporate margins)
  { region: 'South', state: 'Karnataka', city: 'Bengaluru', weight: 9.4, discountBias: 0.72 },
  { region: 'South', state: 'Karnataka', city: 'Mysuru', weight: 2.6, discountBias: 0.85 },
  { region: 'South', state: 'Tamil Nadu', city: 'Chennai', weight: 6.4, discountBias: 0.82 },
  { region: 'South', state: 'Tamil Nadu', city: 'Coimbatore', weight: 3.4, discountBias: 0.88 },
  { region: 'South', state: 'Telangana', city: 'Hyderabad', weight: 6.6, discountBias: 0.78 },
  { region: 'South', state: 'Kerala', city: 'Kochi', weight: 3.2, discountBias: 0.85 },

  // North (23% share, heavy festive/promotional discounting -> lower margin insight)
  { region: 'North', state: 'Delhi NCR', city: 'New Delhi', weight: 7.4, discountBias: 1.42 },
  { region: 'North', state: 'Haryana', city: 'Gurugram', weight: 5.4, discountBias: 1.32 },
  { region: 'North', state: 'Uttar Pradesh', city: 'Noida', weight: 4.6, discountBias: 1.48 },
  { region: 'North', state: 'Uttar Pradesh', city: 'Lucknow', weight: 3.2, discountBias: 1.38 },
  { region: 'North', state: 'Rajasthan', city: 'Jaipur', weight: 3.6, discountBias: 1.35 },
  { region: 'North', state: 'Punjab', city: 'Chandigarh', weight: 2.8, discountBias: 1.2 },

  // East (16% share, steady regional expansion)
  { region: 'East', state: 'West Bengal', city: 'Kolkata', weight: 6.8, discountBias: 0.98 },
  { region: 'East', state: 'Odisha', city: 'Bhubaneswar', weight: 3.2, discountBias: 0.94 },
  { region: 'East', state: 'Bihar', city: 'Patna', weight: 2.8, discountBias: 1.08 },
  { region: 'East', state: 'Assam', city: 'Guwahati', weight: 2.6, discountBias: 0.96 },
  { region: 'East', state: 'Jharkhand', city: 'Ranchi', weight: 2.2, discountBias: 1.02 },
];

const FIRST_NAMES = [
  'Aarav', 'Priya', 'Rohan', 'Ananya', 'Vikram', 'Sneha', 'Karthik', 'Meera',
  'Siddharth', 'Divya', 'Arjun', 'Kavya', 'Nikhil', 'Tanvi', 'Pranav', 'Aditi',
  'Harish', 'Ritika', 'Manish', 'Pooja', 'Devansh', 'Nandini', 'Kunal', 'Ishita',
  'Suresh', 'Shruti', 'Raghav', 'Swati', 'Abhishek', 'Bhavna', 'Vivek', 'Deepika',
  'Gaurav', 'Neha', 'Rajesh', 'Pallavi', 'Varun', 'Aishwarya', 'Tarun', 'Madhuri',
];

const LAST_NAMES = [
  'Sharma', 'Nair', 'Deshmukh', 'Iyer', 'Singh', 'Kulkarni', 'Subramanian', 'Joshi',
  'Banerjee', 'Reddy', 'Malhotra', 'Menon', 'Agarwal', 'Patel', 'Verma', 'Chatterjee',
  'Gowda', 'Kapoor', 'Tiwari', 'Deshpande', 'Mehta', 'Rao', 'Bhattacharya', 'Choudhary',
  'Pillai', 'Bansal', 'Jain', 'Srivastava', 'Krishnan', 'Saxena', 'Patnaik', 'Mukherjee',
  'Bhatia', 'Sengupta', 'Kamble', 'Mishra', 'Khanna', 'Venkatesh', 'Rathore', 'Thakur',
];

const SEGMENTS: { name: SegmentName; weight: number; qtyBias: number; discountBias: number }[] = [
  { name: 'Consumer', weight: 0.45, qtyBias: 0.9, discountBias: 1.06 },
  { name: 'Corporate', weight: 0.34, qtyBias: 1.38, discountBias: 0.88 },
  { name: 'MSME', weight: 0.21, qtyBias: 1.08, discountBias: 0.96 },
];

const PAYMENT_MODES: { name: PaymentMode; weight: number }[] = [
  { name: 'UPI', weight: 0.34 },
  { name: 'Credit Card', weight: 0.22 },
  { name: 'Corporate GST Invoice', weight: 0.21 },
  { name: 'NEFT / RTGS', weight: 0.14 },
  { name: 'Debit Card', weight: 0.09 },
];

// Monthly seasonality multipliers (Jan=0 .. Dec=11):
// Reflects Indian FY-end B2B surge (March) + Navratri/Diwali festive peak (Oct–Nov)
const MONTH_SEASONALITY = [
  0.84, 0.80, 1.18, 0.82, 0.88, 0.92,
  0.90, 0.98, 1.08, 1.36, 1.44, 1.24,
];

// Year growth factor across 2024, 2025, 2026
const YEAR_WEIGHTS: { year: number; weight: number }[] = [
  { year: 2024, weight: 0.28 },
  { year: 2025, weight: 0.34 },
  { year: 2026, weight: 0.38 },
];

// Fast deterministic Mulberry32 PRNG
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCumulativeWeights<T>(items: T[], getWeight: (item: T) => number): { items: T[]; cumulative: number[]; total: number } {
  const cumulative: number[] = [];
  let total = 0;
  for (const item of items) {
    total += getWeight(item);
    cumulative.push(total);
  }
  return { items, cumulative, total };
}

function pickWeighted<T>(table: { items: T[]; cumulative: number[]; total: number }, r: number): T {
  const target = r * table.total;
  let lo = 0;
  let hi = table.cumulative.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (table.cumulative[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return table.items[lo];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export interface GeneratedDatasetBundle {
  records: SalesRecord[];
  dateTable: DateDimensionRow[];
  qualityReport: DataQualityReport;
}

/**
 * Generates a realistic synthetic Indian retail/B2B sales dataset (20,000–50,000 rows, default 25,000)
 * spanning 3 full years (2024–2026) with logically consistent INR Sales, Discount, Quantity, and Profit.
 */
export function generateSalesDataset(recordCount = 25000, seed = 20260412): GeneratedDatasetBundle {
  const safeCount = Math.max(1000, Math.min(50000, Math.floor(recordCount)));
  const rng = createRng(seed);

  const productTable = buildCumulativeWeights(PRODUCT_CATALOG, (p) => p.weight);
  const locationTable = buildCumulativeWeights(LOCATIONS, (l) => l.weight);
  const segmentTable = buildCumulativeWeights(SEGMENTS, (s) => s.weight);
  const paymentTable = buildCumulativeWeights(PAYMENT_MODES, (p) => p.weight);

  // Build weighted year-month slots across 2024–2026 (36 months)
  const yearMonths: { year: number; month: number; weight: number }[] = [];
  for (const yw of YEAR_WEIGHTS) {
    for (let m = 1; m <= 12; m++) {
      yearMonths.push({
        year: yw.year,
        month: m,
        weight: yw.weight * MONTH_SEASONALITY[m - 1],
      });
    }
  }
  const ymTable = buildCumulativeWeights(yearMonths, (ym) => ym.weight);

  // Generate 1,250 deterministic Indian customer profiles
  const customerCount = 1250;
  const customers: {
    id: string;
    name: string;
    segment: SegmentName;
    location: LocationSpec;
    qtyBias: number;
    discountBias: number;
  }[] = [];

  for (let i = 0; i < customerCount; i++) {
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const seg = pickWeighted(segmentTable, rng());
    const loc = pickWeighted(locationTable, rng());
    customers.push({
      id: `CUST-IN-${String(10001 + i)}`,
      name: `${first} ${last}`,
      segment: seg.name,
      location: loc,
      qtyBias: seg.qtyBias,
      discountBias: seg.discountBias,
    });
  }

  const rawRecords: SalesRecord[] = [];
  let orderCounter = 100001;

  while (rawRecords.length < safeCount) {
    const ym = pickWeighted(ymTable, rng());
    const maxDay = daysInMonth(ym.year, ym.month);
    const day = 1 + Math.floor(rng() * maxDay);
    const dateStr = `${ym.year}-${pad2(ym.month)}-${pad2(day)}`;
    const yearMonth = `${ym.year}-${pad2(ym.month)}`;
    const quarter = Math.ceil(ym.month / 3);

    const customer = customers[Math.floor(rng() * customerCount)];
    const orderId = `ORD-IN-${ym.year}-${String(orderCounter++)}`;

    // Payment mode tied realistically to segment (Corporate favors GST Invoice/NEFT, Consumer favors UPI)
    let paymentMode: PaymentMode;
    if (customer.segment === 'Corporate' && rng() < 0.55) {
      paymentMode = rng() < 0.62 ? 'Corporate GST Invoice' : 'NEFT / RTGS';
    } else if (customer.segment === 'Consumer' && rng() < 0.45) {
      paymentMode = 'UPI';
    } else {
      paymentMode = pickWeighted(paymentTable, rng()).name;
    }

    // 1 to 3 distinct product lines per order (~62% 1 line, ~26% 2 lines, ~12% 3 lines)
    const lineRoll = rng();
    const linesInOrder = lineRoll < 0.62 ? 1 : lineRoll < 0.88 ? 2 : 3;
    const usedProducts = new Set<string>();

    for (let l = 0; l < linesInOrder && rawRecords.length < safeCount; l++) {
      let product = pickWeighted(productTable, rng());
      let attempts = 0;
      while (usedProducts.has(product.name) && attempts < 6) {
        product = pickWeighted(productTable, rng());
        attempts++;
      }
      if (usedProducts.has(product.name)) {
        continue;
      }
      usedProducts.add(product.name);

      // Quantity: 1 to 10 weighted towards lower values, scaled by category & segment
      const baseQtyRoll = rng();
      let quantity =
        baseQtyRoll < 0.34
          ? 1
          : baseQtyRoll < 0.62
            ? 2
            : baseQtyRoll < 0.80
              ? 3
              : baseQtyRoll < 0.91
                ? 4
                : baseQtyRoll < 0.96
                  ? 5
                  : 6 + Math.floor(rng() * 5);

      if (product.category === 'Office Supplies') {
        quantity = Math.min(14, Math.round(quantity * 1.4 * customer.qtyBias));
      } else if (product.unitPrice > 60000) {
        quantity = Math.max(1, Math.min(5, Math.round(quantity * 0.65 * customer.qtyBias)));
      } else {
        quantity = Math.max(1, Math.min(10, Math.round(quantity * customer.qtyBias)));
      }

      // Realistic discrete discount tiers influenced by region, product promo sensitivity & Diwali festive offers
      const promoFactor =
        product.discountProne *
        customer.location.discountBias *
        customer.discountBias *
        (ym.month === 10 || ym.month === 11 ? 1.18 : 1.0);

      const dRoll = rng();
      let discount = 0;
      if (dRoll < 0.44 / Math.sqrt(promoFactor)) {
        discount = 0;
      } else if (dRoll < 0.68 / Math.pow(promoFactor, 0.35)) {
        discount = 0.05;
      } else if (dRoll < 0.83) {
        discount = 0.1;
      } else if (dRoll < 0.92) {
        discount = 0.15;
      } else if (dRoll < 0.965) {
        discount = 0.2;
      } else if (dRoll < 0.988) {
        discount = 0.3;
      } else {
        discount = 0.4;
      }

      // Ensure Central + discount-prone products genuinely show higher discount exposure
      if (promoFactor > 1.7 && discount === 0 && rng() < 0.55) {
        discount = rng() < 0.5 ? 0.2 : 0.3;
      }

      // Price inflation across 2024 -> 2026 (~2.5% per year) + tiny +/-2% quote variance
      const yearPriceScale = ym.year === 2024 ? 0.975 : ym.year === 2025 ? 1.0 : 1.028;
      const effectiveUnitPrice = product.unitPrice * yearPriceScale * (0.98 + rng() * 0.04);

      const grossSales = effectiveUnitPrice * quantity;
      const sales = round2(grossSales * (1 - discount));

      // Logical Profit model:
      // Unit Cost = effectiveUnitPrice * (1 - baseMargin)
      // COGS = Unit Cost * quantity
      // Fulfillment/Shipping = ~2.5% of grossSales (higher for heavy Furniture/Industrial)
      // Profit = Sales - COGS - Fulfillment + tiny operational noise
      const costRatio = 1 - product.baseMargin;
      const cogs = grossSales * costRatio;
      const shippingRate =
        product.category === 'Furniture' || product.category === 'Industrial Equipment'
          ? 0.032
          : 0.016;
      const fulfillment = grossSales * shippingRate;
      const opVariance = grossSales * ((rng() - 0.5) * 0.024);
      const profit = round2(sales - cogs - fulfillment + opVariance);

      rawRecords.push({
        orderId,
        product: product.name,
        quantity,
        sales,
        profit,
        date: dateStr,
        category: product.category,
        subCategory: product.subCategory,
        customerId: customer.id,
        customerName: customer.name,
        region: customer.location.region,
        city: customer.location.city,
        state: customer.location.state,
        discount,
        paymentMode,
        segment: customer.segment,
        year: ym.year,
        quarter,
        month: ym.month,
        yearMonth,
      });
    }
  }

  return prepareDataset(rawRecords);
}

/**
 * Generates a complete Power BI-compliant contiguous Date Table (DimDate)
 * spanning Jan 1 of the min year to Dec 31 of the max year.
 */
export function buildDateDimensionTable(records: SalesRecord[]): DateDimensionRow[] {
  if (records.length === 0) return [];
  let minYear = 9999;
  let maxYear = 0;
  for (const r of records) {
    if (r.year < minYear) minYear = r.year;
    if (r.year > maxYear) maxYear = r.year;
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const rows: DateDimensionRow[] = [];
  const cursor = new Date(Date.UTC(minYear, 0, 1));
  const end = new Date(Date.UTC(maxYear, 11, 31));

  while (cursor <= end) {
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth() + 1;
    const d = cursor.getUTCDate();
    const dow = cursor.getUTCDay();
    const q = Math.ceil(m / 3);
    rows.push({
      date: `${y}-${pad2(m)}-${pad2(d)}`,
      year: y,
      quarter: q,
      quarterLabel: `Q${q} ${y}`,
      month: m,
      monthName: monthNames[m - 1],
      yearMonth: `${y}-${pad2(m)}`,
      dayOfWeek: dayNames[dow],
      isWeekend: dow === 0 || dow === 6,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return rows;
}

/**
 * Power Query-equivalent data preparation step:
 * - Removes duplicate (Order ID + Product) lines
 * - Strips records with missing/invalid required fields or non-positive Sales/Quantity
 * - Normalizes date keys & sorts chronologically
 * - Builds DimDate calendar table & DataQualityReport
 */
export function prepareDataset(rawRecords: SalesRecord[]): GeneratedDatasetBundle {
  const seenKeys = new Set<string>();
  const cleanRecords: SalesRecord[] = [];
  let duplicatesRemoved = 0;
  let invalidRowsRemoved = 0;

  const orders = new Set<string>();
  const products = new Set<string>();
  const customers = new Set<string>();
  let minDate = '9999-12-31';
  let maxDate = '0000-01-01';

  for (const rec of rawRecords) {
    if (
      !rec.orderId ||
      !rec.product ||
      !rec.date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(rec.date) ||
      !Number.isFinite(rec.quantity) ||
      rec.quantity <= 0 ||
      !Number.isFinite(rec.sales) ||
      rec.sales <= 0 ||
      !Number.isFinite(rec.profit) ||
      !Number.isFinite(rec.discount) ||
      rec.discount < 0 ||
      rec.discount >= 1
    ) {
      invalidRowsRemoved++;
      continue;
    }

    const dedupeKey = `${rec.orderId}::${rec.product}`;
    if (seenKeys.has(dedupeKey)) {
      duplicatesRemoved++;
      continue;
    }
    seenKeys.add(dedupeKey);

    const year = Number(rec.date.slice(0, 4));
    const month = Number(rec.date.slice(5, 7));
    const quarter = Math.ceil(month / 3);
    const yearMonth = rec.date.slice(0, 7);

    const normalized: SalesRecord = {
      ...rec,
      sales: round2(rec.sales),
      profit: round2(rec.profit),
      discount: Math.round(rec.discount * 1000) / 1000,
      quantity: Math.round(rec.quantity),
      year,
      quarter,
      month,
      yearMonth,
    };

    cleanRecords.push(normalized);
    orders.add(normalized.orderId);
    products.add(normalized.product);
    customers.add(normalized.customerId);
    if (normalized.date < minDate) minDate = normalized.date;
    if (normalized.date > maxDate) maxDate = normalized.date;
  }

  // Chronological sort for deterministic time intelligence
  cleanRecords.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.orderId.localeCompare(b.orderId)));

  const dateTable = buildDateDimensionTable(cleanRecords);

  return {
    records: cleanRecords,
    dateTable,
    qualityReport: {
      rawRowCount: rawRecords.length,
      cleanRowCount: cleanRecords.length,
      duplicatesRemoved,
      invalidRowsRemoved,
      distinctOrders: orders.size,
      distinctProducts: products.size,
      distinctCustomers: customers.size,
      dateRangeStart: cleanRecords.length > 0 ? minDate : '',
      dateRangeEnd: cleanRecords.length > 0 ? maxDate : '',
      dateTableDays: dateTable.length,
    },
  };
}
