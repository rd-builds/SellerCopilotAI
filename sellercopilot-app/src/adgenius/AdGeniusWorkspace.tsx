// ============================================================
// AdGenius — Main Workspace Shell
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
        // silent fail — user can retry manually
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
    <div className="fixed inset-0 z-50 bg-[#FAFAFB] overflow-y-auto">
      {/* Top Bar */}
      <div className="sticky top-0 z-10 bg-[#FAFAFB]/95 backdrop-blur-md border-b border-[#E2E3E8]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-[3px] border border-[#E2E3E8] bg-white text-[#52525B] hover:text-[#09090B] hover:border-[#09090B] transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[3px] bg-[#4F46E5] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-semibold text-[16px] tracking-[-0.02em] text-[#09090B]">
                AdGenius
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/20">
                AI STUDIO
              </span>
            </div>
          </div>

          {/* Center: Tabs */}
          <div className="hidden sm:flex items-center border border-[#E2E3E8] rounded-[3px] overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setActiveTab('social')}
              className={`flex items-center gap-2 px-4 py-2 font-mono text-[11.5px] font-medium transition cursor-pointer ${
                activeTab === 'social'
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F6]'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              Social Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ads')}
              className={`flex items-center gap-2 px-4 py-2 font-mono text-[11.5px] font-medium transition cursor-pointer ${
                activeTab === 'ads'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F6]'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              Ad Campaigns
            </button>
          </div>

          {/* Right: Close */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AdGenius workspace"
            className="p-2 rounded-[3px] border border-[#E2E3E8] bg-white text-[#52525B] hover:text-[#09090B] hover:border-[#09090B] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Tab Bar */}
        <div className="sm:hidden border-t border-[#E2E3E8] flex">
          <button
            type="button"
            onClick={() => setActiveTab('social')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-[11px] font-medium transition cursor-pointer ${
              activeTab === 'social'
                ? 'bg-[#4F46E5] text-white'
                : 'bg-white text-[#52525B]'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            Social Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-[11px] font-medium transition cursor-pointer ${
              activeTab === 'ads'
                ? 'bg-[#2563EB] text-white'
                : 'bg-white text-[#52525B]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Ad Campaigns
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-6 space-y-5">
        {/* Product Brief (Shared) */}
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
