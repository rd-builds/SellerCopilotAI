// ============================================================
// AdGenius — Generation History Panel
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
    <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3.5 bg-[#FAFAFB] border-b border-[#E2E3E8] hover:bg-[#F4F4F6] transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <History className="w-4 h-4 text-[#52525B]" />
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#09090B]">
            Generation History
          </span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#F4F4F6] border border-[#E2E3E8] text-[#52525B]">
            {results.length} total
          </span>
          {saved.length > 0 && (
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 border border-[#4F46E5]/20 text-[#4F46E5] flex items-center gap-1">
              <Bookmark className="w-2.5 h-2.5" />
              {saved.length} saved
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {results.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClearAll();
              }}
              className="font-mono text-[10px] text-red-500 hover:text-red-700 px-2 py-1 rounded-[2px] border border-transparent hover:border-red-200 transition cursor-pointer"
            >
              Clear All
            </button>
          )}
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#52525B]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#52525B]" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-4">
          {all.length === 0 ? (
            <p className="text-center font-mono text-[11px] text-[#A1A1AA] py-6">
              No generations yet
            </p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {all.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[3px] border border-[#E2E3E8] bg-[#FAFAFB] hover:bg-[#F4F4F6] transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        r.module === 'social' ? 'bg-[#4F46E5]' : 'bg-[#2563EB]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-[#09090B] font-medium truncate">
                        {r.contentType}
                      </div>
                      <div className="font-mono text-[10px] text-[#52525B] truncate">
                        {r.brief.productName} · {r.tone} · {r.platform}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {r.saved && <Bookmark className="w-3.5 h-3.5 text-[#4F46E5]" />}
                    <span className="font-mono text-[9.5px] text-[#A1A1AA]">
                      {new Date(r.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(r.id)}
                      className="text-[#A1A1AA] hover:text-red-500 transition cursor-pointer"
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
