// ============================================================
// Smart Business Insights — Main Workspace Shell (Apple Glassmorphism)
// ============================================================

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
  Layers,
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
// Sub-components: SVG Charts (Refined Apple Aesthetics)
// ============================================================================

function RevenueBarChart({ data }: { data: { label: string; revenue: number }[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-[12px] font-medium text-[#71717A]">
        No date data available
      </div>
    );
  }

  const svgW = 600;
  const svgH = 170;
  const padL = 56;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const barCount = data.length;
  const totalSlotW = chartW / barCount;
  const barW = Math.max(10, Math.min(32, totalSlotW * 0.58));

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full select-none" style={{ height: '190px' }}>
      <defs>
        <linearGradient id="roseBarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A8798C" />
          <stop offset="100%" stopColor="#926576" />
        </linearGradient>
      </defs>

      {/* Y-axis grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
        const y = padT + chartH * (1 - frac);
        return (
          <g key={frac}>
            <line
              x1={padL}
              y1={y}
              x2={svgW - padR}
              y2={y}
              stroke="#EBE8E6"
              strokeWidth={frac === 0 ? 1 : 0.75}
              strokeDasharray={frac === 0 ? undefined : '4 4'}
            />
            <text
              x={padL - 8}
              y={y + 3.5}
              textAnchor="end"
              fontSize={9}
              fill="#71717A"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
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
          <g key={d.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              fill={isHov ? 'url(#roseBarGrad)' : '#1E1E24'}
              rx={4}
              className="transition-colors duration-200"
            />
            <text
              x={x + barW / 2}
              y={svgH - 6}
              textAnchor="middle"
              fontSize={8.5}
              fill="#71717A"
              fontFamily="system-ui, -apple-system, sans-serif"
              transform={barCount > 8 ? `rotate(-35, ${x + barW / 2}, ${svgH - 6})` : undefined}
            >
              {d.label}
            </text>
            {isHov && (
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fontSize={9.5}
                fill="#A8798C"
                fontFamily="system-ui, -apple-system, sans-serif"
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
  const svgH = 150;
  const padL = 56;
  const padR = 20;
  const padT = 20;
  const padB = 30;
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
      <div className="flex items-center justify-center h-32 text-[12px] font-medium text-[#71717A]">
        No date data available
      </div>
    );
  }

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full select-none" style={{ height: '170px' }}>
      <defs>
        <linearGradient id="roseTrendGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A8798C" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#A8798C" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[padT, padT + chartH * 0.33, padT + chartH * 0.67, padT + chartH].map((y, idx) => (
        <line
          key={y}
          x1={padL}
          y1={y}
          x2={svgW - padR}
          y2={y}
          stroke="#EBE8E6"
          strokeWidth={idx === 3 ? 1 : 0.75}
          strokeDasharray={idx === 3 ? undefined : '4 4'}
        />
      ))}

      <path d={areaPath} fill="url(#roseTrendGrad)" />
      <path d={linePath} fill="none" stroke="#A8798C" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

      {pts.map((pt, i) => (
        <g key={pt.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
          <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
          <circle
            cx={pt.x}
            cy={pt.y}
            r={hovered === i ? 4.5 : 3}
            fill={hovered === i ? '#A8798C' : '#FFFFFF'}
            stroke="#A8798C"
            strokeWidth={2}
            className="transition-all"
          />
          {hovered === i && (
            <text
              x={pt.x}
              y={pt.y - 10}
              textAnchor="middle"
              fontSize={9.5}
              fill="#A8798C"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight={600}
            >
              {fmtRev(pt.revenue)}
            </text>
          )}
        </g>
      ))}

      {/* Show first and last labels */}
      {pts.length > 0 && (
        <>
          <text x={pts[0].x} y={svgH - 4} textAnchor="middle" fontSize={8.5} fill="#71717A" fontFamily="system-ui, -apple-system, sans-serif">
            {pts[0].label}
          </text>
          {pts.length > 1 && (
            <text x={pts[pts.length - 1].x} y={svgH - 4} textAnchor="middle" fontSize={8.5} fill="#71717A" fontFamily="system-ui, -apple-system, sans-serif">
              {pts[pts.length - 1].label}
            </text>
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
      ? 'text-[#71717A]'
      : trends.momGrowthPct >= 0
      ? 'text-emerald-700'
      : 'text-rose-600';

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
        <KpiCell label="Total Revenue" value={fmtRev(trends.totalRevenue)} sub="All Recorded Periods" />
        <KpiCell label="Total Orders" value={fmt(trends.totalOrders)} sub="Cumulative Units Sold" />
        <KpiCell
          label="Best Month"
          value={trends.bestMonth ? trends.bestMonth.label : '—'}
          sub={trends.bestMonth ? fmtRev(trends.bestMonth.revenue) : 'No Date Column'}
          accent
        />
        <KpiCell
          label="MoM Growth"
          value={
            trends.momGrowthPct !== null
              ? `${trends.momGrowthPct >= 0 ? '+' : ''}${trends.momGrowthPct.toFixed(1)}%`
              : '—'
          }
          sub="Last 2 Periods"
          valueClass={momColor}
        />
      </div>

      {/* Period comparison */}
      {trends.hasDateData && (
        <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <div>
              <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
                Period Performance Breakdown
              </span>
              <p className="text-[12px] text-[#71717A] mt-0.5">
                Aggregated revenue & order metrics across active windows
              </p>
            </div>
            <div className="inline-flex p-1 rounded-2xl bg-stone-200/50 backdrop-blur-md border border-stone-200/70">
              {(['7D', '30D', '90D'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setPeriod(tf)}
                  className={`text-[11.5px] font-medium px-3.5 py-1 rounded-xl transition-all cursor-pointer ${
                    period === tf
                      ? 'bg-white text-[#1E1E24] shadow-[0_2px_8px_rgba(0,0,0,0.06)] border border-stone-200/60'
                      : 'text-[#52525B] hover:text-[#1E1E24]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 pt-2">
            <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50">
              <div className="text-[11.5px] text-[#71717A] font-medium mb-1">Total Revenue ({period})</div>
              <div className="font-display font-semibold text-[26px] tracking-tight text-[#1E1E24] tabular-nums">
                {fmtRev(trends.periodComparison[period].revenue)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50">
              <div className="text-[11.5px] text-[#71717A] font-medium mb-1">Total Orders ({period})</div>
              <div className="font-display font-semibold text-[26px] tracking-tight text-[#1E1E24] tabular-nums">
                {fmt(trends.periodComparison[period].orders)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Revenue Chart */}
      <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-[15px] text-[#1E1E24]">Monthly Revenue Distribution</h3>
            <p className="text-[12px] text-[#71717A] mt-0.5">Interactive bar visualization — hover to inspect period totals</p>
          </div>
          <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
            MONTHLY
          </span>
        </div>
        {!trends.hasDateData ? (
          <NodataMessage message="No date column detected in the uploaded CSV. Ensure your data has a date or month column to view monthly trend charts." />
        ) : trends.monthly.length === 0 ? (
          <NodataMessage message="No monthly aggregates could be parsed from the provided dates." />
        ) : (
          <RevenueBarChart data={trends.monthly} />
        )}
      </div>

      {/* Weekly Trend Chart */}
      {trends.hasDateData && trends.weekly.length > 1 && (
        <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-[15px] text-[#1E1E24]">Weekly Revenue Velocity</h3>
              <p className="text-[12px] text-[#71717A] mt-0.5">Continuous pacing across {trends.weekly.length} active weekly periods</p>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
              WEEKLY VELOCITY
            </span>
          </div>
          <WeeklyTrendChart data={trends.weekly} />
        </div>
      )}

      {/* Best / Worst months */}
      {trends.monthly.length >= 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
            <div className="text-[11.5px] font-medium text-emerald-700 mb-2.5 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" /> HIGHEST PERFORMING PERIOD
            </div>
            <div className="font-display font-semibold text-[22px] tracking-tight text-[#1E1E24]">
              {trends.bestMonth?.label ?? '—'}
            </div>
            {trends.bestMonth && (
              <div className="mt-2.5 space-y-1">
                <div className="text-[12.5px] text-[#52525B]">
                  Revenue: <span className="font-semibold text-[#1E1E24]">{fmtRev(trends.bestMonth.revenue)}</span>
                </div>
                <div className="text-[12px] text-[#71717A]">
                  Orders: {fmt(trends.bestMonth.orders)} units
                </div>
              </div>
            )}
          </div>

          <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
            <div className="text-[11.5px] font-medium text-[#A8798C] mb-2.5 flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4" /> LOWEST PERFORMING PERIOD
            </div>
            <div className="font-display font-semibold text-[22px] tracking-tight text-[#1E1E24]">
              {trends.worstMonth?.label ?? '—'}
            </div>
            {trends.worstMonth && (
              <div className="mt-2.5 space-y-1">
                <div className="text-[12.5px] text-[#52525B]">
                  Revenue: <span className="font-semibold text-[#1E1E24]">{fmtRev(trends.worstMonth.revenue)}</span>
                </div>
                <div className="text-[12px] text-[#71717A]">
                  Orders: {fmt(trends.worstMonth.orders)} units
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Column detection info */}
      <div className="bg-white/60 backdrop-blur-md border border-stone-200/60 rounded-2xl p-4 shadow-xs">
        <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider mb-2">
          Detected CSV Columns
        </div>
        <div className="flex flex-wrap gap-2">
          {(['date', 'product', 'category', 'units', 'revenue'] as const).map((col) => {
            const detected = parsed.detectedColumns[col];
            return (
              <span
                key={col}
                className={`text-[11px] px-2.5 py-1 rounded-xl border font-mono ${
                  detected
                    ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800'
                    : 'border-stone-200 bg-stone-100/60 text-[#71717A]'
                }`}
              >
                {col.toUpperCase()}{detected ? `: ${detected}` : ' — not detected'}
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
      <NodataMessage message="No product column detected. Upload a CSV with a product, item, or SKU column to unlock SKU-level performance metrics." />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
        <KpiCell label="Total SKUs" value={fmt(products.products.length)} sub="Unique Catalog Items" />
        <KpiCell label="Total Revenue" value={fmtRev(products.totalRevenue)} sub="All Product Sales" />
        <KpiCell
          label="Top Performer"
          value={products.topProduct?.name ?? '—'}
          sub={products.topProduct ? fmtRev(products.topProduct.revenue) : ''}
          accent
        />
        <KpiCell
          label="Needs Focus"
          value={fmt(products.decliningProducts.length)}
          sub="Underperforming SKUs"
          valueClass={products.decliningProducts.length > 0 ? 'text-[#A8798C]' : undefined}
        />
      </div>

      {/* Horizontal bar chart */}
      <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-[15px] text-[#1E1E24]">Product Revenue Contribution</h3>
            <p className="text-[12px] text-[#71717A] mt-0.5">Top performing SKUs ranked by total gross sales</p>
          </div>
          <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
            TOP 15 SKUS
          </span>
        </div>
        <div className="space-y-4">
          {products.products.slice(0, 15).map((p) => {
            const widthPct = Math.max(5, Math.round((p.revenue / maxRev) * 100));
            const isTop = p.name === products.topProduct?.name;
            const isDecl = p.trend === 'down';
            return (
              <div key={p.name} className="group">
                <div className="flex justify-between items-center text-[13px] mb-1.5">
                  <span className="font-medium text-[#1E1E24] flex items-center gap-2">
                    <span>{p.name}</span>
                    {isTop && (
                      <span className="text-[10px] px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full font-medium">
                        TOP SELLER
                      </span>
                    )}
                    {isDecl && (
                      <span className="text-[10px] px-2 py-0.5 bg-[#C5A5B3]/20 border border-[#C5A5B3]/40 text-[#A8798C] rounded-full font-medium">
                        DECLINING
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[12px] text-[#52525B] font-medium">{fmtRev(p.revenue)}</span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden bg-stone-100 border border-stone-200/60">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isTop ? 'bg-emerald-600' : isDecl ? 'bg-[#A8798C]' : 'bg-[#1E1E24]/80'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Product table */}
      <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
        <div className="px-6 py-4 border-b border-stone-200/50 bg-gradient-to-b from-white/80 to-white/40">
          <h3 className="font-display font-semibold text-[15px] text-[#1E1E24]">Detailed Catalog Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-stone-200/50 bg-stone-50/50">
                <th className="text-left font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-6 py-3.5">Product SKU</th>
                {products.hasCategoryData && (
                  <th className="text-left font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-4 py-3.5">Category</th>
                )}
                <th className="text-right font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-4 py-3.5">Units</th>
                <th className="text-right font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-4 py-3.5">Revenue</th>
                <th className="text-right font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-4 py-3.5">% Total</th>
                <th className="text-center font-medium text-[11px] uppercase tracking-wider text-[#71717A] px-6 py-3.5">Velocity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.products.map((p, i) => (
                <tr key={p.name} className={i % 2 === 1 ? 'bg-stone-50/30' : 'bg-transparent'}>
                  <td className="px-6 py-3.5 font-medium text-[#1E1E24]">{p.name}</td>
                  {products.hasCategoryData && (
                    <td className="px-4 py-3.5 text-[12px] text-[#71717A]">{p.category || '—'}</td>
                  )}
                  <td className="px-4 py-3.5 text-right font-mono text-[12px] text-[#52525B]">{fmt(p.units)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12px] text-[#1E1E24] font-medium">{fmtRev(p.revenue)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12px] text-[#71717A]">{p.pctOfTotal.toFixed(1)}%</td>
                  <td className="px-6 py-3.5 text-center">
                    {p.trend === 'up' && <TrendingUp className="w-4 h-4 text-emerald-600 inline" />}
                    {p.trend === 'down' && <TrendingDown className="w-4 h-4 text-[#A8798C] inline" />}
                    {p.trend === 'flat' && <Minus className="w-4 h-4 text-[#71717A] inline" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category breakdown */}
      {products.hasCategoryData && products.categories.length > 0 && (
        <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-6 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
          <h3 className="font-display font-semibold text-[15px] text-[#1E1E24] mb-4">Category Distribution</h3>
          <div className="space-y-3.5">
            {products.categories.map((cat) => {
              const maxCatRev = Math.max(...products.categories.map((c) => c.revenue), 1);
              const pct = Math.max(5, Math.round((cat.revenue / maxCatRev) * 100));
              return (
                <div key={cat.name}>
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span className="font-medium text-[#1E1E24]">{cat.name}</span>
                    <span className="font-mono text-[11.5px] text-[#71717A]">{fmtRev(cat.revenue)} · {cat.pctOfTotal.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-2 bg-stone-100 border border-stone-200/60 rounded-full overflow-hidden">
                    <div className="h-full bg-[#A8798C] rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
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
    if (trends.monthly.length > 0) items.push(`${trends.monthly.length} months data`);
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
    return <NodataMessage message="Upload a sales CSV file to enable AI analysis. Gemini will evaluate your actual revenue performance and recommend tactical sales actions." />;
  }

  return (
    <div className="space-y-6">
      {/* Metrics being analyzed */}
      <div className="bg-white/60 backdrop-blur-md border border-stone-200/60 rounded-2xl p-4 shadow-xs">
        <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider mb-2.5">
          Metrics Included in Real Data Synthesis
        </div>
        <div className="flex flex-wrap gap-2">
          {metricsIncluded.map((item) => (
            <span key={item} className="text-[11px] px-2.5 py-1 rounded-xl border border-stone-200 bg-white/80 text-[#1E1E24] font-medium shadow-2xs">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Analyze button */}
      <div className="flex gap-3 items-center">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="bg-[#A8798C] hover:bg-[#976a7d] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-[13.5px] px-6 py-3 rounded-2xl shadow-[0_4px_16px_rgba(168,121,140,0.25)] hover:shadow-[0_6px_20px_rgba(168,121,140,0.35)] transition-all inline-flex items-center gap-2.5 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing with Gemini…</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{ran ? 'Regenerate Analysis' : 'Analyze with Gemini AI'}</span>
            </>
          )}
        </button>

        {ran && (
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="border border-stone-200/80 bg-white/80 hover:bg-white text-[#52525B] hover:text-[#1E1E24] text-[12px] font-medium px-4 py-2.5 rounded-2xl transition-all inline-flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#A8798C]" /> Regenerate
          </button>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-10 flex flex-col items-center gap-3 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
          <Loader2 className="w-8 h-8 text-[#A8798C] animate-spin" />
          <div className="text-[13px] text-[#71717A] text-center font-medium">
            Gemini 3.8 Flash is analyzing your transaction records…
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="border border-rose-200 bg-rose-50/70 rounded-2xl p-4 flex gap-3 items-start">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-[11px] text-rose-800 font-semibold uppercase tracking-wider mb-0.5">Analysis Notice</div>
            <div className="text-[13px] text-rose-800">{error}</div>
          </div>
        </div>
      )}

      {/* Result */}
      {aiText && !loading && (
        <div className="bg-white/80 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
          <div className="border-b border-stone-200/50 px-6 py-4 flex items-center justify-between bg-gradient-to-b from-white/90 to-white/50">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#A8798C] animate-pulse" />
              <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
                Strategic Business Insights — Gemini 3.8 Flash
              </span>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/20 text-[#A8798C] border border-[#C5A5B3]/40 font-medium">
              VERIFIED SYNTHESIS
            </span>
          </div>
          <div className="p-6 sm:p-8">
            <pre className="whitespace-pre-line font-sans text-[14px] leading-[1.8] text-[#1E1E24]">
              {aiText}
            </pre>
          </div>
          <div className="border-t border-stone-200/50 px-6 py-3.5 text-[11.5px] text-[#71717A] flex items-center justify-between bg-stone-50/30">
            <span>Derived strictly from parsed CSV data records</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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
    <div
      className={`bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl p-5 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.05)] transition-all ${
        accent ? 'bg-gradient-to-br from-white/90 via-white/80 to-[#C5A5B3]/10' : ''
      }`}
    >
      <div className={`text-[11.5px] font-medium tracking-normal mb-1.5 ${accent ? 'text-[#A8798C]' : 'text-[#71717A]'}`}>
        {label}
      </div>
      <div className={`font-display font-semibold text-[22px] tracking-tight tabular-nums ${valueClass ?? 'text-[#1E1E24]'}`}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-[#A1A1AA] mt-1 font-medium">{sub}</div>}
    </div>
  );
}

function NodataMessage({ message }: { message: string }) {
  return (
    <div className="border border-dashed border-stone-300 rounded-3xl p-10 text-center bg-white/40 backdrop-blur-sm">
      <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-stone-100 flex items-center justify-center text-[#71717A]">
        <BarChart3 className="w-5 h-5" />
      </div>
      <p className="text-[13px] text-[#71717A] leading-relaxed max-w-sm mx-auto">{message}</p>
    </div>
  );
}

// ============================================================================
// CSV Upload Zone (Apple Glassmorphism)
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
      <div className="border border-stone-200/60 rounded-2xl p-4 bg-white/80 backdrop-blur-xl flex items-center justify-between gap-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[13.5px] font-semibold text-[#1E1E24]">{fileName}</div>
            <div className="font-mono text-[10.5px] text-emerald-700 font-medium">
              {parsed.totalRows} ROWS PARSED
              {parsed.warnings.length > 0 && ` · ${parsed.warnings.length} NOTICE${parsed.warnings.length > 1 ? 'S' : ''}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="text-[12px] font-medium text-[#52525B] hover:text-[#1E1E24] border border-stone-200 bg-white hover:bg-stone-50 px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs"
        >
          Change File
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
        className="border border-dashed border-stone-300 hover:border-[#A8798C] bg-white/70 hover:bg-white/90 backdrop-blur-xl rounded-3xl p-8 text-center cursor-pointer transition-all duration-300 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)] group"
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-stone-100 group-hover:bg-[#C5A5B3]/20 border border-stone-200 group-hover:border-[#C5A5B3]/40 flex items-center justify-center text-[#71717A] group-hover:text-[#A8798C] transition-all duration-200 shadow-xs">
          <Upload className="w-5 h-5" />
        </div>
        <div className="text-[15px] font-semibold text-[#1E1E24] mb-1">
          Drop your sales CSV here, or browse files
        </div>
        <div className="text-[12px] text-[#71717A] max-w-sm mx-auto">
          Auto-detects product/SKU, units/orders, revenue/sales, and date/month columns
        </div>
      </div>
      {error && (
        <div className="mt-2.5 flex items-center gap-2 text-[12px] text-rose-700 bg-rose-50/70 border border-rose-200/80 px-3.5 py-2 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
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
    <div className="fixed inset-0 z-50 bg-[#FDFCFB] flex flex-col overflow-hidden selection:bg-[#C5A5B3]/25 selection:text-[#1E1E24]">
      {/* Subtle Atmospheric Light Diffusion */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-[#C5A5B3]/10 rounded-full blur-3xl opacity-70" />
        <div className="absolute top-48 left-12 w-80 h-80 bg-[#A8798C]/6 rounded-full blur-3xl opacity-60" />
      </div>

      {/* Top Floating Glass Header */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-8 h-16 bg-[#FDFCFB]/80 backdrop-blur-xl border-b border-stone-200/60 shadow-[0_1px_12px_rgba(0,0,0,0.02)] shrink-0 z-20">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onClose}
            className="group p-2 rounded-xl border border-stone-200/70 bg-white/70 hover:bg-white text-[#52525B] hover:text-[#1E1E24] hover:border-stone-300 shadow-[0_1px_3px_rgba(0,0,0,0.03)] backdrop-blur-md transition-all cursor-pointer inline-flex items-center gap-1.5"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span className="text-[12px] font-medium hidden sm:inline">Back</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#A8798C] to-[#926576] flex items-center justify-center shadow-[0_2px_8px_rgba(168,121,140,0.25)] border border-white/40">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-[17px] tracking-[-0.02em] text-[#1E1E24]">
                Smart Business Insights
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
                ANALYTICS
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] px-2.5 py-1 border border-stone-200 rounded-full text-[#71717A] bg-white/80 hidden sm:block shadow-2xs font-medium">
            GEMINI 3.8 FLASH
          </span>
          {hasData && (
            <span className="font-mono text-[10.5px] px-2.5 py-1 border border-emerald-200 rounded-full text-emerald-800 bg-emerald-50/80 font-medium shadow-2xs">
              {parsed!.totalRows} ROWS LOADED
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-stone-200/70 bg-white/70 hover:bg-white text-[#52525B] hover:text-[#1E1E24] hover:border-stone-300 shadow-[0_1px_3px_rgba(0,0,0,0.03)] backdrop-blur-md transition-all cursor-pointer"
            aria-label="Close insights workspace"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto relative z-10">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-8 space-y-6">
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
                <div key={w} className="flex items-start gap-2 text-[12px] text-amber-800 bg-amber-50/70 border border-amber-200/80 px-3.5 py-2 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!hasData && (
            <div className="bg-white/60 backdrop-blur-xl border border-dashed border-stone-300 rounded-3xl p-12 text-center shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03)]">
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#C5A5B3]/20 text-[#A8798C] flex items-center justify-center shadow-xs">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div className="font-display font-semibold text-[18px] text-[#1E1E24] mb-1.5">
                Upload your store CSV to begin analytics
              </div>
              <p className="text-[13.5px] text-[#71717A] leading-relaxed max-w-md mx-auto">
                Every calculation, chart, and AI recommendation is computed from your uploaded CSV. Experience crystal-clear sales visibility with zero synthetic placeholder values.
              </p>
            </div>
          )}

          {/* Tabs + Content — only shown when data is loaded */}
          {hasData && trends && products && (
            <>
              {/* Apple-Style Segmented Tab Switcher */}
              <div className="flex items-center p-1 rounded-2xl bg-stone-200/50 backdrop-blur-md border border-stone-200/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] w-fit">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`text-[12.5px] font-medium px-4 py-2 rounded-xl transition-all duration-200 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-white text-[#1E1E24] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_1px_rgba(0,0,0,0.04)] border border-stone-200/60'
                        : 'text-[#52525B] hover:text-[#1E1E24] hover:bg-white/40'
                    }`}
                  >
                    {tab.label}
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
