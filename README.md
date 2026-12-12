# Apex BI — Sales Data Analysis Dashboard (Indian Market)

An interactive, Power BI-inspired **Sales Data Analysis** web dashboard tailored for the Indian retail and B2B market. Built as a 100% client-side React + TypeScript static web application (ready for GitHub Pages hosting), it generates and analyzes **20,000 to 50,000 synthetic Indian sales records** in real time with Indian Rupee (`₹`) Lakh/Crore formatting, 12 live DAX-equivalent KPI measures, global slicers, chart cross-filtering, hierarchical drill-downs, and one-click exports for CSV, multi-sheet Excel (`.xlsx`), and Power BI Power Query M / DAX scripts.

---

## 1. Problem Statement

Sales and finance teams frequently struggle to extract timely profitability insights from large multi-year transaction logs spread across regions, product categories, and customer segments:

- **Margin erosion hidden by top-line growth**: High promotional discounts (especially >20%–30% during festive seasons or in discount-heavy zones) can inflate gross sales while quietly generating negative operating profit on freight-heavy or low-margin SKUs.
- **Fragmented reporting**: Static spreadsheets fail to support rapid cross-filtering across Fiscal Years, Indian Zones/States, Categories/Sub-Categories, and Customer Segments.
- **Accessibility & sharing barriers**: Native Power BI Desktop (`.pbix`) files require Windows desktop software or paid workspace licenses to explore interactively, making portfolio sharing and browser-based executive reviews difficult.

**Apex BI** solves this by delivering an interactive three-page BI analytics website in the browser alongside downloadable CSV/Excel datasets and authentic Power Query M & DAX scripts for Power BI Desktop reproduction.

---

## 2. Key Features and Functionalities

### Synthetic Indian Sales Dataset & Data Preparation
- **Configurable Volume**: Deterministic seeded generator creating **25,000 records** by default (switchable to `20K`, `25K`, `35K`, or `50K` rows) spanning **3 full years (2024–2026)**.
- **16-Column Schema**: `Order ID`, `Date`, `Customer ID`, `Customer Name`, `Segment`, `Region`, `State`, `City`, `Category`, `Sub-Category`, `Product`, `Quantity`, `Sales`, `Discount`, `Profit`, and `Payment Mode`.
- **Indian Market Grounding**:
  - **Currency & Numbering**: Indian Rupees (`₹`) with `en-IN` grouping and compact Lakhs (`L`) / Crores (`Cr`) notation.
  - **Geography**: 4 Indian Zones (`West`, `South`, `North`, `East`) across 15 states and 23 major cities (Mumbai, Pune, Bengaluru, Chennai, Hyderabad, New Delhi, Gurugram, Kolkata, Ahmedabad, etc.).
  - **Segments & Payments**: `Consumer`, `Corporate`, and `MSME` segments; `UPI`, `Credit Card`, `Corporate GST Invoice`, `NEFT / RTGS`, and `Debit Card` payment modes.
  - **Seasonality & Unit Economics**: Reflects March financial year-end procurement surges and Oct–Nov Diwali festive peaks, with realistic COGS, fulfillment overhead, and discount-driven margin compression.
- **Power Query-Equivalent Cleaning Pipeline**: Deduplicates `(Order ID, Product)` keys, filters invalid/non-positive entries, enforces types, builds a contiguous `DimDate` calendar table (`1,096` days), and outputs a live data quality audit.

### 12 Live DAX Measures
Every measure updates dynamically under active slicers and cross-filters:
- **Core KPIs**: `Total Sales`, `Total Profit`, `Total Quantity Sold`, `Total Orders` (`DISTINCTCOUNT`)
- **Unit Economics**: `Average Order Value`, `Average Selling Price`, `Profit Margin %`
- **Time Intelligence**: `Monthly Sales`, `Monthly Profit`, `Year-to-Date Sales`, `Previous Month Sales`, `Sales Growth %` (MoM)

### Three Interactive Report Pages + Data & DAX Studio
1. **Page 1 — Sales Overview**: Primary KPI cards, 6-metric DAX time-intelligence ribbon, Monthly/Quarterly/Annual Sales Trend (click-to-cross-filter), Sales vs. Profit & Margin comparison (Over Time / By Category), Category-wise Sales with Sub-Category drill-down, and Region-wise Sales Distribution with State drill-down.
2. **Page 2 — Product Performance**: Inline product search, product/category filters, Top 10 Best-Selling Products, Top 10 Quantity Sold by Product, Category & Sub-Category paired Revenue/Profit chart, Most Profitable vs. Least Profitable SKU leaderboards, and a sortable Product Revenue & Profit Matrix.
3. **Page 3 — Profit & Revenue Analysis**: Profitability KPIs vs. 18% margin target, Monthly/Quarterly/Annual Profit & Margin trends, Discount Impact on Profit across 5 discount bands (`0%` to `>30%`), Category/Sub-Category Margin Analysis, Regional Profitability with State drill-down, Customer Segment Analysis, and a High-Profit vs. Low-Profit Product Quadrant scatter plot (`Star Performer`, `Volume Driver`, `Margin Niche`, `Profit Drain`).
4. **Data, DAX & Power Query View**: Dataset row-count switcher (`20K`–`50K`), Power Query data quality audit, live-evaluated 12-measure DAX formula library with one-click copy, Star Schema relationship diagram (`FactSales` ↔ `DimDate`, `DimProduct`, `DimCustomer`, `DimGeography`), Power Query M & `DimDate` DAX script viewer, and a searchable, paginated explorer of all source records.

