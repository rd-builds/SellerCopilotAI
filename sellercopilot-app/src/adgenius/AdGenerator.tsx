// ============================================================
// AdGenius — Advertisement Campaign Generator (Apple Glassmorphism)
// ============================================================

import React, { useState } from 'react';
import {
  Sparkles,
  Loader2,
  AlertCircle,
  Target,
  Megaphone,
  Search,
  FlaskConical,
  MousePointerClick,
  TrendingUp,
  FileText,
} from 'lucide-react';
import { generateAdContent } from './aiService';
import type {
  ProductBrief,
  ContentTone,
  AdContentType,
  AdPlatform,
  AdObjective,
  GeneratedResult,
} from './types';
import { ResultCard } from './ResultCard';

interface AdGeneratorProps {
  brief: ProductBrief;
  results: GeneratedResult[];
  onAddResult: (r: GeneratedResult) => void;
  onRegenerate: (id: string) => void;
  onSave: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, content: string) => void;
  regeneratingId: string | null;
  noApiKey: boolean;
}

const AD_TYPES: { type: AdContentType; icon: React.ReactNode; desc: string }[] = [
  {
    type: 'Ad Copy',
    icon: <Megaphone className="w-4 h-4" />,
    desc: '3 complete ad variations',
  },
  {
    type: 'Google Headlines & Descriptions',
    icon: <Search className="w-4 h-4" />,
    desc: '15 headlines + 4 descriptions',
  },
  {
    type: 'Promotional Campaign Ideas',
    icon: <TrendingUp className="w-4 h-4" />,
    desc: '5 campaign concepts',
  },
  {
    type: 'Headline Variations',
    icon: <FileText className="w-4 h-4" />,
    desc: '20 headline options',
  },
  {
    type: 'CTA Recommendations',
    icon: <MousePointerClick className="w-4 h-4" />,
    desc: '15 CTAs by funnel stage',
  },
  {
    type: 'A/B Test Variations',
    icon: <FlaskConical className="w-4 h-4" />,
    desc: '3 test pairs with rationale',
  },
];

const AD_PLATFORMS: AdPlatform[] = ['Facebook & Instagram', 'Google Ads', 'General'];

const AD_OBJECTIVES: AdObjective[] = [
  'Brand Awareness',
  'Traffic',
  'Lead Generation',
  'Conversions',
  'Retargeting',
];

const TONES: ContentTone[] = ['Professional', 'Friendly', 'Playful', 'Luxury', 'Persuasive'];

