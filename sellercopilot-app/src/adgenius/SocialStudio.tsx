// ============================================================
// AdGenius — Social Media Content Studio (Apple Glassmorphism)
// ============================================================

import React, { useState } from 'react';
import {
  Sparkles,
  Loader2,
  AlertCircle,
  Hash,
  FileText,
  Calendar,
  Video,
  Image,
  Lightbulb,
} from 'lucide-react';
import { generateSocialContent } from './aiService';

function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function LinkedinIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

import type {
  ProductBrief,
  ContentTone,
  SocialContentType,
  SocialPlatform,
  GeneratedResult,
} from './types';
import { ResultCard } from './ResultCard';

interface SocialStudioProps {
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

const CONTENT_TYPES: { type: SocialContentType; icon: React.ReactNode; desc: string }[] = [
  {
    type: 'Instagram Caption',
    icon: <InstagramIcon className="w-4 h-4" />,
    desc: 'Feed post with hashtags',
  },
  {
    type: 'Instagram Carousel',
    icon: <Image className="w-4 h-4" />,
    desc: '5-slide carousel copy',
  },
  {
    type: 'Instagram Reel Hook',
    icon: <Video className="w-4 h-4" />,
    desc: 'Hook lines + caption',
  },
  {
    type: 'Facebook Post',
    icon: <FacebookIcon className="w-4 h-4" />,
    desc: 'Engaging FB post',
  },
  {
    type: 'LinkedIn Post',
    icon: <LinkedinIcon className="w-4 h-4" />,
    desc: 'Professional B2B post',
  },
  {
    type: 'Hashtag Set',
    icon: <Hash className="w-4 h-4" />,
    desc: 'Tiered hashtag strategy',
  },
  {
    type: 'Content Ideas',
    icon: <Lightbulb className="w-4 h-4" />,
    desc: '10 creative ideas',
  },
  {
    type: 'Weekly Content Calendar',
    icon: <Calendar className="w-4 h-4" />,
    desc: '7-day plan',
  },
];

const TONES: ContentTone[] = ['Professional', 'Friendly', 'Playful', 'Luxury', 'Persuasive'];

const PLATFORMS: SocialPlatform[] = ['Instagram', 'Facebook', 'LinkedIn', 'General'];

const OBJECTIVES = [
  'Brand Awareness',
  'Product Launch',
  'Drive Traffic',
  'Increase Sales',
  'Build Community',
  'Promote Sale/Discount',
  'Showcase UGC',
  'Educate Audience',
];

const PLATFORM_MAP: Record<SocialContentType, SocialPlatform> = {
  'Instagram Caption': 'Instagram',
  'Instagram Carousel': 'Instagram',
  'Instagram Reel Hook': 'Instagram',
  'Facebook Post': 'Facebook',
  'LinkedIn Post': 'LinkedIn',
  'Hashtag Set': 'General',
  'Content Ideas': 'General',
  'Weekly Content Calendar': 'General',
};

export function SocialStudio({
  brief,
  results,
  onAddResult,
  onRegenerate,
  onSave,
  onDelete,
  onUpdate,
  regeneratingId,
  noApiKey,
}: SocialStudioProps) {
  const [contentType, setContentType] = useState<SocialContentType>('Instagram Caption');
  const [tone, setTone] = useState<ContentTone>('Friendly');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [objective, setObjective] = useState('Brand Awareness');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      const content = await generateSocialContent({
        brief,
        contentType,
        platform,
        tone,
        marketingObjective: objective,
      });

      const result: GeneratedResult = {
        id: `social-${Date.now()}`,
        timestamp: Date.now(),
        module: 'social',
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

  const handleTypeSelect = (type: SocialContentType) => {
    setContentType(type);
    setPlatform(PLATFORM_MAP[type]);
  };

  const socialResults = results.filter((r) => r.module === 'social');

  return (
    <div className="space-y-6">
      {/* Controls Container */}
      <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03),0_1px_2px_rgba(0,0,0,0.02)] transition-all">
        {/* Title Bar */}
        <div className="px-6 py-4 bg-gradient-to-b from-white/80 to-white/40 border-b border-stone-200/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#A8798C]" />
            <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
              Social Media Content Studio
            </span>
          </div>
          <span className="font-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
            ORGANIC & COMMUNITY
          </span>
        </div>

        <div className="p-6 space-y-6">
          {/* Content Type Grid */}
          <div>
            <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-3">
              Select Content Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CONTENT_TYPES.map(({ type, icon, desc }) => {
                const active = contentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeSelect(type)}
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

          {/* Options Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Tone */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Brand Tone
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

            {/* Platform */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Target Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                className="w-full px-3.5 py-2.5 text-[13px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-xs"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Objective */}
            <div>
              <label className="block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-2">
                Marketing Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full px-3.5 py-2.5 text-[13px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-xs"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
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
      {socialResults.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 px-1">
            <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
              Generated Content Outputs
            </span>
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/20 text-[#A8798C] border border-[#C5A5B3]/40 font-medium">
              {socialResults.length}
            </span>
          </div>
          <div className="space-y-4">
            {[...socialResults].reverse().map((r) => (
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
      {socialResults.length === 0 && !loading && (
        <div className="bg-white/50 backdrop-blur-md border border-dashed border-stone-300 rounded-3xl p-10 text-center">
          <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-[#C5A5B3]/20 text-[#A8798C] flex items-center justify-center shadow-xs">
            <FileText className="w-5 h-5" />
          </div>
          <p className="font-display font-semibold text-[14px] text-[#1E1E24] mb-1">
            Ready to Generate Social Content
          </p>
          <p className="text-[13px] text-[#71717A] max-w-sm mx-auto leading-relaxed">
            Fill in your Product Brief above, select your desired format and tone, then click Generate to create tailored copy with Gemini AI.
          </p>
        </div>
      )}
    </div>
  );
}
