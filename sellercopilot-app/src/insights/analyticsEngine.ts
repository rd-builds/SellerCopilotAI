// ============================================================================
// ANALYTICS ENGINE — Pure TypeScript, no UI dependencies
// Processes raw CSV text into structured sales analytics data
// Never generates synthetic/demo data — all numbers come from parsed CSV rows
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CSVRow {
  date: Date | null;
  product: string;
  category: string;
  units: number;
  revenue: number;
  raw: Record<string, string>;
}

export interface ParsedCSVResult {
  rows: CSVRow[];
  totalRows: number;
  hasDateColumn: boolean;
  hasProductColumn: boolean;
  hasCategoryColumn: boolean;
  hasRevenueColumn: boolean;
  hasUnitsColumn: boolean;
  detectedColumns: {
    date: string | null;
    product: string | null;
    category: string | null;
    units: string | null;
    revenue: string | null;
  };
  errors: string[];
  warnings: string[];
}

export interface PeriodDataPoint {
  label: string;    // "Jan 2024", "Week 23", etc.
  revenue: number;
  orders: number;
  sortKey: string;  // ISO-sortable string for ordering
}

export interface SalesTrendsResult {
  monthly: PeriodDataPoint[];
  weekly: PeriodDataPoint[];
  totalRevenue: number;
  totalOrders: number;
  bestMonth: PeriodDataPoint | null;
  worstMonth: PeriodDataPoint | null;
  momGrowthPct: number | null;  // Month-over-month growth % (last 2 months)
  periodComparison: {
    '7D': { revenue: number; orders: number };
    '30D': { revenue: number; orders: number };
    '90D': { revenue: number; orders: number };
  };
  hasDateData: boolean;
}

export interface ProductStats {
  name: string;
  category: string;
  units: number;
  revenue: number;
  pctOfTotal: number;
  trend: 'up' | 'down' | 'flat'; // based on first-half vs second-half of data
  revenueByPeriod?: { label: string; revenue: number }[]; // monthly breakdown if dates available
}

export interface ProductPerformanceResult {
  products: ProductStats[];
  categories: { name: string; revenue: number; units: number; pctOfTotal: number }[];
  totalRevenue: number;
  totalUnits: number;
  topProduct: ProductStats | null;
  bottomProduct: ProductStats | null;
  decliningProducts: ProductStats[];
  hasProductData: boolean;
  hasCategoryData: boolean;
}

export interface InsightsPromptData {
  trendsResult: SalesTrendsResult;
  productResult: ProductPerformanceResult;
}

// ---------------------------------------------------------------------------
// Date Parsing
// ---------------------------------------------------------------------------

function parseDate(raw: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const s = raw.trim();

  // ISO: 2024-01-15 or 2024/01/15
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  // US: 01/15/2024 or 1/15/2024
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2]));

  // EU: 15-01-2024 or 15.01.2024
  m = s.match(/^(\d{1,2})[-.](\d{1,2})[-.](\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

  // "Jan 2024", "January 2024"
  const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  m = s.match(/^([a-zA-Z]+)\s+(\d{4})/);
  if (m) {
    const mon = monthNames.indexOf(m[1].toLowerCase().slice(0, 3));
    if (mon >= 0) return new Date(Number(m[2]), mon, 1);
  }

  // "2024-01" or "2024-W23"
  m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, 1);

  // Try native parse as a last resort
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d;

  return null;
}

function isoWeekLabel(d: Date): string {
  // Returns "Week WW YYYY"
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const startOfWeek1 = new Date(jan4);
  startOfWeek1.setDate(jan4.getDate() - (jan4.getDay() || 7) + 1);
  const diff = d.getTime() - startOfWeek1.getTime();
  const week = Math.floor(diff / (7 * 86400000)) + 1;
  return `Wk ${String(week).padStart(2, '0')} ${d.getFullYear()}`;
}

function monthLabel(d: Date): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

function monthSortKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function weekSortKey(d: Date): string {
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const startOfWeek1 = new Date(jan4);
  startOfWeek1.setDate(jan4.getDate() - (jan4.getDay() || 7) + 1);
  const diff = d.getTime() - startOfWeek1.getTime();
  const week = Math.floor(diff / (7 * 86400000)) + 1;
  return `${d.getFullYear()}-${String(week).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Column Detection Helpers
// ---------------------------------------------------------------------------

function detectColumn(headers: string[], patterns: RegExp[]): string | null {
  for (const h of headers) {
    for (const p of patterns) {
      if (p.test(h.toLowerCase())) return h;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// CSV Parser
// ---------------------------------------------------------------------------

export function parseCSV(text: string): ParsedCSVResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!text || !text.trim()) {
    return {
      rows: [],
      totalRows: 0,
      hasDateColumn: false,
      hasProductColumn: false,
      hasCategoryColumn: false,
      hasRevenueColumn: false,
      hasUnitsColumn: false,
      detectedColumns: { date: null, product: null, category: null, units: null, revenue: null },
      errors: ['File is empty'],
      warnings: [],
    };
  }

  // Split lines, handle \r\n and \n
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) {
    return {
      rows: [],
      totalRows: 0,
      hasDateColumn: false,
      hasProductColumn: false,
      hasCategoryColumn: false,
      hasRevenueColumn: false,
      hasUnitsColumn: false,
      detectedColumns: { date: null, product: null, category: null, units: null, revenue: null },
      errors: ['CSV must have a header row and at least one data row'],
      warnings: [],
    };
  }

  // Parse header
  const headerLine = lines[0];
  const headers = splitCSVLine(headerLine);

  // Detect columns
  const dateCol = detectColumn(headers, [
    /^date/, /date$/, /^time/, /month/, /week/, /day/, /period/, /created/, /order.?date/, /sale.?date/,
  ]);
  const productCol = detectColumn(headers, [
    /^product/, /product.?name/, /^name$/, /^sku/, /^item/, /^title/,
  ]);
  const categoryCol = detectColumn(headers, [
    /^cat/, /category/, /^type$/, /^dept/, /department/,
  ]);
  const unitsCol = detectColumn(headers, [
    /^unit/, /^qty/, /^quantity/, /^orders$/, /^sold/, /^count/, /items.?sold/, /units.?sold/,
  ]);
  const revenueCol = detectColumn(headers, [
    /^rev/, /^sales$/, /^total/, /^amount/, /^gross/, /^income/, /revenue/, /sales.?amount/, /total.?sales/,
  ]);

  if (!productCol && !revenueCol && !unitsCol) {
    errors.push(
      'Could not detect required columns. Expected columns like: product, name, sku, revenue, sales, units, qty.'
    );
  }

  if (!revenueCol && !unitsCol) {
    warnings.push('No revenue or units column found — analytics may be limited.');
  }

  if (!dateCol) {
    warnings.push(
      'No date column detected. Trend analysis requires a date, month, or week column.'
    );
  }

  const colIndex = (name: string | null): number =>
    name ? headers.indexOf(name) : -1;

  const dateIdx = colIndex(dateCol);
  const productIdx = colIndex(productCol);
  const categoryIdx = colIndex(categoryCol);
  const unitsIdx = colIndex(unitsCol);
  const revenueIdx = colIndex(revenueCol);

  const rows: CSVRow[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cells = splitCSVLine(line);
    const raw: Record<string, string> = {};
    headers.forEach((h, idx) => {
      raw[h] = cells[idx]?.trim() ?? '';
    });

    const dateStr = dateIdx >= 0 ? (cells[dateIdx] ?? '').trim() : '';
    const date = parseDate(dateStr);

    const productStr = productIdx >= 0 ? (cells[productIdx] ?? '').trim() : '';
    const categoryStr = categoryIdx >= 0 ? (cells[categoryIdx] ?? '').trim() : '';

    const unitsRaw = unitsIdx >= 0 ? (cells[unitsIdx] ?? '').trim() : '';
    const revenueRaw = revenueIdx >= 0 ? (cells[revenueIdx] ?? '').trim() : '';

    const units = parseNumber(unitsRaw);
    const revenue = parseNumber(revenueRaw);

    // Skip rows where both units and revenue are 0 and no product name
    if (units === 0 && revenue === 0 && !productStr) {
      skipped++;
      continue;
    }

    rows.push({ date, product: productStr || 'Unknown', category: categoryStr, units, revenue, raw });
  }

  if (skipped > 0) {
    warnings.push(`Skipped ${skipped} empty or zero-value rows.`);
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push('No valid data rows found after parsing.');
  }

  return {
    rows,
    totalRows: rows.length,
    hasDateColumn: !!dateCol,
    hasProductColumn: !!productCol,
    hasCategoryColumn: !!categoryCol,
    hasRevenueColumn: !!revenueCol,
    hasUnitsColumn: !!unitsCol,
    detectedColumns: {
      date: dateCol,
      product: productCol,
      category: categoryCol,
      units: unitsCol,
      revenue: revenueCol,
    },
    errors,
    warnings,
  };
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function parseNumber(raw: string): number {
  if (!raw) return 0;
  // Remove currency symbols, commas, whitespace
  const cleaned = raw.replace(/[$£€,\s]/g, '').trim();
  const n = parseFloat(cleaned);
  return isNaN(n) || n < 0 ? 0 : n;
}

// ---------------------------------------------------------------------------
// Sales Trends
// ---------------------------------------------------------------------------

export function computeSalesTrends(rows: CSVRow[]): SalesTrendsResult {
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalOrders = rows.reduce((s, r) => s + r.units, 0);

  const hasDateData = rows.some((r) => r.date !== null);

  // Monthly aggregation
  const monthMap = new Map<string, { label: string; revenue: number; orders: number; sortKey: string }>();
  const weekMap = new Map<string, { label: string; revenue: number; orders: number; sortKey: string }>();

  for (const row of rows) {
    if (!row.date) continue;

    // Monthly
    const mKey = monthSortKey(row.date);
    const mLabel = monthLabel(row.date);
    if (!monthMap.has(mKey)) monthMap.set(mKey, { label: mLabel, revenue: 0, orders: 0, sortKey: mKey });
    const mo = monthMap.get(mKey)!;
    mo.revenue += row.revenue;
    mo.orders += row.units;

    // Weekly
    const wKey = weekSortKey(row.date);
    const wLabel = isoWeekLabel(row.date);
    if (!weekMap.has(wKey)) weekMap.set(wKey, { label: wLabel, revenue: 0, orders: 0, sortKey: wKey });
    const wo = weekMap.get(wKey)!;
    wo.revenue += row.revenue;
    wo.orders += row.units;
  }

  const monthly: PeriodDataPoint[] = Array.from(monthMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );
  const weekly: PeriodDataPoint[] = Array.from(weekMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );

  // Best / worst month
  let bestMonth: PeriodDataPoint | null = null;
  let worstMonth: PeriodDataPoint | null = null;
  if (monthly.length > 0) {
    bestMonth = monthly.reduce((best, m) => (m.revenue > best.revenue ? m : best), monthly[0]);
    worstMonth = monthly.reduce((worst, m) => (m.revenue < worst.revenue ? m : worst), monthly[0]);
  }

  // MoM growth (last two months)
  let momGrowthPct: number | null = null;
  if (monthly.length >= 2) {
    const prev = monthly[monthly.length - 2].revenue;
    const curr = monthly[monthly.length - 1].revenue;
    if (prev > 0) {
      momGrowthPct = ((curr - prev) / prev) * 100;
    }
  }

  // Period comparisons — count revenue from rows within last N days
  const now = rows
    .filter((r) => r.date !== null)
    .reduce((latest, r) => (r.date!.getTime() > latest ? r.date!.getTime() : latest), 0);

  function periodRevenue(days: number): { revenue: number; orders: number } {
    if (!now) return { revenue: 0, orders: 0 };
    const cutoff = now - days * 86400000;
    const filtered = rows.filter((r) => r.date && r.date.getTime() >= cutoff);
    return {
      revenue: filtered.reduce((s, r) => s + r.revenue, 0),
      orders: filtered.reduce((s, r) => s + r.units, 0),
    };
  }

  return {
    monthly,
    weekly,
    totalRevenue,
    totalOrders,
    bestMonth,
    worstMonth,
    momGrowthPct,
    periodComparison: {
      '7D': hasDateData ? periodRevenue(7) : { revenue: 0, orders: 0 },
      '30D': hasDateData ? periodRevenue(30) : { revenue: 0, orders: 0 },
      '90D': hasDateData ? periodRevenue(90) : { revenue: 0, orders: 0 },
    },
    hasDateData,
  };
}

// ---------------------------------------------------------------------------
// Product Performance
// ---------------------------------------------------------------------------

export function computeProductPerformance(rows: CSVRow[]): ProductPerformanceResult {
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalUnits = rows.reduce((s, r) => s + r.units, 0);

  const hasProductData = rows.some((r) => r.product && r.product !== 'Unknown');
  const hasCategoryData = rows.some((r) => !!r.category);

  // Product aggregation — also track half-period trend
  const productMap = new Map<
    string,
    {
      name: string;
      category: string;
      units: number;
      revenue: number;
      firstHalfRevenue: number;
      secondHalfRevenue: number;
      rowCount: number;
    }
  >();

  // Sort rows by date for trend analysis
  const sorted = [...rows].sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.getTime() - b.date.getTime();
  });
  const half = Math.floor(sorted.length / 2);

  sorted.forEach((row, idx) => {
    const key = row.product || 'Unknown';
    if (!productMap.has(key)) {
      productMap.set(key, {
        name: key,
        category: row.category || '',
        units: 0,
        revenue: 0,
        firstHalfRevenue: 0,
        secondHalfRevenue: 0,
        rowCount: 0,
      });
    }
    const p = productMap.get(key)!;
    p.units += row.units;
    p.revenue += row.revenue;
    p.rowCount++;
    if (idx < half) p.firstHalfRevenue += row.revenue;
    else p.secondHalfRevenue += row.revenue;
    // Use the first seen category
    if (!p.category && row.category) p.category = row.category;
  });

  const products: ProductStats[] = Array.from(productMap.values())
    .map((p) => {
      let trend: 'up' | 'down' | 'flat' = 'flat';
      if (p.firstHalfRevenue > 0 || p.secondHalfRevenue > 0) {
        const delta = p.secondHalfRevenue - p.firstHalfRevenue;
        const threshold = (p.firstHalfRevenue + p.secondHalfRevenue) * 0.05; // 5% threshold
        if (delta > threshold) trend = 'up';
        else if (delta < -threshold) trend = 'down';
      }
      return {
        name: p.name,
        category: p.category,
        units: p.units,
        revenue: p.revenue,
        pctOfTotal: totalRevenue > 0 ? (p.revenue / totalRevenue) * 100 : 0,
        trend,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  // Category aggregation
  const categoryMap = new Map<string, { name: string; revenue: number; units: number }>();
  for (const row of rows) {
    if (!row.category) continue;
    if (!categoryMap.has(row.category)) {
      categoryMap.set(row.category, { name: row.category, revenue: 0, units: 0 });
    }
    const c = categoryMap.get(row.category)!;
    c.revenue += row.revenue;
    c.units += row.units;
  }

  const categories = Array.from(categoryMap.values())
    .map((c) => ({
      ...c,
      pctOfTotal: totalRevenue > 0 ? (c.revenue / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProduct = products.length > 0 ? products[0] : null;
  const bottomProduct = products.length > 1 ? products[products.length - 1] : null;
  const decliningProducts = products.filter((p) => p.trend === 'down');

  return {
    products,
    categories,
    totalRevenue,
    totalUnits,
    topProduct,
    bottomProduct,
    decliningProducts,
    hasProductData,
    hasCategoryData,
  };
}

// ---------------------------------------------------------------------------
// AI Prompt Builder
// ---------------------------------------------------------------------------

export function buildInsightsPrompt(trends: SalesTrendsResult, products: ProductPerformanceResult): string {
  const lines: string[] = [
    'You are a business intelligence analyst for an e-commerce seller.',
    'Analyze the following real sales data and provide actionable insights.',
    'Be specific, refer to the actual numbers, and give concrete recommendations.',
    '',
    '=== SALES OVERVIEW ===',
    `Total Revenue: $${trends.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    `Total Units Sold: ${trends.totalOrders.toLocaleString()}`,
  ];

  if (trends.bestMonth) {
    lines.push(
      `Best Month: ${trends.bestMonth.label} — $${trends.bestMonth.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} revenue, ${trends.bestMonth.orders} orders`
    );
  }
  if (trends.worstMonth) {
    lines.push(
      `Worst Month: ${trends.worstMonth.label} — $${trends.worstMonth.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} revenue, ${trends.worstMonth.orders} orders`
    );
  }
  if (trends.momGrowthPct !== null) {
    const sign = trends.momGrowthPct >= 0 ? '+' : '';
    lines.push(`Month-over-Month Growth (last 2 months): ${sign}${trends.momGrowthPct.toFixed(1)}%`);
  }

  if (trends.monthly.length > 0) {
    lines.push('', '=== MONTHLY REVENUE TREND ===');
    trends.monthly.forEach((m) => {
      lines.push(
        `  ${m.label}: $${m.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${m.orders} orders)`
      );
    });
  }

  if (products.products.length > 0) {
    lines.push('', '=== PRODUCT PERFORMANCE ===');
    products.products.slice(0, 10).forEach((p) => {
      const trendStr = p.trend === 'up' ? '↑ Growing' : p.trend === 'down' ? '↓ Declining' : '→ Stable';
      lines.push(
        `  ${p.name}: ${p.units} units, $${p.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} revenue (${p.pctOfTotal.toFixed(1)}% of total) — ${trendStr}${p.category ? `, Category: ${p.category}` : ''}`
      );
    });
  }

  if (products.categories.length > 0) {
    lines.push('', '=== CATEGORY BREAKDOWN ===');
    products.categories.slice(0, 6).forEach((c) => {
      lines.push(
        `  ${c.name}: $${c.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} revenue, ${c.units} units (${c.pctOfTotal.toFixed(1)}% of total)`
      );
    });
  }

  if (products.decliningProducts.length > 0) {
    lines.push(
      '',
      `=== DECLINING PRODUCTS (${products.decliningProducts.length}) ===`,
      products.decliningProducts.map((p) => `  - ${p.name}`).join('\n')
    );
  }

  lines.push(
    '',
    '=== REQUESTED ANALYSIS ===',
    'Please provide:',
    '1. Key observations about the revenue trends and what they indicate.',
    '2. Which products deserve more marketing attention and why.',
    '3. The most important opportunity this seller should act on immediately.',
    '4. One concrete action to address the worst-performing area.',
    '5. Overall business health assessment (1-2 sentences).',
    '',
    'Format your response with clear section headers. Be direct and specific.'
  );

  return lines.join('\n');
}