export function AdGenerator({
  brief,
  results,
  onAddResult,
  onRegenerate,
  onSave,
  onDelete,
  onUpdate,
  regeneratingId,
  noApiKey,
}: AdGeneratorProps) {
  const [contentType, setContentType] = useState<AdContentType>('Ad Copy');
  const [platform, setPlatform] = useState<AdPlatform>('Facebook & Instagram');
  const [tone, setTone] = useState<ContentTone>('Persuasive');
  const [objective, setObjective] = useState<AdObjective>('Conversions');
  const [targetAudience, setTargetAudience] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      const content = await generateAdContent({
        brief,
        contentType,
        platform,
        tone,
        objective,
        targetAudience: targetAudience || brief.targetAudience,
      });

      const result: GeneratedResult = {
        id: `ads-${Date.now()}`,
        timestamp: Date.now(),
        module: 'ads',
        contentType,
        platform,
        tone,
        content,
        brief: { ...brief },
        saved: false,
      };
      onAddResult(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const adResults = results.filter((r) => r.module === 'ads');

  return (
    <div className="space-y-6">
      {/* Controls Container */}
      <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03),0_1px_2px_rgba(0,0,0,0.02)] transition-all">
        {/* Title Bar */}
        <div className="px-6 py-4 bg-gradient-to-b from-white/80 to-white/40 border-b border-stone-200/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#A8798C]" />
            <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
              Advertisement Campaign Generator
            </span>
          </div>
          <span className="font-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
            PAID ACQUISITION
          </span>
        </div>

        <div className="p-6 space-y-6">
          {/* Ad Content Type Grid */}
          <div>
            <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-3">
              Select Ad Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AD_TYPES.map(({ type, icon, desc }) => {
                const active = contentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setContentType(type)}
                    className={`flex flex-col items-start gap-1.5 p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-white border-[#A8798C]/60 text-[#1E1E24] shadow-[0_4px_16px_rgba(168,121,140,0.12),0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-[#A8798C]/30'
                        : 'bg-white/50 backdrop-blur-sm border-stone-200/60 text-[#52525B] hover:bg-white hover:border-stone-300 hover:text-[#1E1E24] shadow-xs'
                    }`}
                  >
                    <div className={active ? 'text-[#A8798C]' : 'text-[#71717A]'}>
                      {icon}
                    </div>
                    <span className="font-medium text-[12.5px] leading-tight text-[#1E1E24]">{type}</span>
                    <span
                      className={`text-[10.5px] ${
                        active ? 'text-[#A8798C] font-medium' : 'text-[#A1A1AA]'
                      }`}
                    >
                      {desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Platform */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Advertising Network
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as AdPlatform)}
                className="w-full px-3.5 py-2.5 text-[13px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-xs"
              >
                {AD_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Objective */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                <Target className="w-3.5 h-3.5 text-[#A8798C] inline mr-1" />
                Campaign Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as AdObjective)}
                className="w-full px-3.5 py-2.5 text-[13px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-xs"
              >
                {AD_OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            {/* Target Audience Override */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Target Audience (Override)
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={brief.targetAudience || 'e.g. Women 25–40 interested in fitness'}
                className="w-full px-3.5 py-2.5 text-[13px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-xs placeholder:text-[#A1A1AA]"
              />
            </div>

            {/* Campaign Tone */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Campaign Tone
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`text-[11.5px] font-medium px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                      tone === t
                        ? 'bg-[#A8798C] text-white border-[#A8798C] shadow-xs'
                        : 'bg-white/70 backdrop-blur-sm text-[#52525B] border-stone-200/70 hover:bg-white hover:text-[#1E1E24]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-start gap-2.5 text-[12.5px] text-rose-700 bg-rose-50/70 border border-rose-200/80 px-4 py-3 rounded-2xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* No API Key Banner */}
          {noApiKey && !error && (
            <div className="flex items-start gap-2.5 text-[12px] text-amber-800 bg-amber-50/70 border border-amber-200/80 px-4 py-3 rounded-2xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Server API key not configured. Set <code className="bg-amber-100/70 px-1 py-0.5 rounded text-[11px]">GEMINI_API_KEY=your_key</code> in{' '}
                <code className="bg-amber-100/70 px-1 py-0.5 rounded text-[11px]">.env.local</code> for Gemini 3.8 Flash generation.
              </span>
            </div>
          )}

          {/* Generate Button */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full bg-[#A8798C] hover:bg-[#976a7d] active:scale-[0.99] disabled:opacity-60 text-white font-medium text-[14px] py-3.5 px-6 rounded-2xl shadow-[0_4px_16px_rgba(168,121,140,0.25)] hover:shadow-[0_6px_20px_rgba(168,121,140,0.35)] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {contentType} with Gemini…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate {contentType}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results Section */}
      {adResults.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 px-1">
            <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
              Generated Ad Campaigns
            </span>
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/20 text-[#A8798C] border border-[#C5A5B3]/40 font-medium">
              {adResults.length}
            </span>
          </div>
          <div className="space-y-4">
            {[...adResults].reverse().map((r) => (
              <ResultCard
                key={r.id}
                result={r}
                onRegenerate={onRegenerate}
                onSave={onSave}
                onDelete={onDelete}
                onUpdate={onUpdate}
                regenerating={regeneratingId === r.id}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {adResults.length === 0 && !loading && (
        <div className="bg-white/50 backdrop-blur-md border border-dashed border-stone-300 rounded-3xl p-10 text-center">
          <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-[#C5A5B3]/20 text-[#A8798C] flex items-center justify-center shadow-xs">
            <Megaphone className="w-5 h-5" />
          </div>
          <p className="font-display font-semibold text-[14px] text-[#1E1E24] mb-1">
            Ready to Generate Ad Campaigns
          </p>
          <p className="text-[13px] text-[#71717A] max-w-sm mx-auto leading-relaxed">
            Specify your campaign objective, choose an advertising format, and click Generate to produce high-converting copy with Gemini AI.
          </p>
        </div>
      )}
    </div>
  );
}
