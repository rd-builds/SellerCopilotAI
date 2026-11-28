// ============================================================
// AdGenius — Social Media Content Studio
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
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
        {/* Title Bar */}
        <div className="px-5 py-3.5 bg-[#FAFAFB] border-b border-[#E2E3E8] flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#09090B]">
            Social Media Content Studio
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* Content Type Grid */}
          <div>
            <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-2.5">
              Content Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CONTENT_TYPES.map(({ type, icon, desc }) => {
                const active = contentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeSelect(type)}
                    className={`flex flex-col items-start gap-1.5 p-3 rounded-[3px] border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                        : 'bg-[#FAFAFB] border-[#E2E3E8] text-[#52525B] hover:border-[#4F46E5] hover:text-[#4F46E5]'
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

          {/* Options Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Tone */}
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Tone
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

            {/* Platform */}
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                className="w-full px-3 py-2.5 text-[13px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5]"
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
              <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5">
                Marketing Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full px-3 py-2.5 text-[13px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5]"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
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
            className="w-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white font-semibold text-[14px] py-3.5 px-5 rounded-[3px] transition flex items-center justify-center gap-2.5 cursor-pointer"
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
      {socialResults.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#52525B]">
              Generated Results
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/20">
              {socialResults.length}
            </span>
          </div>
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
      )}

      {/* Empty State */}
      {socialResults.length === 0 && !loading && (
        <div className="bg-white border border-dashed border-[#E2E3E8] rounded-[4px] p-10 text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#4F46E5]/10 flex items-center justify-center">
            <FileText className="w-5 h-5 text-[#4F46E5]" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B] mb-1">
            No Content Yet
          </p>
          <p className="text-[13.5px] text-[#52525B] max-w-xs mx-auto">
            Fill in your Product Brief above, choose a content type and click Generate.
          </p>
        </div>
      )}
    </div>
  );
}
