import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Upload,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Loader2,
  AlertCircle,
  FileSpreadsheet,
  ArrowLeft,
  CheckCircle2,
  BarChart3,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import {
  parseCSV,
  computeSalesTrends,
  computeProductPerformance,
  buildInsightsPrompt,
  type ParsedCSVResult,
  type SalesTrendsResult,
  type ProductPerformanceResult,
} from './analyticsEngine';

// ============================================================================
// Types
// ============================================================================

interface InsightsWorkspaceProps {
  onClose: () => void;
}

type Tab = 'trends' | 'products' | 'ai';

// ============================================================================
// Helpers
// ============================================================================

function fmt(n: number, decimals = 0): string {
  return n.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtRev(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${fmt(n, 2)}`;
}

// ============================================================================
// Sub-components: SVG Charts
// ============================================================================

function RevenueBarChart({ data }: { data: { label: string; revenue: number }[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 font-mono text-[11px] text-[#52525B]">
        NO DATE DATA AVAILABLE
      </div>
    );
  }

  const svgW = 600;
  const svgH = 160;
  const padL = 56;
  const padR = 20;
  const padT = 16;
  const padB = 32;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const barCount = data.length;
  const totalSlotW = chartW / barCount;
  const barW = Math.max(8, Math.min(32, totalSlotW * 0.6));

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ height: '180px' }}>
      {/* Y-axis grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
        const y = padT + chartH * (1 - frac);
        return (
          <g key={frac}>
            <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#E2E3E8" strokeWidth={frac === 0 ? 1 : 0.5} strokeDasharray={frac === 0 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 4} textAnchor="end" fontSize={9} fill="#52525B" fontFamily="JetBrains Mono, monospace">
              {fmtRev(maxRev * frac)}
            </text>
          </g>
        );
      })}

      {/* Bars */}
      {data.map((d, i) => {
        const x = padL + i * totalSlotW + totalSlotW / 2 - barW / 2;
        const barH = (d.revenue / maxRev) * chartH;
        const y = padT + chartH - barH;
        const isHov = hovered === i;
        return (
          <g key={d.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              fill={isHov ? '#4F46E5' : '#09090B'}
              rx={2}
              className="transition-colors"
            />
            <text
              x={x + barW / 2}
              y={svgH - 4}
              textAnchor="middle"
              fontSize={8}
              fill="#52525B"
              fontFamily="JetBrains Mono, monospace"
              transform={barCount > 8 ? `rotate(-35, ${x + barW / 2}, ${svgH - 4})` : undefined}
            >
              {d.label}
            </text>
            {isHov && (
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize={9}
                fill="#4F46E5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight={600}
              >
                {fmtRev(d.revenue)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function WeeklyTrendChart({ data }: { data: { label: string; revenue: number }[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.revenue), 1);

  const svgW = 600;
  const svgH = 140;
  const padL = 56;
  const padR = 20;
  const padT = 16;
  const padB = 28;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;

  const pts = data.map((d, i) => {
    const stepX = data.length > 1 ? chartW / (data.length - 1) : 0;
    const x = padL + i * stepX;
    const y = padT + chartH - (d.revenue / (maxVal * 1.1)) * chartH;
    return { ...d, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + chartH} L ${pts[0].x.toFixed(1)} ${padT + chartH} Z`
      : '';

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 font-mono text-[11px] text-[#52525B]">
        NO DATE DATA AVAILABLE
      </div>
    );
  }

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ height: '160px' }}>
      <defs>
        <linearGradient id="insightWkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[padT, padT + chartH * 0.33, padT + chartH * 0.67, padT + chartH].map((y, idx) => (
        <line key={y} x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#E2E3E8" strokeWidth={idx === 3 ? 1 : 0.5} strokeDasharray={idx === 3 ? undefined : '3 3'} />
      ))}

      <path d={areaPath} fill="url(#insightWkGrad)" />
      <path d={linePath} fill="none" stroke="#2563EB" strokeWidth={1.5} />

      {pts.map((pt, i) => (
        <g key={pt.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
          <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
          <circle
            cx={pt.x}
            cy={pt.y}
            r={hovered === i ? 4 : 2.5}
            fill={hovered === i ? '#2563EB' : '#fff'}
            stroke="#2563EB"
            strokeWidth={1.5}
          />
          {hovered === i && (
            <text x={pt.x} y={pt.y - 8} textAnchor="middle" fontSize={9} fill="#2563EB" fontFamily="JetBrains Mono, monospace" fontWeight={600}>
              {fmtRev(pt.revenue)}
            </text>
          )}
        </g>
      ))}

      {/* Show first and last label */}
      {pts.length > 0 && (
        <>
          <text x={pts[0].x} y={svgH - 2} textAnchor="middle" fontSize={8} fill="#52525B" fontFamily="JetBrains Mono, monospace">{pts[0].label}</text>
          {pts.length > 1 && (
            <text x={pts[pts.length - 1].x} y={svgH - 2} textAnchor="middle" fontSize={8} fill="#52525B" fontFamily="JetBrains Mono, monospace">{pts[pts.length - 1].label}</text>
          )}
        </>
      )}
    </svg>
  );
}

