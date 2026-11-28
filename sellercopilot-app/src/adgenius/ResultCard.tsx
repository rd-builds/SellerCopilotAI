// ============================================================
// AdGenius — Generated Result Card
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
      // fallback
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

  const moduleColor =
    result.module === 'social'
      ? { badge: 'bg-[#4F46E5]/10 text-[#4F46E5] border-[#4F46E5]/20', dot: 'bg-[#4F46E5]' }
      : { badge: 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/20', dot: 'bg-[#2563EB]' };

  return (
    <div
      className={`bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden transition-opacity ${
        regenerating ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#FAFAFB] border-b border-[#E2E3E8]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${moduleColor.dot}`} />
          <span
            className={`font-mono text-[10px] px-2 py-0.5 rounded-[2px] border ${moduleColor.badge}`}
          >
            {result.module === 'social' ? 'SOCIAL' : 'ADS'}
          </span>
          <span className="font-mono text-[10.5px] text-[#09090B] font-medium">
            {result.contentType}
          </span>
          <span className="font-mono text-[10px] text-[#52525B]">•</span>
          <span className="font-mono text-[10px] text-[#52525B]">{result.platform}</span>
          <span className="font-mono text-[10px] text-[#52525B]">•</span>
          <span className="font-mono text-[10px] text-[#52525B]">{result.tone}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9.5px] text-[#A1A1AA]">
            {new Date(result.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-[#52525B] hover:text-[#09090B] transition cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {/* Content Area */}
          <div className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B] mb-2">
              {result.brief.productName}
            </div>

            {editing ? (
              <div>
                <textarea
                  ref={textareaRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  rows={12}
                  className="w-full text-[13.5px] leading-[1.7] text-[#09090B] bg-[#FAFAFB] border border-[#4F46E5] rounded-[3px] p-3 focus:outline-none resize-y font-sans"
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="font-mono text-[11px] px-3 py-1.5 bg-[#09090B] text-white rounded-[3px] hover:bg-[#4F46E5] transition cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditValue(result.content);
                      setEditing(false);
                    }}
                    className="font-mono text-[11px] px-3 py-1.5 bg-white border border-[#E2E3E8] text-[#52525B] rounded-[3px] hover:border-[#09090B] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[13.5px] leading-[1.75] text-[#09090B] whitespace-pre-line">
                {result.content}
              </p>
            )}
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-2 px-4 py-3 border-t border-[#E2E3E8] bg-[#FAFAFB]/60 flex-wrap">
            {/* Copy */}
            <button
              type="button"
              onClick={handleCopy}
              title="Copy to clipboard"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] text-[#09090B] hover:border-[#09090B] transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {/* Regenerate */}
            <button
              type="button"
              onClick={() => onRegenerate(result.id)}
              title="Regenerate"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] text-[#09090B] hover:border-[#4F46E5] hover:text-[#4F46E5] transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </button>

            {/* Edit */}
            <button
              type="button"
              onClick={() => {
                setEditValue(result.content);
                setEditing(true);
              }}
              title="Edit"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] text-[#09090B] hover:border-[#09090B] transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>

            {/* Save */}
            <button
              type="button"
              onClick={() => onSave(result.id)}
              title={result.saved ? 'Saved' : 'Save'}
              className={`inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] border transition cursor-pointer ${
                result.saved
                  ? 'bg-[#4F46E5]/10 border-[#4F46E5]/30 text-[#4F46E5]'
                  : 'bg-white border-[#E2E3E8] text-[#09090B] hover:border-[#4F46E5] hover:text-[#4F46E5]'
              }`}
            >
              {result.saved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save</span>
                </>
              )}
            </button>

            {/* Delete */}
            <button
              type="button"
              onClick={() => onDelete(result.id)}
              title="Delete"
              className="ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1.5 rounded-[3px] bg-white border border-[#E2E3E8] text-[#52525B] hover:border-red-400 hover:text-red-500 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
