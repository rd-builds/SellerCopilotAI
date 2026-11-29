// ============================================================
// AdGenius — Main Workspace Shell (Apple Glassmorphism Redesign)
// ============================================================

import React, { useState, useCallback, useEffect } from 'react';
import { X, Sparkles, ArrowLeft, Share2, Megaphone } from 'lucide-react';
import { ProductBriefPanel } from './ProductBriefPanel';
import { SocialStudio } from './SocialStudio';
import { AdGenerator } from './AdGenerator';
import { HistoryPanel } from './HistoryPanel';
import type { ProductBrief, GeneratedResult } from './types';
import { generateSocialContent, generateAdContent, checkServerHealth } from './aiService';

const DEFAULT_BRIEF: ProductBrief = {
  productName: '',
  productDescription: '',
  productCategory: '',
  keyFeatures: '',
  price: '',
  targetAudience: '',
  brandName: '',
  productImageUrl: '',
};

type WorkspaceTab = 'social' | 'ads';

interface AdGeniusWorkspaceProps {
  onClose: () => void;
  initialDraft?: Partial<ProductBrief & { contentType?: string }> | null;
}

export function AdGeniusWorkspace({ onClose, initialDraft }: AdGeniusWorkspaceProps) {
  const [brief, setBrief] = useState<ProductBrief>(() => {
    if (initialDraft) {
      return {
        ...DEFAULT_BRIEF,
        productName: initialDraft.productName || '',
        productDescription: initialDraft.productDescription || '',
        targetAudience: initialDraft.targetAudience || '',
        brandName: initialDraft.brandName || '',
      };
    }
    return DEFAULT_BRIEF;
  });

  const [briefCollapsed, setBriefCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('social');
  const [results, setResults] = useState<GeneratedResult[]>([]);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    checkServerHealth().then((res) => {
      setApiKeyConfigured(res.apiKeyConfigured);
    });
  }, []);

  const noApiKey = apiKeyConfigured === false;

  const handleAddResult = useCallback((r: GeneratedResult) => {
    setResults((prev) => [...prev, r]);
  }, []);

  const handleRegenerate = useCallback(
    async (id: string) => {
      const existing = results.find((r) => r.id === id);
      if (!existing) return;
      setRegeneratingId(id);
      try {
        let content: string;
        if (existing.module === 'social') {
          content = await generateSocialContent({
            brief: existing.brief,
            contentType: existing.contentType as Parameters<typeof generateSocialContent>[0]['contentType'],
            platform: existing.platform as Parameters<typeof generateSocialContent>[0]['platform'],
            tone: existing.tone,
            marketingObjective: 'Brand Awareness',
          });
        } else {
          content = await generateAdContent({
            brief: existing.brief,
            contentType: existing.contentType as Parameters<typeof generateAdContent>[0]['contentType'],
            platform: existing.platform as Parameters<typeof generateAdContent>[0]['platform'],
            tone: existing.tone,
            objective: 'Conversions',
            targetAudience: existing.brief.targetAudience,
          });
        }
        setResults((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, content, timestamp: Date.now() } : r
          )
        );
      } catch (err) {
        console.error('Regenerate failed:', err);
      } finally {
        setRegeneratingId(null);
      }
    },
    [results]
  );

  const handleSave = useCallback((id: string) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, saved: !r.saved } : r))
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setResults((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleUpdate = useCallback((id: string, content: string) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, content } : r))
    );
  }, []);

  const handleClearAll = useCallback(() => {
    setResults([]);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#FDFCFB] overflow-y-auto selection:bg-[#C5A5B3]/25 selection:text-[#1E1E24]">
      {/* Subtle Atmospheric Light Diffusion (Soft Frosted Highlights) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-[#C5A5B3]/10 rounded-full blur-3xl opacity-70" />
        <div className="absolute top-48 right-12 w-80 h-80 bg-[#A8798C]/6 rounded-full blur-3xl opacity-60" />
      </div>

      {/* Floating Apple-Style Frosted Top Bar */}
      <div className="sticky top-0 z-30 bg-[#FDFCFB]/80 backdrop-blur-xl border-b border-stone-200/60 shadow-[0_1px_12px_rgba(0,0,0,0.02)] transition-all">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Back Action & Branding */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onClose}
              className="group p-2 rounded-xl border border-stone-200/70 bg-white/70 hover:bg-white text-[#52525B] hover:text-[#1E1E24] hover:border-stone-300 shadow-[0_1px_3px_rgba(0,0,0,0.03)] backdrop-blur-md transition-all cursor-pointer"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#A8798C] to-[#926576] flex items-center justify-center shadow-[0_2px_8px_rgba(168,121,140,0.25)] border border-white/40">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold text-[17px] tracking-[-0.02em] text-[#1E1E24]">
                  AdGenius
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 font-medium">
                  STUDIO
                </span>
              </div>
            </div>
          </div>

          {/* Center: Apple Segmented Glass Tab Controller */}
          <div className="hidden sm:inline-flex items-center p-1 rounded-2xl bg-stone-200/50 backdrop-blur-md border border-stone-200/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]">
            <button
              type="button"
              onClick={() => setActiveTab('social')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-[12.5px] font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'social'
                  ? 'bg-white text-[#1E1E24] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_1px_rgba(0,0,0,0.04)] border border-stone-200/60'
                  : 'text-[#52525B] hover:text-[#1E1E24] hover:bg-white/40'
              }`}
            >
              <Share2 className={`w-3.5 h-3.5 ${activeTab === 'social' ? 'text-[#A8798C]' : 'text-[#71717A]'}`} />
              <span>Social Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ads')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-[12.5px] font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'ads'
                  ? 'bg-white text-[#1E1E24] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_1px_rgba(0,0,0,0.04)] border border-stone-200/60'
                  : 'text-[#52525B] hover:text-[#1E1E24] hover:bg-white/40'
              }`}
            >
              <Megaphone className={`w-3.5 h-3.5 ${activeTab === 'ads' ? 'text-[#A8798C]' : 'text-[#71717A]'}`} />
              <span>Ad Campaigns</span>
            </button>
          </div>

          {/* Right: Close Action */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AdGenius workspace"
              className="p-2 rounded-xl border border-stone-200/70 bg-white/70 hover:bg-white text-[#52525B] hover:text-[#1E1E24] hover:border-stone-300 shadow-[0_1px_3px_rgba(0,0,0,0.03)] backdrop-blur-md transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Segmented Tab Bar */}
        <div className="sm:hidden px-4 pb-3">
          <div className="flex items-center p-1 rounded-2xl bg-stone-200/50 backdrop-blur-md border border-stone-200/70">
            <button
              type="button"
              onClick={() => setActiveTab('social')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[12px] font-medium transition-all cursor-pointer ${
                activeTab === 'social'
                  ? 'bg-white text-[#1E1E24] shadow-sm border border-stone-200/60'
                  : 'text-[#52525B]'
              }`}
            >
              <Share2 className={`w-3.5 h-3.5 ${activeTab === 'social' ? 'text-[#A8798C]' : ''}`} />
              <span>Social Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ads')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[12px] font-medium transition-all cursor-pointer ${
                activeTab === 'ads'
                  ? 'bg-white text-[#1E1E24] shadow-sm border border-stone-200/60'
                  : 'text-[#52525B]'
              }`}
            >
              <Megaphone className={`w-3.5 h-3.5 ${activeTab === 'ads' ? 'text-[#A8798C]' : ''}`} />
              <span>Ad Campaigns</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Product Brief (Shared Frosted Glass Component) */}
        <ProductBriefPanel
          brief={brief}
          onChange={setBrief}
          collapsed={briefCollapsed}
          onToggleCollapse={() => setBriefCollapsed((v) => !v)}
        />

        {/* Studio Pane */}
        {activeTab === 'social' ? (
          <SocialStudio
            brief={brief}
            results={results}
            onAddResult={handleAddResult}
            onRegenerate={handleRegenerate}
            onSave={handleSave}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            regeneratingId={regeneratingId}
            noApiKey={noApiKey}
          />
        ) : (
          <AdGenerator
            brief={brief}
            results={results}
            onAddResult={handleAddResult}
            onRegenerate={handleRegenerate}
            onSave={handleSave}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            regeneratingId={regeneratingId}
            noApiKey={noApiKey}
          />
        )}

        {/* History */}
        {results.length > 0 && (
          <HistoryPanel
            results={results}
            onDelete={handleDelete}
            onClearAll={handleClearAll}
          />
        )}
      </div>
    </div>
  );
}
