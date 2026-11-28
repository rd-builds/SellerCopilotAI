import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Upload,
  BarChart3,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

// ============================================================================
// 1. AI & ANALYTICS SERVICE LAYER
// ============================================================================
const aiService = {
  async generateMarketingContent({ productName, description, audience, tone, contentType }) {
    const backendUrl = typeof window !== 'undefined' ? window.__SELLERCOPILOT_API_URL__ : null;

    if (backendUrl) {
      const response = await fetch(`${backendUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productName, description, audience, tone, contentType }),
      });
      if (!response.ok) throw new Error('Backend generation service unavailable.');
      return await response.json();
    }

    // Realistic processing delay for UI state fidelity
    await new Promise((resolve) => setTimeout(resolve, 520));

    if (!productName.trim()) {
      throw new Error('Please enter a product name before generating content.');
    }

    const baseName = productName.split('—')[0].trim();
    const slug = baseName.replace(/[^a-zA-Z0-9]/g, '');
    const audienceTag = `#${audience.replace(/[^a-zA-Z0-9]/g, '')}`;
    const cleanDesc =
      description.trim() ||
      'Precision-crafted everyday essential engineered for lasting comfort and clean silhouette.';

    let headline = '';
    let body = '';
    let hashtags = [];

    if (contentType === 'Product Description') {
      headline =
        tone === 'Persuasive & Bold'
          ? `${productName} — Built to Outperform Every Day`
          : tone === 'Editorial'
          ? `Studio Study: ${productName}`
          : `${productName} — Designed for ${audience}`;

      body =
        tone === 'Persuasive & Bold'
          ? `Elevate your daily routine with ${baseName}. ${cleanDesc} Engineered specifically for ${audience.toLowerCase()} who demand sharp aesthetics without sacrificing all-day utility.`
          : tone === 'Editorial'
          ? `A balanced study in proportion, texture, and function. ${productName} brings together ${
              cleanDesc.charAt(0).toLowerCase() + cleanDesc.slice(1)
            } Thoughtfully tailored for ${audience.toLowerCase()}.`
          : `Crafted for ${audience.toLowerCase()} who appreciate understated design and reliable performance. ${cleanDesc}`;

      hashtags = [`#${slug}`, audienceTag, '#ModernEssentials', '#CraftedQuality', '#EverydayGear'];
    } else if (contentType === 'Instagram Caption') {
      headline = `Instagram Feed & Carousel Copy — ${baseName}`;
      body =
        tone === 'Persuasive & Bold'
          ? `Meet the upgrade your daily lineup has been waiting for: ${productName}.\n\n${cleanDesc}\n\nTap the link in bio to shop before this limited run sells through.`
          : `Refined simplicity for ${audience.toLowerCase()}.\n\n${cleanDesc}\n\nExplore ${baseName} via the link in our bio.`;

      hashtags = [`#${slug}`, '#MinimalAesthetic', audienceTag, '#IndependentBrand', '#NewRelease'];
    } else if (contentType === 'Hashtags') {
      headline = `Curated Discovery & Niche Hashtag Cluster — ${baseName}`;
      body = `Three-tier discoverability set balancing direct brand recall, high-intent product search, and ${audience.toLowerCase()} community tags.`;
      hashtags = [
        `#${slug}`,
        audienceTag,
        '#MinimalistDesign',
        '#ModernCommerce',
        '#EverydayEssentials',
        '#CuratedGoods',
        '#DesignObjects',
        '#SmallBrandStudio',
      ];
    } else {
      headline = `Paid Social Campaign Copy — ${baseName}`;
      body = `Primary Headline: Smarter Everyday Performance.\nAd Copy: Built for ${audience.toLowerCase()}. ${cleanDesc} Discover ${productName} today.\nCall to Action: Shop Now`;
      hashtags = ['#TargetedCampaign', `#${slug}`, audienceTag, '#DirectToConsumer'];
    }

    return {
      headline,
      body,
      hashtags,
      meta: `AUDIENCE: ${audience.toUpperCase()} • TONE: ${tone.toUpperCase()}`,
    };
  },

  parseSalesCsv(csvText) {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one product row.');
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const nameIdx = headers.findIndex((h) => h.includes('product') || h.includes('name') || h.includes('sku'));
    const unitsIdx = headers.findIndex((h) => h.includes('unit') || h.includes('qty') || h.includes('order') || h.includes('sold'));
    const revIdx = headers.findIndex((h) => h.includes('rev') || h.includes('sales') || h.includes('total') || h.includes('amount'));

    if (nameIdx === -1 || (unitsIdx === -1 && revIdx === -1)) {
      throw new Error('CSV requires columns for Product Name and Units Sold or Revenue.');
    }

    const products = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const name = cols[nameIdx];
      if (!name) continue;
      const units = unitsIdx !== -1 ? parseFloat(cols[unitsIdx].replace(/[^0-9.-]/g, '')) || 0 : 10;
      const revenue =
        revIdx !== -1 ? parseFloat(cols[revIdx].replace(/[^0-9.-]/g, '')) || units * 48 : units * 48;
      products.push({ name, units: Math.round(units), revenue });
    }

    if (!products.length) {
      throw new Error('No valid product records found in CSV.');
    }

    products.sort((a, b) => b.units - a.units);
    const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0);
    const totalOrders = products.reduce((sum, p) => sum + p.units, 0);
    const best = products[0];
    const lowest = products[products.length - 1];

    return {
      products,
      totalRevenue,
      totalOrders,
      bestSeller: best,
      lowPerformer: lowest,
      recommendation: `Your ${lowest.name.toLowerCase()} (${lowest.units} units sold) are underperforming compared to ${best.name} (${best.units} units). Consider creating a targeted promotional campaign.`,
    };
  },
};