### Slicers, Cross-Filtering & Exports
- **Synced Global Slicers**: Fiscal Year (`All`, `2024`, `2025`, `2026`), Start/End Date Range, Category checkboxes, Region zone buttons, and Customer Segment checkboxes—synced across all pages with a removable active-context strip and one-click reset.
- **Exports**: Download the full dataset as CSV (`india_sales_dataset_25000.csv`), multi-sheet Excel (`india_sales_analysis_powerbi_25000.xlsx` containing `FactSales`, `DimDate`, and `DAX_Measures`), or a bundled Power BI Power Query M & DAX script file (`powerbi_model_dax_and_m_scripts.txt`).

---

## 3. Technologies and Tools Used

| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React `19.0.1` | Component-based interactive dashboard UI |
| **Language** | TypeScript `7.0.2` | Strict static typing across data models, DAX engine, and components |
| **Build Tool** | Vite `8.3.0` (`base: './'`) | Fast dev server and static production bundle ready for GitHub Pages |
| **Styling** | Tailwind CSS `4.3.3` (`@tailwindcss/vite`) | Utility-first responsive layout and design system |
| **Data Visualization** | Recharts `3.11.3` | Area, Bar, Composed (Bar + Line), and Scatter interactive charts |
| **Excel Export** | SheetJS (`xlsx` `0.18.5`) | Client-side multi-sheet `.xlsx` workbook generation |
| **Icons** | Lucide React `0.546.0` | Crisp UI affordance icons |
| **Typography** | Google Fonts (`Plus Jakarta Sans`, `DM Sans`, `IBM Plex Mono`) | Display headings, readable UI copy, and tabular numerals |
| **Testing** | Node.js Test Runner (`node:test`) + `tsx` `4.21.0` | Fast deterministic unit tests for dataset integrity and DAX calculations |

> **Note:** The application runs completely client-side in the browser—no backend server or database is required to run or host it.

---

## 4. Project Architecture

The codebase separates pure analytical logic from React rendering so calculations are fast, deterministic, and independently unit-tested:

```text
+-------------------------------------------------------------------------+
|                        1. Data Generation & Prep                        |
|                    (src/analytics/datasetGenerator.ts)                  |
|  Seeded PRNG (Mulberry32) -> 20K–50K Indian Sales Rows -> Deduplicate   |
|  & Validate (Power Query equivalent) -> FactSales + DimDate + QA Report |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                    2. Pure DAX & Aggregation Engine                     |
|         (src/analytics/daxEngine.ts, formatters.ts, types.ts)           |
|  Single-pass Filter Engine -> 12 DAX Measures (incl. PREVIOUSMONTH &    |
|  YTD) -> Time Series, Dimension Drill-Downs, Product Quadrants, Buckets |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                   3. Interactive UI & Export Layer                      |
|         (src/App.tsx, src/components/*, powerBiArtifacts.ts)            |
|  DashboardShell (Nav + Global Slicers + Active Context)                 |
|    ├── Page 1: SalesOverviewPage.tsx                                    |
|    ├── Page 2: ProductPerformancePage.tsx                               |
|    ├── Page 3: ProfitAnalysisPage.tsx                                   |
|    └── Model:  DataModelPage.tsx + CSV / Excel (.xlsx) / M+DAX Exports  |
+-------------------------------------------------------------------------+
```

---

## 5. Folder and File Structure

```text
.
├── .env.example                              # Safe environment variable template
├── .gitignore                                # Ignored build/dependency artifacts
├── index.html                                # HTML entry point & Google Fonts setup
├── metadata.json                             # Application metadata
├── package.json                              # Scripts and project dependencies
├── README.md                                 # Project documentation
├── tsconfig.json                             # TypeScript compiler configuration
├── vite.config.ts                            # Vite configuration (relative base './' for static hosting)
└── src/
    ├── App.tsx                               # Root state, dataset memoization, slicing, and page routing
    ├── index.css                             # Tailwind CSS v4 import, font tokens, tabular-nums helpers
    ├── main.tsx                              # React DOM entry point
    ├── analytics/
    │   ├── datasetGenerator.ts               # Deterministic Indian 20K–50K sales generator & DimDate builder
    │   ├── daxEngine.ts                      # Single-pass slicer engine, 12 DAX measures, and chart aggregations
    │   ├── engine.test.ts                    # Node.js unit tests for data integrity, DAX math, and INR formatters
    │   ├── formatters.ts                     # INR (₹), Lakhs/Crores compact currency, and percentage formatters
    │   ├── powerBiArtifacts.ts               # 12 DAX definitions, Power Query M, DimDate DAX, CSV & XLSX exports
    │   └── types.ts                          # TypeScript interfaces for records, slicers, measures, and charts
    └── components/
        ├── ChartCard.tsx                     # Reusable chart container & tabular-numeral tooltip box
        ├── DashboardShell.tsx                # Sidebar navigation, synced global slicers, top bar, mobile drawer
        ├── EmptyFilterState.tsx              # Empty state with one-click filter reset when 0 rows match
        ├── KpiCard.tsx                       # Single-elevation KPI card component
        └── pages/
            ├── DataModelPage.tsx             # Dataset volume switcher, QA audit, DAX library, Star Schema & grid
            ├── ProductPerformancePage.tsx    # Page 2: Top 10 Sales/Qty, Category drill-down, Profit Matrix
            ├── ProfitAnalysisPage.tsx        # Page 3: Profit trends, Discount impact, Margins, Segments, Scatter
            └── SalesOverviewPage.tsx         # Page 1: KPIs, DAX ribbon, Trends, Category & Region drill-downs
```

