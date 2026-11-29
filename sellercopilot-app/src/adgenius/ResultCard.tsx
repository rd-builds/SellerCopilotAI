// ============================================================
// AdGenius — Generated Result Card (Apple Glassmorphism)
// ============================================================

import React, { useState, useRef } from 'react';
import {
  Copy,
  Check,
  RefreshCw,
  Edit3,
  Bookmark,
  BookmarkCheck,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { GeneratedResult } from './types';

interface ResultCardProps {
  result: GeneratedResult;
  onRegenerate: (id: string) => void;
  onSave: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, content: string) => void;
  regenerating?: boolean;
}

export function ResultCard({
  result,
  onRegenerate,
  onSave,
  onDelete,
  onUpdate,
  regenerating,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(result.content);
  const [expanded, setExpanded] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = result.content;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveEdit = () => {
    onUpdate(result.id, editValue);
    setEditing(false);
  };

  return (
    <div
      className={`bg-white/80 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03),0_1px_2px_rgba(0,0,0,0.02)] transition-all duration-300 ${
        regenerating ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-b from-white/90 to-white/50 border-b border-stone-200/50">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="w-2 h-2 rounded-full shrink-0 bg-[#A8798C]" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30">
            {result.module === 'social' ? 'SOCIAL' : 'AD CAMPAIGN'}
          </span>
          <span className="text-[13px] text-[#1E1E24] font-semibold">
            {result.contentType}
          </span>
          <span className="text-stone-300">•</span>
          <span className="text-[12px] text-[#52525B]">{result.platform}</span>
          <span className="text-stone-300">•</span>
          <span className="text-[12px] text-[#52525B]">{result.tone}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[#71717A]">
            {new Date(result.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-label="Toggle result visibility"
            className="p-1 rounded-lg text-[#52525B] hover:text-[#1E1E24] hover:bg-stone-100/70 transition cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {/* Content Area */}
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#71717A] font-medium">
                Target Product: {result.brief.productName || 'General SKU'}
              </span>
            </div>

            {editing ? (
              <div className="space-y-3">
                <textarea
                  ref={textareaRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  rows={10}
                  className="w-full text-[13.5px] leading-relaxed text-[#1E1E24] bg-white/70 backdrop-blur-sm border border-[#A8798C] rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-[#A8798C]/20 resize-y font-sans shadow-inner"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="text-[12px] font-medium px-4 py-2 bg-[#A8798C] text-white rounded-xl hover:bg-[#976a7d] shadow-sm transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditValue(result.content);
                      setEditing(false);
                    }}
                    className="text-[12px] font-medium px-4 py-2 border border-stone-200 bg-white/80 text-[#52525B] rounded-xl hover:bg-white hover:text-[#1E1E24] transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                <pre className="whitespace-pre-line font-sans text-[13.5px] leading-[1.75] text-[#1E1E24]">
                  {result.content}
                </pre>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="px-5 py-3.5 bg-gradient-to-t from-white/90 to-white/40 border-t border-stone-200/50 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Copy */}
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-all cursor-pointer ${
                  copied
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs'
                    : 'border-stone-200/80 bg-white/80 hover:bg-white text-[#3F3F46] hover:text-[#1E1E24] shadow-xs'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-[#A8798C]" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {/* Edit */}
              <button
                type="button"
                onClick={() => setEditing(!editing)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200/80 bg-white/80 hover:bg-white text-[#3F3F46] hover:text-[#1E1E24] text-[12px] font-medium shadow-xs transition-all cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#A8798C]" />
                <span>{editing ? 'Editing' : 'Edit'}</span>
              </button>

              {/* Regenerate */}
              <button
                type="button"
                onClick={() => onRegenerate(result.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200/80 bg-white/80 hover:bg-white text-[#3F3F46] hover:text-[#1E1E24] text-[12px] font-medium shadow-xs transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#A8798C]" />
                <span>Regenerate</span>
              </button>

              {/* Save / Bookmark */}
              <button
                type="button"
                onClick={() => onSave(result.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-medium transition-all cursor-pointer ${
                  result.saved
                    ? 'bg-[#C5A5B3]/20 text-[#A8798C] border-[#C5A5B3]/40 shadow-xs'
                    : 'border-stone-200/80 bg-white/80 hover:bg-white text-[#3F3F46] hover:text-[#1E1E24] shadow-xs'
                }`}
              >
                {result.saved ? (
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#A8798C]" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5 text-[#71717A]" />
                )}
                <span>{result.saved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            {/* Delete */}
            <button
              type="button"
              onClick={() => onDelete(result.id)}
              className="p-1.5 rounded-xl text-[#71717A] hover:text-rose-600 hover:bg-rose-50/80 transition-all cursor-pointer"
              aria-label="Delete result"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
