// ============================================================
// AdGenius — Advertisement Campaign Generator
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
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
        {/* Title Bar */}
        <div className="px-5 py-3.5 bg-[#FAFAFB] border-b border-[#E2E3E8] flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#09090B]">
            Advertisement Campaign Generator
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* Ad Content Type Grid */}
          <div>
            <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-2.5">
              Content Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AD_TYPES.map(({ type, icon, desc }) => {
                const active = contentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setContentType(type)}
                    className={`flex flex-col items-start gap-1.5 p-3 rounded-[3px] border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-[#FAFAFB] border-[#E2E3E8] text-[#52525B] hover:border-[#2563EB] hover:text-[#2563EB]'
                    }`}
                  >
                    {icon}
                    <span className="font-medium text-[12px] leading-tight">{type}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        active ? 'text-white/70' : 'text-[#A1A1AA]'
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Platform */}
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as AdPlatform)}
                className="w-full px-3 py-2.5 text-[13px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#2563EB]"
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
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                <Target className="w-3 h-3 inline mr-1" />
                Campaign Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as AdObjective)}
                className="w-full px-3 py-2.5 text-[13px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#2563EB]"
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
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Target Audience (Override)
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={brief.targetAudience || 'e.g. Women 25–40 interested in fitness'}
                className="w-full px-3 py-2.5 text-[13px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#2563EB] placeholder:text-[#A1A1AA]"
              />
            </div>

            {/* Campaign Tone */}
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Campaign Tone
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] border transition cursor-pointer ${
                      tone === t
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-white text-[#52525B] border-[#E2E3E8] hover:border-[#09090B] hover:text-[#09090B]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 text-[12.5px] font-mono text-red-600 bg-red-50 border border-red-200 px-3.5 py-3 rounded-[3px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* No API Key Banner */}
          {noApiKey && !error && (
            <div className="flex items-start gap-2.5 text-[12px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-3.5 py-3 rounded-[3px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Server API key not configured. Set <code className="bg-amber-100 px-1 rounded">GEMINI_API_KEY=your_key</code> in{' '}
                <code className="bg-amber-100 px-1 rounded">.env.local</code> for Gemini 3.8 Flash generation.
              </span>
            </div>
          )}

          {/* Generate Button */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-semibold text-[14px] py-3.5 px-5 rounded-[3px] transition flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {contentType}...</span>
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

      {/* Results */}
      {adResults.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#52525B]">
              Generated Results
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#2563EB]/10 text-[#2563EB] border border-[#2563EB]/20">
              {adResults.length}
            </span>
          </div>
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
      )}

      {/* Empty State */}
      {adResults.length === 0 && !loading && (
        <div className="bg-white border border-dashed border-[#E2E3E8] rounded-[4px] p-10 text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-[#2563EB]" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1">
            No Ads Yet
          </p>
          <p className="text-[13.5px] text-[#52525B] max-w-xs mx-auto">
            Fill in your Product Brief, choose an ad type, set your objective and click Generate.
          </p>
        </div>
      )}
    </div>
  );
}