// ============================================================================
// Tab 1: Sales Trends
// ============================================================================

function SalesTrendsTab({ trends, parsed }: { trends: SalesTrendsResult; parsed: ParsedCSVResult }) {
  const [period, setPeriod] = useState<'7D' | '30D' | '90D'>('30D');

  const momColor =
    trends.momGrowthPct === null
      ? 'text-[#52525B]'
      : trends.momGrowthPct >= 0
      ? 'text-emerald-700'
      : 'text-red-600';

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCell label="Total Revenue" value={fmtRev(trends.totalRevenue)} sub="ALL PERIODS" />
        <KpiCell label="Total Orders" value={fmt(trends.totalOrders)} sub="UNITS SOLD" />
        <KpiCell
          label="Best Month"
          value={trends.bestMonth ? trends.bestMonth.label : '—'}
          sub={trends.bestMonth ? fmtRev(trends.bestMonth.revenue) : 'NO DATE DATA'}
          accent
        />
        <KpiCell
          label="MoM Growth"
          value={
            trends.momGrowthPct !== null
              ? `${trends.momGrowthPct >= 0 ? '+' : ''}${trends.momGrowthPct.toFixed(1)}%`
              : '—'
          }
          sub="LAST 2 MONTHS"
          valueClass={momColor}
        />
      </div>

      {/* Period comparison */}
      {trends.hasDateData && (
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">PERIOD COMPARISON</span>
            <div className="inline-flex border border-[#E2E3E8] rounded-[3px] overflow-hidden">
              {(['7D', '30D', '90D'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setPeriod(tf)}
                  className={`font-mono text-[10.5px] px-2.5 py-1 transition cursor-pointer ${
                    period === tf ? 'bg-[#09090B] text-white' : 'bg-white text-[#52525B] hover:text-[#09090B]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="font-mono text-[10.5px] text-[#52525B] uppercase tracking-wider mb-1">Revenue</div>
              <div className="font-display font-semibold text-[22px] tracking-[-0.03em] text-[#09090B]">
                {fmtRev(trends.periodComparison[period].revenue)}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10.5px] text-[#52525B] uppercase tracking-wider mb-1">Orders</div>
              <div className="font-display font-semibold text-[22px] tracking-[-0.03em] text-[#09090B]">
                {fmt(trends.periodComparison[period].orders)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Revenue Chart */}
      <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
        <div className="mb-4">
          <h3 className="font-display font-semibold text-[15px] text-[#09090B]">Monthly Revenue</h3>
          <p className="font-mono text-[11px] text-[#52525B] mt-0.5">Bar chart — hover to inspect</p>
        </div>
        {!trends.hasDateData ? (
          <NodataMessage message="No date column detected. Upload a CSV with a date, month, or period column to see trend charts." />
        ) : trends.monthly.length === 0 ? (
          <NodataMessage message="No monthly data could be computed from the uploaded file." />
        ) : (
          <RevenueBarChart data={trends.monthly} />
        )}
      </div>

      {/* Weekly Trend Chart */}
      {trends.hasDateData && trends.weekly.length > 1 && (
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
          <div className="mb-4">
            <h3 className="font-display font-semibold text-[15px] text-[#09090B]">Weekly Revenue Trend</h3>
            <p className="font-mono text-[11px] text-[#52525B] mt-0.5">Line chart — {trends.weekly.length} weeks of data</p>
          </div>
          <WeeklyTrendChart data={trends.weekly} />
        </div>
      )}

      {/* Best / Worst months */}
      {trends.monthly.length >= 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-emerald-700 mb-2 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> BEST MONTH
            </div>
            <div className="font-display font-semibold text-[20px] tracking-[-0.03em] text-[#09090B]">
              {trends.bestMonth?.label ?? '—'}
            </div>
            {trends.bestMonth && (
              <>
                <div className="font-mono text-[12px] text-[#52525B] mt-1">
                  Revenue: {fmtRev(trends.bestMonth.revenue)}
                </div>
                <div className="font-mono text-[11px] text-[#52525B]">
                  Orders: {fmt(trends.bestMonth.orders)}
                </div>
              </>
            )}
          </div>

          <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#4F46E5] mb-2 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5" /> WORST MONTH
            </div>
            <div className="font-display font-semibold text-[20px] tracking-[-0.03em] text-[#09090B]">
              {trends.worstMonth?.label ?? '—'}
            </div>
            {trends.worstMonth && (
              <>
                <div className="font-mono text-[12px] text-[#52525B] mt-1">
                  Revenue: {fmtRev(trends.worstMonth.revenue)}
                </div>
                <div className="font-mono text-[11px] text-[#52525B]">
                  Orders: {fmt(trends.worstMonth.orders)}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Column detection info */}
      <div className="bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] p-4">
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-2">DETECTED COLUMNS</div>
        <div className="flex flex-wrap gap-2">
          {(['date', 'product', 'category', 'units', 'revenue'] as const).map((col) => {
            const detected = parsed.detectedColumns[col];
            return (
              <span
                key={col}
                className={`font-mono text-[10px] px-2 py-0.5 rounded-[2px] border ${
                  detected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#E2E3E8] bg-[#F4F4F6] text-[#52525B]'
                }`}
              >
                {col.toUpperCase()}{detected ? `: ${detected}` : ' — not found'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Tab 2: Product Performance
// ============================================================================

function ProductPerformanceTab({ products }: { products: ProductPerformanceResult }) {
  const maxRev = Math.max(...products.products.map((p) => p.revenue), 1);

  if (!products.hasProductData) {
    return (
      <NodataMessage message="No product column detected. Upload a CSV with a product, name, or SKU column to see product analytics." />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCell label="Products" value={fmt(products.products.length)} sub="UNIQUE SKUS" />
        <KpiCell label="Total Revenue" value={fmtRev(products.totalRevenue)} sub="ALL PRODUCTS" />
        <KpiCell label="Best Product" value={products.topProduct?.name ?? '—'} sub={products.topProduct ? fmtRev(products.topProduct.revenue) : ''} accent />
        <KpiCell label="Declining" value={fmt(products.decliningProducts.length)} sub="PRODUCTS NEED FOCUS" valueClass={products.decliningProducts.length > 0 ? 'text-[#4F46E5]' : undefined} />
      </div>

      {/* Horizontal bar chart */}
      <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
        <h3 className="font-display font-semibold text-[15px] text-[#09090B] mb-1">Product Revenue</h3>
        <p className="font-mono text-[11px] text-[#52525B] mb-5">Revenue contribution per product</p>
        <div className="space-y-3.5">
          {products.products.slice(0, 15).map((p) => {
            const widthPct = Math.max(4, Math.round((p.revenue / maxRev) * 100));
            const isTop = p.name === products.topProduct?.name;
            const isDecl = p.trend === 'down';
            return (
              <div key={p.name}>
                <div className="flex justify-between items-center text-[12.5px] mb-1.5">
                  <span className={`font-medium flex items-center gap-1.5 ${isTop ? 'text-[#09090B]' : isDecl ? 'text-[#4F46E5]' : 'text-[#09090B]'}`}>
                    {p.name}
                    {isTop && <span className="font-mono text-[9px] px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-[2px]">TOP</span>}
                    {isDecl && <span className="font-mono text-[9px] px-1.5 py-0.5 bg-[#4F46E5]/10 border border-[#4F46E5]/20 text-[#4F46E5] rounded-[2px]">DECLINING</span>}
                  </span>
                  <span className="font-mono text-[11px] text-[#52525B]">{fmtRev(p.revenue)}</span>
                </div>
                <div className={`w-full h-2 rounded-[2px] overflow-hidden border ${isDecl ? 'bg-[#4F46E5]/8 border-[#4F46E5]/20' : 'bg-[#F4F4F6] border-[#E2E3E8]/70'}`}>
                  <div
                    className={`h-full rounded-[2px] transition-all duration-500 ${isTop ? 'bg-emerald-600' : isDecl ? 'bg-[#4F46E5]' : 'bg-[#09090B]/75'}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Product table */}
      <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E3E8]">
          <h3 className="font-display font-semibold text-[15px] text-[#09090B]">Product Detail Table</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="border-b border-[#E2E3E8] bg-[#FAFAFB]">
                <th className="text-left font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-5 py-3">Product</th>
                {products.hasCategoryData && (
                  <th className="text-left font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-3 py-3">Category</th>
                )}
                <th className="text-right font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-3 py-3">Units</th>
                <th className="text-right font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-3 py-3">Revenue</th>
                <th className="text-right font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-3 py-3">% Total</th>
                <th className="text-center font-mono text-[10px] uppercase tracking-wider text-[#52525B] px-3 py-3">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E3E8]">
              {products.products.map((p, i) => (
                <tr key={p.name} className={i % 2 === 1 ? 'bg-[#FAFAFB]' : 'bg-white'}>
                  <td className="px-5 py-3 font-medium text-[#09090B]">{p.name}</td>
                  {products.hasCategoryData && (
                    <td className="px-3 py-3 font-mono text-[11px] text-[#52525B]">{p.category || '—'}</td>
                  )}
                  <td className="px-3 py-3 text-right font-mono text-[11px] text-[#52525B]">{fmt(p.units)}</td>
                  <td className="px-3 py-3 text-right font-mono text-[11px] text-[#09090B] font-medium">{fmtRev(p.revenue)}</td>
                  <td className="px-3 py-3 text-right font-mono text-[11px] text-[#52525B]">{p.pctOfTotal.toFixed(1)}%</td>
                  <td className="px-3 py-3 text-center">
                    {p.trend === 'up' && <TrendingUp className="w-3.5 h-3.5 text-emerald-600 inline" />}
                    {p.trend === 'down' && <TrendingDown className="w-3.5 h-3.5 text-[#4F46E5] inline" />}
                    {p.trend === 'flat' && <Minus className="w-3.5 h-3.5 text-[#52525B] inline" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category breakdown */}
      {products.hasCategoryData && products.categories.length > 0 && (
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-5">
          <h3 className="font-display font-semibold text-[15px] text-[#09090B] mb-4">Category Breakdown</h3>
          <div className="space-y-3">
            {products.categories.map((cat) => {
              const maxCatRev = Math.max(...products.categories.map((c) => c.revenue), 1);
              const pct = Math.max(4, Math.round((cat.revenue / maxCatRev) * 100));
              return (
                <div key={cat.name}>
                  <div className="flex justify-between text-[12.5px] mb-1">
                    <span className="font-medium text-[#09090B]">{cat.name}</span>
                    <span className="font-mono text-[11px] text-[#52525B]">{fmtRev(cat.revenue)} · {cat.pctOfTotal.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F4F4F6] border border-[#E2E3E8]/70 rounded-[2px] overflow-hidden">
                    <div className="h-full bg-[#2563EB]/70 rounded-[2px] transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Tab 3: AI Insights
// ============================================================================

function AIInsightsTab({
  trends,
  products,
  hasData,
}: {
  trends: SalesTrendsResult;
  products: ProductPerformanceResult;
  hasData: boolean;
}) {
  const [aiText, setAiText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ran, setRan] = useState(false);

  const metricsIncluded = useMemo(() => {
    const items: string[] = [];
    if (trends.totalRevenue > 0) items.push(`Revenue: ${fmtRev(trends.totalRevenue)}`);
    if (trends.totalOrders > 0) items.push(`Orders: ${fmt(trends.totalOrders)}`);
    if (trends.monthly.length > 0) items.push(`${trends.monthly.length} months of data`);
    if (products.products.length > 0) items.push(`${products.products.length} products`);
    if (products.categories.length > 0) items.push(`${products.categories.length} categories`);
    return items;
  }, [trends, products]);

  const handleAnalyze = useCallback(async () => {
    if (!hasData) return;
    setLoading(true);
    setError('');
    setAiText('');
    setRan(false);

    const prompt = buildInsightsPrompt(trends, products);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();

      if (!res.ok) {
        const errType = data.error || 'UNKNOWN';
        const msg = data.message || 'AI request failed';
        if (errType === 'INVALID_API_KEY') setError('API key is invalid or missing. Check GEMINI_API_KEY in .env.local.');
        else if (errType === 'RATE_LIMIT_EXCEEDED') setError('Rate limit reached. Wait a moment and try again.');
        else if (errType === 'MODEL_UNAVAILABLE') setError('The AI model is temporarily unavailable. Try again shortly.');
        else setError(msg);
        return;
      }

      const text = data.text || data.output || data.result || '';
      if (!text) {
        setError('AI returned an empty response. Try regenerating.');
        return;
      }
      setAiText(text);
      setRan(true);
    } catch (err) {
      setError('Could not connect to the AI server. Make sure the dev server is running (npm run dev).');
    } finally {
      setLoading(false);
    }
  }, [trends, products, hasData]);

  if (!hasData) {
    return <NodataMessage message="Upload a CSV file to enable AI analysis. The AI will analyze your real sales data and provide actionable recommendations." />;
  }

  return (
    <div className="space-y-5">
      {/* Metrics being analyzed */}
      <div className="bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] p-4">
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-2">METRICS INCLUDED IN ANALYSIS</div>
        <div className="flex flex-wrap gap-2">
          {metricsIncluded.map((item) => (
            <span key={item} className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] border border-[#E2E3E8] bg-white text-[#09090B]">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Analyze button */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="bg-[#09090B] hover:bg-[#4F46E5] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-[13px] px-5 py-2.5 rounded-[3px] transition inline-flex items-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing with Gemini…</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{ran ? 'Regenerate Analysis' : 'Analyze with Gemini'}</span>
            </>
          )}
        </button>

        {ran && (
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="border border-[#E2E3E8] hover:border-[#09090B] text-[#52525B] hover:text-[#09090B] font-mono text-[11px] px-3.5 py-2 rounded-[3px] transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Regenerate
          </button>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] p-8 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#4F46E5] animate-spin" />
          <div className="font-mono text-[11px] text-[#52525B] text-center">
            GEMINI 3.8 FLASH IS ANALYZING YOUR DATA…
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="border border-red-200 bg-red-50 rounded-[3px] p-4 flex gap-3 items-start">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-mono text-[11px] text-red-700 uppercase tracking-wider mb-1">ERROR</div>
            <div className="text-[13px] text-red-700">{error}</div>
          </div>
        </div>
      )}

      {/* Result */}
      {aiText && !loading && (
        <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
          <div className="border-b border-[#E2E3E8] px-5 py-3.5 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#4F46E5] animate-pulse" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#4F46E5]">
              AI BUSINESS INSIGHTS — GEMINI 3.8 FLASH
            </span>
          </div>
          <div className="p-5 sm:p-7">
            <pre className="whitespace-pre-line font-sans text-[14px] leading-[1.75] text-[#09090B]">{aiText}</pre>
          </div>
          <div className="border-t border-[#E2E3E8] px-5 py-3 font-mono text-[10.5px] text-[#52525B] flex items-center justify-between">
            <span>BASED ON REAL UPLOADED DATA — NO SYNTHETIC RESULTS</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Shared small components
// ============================================================================

function KpiCell({
  label,
  value,
  sub,
  accent,
  valueClass,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  valueClass?: string;
}) {
  return (
    <div className={`bg-white border border-[#E2E3E8] rounded-[4px] p-5 ${accent ? 'bg-[#4F46E5]/[0.025]' : ''}`}>
      <div className={`font-mono text-[10.5px] uppercase tracking-wider mb-2 ${accent ? 'text-[#4F46E5]' : 'text-[#52525B]'}`}>
        {label}
      </div>
      <div className={`font-display font-semibold text-[20px] tracking-[-0.025em] ${valueClass ?? 'text-[#09090B]'}`}>
        {value}
      </div>
      {sub && <div className="font-mono text-[10px] text-[#52525B] mt-1">{sub}</div>}
    </div>
  );
}

function NodataMessage({ message }: { message: string }) {
  return (
    <div className="border border-dashed border-[#E2E3E8] rounded-[4px] p-8 text-center">
      <BarChart3 className="w-8 h-8 text-[#E2E3E8] mx-auto mb-3" />
      <p className="text-[13.5px] text-[#52525B] leading-relaxed max-w-sm mx-auto">{message}</p>
    </div>
  );
}

// ============================================================================
// CSV Upload Zone
// ============================================================================

function CSVUploadZone({
  parsed,
  onParsed,
  fileName,
  onFileName,
}: {
  parsed: ParsedCSVResult | null;
  onParsed: (r: ParsedCSVResult) => void;
  fileName: string;
  onFileName: (n: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? '');
      const result = parseCSV(text);
      if (result.errors.length > 0) {
        setError(result.errors[0]);
        return;
      }
      onParsed(result);
      onFileName(file.name);
      setCollapsed(true);
    };
    reader.readAsText(file);
  };

  if (collapsed && parsed) {
    return (
      <div className="border border-[#E2E3E8] rounded-[4px] p-3.5 bg-white flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[3px] bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <div className="text-[13px] font-medium text-[#09090B]">{fileName}</div>
            <div className="font-mono text-[10px] text-emerald-700">
              {parsed.totalRows} ROWS PARSED
              {parsed.warnings.length > 0 && ` · ${parsed.warnings.length} WARNING${parsed.warnings.length > 1 ? 'S' : ''}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="font-mono text-[10.5px] text-[#52525B] hover:text-[#09090B] border border-[#E2E3E8] hover:border-[#09090B] px-2.5 py-1 rounded-[3px] transition cursor-pointer"
        >
          Replace
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className="border border-dashed border-[#52525B]/40 hover:border-[#4F46E5] bg-white rounded-[4px] p-6 text-center cursor-pointer transition group"
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <div className="w-10 h-10 mx-auto mb-3 rounded-[3px] bg-[#F4F4F6] border border-[#E2E3E8] flex items-center justify-center group-hover:text-[#4F46E5] text-[#52525B] transition">
          <Upload className="w-5 h-5" />
        </div>
        <div className="text-[14px] font-medium text-[#09090B] mb-1">
          Drop your sales CSV here or click to upload
        </div>
        <div className="font-mono text-[10.5px] text-[#52525B]">
          Accepts: product, units/qty, revenue/sales, date/month columns (auto-detected)
        </div>
      </div>
      {error && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] font-mono text-red-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Main Workspace
// ============================================================================

export function InsightsWorkspace({ onClose }: InsightsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<Tab>('trends');
  const [parsed, setParsed] = useState<ParsedCSVResult | null>(null);
  const [fileName, setFileName] = useState('');

  const trends = useMemo<SalesTrendsResult | null>(
    () => (parsed ? computeSalesTrends(parsed.rows) : null),
    [parsed]
  );

  const products = useMemo<ProductPerformanceResult | null>(
    () => (parsed ? computeProductPerformance(parsed.rows) : null),
    [parsed]
  );

  const hasData = !!parsed && parsed.totalRows > 0;

  const TABS: { id: Tab; label: string }[] = [
    { id: 'trends', label: 'Sales Trends' },
    { id: 'products', label: 'Product Performance' },
    { id: 'ai', label: 'AI Insights' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#FAFAFB] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4 bg-white border-b border-[#E2E3E8] shrink-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#52525B] hover:text-[#09090B] border border-[#E2E3E8] hover:border-[#09090B] px-2.5 py-1.5 rounded-[3px] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div className="hidden sm:flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
            <span className="font-display font-semibold text-[15px] tracking-[-0.015em] text-[#09090B]">
              Smart Business Insights
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] px-2.5 py-1 border border-[#E2E3E8] rounded-[3px] text-[#52525B] bg-[#F4F4F6] hidden sm:block">
            GEMINI 3.8 FLASH
          </span>
          {hasData && (
            <span className="font-mono text-[10px] px-2.5 py-1 border border-emerald-200 rounded-[3px] text-emerald-700 bg-emerald-50">
              {parsed!.totalRows} ROWS LOADED
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-[#52525B] hover:text-[#09090B] p-1.5 rounded-[3px] border border-transparent hover:border-[#E2E3E8] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-6 space-y-6">
          {/* CSV Upload Zone */}
          <CSVUploadZone
            parsed={parsed}
            onParsed={setParsed}
            fileName={fileName}
            onFileName={setFileName}
          />

          {/* Warnings from parser */}
          {parsed && parsed.warnings.length > 0 && (
            <div className="space-y-1.5">
              {parsed.warnings.map((w) => (
                <div key={w} className="flex items-start gap-2 text-[11.5px] font-mono text-amber-700">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!hasData && (
            <div className="border border-dashed border-[#E2E3E8] rounded-[4px] p-12 text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-[4px] bg-[#F4F4F6] border border-[#E2E3E8] flex items-center justify-center">
                <BarChart3 className="w-7 h-7 text-[#52525B]" />
              </div>
              <div className="font-display font-semibold text-[18px] text-[#09090B] mb-2">
                Upload a CSV to begin analysis
              </div>
              <p className="text-[13.5px] text-[#52525B] leading-relaxed max-w-sm mx-auto">
                All analytics and AI insights are computed from your real uploaded data. No demo or illustrative numbers will be shown.
              </p>
            </div>
          )}

          {/* Tabs + Content — only shown when data is loaded */}
          {hasData && trends && products && (
            <>
              {/* Tab Nav */}
              <div className="flex border-b border-[#E2E3E8]">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`font-mono text-[11.5px] px-4 py-2.5 border-b-2 transition cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-[#4F46E5] text-[#4F46E5] font-medium'
                        : 'border-transparent text-[#52525B] hover:text-[#09090B]'
                    }`}
                  >
                    {tab.label.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {activeTab === 'trends' && <SalesTrendsTab trends={trends} parsed={parsed!} />}
              {activeTab === 'products' && <ProductPerformanceTab products={products} />}
              {activeTab === 'ai' && (
                <AIInsightsTab trends={trends} products={products} hasData={hasData} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