// ============================================================================
// 2. DEFAULT DEMO DATA
// ============================================================================
export const INITIAL_ANALYTICS = {
  datasetName: 'demo_store_q4.csv',
  products: [
    { name: 'Merino Everyday Tee', units: 142, revenue: 6816 },
    { name: 'Structured Canvas Tote', units: 94, revenue: 4230 },
    { name: 'Minimalist Desk Organizer', units: 63, revenue: 2394 },
    { name: 'Cobalt Blue Sneakers', units: 19, revenue: 1380 },
  ],
  totalRevenue: 14820,
  totalOrders: 318,
  bestSeller: { name: 'Merino Everyday Tee', units: 142, revenue: 6816 },
  lowPerformer: { name: 'Cobalt Blue Sneakers', units: 19, revenue: 1380 },
  recommendation:
    'Your blue sneakers are underperforming compared to other products. Consider creating a targeted promotional campaign.',
  series: {
    '7D': [
      { label: 'MON', value: 410 },
      { label: 'TUE', value: 490 },
      { label: 'WED', value: 460 },
      { label: 'THU', value: 580 },
      { label: 'FRI', value: 640 },
      { label: 'SAT', value: 720 },
      { label: 'SUN', value: 690 },
    ],
    '30D': [
      { label: 'WK 01', value: 1840 },
      { label: 'WK 02', value: 2190 },
      { label: 'WK 03', value: 2080 },
      { label: 'WK 04', value: 2640 },
      { label: 'WK 05', value: 2930 },
      { label: 'WK 06', value: 3140 },
    ],
    '90D': [
      { label: 'MONTH 1', value: 11200 },
      { label: 'MONTH 2', value: 13450 },
      { label: 'MONTH 3', value: 14820 },
    ],
  },
};

export const SAMPLE_CSV_CONTENT = `Product Name,Units Sold,Revenue
Merino Everyday Tee,164,7872
Structured Canvas Tote,112,5040
Minimalist Desk Organizer,78,2964
Ceramic Pour-Over Dripper,54,2268
Cobalt Blue Sneakers,21,1512`;

export const ADGENIUS_PRESETS = [
  {
    label: 'Cobalt Blue Sneakers',
    name: 'AeroKnit Low-Top Sneakers — Cobalt Blue',
    desc: 'Breathable engineered knit upper in deep cobalt blue with lightweight dual-density cushioning, minimalist tonal laces, and ergonomic arch support.',
    audience: 'Urban Commuters',
    tone: 'Clean & Modern',
  },
  {
    label: 'Merino Everyday Tee',
    name: 'Merino Everyday Tee — Obsidian',
    desc: 'Ultra-fine 17.5-micron temperature-regulating merino wool jersey with tailored drape, odor resistance, and reinforced collar stitching.',
    audience: 'Minimalist Everyday Wear',
    tone: 'Editorial',
  },
  {
    label: 'Structured Canvas Tote',
    name: 'Structured Heavyweight Canvas Tote — Raw Ecru',
    desc: '18oz organic cotton duck canvas with water-repellent finish, padded 16-inch laptop sleeve, and solid brass hardware.',
    audience: 'Creative Professionals',
    tone: 'Persuasive & Bold',
  },
];

