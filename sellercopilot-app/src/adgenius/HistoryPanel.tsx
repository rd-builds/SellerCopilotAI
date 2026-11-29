// ============================================================
// AdGenius — Generation History Panel (Apple Glassmorphism)
// ============================================================

import React, { useState } from 'react';
import { History, Bookmark, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import type { GeneratedResult } from './types';

interface HistoryPanelProps {
  results: GeneratedResult[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryPanel({ results, onDelete, onClearAll }: HistoryPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const saved = results.filter((r) => r.saved);
  const all = [...results].reverse();

  return (
    <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03),0_1px_2px_rgba(0,0,0,0.02)] transition-all">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-b from-white/80 to-white/40 border-b border-stone-200/50 hover:bg-white/90 transition-all cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-[#71717A]">
            <History className="w-4 h-4" />
          </div>
          <span className="font-display font-semibold text-[14px] text-[#1E1E24]">
            Generation History
          </span>
          <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[#52525B] font-medium">
            {results.length} total
          </span>
          {saved.length > 0 && (
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/20 border border-[#C5A5B3]/40 text-[#A8798C] flex items-center gap-1 font-medium">
              <Bookmark className="w-2.5 h-2.5" />
              {saved.length} saved
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {results.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClearAll();
              }}
              className="text-[11px] font-medium text-rose-600 hover:text-rose-700 px-2.5 py-1 rounded-lg border border-rose-200/60 bg-rose-50/50 hover:bg-rose-50 transition-all cursor-pointer"
            >
              Clear All
            </button>
          )}
          <div className="w-5 h-5 rounded-md bg-stone-100/80 flex items-center justify-center text-[#71717A]">
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </div>
      </button>

      {expanded && (
        <div className="p-5 sm:p-6">
          {all.length === 0 ? (
            <p className="text-center text-[12px] text-[#A1A1AA] py-6 font-medium">
              No generations recorded yet
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
              {all.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-stone-200/50 bg-white/60 hover:bg-white/90 shadow-2xs transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0 bg-[#A8798C]" />
                    <div className="min-w-0">
                      <div className="text-[13px] text-[#1E1E24] font-medium truncate">
                        {r.contentType}
                      </div>
                      <div className="text-[11.5px] text-[#71717A] truncate">
                        {r.brief.productName || 'General Product'} · {r.tone} · {r.platform}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {r.saved && <Bookmark className="w-3.5 h-3.5 text-[#A8798C]" />}
                    <span className="font-mono text-[10px] text-[#A1A1AA]">
                      {new Date(r.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(r.id)}
                      className="p-1 rounded-lg text-[#A1A1AA] hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                      aria-label="Delete history entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