---

## 6. Dependencies and Requirements

### System Requirements
- **Node.js**: `v20.x` or later (required for Node's built-in `node:test` runner and Vite 8)
- **Package Manager**: `npm` (included with Node.js)

### Key Runtime Dependencies (`package.json`)
- `react`, `react-dom` — Core UI library
- `recharts` — Interactive responsive SVG charts
- `xlsx` — Client-side Excel (`.xlsx`) workbook export
- `lucide-react` — Interface icons
- `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite` — Styling and build toolchain

### Key Development Dependencies (`package.json`)
- `typescript` — Type checking (`npm run lint`)
- `tailwindcss`, `autoprefixer` — CSS compilation
- `tsx` — Running TypeScript unit tests (`src/analytics/engine.test.ts`)
- `@types/node`, `@types/react`, `@types/react-dom` — Type definitions

---

## 7. Installation and Setup Instructions

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Verify TypeScript types and unit tests** (optional recommended check)
   ```bash
   npm run lint
   npx tsx --test src/analytics/engine.test.ts
   ```

---

## 8. How to Run the Project Locally

### Start the Development Server
```bash
npm run dev
```
The dashboard will start on **`http://localhost:3000`**.

### Build for Production (Static Website / GitHub Pages)
```bash
npm run build
```
This outputs a self-contained static site into the `dist/` directory using relative asset paths (`base: './'` in `vite.config.ts`), so it can be deployed directly to **GitHub Pages**, Netlify, or Vercel without server configuration.

### Preview the Production Build Locally
```bash
npm run preview
```

### Run Unit Tests
```bash
npx tsx --test src/analytics/engine.test.ts
```

### Type-Check the Codebase
```bash
npm run lint
```

---

## 9. Environment Variables Setup

This dashboard runs **100% client-side** and **does not require any API keys, database credentials, or secrets** to run locally or deploy on GitHub Pages.

For projects deployed in hosted environments that inject template variables, a safe `.env.example` template is provided in the repository root:

```env
# GEMINI_API_KEY: Required only if optional server-side Gemini AI routes are added later.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: Optional public URL where the application is hosted.
APP_URL="MY_APP_URL"
```

If you ever add optional environment variables locally:
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your own values inside `.env` (never commit `.env` or real secrets—`.env` is gitignored).

---

## 10. Screenshots

> Replace the placeholder paths below with screenshots captured from your running app (for example, saved under `docs/screenshots/`).

### Page 1 — Sales Overview (KPIs, Monthly Trend, Category & Region Drill-Downs)
![Sales Overview Dashboard](docs/screenshots/sales-overview.png)

### Page 2 — Product Performance (Top 10 Sales, Units Sold, Profitability Matrix)
![Product Performance Dashboard](docs/screenshots/product-performance.png)

### Page 3 — Profit & Revenue Analysis (Discount Impact, Margin Analysis & Quadrant Scatter)
![Profit and Revenue Analysis Dashboard](docs/screenshots/profit-revenue.png)

### Data Preparation, Star Schema & Live DAX Studio
![Data Model and DAX Studio](docs/screenshots/data-dax-model.png)

---

## 11. Future Improvements

- **Custom CSV / Excel Upload**: Allow users to drag-and-drop their own sales CSV or `.xlsx` file and map columns directly into the live dashboard engine.
- **India Interactive Choropleth Map**: Add an SVG GeoJSON map of Indian states for geographic revenue and margin visualization.
- **Saved Filter Bookmarks & Shareable URLs**: Sync active slicer states to URL query parameters so filtered views can be bookmarked or shared.
- **Light / Dark Theme Toggle**: Add a dual-theme switch with full contrast-paired palettes for charts and tables.
- **PDF Executive Snapshot Export**: Export a formatted print/PDF summary of the current filtered report page.

---

## 12. Author and Contributions

- **Author**: `<Your Name>` — [GitHub Profile](https://github.com/<your-username>)

### Contributing
Contributions, bug reports, and feature suggestions are welcome:
1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/your-feature`).
3. Commit your changes with clear messages (`git commit -m "Add feature description"`).
4. Run `npm run lint` and `npx tsx --test src/analytics/engine.test.ts` to verify everything passes.
5. Open a Pull Request describing your changes.