// ============================================================================
// 3. BRAND LOGO
// ============================================================================
export function BrandLogo() {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="w-8 h-8 rounded-[4px] bg-[#09090B] flex items-center justify-center border border-[#09090B] shadow-[0_1px_2px_rgba(0,0,0,0.12)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" strokeWidth="1.3" strokeDasharray="2 2" />
          <ellipse
            cx="12"
            cy="12"
            rx="8.5"
            ry="3.6"
            transform="rotate(-32 12 12)"
            stroke="#818CF8"
            strokeWidth="1.6"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
        </svg>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-display font-[600] text-[15px] tracking-[-0.025em] text-[#09090B]">
          SellerCopilot
        </span>
        <span className="font-mono text-[10px] font-[500] px-1.5 py-0.5 rounded-[2px] bg-[#F4F4F6] border border-[#E2E3E8] text-[#4F46E5] tracking-tight">
          AI
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ADGENIUS STUDIO COMPONENT
// ============================================================================
export function AdGeniusStudio({ externalDraft, onNotify }) {
  const [productName, setProductName] = useState(ADGENIUS_PRESETS[0].name);
  const [description, setDescription] = useState(ADGENIUS_PRESETS[0].desc);
  const [audience, setAudience] = useState(ADGENIUS_PRESETS[0].audience);
  const [tone, setTone] = useState(ADGENIUS_PRESETS[0].tone);
  const [contentType, setContentType] = useState('Product Description');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [output, setOutput] = useState({
    headline: 'AeroKnit Low-Top Sneakers — Cobalt Blue — Designed for Urban Commuters',
    body: 'Crafted for urban commuters who appreciate understated design and reliable performance. Breathable engineered knit upper in deep cobalt blue with lightweight dual-density cushioning, minimalist tonal laces, and ergonomic arch support.',
    hashtags: [
      '#AeroKnitLowTopSneakers',
      '#UrbanCommuters',
      '#ModernEssentials',
      '#CraftedQuality',
      '#EverydayGear',
    ],
    meta: 'AUDIENCE: URBAN COMMUTERS • TONE: CLEAN & MODERN',
  });

  const runGeneration = useCallback(
    async (overrideParams = null) => {
      setError('');
      setLoading(true);
      try {
        const payload = overrideParams || {
          productName,
          description,
          audience,
          tone,
          contentType,
        };
        const result = await aiService.generateMarketingContent(payload);
        setOutput(result);
      } catch (err) {
        setError(err.message || 'Unable to generate content.');
      } finally {
        setLoading(false);
      }
    },
    [productName, description, audience, tone, contentType]
  );

  // React to cross-module campaign triggers from Smart Insights
  useEffect(() => {
    if (!externalDraft) return;
    setProductName(externalDraft.productName);
    setDescription(externalDraft.description);
    setAudience(externalDraft.audience || 'Urban Commuters');
    setTone(externalDraft.tone || 'Persuasive & Bold');
    const nextType = externalDraft.contentType || 'Ad Copy';
    setContentType(nextType);

    runGeneration({
      productName: externalDraft.productName,
      description: externalDraft.description,
      audience: externalDraft.audience || 'Urban Commuters',
      tone: externalDraft.tone || 'Persuasive & Bold',
      contentType: nextType,
    });
  }, [externalDraft, runGeneration]);

  const handleSelectType = (type) => {
    setContentType(type);
    runGeneration({ productName, description, audience, tone, contentType: type });
  };

  const applyPreset = (preset) => {
    setProductName(preset.name);
    setDescription(preset.desc);
    setAudience(preset.audience);
    setTone(preset.tone);
    runGeneration({
      productName: preset.name,
      description: preset.desc,
      audience: preset.audience,
      tone: preset.tone,
      contentType,
    });
  };

  const handleCopy = async () => {
    const compiled = `${output.headline}\n\n${output.body}\n\n${output.hashtags.join(' ')}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(compiled);
      } else {
        const el = document.createElement('textarea');
        el.value = compiled;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      onNotify?.('Marketing content copied to clipboard');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify?.('Copy failed — please select text manually');
    }
  };

  const contentTypes = ['Product Description', 'Instagram Caption', 'Hashtags', 'Ad Copy'];

  return (
    <section id="adgenius-section" className="py-10 lg:py-14 bg-[#FAFAFB]/90 relative z-10">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.08em] text-[#4F46E5] mb-2">
              ADGENIUS STUDIO // MARKETING COPILOT
            </div>
            <h2 className="font-display font-[600] text-[28px] sm:text-[36px] leading-[1.15] tracking-[-0.03em] text-[#09090B]">
              From product details to marketing content in seconds.
            </h2>
          </div>

          {/* Quick-Fill SKU Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-[500] text-[#71717A] mr-1">PRESETS:</span>
            {ADGENIUS_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="font-mono text-[11px] font-[500] px-2.5 py-1.5 rounded-[4px] bg-white border border-[#E2E3E8] hover:border-[#09090B] text-[#09090B] transition cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Studio Canvas Grid */}
        <div className="bg-white border border-[#E2E3E8] rounded-[6px] shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-11 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8]">
            {/* Left Controls & Parameters Form */}
            <div className="lg:col-span-5 p-6 sm:p-8 space-y-5">
              <div>
                <label className="block font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                  Product Name
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g., AeroKnit Low-Top Sneakers"
                  className="w-full px-3.5 py-2.5 text-[14px] font-[400] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[4px] focus:outline-none focus:border-[#4F46E5] transition"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                  Product Description & Attributes
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe materials, fit, key features..."
                  className="w-full px-3.5 py-2.5 text-[14px] font-[400] leading-relaxed text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[4px] focus:outline-none focus:border-[#4F46E5] resize-none transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                    Target Audience
                  </label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="w-full px-3 py-2.5 text-[13.5px] font-[400] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[4px] focus:outline-none focus:border-[#4F46E5] transition"
                  >
                    <option value="Urban Commuters">Urban Commuters</option>
                    <option value="Minimalist Everyday Wear">Minimalist Everyday Wear</option>
                    <option value="Creative Professionals">Creative Professionals</option>
                    <option value="Outdoor Enthusiasts">Outdoor Enthusiasts</option>
                    <option value="Modern Homeowners">Modern Homeowners</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                    Tone of Voice
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3 py-2.5 text-[13.5px] font-[400] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[4px] focus:outline-none focus:border-[#4F46E5] transition"
                  >
                    <option value="Clean & Modern">Clean & Modern</option>
                    <option value="Persuasive & Bold">Persuasive & Bold</option>
                    <option value="Editorial">Editorial</option>
                    <option value="Warm & Inviting">Warm & Inviting</option>
                    <option value="Urgent & Promotional">Urgent & Promotional</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-2">
                  Content Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {contentTypes.map((type) => {
                    const active = contentType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleSelectType(type)}
                        className={`px-3 py-2 text-[12px] font-[500] rounded-[4px] border transition cursor-pointer ${
                          active
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-[#FAFAFB] text-[#52525B] border-[#E2E3E8] hover:text-[#09090B] hover:bg-white'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs font-mono text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-[4px]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runGeneration()}
                  className="w-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white font-[500] text-[13.5px] tracking-[-0.01em] py-3 px-5 rounded-[4px] transition flex items-center justify-center gap-2.5 cursor-pointer shadow-[0_1px_2px_rgba(79,70,229,0.2)]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Synthesizing Copy...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Content</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Generated Output Preview Card */}
            <div className="lg:col-span-6 p-6 sm:p-8 bg-[#FAFAFB]/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A]">
                      GENERATED OUTPUT
                    </span>
                    <span className="font-mono text-[10px] font-[500] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/20">
                      {contentType}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-[500] px-3 py-1.5 rounded-[4px] bg-white border border-[#E2E3E8] text-[#09090B] hover:border-[#09090B] transition cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Content</span>
                      </>
                    )}
                  </button>
                </div>

                <div
                  className={`bg-white border border-[#E2E3E8] rounded-[6px] p-6 space-y-4 transition-opacity duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.02)] ${
                    loading ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <div className="border-b border-[#E2E3E8] pb-3.5">
                    <div className="font-mono text-[10px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1">
                      PRODUCT HEADLINE
                    </div>
                    <h3 className="font-display font-[600] text-[18px] text-[#09090B] tracking-[-0.02em] leading-snug">
                      {output.headline}
                    </h3>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                      PROMOTIONAL COPY
                    </div>
                    <p className="text-[14px] font-[400] leading-[1.65] text-[#09090B]/90 whitespace-pre-line">
                      {output.body}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E2E3E8]">
                    <div className="font-mono text-[10px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-2">
                      CURATED TAGS
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11.5px] font-[500] text-[#4F46E5]">
                      {output.hashtags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 bg-[#F4F4F6] border border-[#E2E3E8] rounded-[3px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E2E3E8] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-[500] text-[#71717A]">
                <span>{output.meta}</span>
                <span>READY TO PUBLISH</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 5. INSIGHTS DASHBOARD COMPONENT
// ============================================================================
export function InsightsDashboard({ analytics, onUpdateAnalytics, onLaunchCampaign, onNotify }) {
  const [timeframe, setTimeframe] = useState('30D');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [csvError, setCsvError] = useState('');
  const fileInputRef = useRef(null);

  const activeSeries = analytics.series[timeframe] || analytics.series['30D'];
  const maxVal = Math.max(...activeSeries.map((d) => d.value), 1);

  // Build SVG polyline coordinates
  const svgPoints = useMemo(() => {
    const startX = 56;
    const endX = 564;
    const topY = 28;
    const bottomY = 156;
    const stepX = activeSeries.length > 1 ? (endX - startX) / (activeSeries.length - 1) : 0;

    return activeSeries.map((pt, i) => {
      const x = startX + i * stepX;
      const y = bottomY - (pt.value / (maxVal * 1.15)) * (bottomY - topY);
      return { ...pt, x, y };
    });
  }, [activeSeries, maxVal]);

  const linePath = svgPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    svgPoints.length > 0
      ? `${linePath} L ${svgPoints[svgPoints.length - 1].x.toFixed(1)} 156 L ${svgPoints[0].x.toFixed(
          1
        )} 156 Z`
      : '';

  const activePoint = hoveredIdx !== null ? svgPoints[hoveredIdx] : svgPoints[svgPoints.length - 1];

  const handleFileUpload = (file) => {
    if (!file) return;
    setCsvError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = aiService.parseSalesCsv(String(e.target.result || ''));
        onUpdateAnalytics({
          ...analytics,
          datasetName: file.name,
          products: parsed.products,
          totalRevenue: parsed.totalRevenue,
          totalOrders: parsed.totalOrders,
          bestSeller: parsed.bestSeller,
          lowPerformer: parsed.lowPerformer,
          recommendation: parsed.recommendation,
        });
        onNotify?.(`Ingested ${file.name} (${parsed.products.length} SKUs analyzed)`);
      } catch (err) {
        setCsvError(err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSampleCsv = () => {
    setCsvError('');
    const parsed = aiService.parseSalesCsv(SAMPLE_CSV_CONTENT);
    onUpdateAnalytics({
      ...analytics,
      datasetName: 'q4_expanded_catalog.csv',
      products: parsed.products,
      totalRevenue: parsed.totalRevenue,
      totalOrders: parsed.totalOrders,
      bestSeller: parsed.bestSeller,
      lowPerformer: parsed.lowPerformer,
      recommendation: parsed.recommendation,
    });
    onNotify?.('Loaded expanded 5-SKU sample CSV dataset');
  };

  const maxUnits = Math.max(...analytics.products.map((p) => p.units), 1);

  return (
    <section id="insights-section" className="py-10 lg:py-14 bg-[#FAFAFB]/90 relative z-10">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.08em] text-[#2563EB] mb-2">
              SMART BUSINESS INSIGHTS // ANALYTICS COPILOT
            </div>
            <h2 className="font-display font-[600] text-[28px] sm:text-[36px] leading-[1.15] tracking-[-0.03em] text-[#09090B]">
              Know what's happening in your business. Know what to do next.
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-[500] text-[#71717A] border border-[#E2E3E8] bg-white px-3 py-1.5 rounded-[4px] self-start md:self-auto shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#71717A]" />
            <span>ILLUSTRATIVE DEMO DATA</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E3E8] rounded-[6px] shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* Top 4 KPI Cells */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E3E8] border-b border-[#E2E3E8]">
            <div className="p-6 sm:p-7">
              <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-2">
                Total Revenue
              </div>
              <div className="font-display font-[600] text-[28px] sm:text-[32px] tracking-[-0.035em] text-[#09090B] tabular-nums">
                ${analytics.totalRevenue.toLocaleString()}.00
              </div>
              <div className="font-mono text-[10.5px] font-[500] text-[#71717A] mt-1.5 tracking-tight">REPORTING WINDOW</div>
            </div>

            <div className="p-6 sm:p-7">
              <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-2">
                Total Orders
              </div>
              <div className="font-display font-[600] text-[28px] sm:text-[32px] tracking-[-0.035em] text-[#09090B] tabular-nums">
                {analytics.totalOrders.toLocaleString()}
              </div>
              <div className="font-mono text-[10.5px] font-[500] text-[#71717A] mt-1.5 tracking-tight">FULFILLED UNITS</div>
            </div>

            <div className="p-6 sm:p-7">
              <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A] mb-2">
                Best-Selling Product
              </div>
              <div className="font-display font-[600] text-[18px] sm:text-[19px] tracking-[-0.025em] text-[#09090B] mt-0.5 truncate" title={analytics.bestSeller.name}>
                {analytics.bestSeller.name}
              </div>
              <div className="font-mono text-[11px] font-[500] text-emerald-700 mt-2 tabular-nums tracking-tight">
                {analytics.bestSeller.units} UNITS SOLD
              </div>
            </div>

            <div className="p-6 sm:p-7 bg-[#4F46E5]/[0.025]">
              <div className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#4F46E5] mb-2">
                Low-Performing Product
              </div>
              <div className="font-display font-[600] text-[18px] sm:text-[19px] tracking-[-0.025em] text-[#09090B] mt-0.5 truncate" title={analytics.lowPerformer.name}>
                {analytics.lowPerformer.name}
              </div>
              <div className="font-mono text-[11px] font-[500] text-[#4F46E5] mt-2 tabular-nums tracking-tight">
                {analytics.lowPerformer.units} UNITS SOLD • NEEDS FOCUS
              </div>
            </div>
          </div>

          {/* Middle Row: Line Chart + Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8] border-b border-[#E2E3E8]">
            {/* Revenue Over Time Line Chart */}
            <div className="lg:col-span-7 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h3 className="font-display font-[600] text-[16px] text-[#09090B] tracking-[-0.02em]">
                    Revenue Over Time
                  </h3>
                  <p className="text-[13px] font-[400] text-[#52525B]">
                    Hover data nodes to inspect period gross revenue
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activePoint && (
                    <span className="font-mono text-[11px] font-[500] tabular-nums px-2.5 py-1 rounded-[4px] bg-[#F4F4F6] border border-[#E2E3E8] text-[#09090B]">
                      {activePoint.label}: ${activePoint.value.toLocaleString()}
                    </span>
                  )}
                  <div className="inline-flex border border-[#E2E3E8] rounded-[4px] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                    {['7D', '30D', '90D'].map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => {
                          setTimeframe(tf);
                          setHoveredIdx(null);
                        }}
                        className={`font-mono text-[11px] font-[500] px-2.5 py-1 transition cursor-pointer ${
                          timeframe === tf
                            ? 'bg-[#09090B] text-white'
                            : 'bg-white text-[#52525B] hover:text-[#09090B]'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full h-[210px]">
                <svg viewBox="0 0 600 190" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="dashboardRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[28, 70, 113, 156].map((yPos, idx) => (
                    <line
                      key={yPos}
                      x1="44"
                      y1={yPos}
                      x2="580"
                      y2={yPos}
                      stroke="#E2E3E8"
                      strokeWidth="1"
                      strokeDasharray={idx === 3 ? undefined : '3 3'}
                    />
                  ))}

                  <path d={areaPath} fill="url(#dashboardRevGrad)" />
                  <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2" />

                  {svgPoints.map((pt, idx) => {
                    const isLast = idx === svgPoints.length - 1;
                    const isHovered = hoveredIdx === idx;
                    return (
                      <g
                        key={pt.label}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered || isLast ? 4.5 : 3.5}
                          fill={isHovered || isLast ? '#4F46E5' : '#FFFFFF'}
                          stroke={isHovered || isLast ? '#FFFFFF' : '#4F46E5'}
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y="178"
                          textAnchor="middle"
                          className="fill-[#71717A] font-mono text-[10px] font-[500]"
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Product Performance Horizontal Bar Chart */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-[600] text-[16px] text-[#09090B] tracking-[-0.02em]">
                  Product Performance
                </h3>
                <p className="text-[13px] font-[400] text-[#52525B] mb-6">
                  Unit velocity across active catalog SKUs
                </p>

                <div className="space-y-4">
                  {analytics.products.map((prod, idx) => {
                    const isLowest = idx === analytics.products.length - 1;
                    const widthPct = Math.max(8, Math.round((prod.units / maxUnits) * 100));
                    return (
                      <div key={prod.name}>
                        <div className="flex justify-between text-[13px] mb-1.5">
                          <span
                            className={`font-[500] ${
                              isLowest ? 'text-[#4F46E5]' : 'text-[#09090B]'
                            }`}
                          >
                            {prod.name}
                          </span>
                          <span
                            className={`font-mono text-[12px] font-[500] tabular-nums ${
                              isLowest ? 'text-[#4F46E5]' : 'text-[#09090B]'
                            }`}
                          >
                            {prod.units} units
                          </span>
                        </div>
                        <div
                          className={`w-full h-2.5 rounded-[2px] overflow-hidden border ${
                            isLowest
                              ? 'bg-[#4F46E5]/10 border-[#4F46E5]/25'
                              : 'bg-[#F4F4F6] border-[#E2E3E8]/70'
                          }`}
                        >
                          <div
                            className={`h-full rounded-[2px] transition-all duration-500 ${
                              isLowest ? 'bg-[#4F46E5]' : 'bg-[#09090B]/80'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E2E3E8] flex items-center justify-between font-mono text-[11px] font-[500] text-[#71717A]">
                <span>CATALOG: {analytics.products.length} SKUS</span>
                <span>SOURCE: {analytics.datasetName}</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: CSV Upload Interface + AI Recommendations Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E3E8]">
            {/* Sales Data CSV Upload Area */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAFAFB]/60">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[11px] font-[500] uppercase tracking-[0.06em] text-[#71717A]">
                  SALES DATA CSV UPLOAD
                </span>
                <button
                  type="button"
                  onClick={handleLoadSampleCsv}
                  className="font-mono text-[11px] font-[500] text-[#4F46E5] hover:underline cursor-pointer"
                >
                  Load Sample CSV
                </button>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files?.[0]);
                }}
                className="border border-dashed border-[#52525B]/40 hover:border-[#4F46E5] bg-white rounded-[4px] p-5 text-center cursor-pointer transition group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="w-9 h-9 mx-auto mb-2.5 rounded-[4px] bg-[#F4F4F6] border border-[#E2E3E8] flex items-center justify-center text-[#09090B] group-hover:text-[#4F46E5] transition">
                  <Upload className="w-4 h-4" />
                </div>
                <div className="text-[13.5px] font-[500] text-[#09090B]">
                  Drop sales_data.csv here or click to upload
                </div>
                <div className="font-mono text-[11px] font-[500] text-[#71717A] mt-1 tabular-nums">
                  ACTIVE: {analytics.datasetName} ({analytics.totalOrders} UNITS)
                </div>
              </div>

              {csvError && (
                <div className="mt-2.5 text-[11.5px] font-mono text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}
            </div>

            {/* AI Recommendations Panel */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-[#4F46E5] animate-pulse" />
                  <span className="font-mono text-[11px] font-[500] uppercase tracking-[0.08em] text-[#4F46E5]">
                    AI RECOMMENDATIONS PANEL
                  </span>
                </div>
                <p className="text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#09090B] font-[500] tracking-[-0.01em]">
                  "{analytics.recommendation}"
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E2E3E8] flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-[11px] font-[500] text-[#71717A]">
                  ACTIONABLE WORKFLOW // ADGENIUS STUDIO
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchCampaign({
                      productName: analytics.lowPerformer.name,
                      description: `Featured promotional spotlight for ${analytics.lowPerformer.name}. Engineered for everyday comfort with clean modern styling.`,
                      audience: 'Urban Commuters',
                      tone: 'Persuasive & Bold',
                      contentType: 'Ad Copy',
                    })
                  }
                  className="bg-[#09090B] hover:bg-[#4F46E5] text-white text-[13px] font-[500] tracking-[-0.01em] px-4 py-2.5 rounded-[4px] transition inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.1)]"
                >
                  <span>Draft Campaign in AdGenius</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 6. MAIN DASHBOARD PAGE WITH FROSTED GLASS NAVIGATION & TABS
// ============================================================================
export default function Dashboard({ onNavigateHome }) {
  // Tabs: 'insights' (default) and 'adgenius'
  const [activeTab, setActiveTab] = useState('insights');
  const [analytics, setAnalytics] = useState(INITIAL_ANALYTICS);
  const [externalDraft, setExternalDraft] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3000);
  };

  const handleLaunchCampaign = (draftPayload) => {
    setExternalDraft({ ...draftPayload, timestamp: Date.now() });
    setActiveTab('adgenius');
    showToast(`Loaded "${draftPayload.productName}" into AdGenius Studio`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#09090B] font-sans selection:bg-[#4F46E5] selection:text-white pb-20">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#09090B] text-white border border-white/15 px-4 py-3 rounded-[4px] flex items-center gap-2.5 text-xs font-mono shadow-xl">
          <CheckCircle2 className="w-4 h-4 text-[#818CF8]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Dashboard Top Navigation with Subtle Glassmorphism */}
      <header
        className="sticky top-0 z-40 border-b border-[#E2E3E8]/70"
        style={{
          backgroundColor: 'rgba(250, 250, 252, 0.68)',
          backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(246, 248, 255, 0.62) 100%)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: '0 4px 20px -2px rgba(79, 70, 229, 0.03), 0 1px 2px 0 rgba(0, 0, 0, 0.02)',
        }}
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          {/* Left Brand Logo */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onNavigateHome}
              className="cursor-pointer text-left hover:opacity-85 transition"
              title="Return to SellerCopilot Landing Page"
            >
              <BrandLogo />
            </button>
          </div>

          {/* Center: Frosted Glassmorphism Tab Container (Insights / AdGenius) */}
          <div
            role="tablist"
            aria-label="Dashboard Modules"
            className="inline-flex items-center"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.65)',
              backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(244, 246, 255, 0.60) 100%)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              border: '1px solid rgba(255, 255, 255, 0.85)',
              outline: '1px solid rgba(226, 227, 232, 0.65)',
              boxShadow: '0 4px 20px -2px rgba(79, 70, 229, 0.05), 0 2px 6px -1px rgba(0, 0, 0, 0.03)',
              borderRadius: '14px',
              padding: '4px',
            }}
          >
            <button
              id="tab-insights"
              role="tab"
              aria-selected={activeTab === 'insights'}
              type="button"
              onClick={() => setActiveTab('insights')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-[10px] text-[13px] transition-all duration-200 cursor-pointer ${
                activeTab === 'insights'
                  ? 'bg-white text-[#09090B] font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] border border-black/[0.04]'
                  : 'text-[#52525B] hover:text-[#09090B] hover:bg-white/40 font-normal'
              }`}
            >
              <BarChart3
                className={`w-3.5 h-3.5 transition-colors ${
                  activeTab === 'insights' ? 'text-[#2563EB]' : 'text-[#71717A]'
                }`}
              />
              <span>Insights</span>
            </button>

            <button
              id="tab-adgenius"
              role="tab"
              aria-selected={activeTab === 'adgenius'}
              type="button"
              onClick={() => setActiveTab('adgenius')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-[10px] text-[13px] transition-all duration-200 cursor-pointer ${
                activeTab === 'adgenius'
                  ? 'bg-white text-[#09090B] font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] border border-black/[0.04]'
                  : 'text-[#52525B] hover:text-[#09090B] hover:bg-white/40 font-normal'
              }`}
            >
              <Sparkles
                className={`w-3.5 h-3.5 transition-colors ${
                  activeTab === 'adgenius' ? 'text-[#4F46E5]' : 'text-[#71717A]'
                }`}
              />
              <span>AdGenius</span>
            </button>
          </div>

          {/* Right Action & Return to Landing */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 font-mono text-[10.5px] font-[500] text-[#71717A] bg-white/70 border border-[#E2E3E8]/80 px-2.5 py-1 rounded-[4px] backdrop-blur-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5] animate-pulse" />
              <span>{activeTab === 'insights' ? 'INSIGHTS ENGINE' : 'ADGENIUS STUDIO'}</span>
            </div>

            <button
              type="button"
              onClick={onNavigateHome}
              className="text-[13px] font-[500] text-[#52525B] hover:text-[#09090B] px-3 py-1.5 rounded-[4px] border border-[#E2E3E8] bg-white/80 hover:bg-white transition cursor-pointer inline-flex items-center gap-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Landing Page</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Tab View Content */}
      <main>
        {activeTab === 'insights' && (
          <InsightsDashboard
            analytics={analytics}
            onUpdateAnalytics={setAnalytics}
            onLaunchCampaign={handleLaunchCampaign}
            onNotify={showToast}
          />
        )}

        {activeTab === 'adgenius' && (
          <AdGeniusStudio
            externalDraft={externalDraft}
            onNotify={showToast}
          />
        )}
      </main>
    </div>
  );
}
