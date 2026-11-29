// ============================================================
// AdGenius — Shared Product Brief Panel (Apple Glassmorphism)
// ============================================================

import React, { useRef, useState } from 'react';
import { Upload, X, Package, Tag, Users, DollarSign, Star, Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import type { ProductBrief } from './types';

interface ProductBriefPanelProps {
  brief: ProductBrief;
  onChange: (brief: ProductBrief) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const CATEGORIES = [
  'Fashion & Apparel',
  'Footwear',
  'Beauty & Skincare',
  'Home & Living',
  'Electronics',
  'Health & Wellness',
  'Food & Beverage',
  'Sports & Fitness',
  'Jewelry & Accessories',
  'Books & Stationery',
  'Pet Products',
  'Baby & Kids',
  'Other',
];

const AUDIENCE_OPTIONS = [
  'Urban Professionals',
  'Young Adults (18–24)',
  'Parents & Families',
  'Fitness Enthusiasts',
  'Eco-Conscious Shoppers',
  'Luxury Buyers',
  'Students',
  'Remote Workers',
  'Creative Professionals',
  'Seniors (55+)',
  'Custom (type below)',
];

export function ProductBriefPanel({
  brief,
  onChange,
  collapsed,
  onToggleCollapse,
}: ProductBriefPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [customAudience, setCustomAudience] = useState('');
  const [showCustomAudience, setShowCustomAudience] = useState(false);

  const update = (field: keyof ProductBrief, value: string) => {
    onChange({ ...brief, [field]: value });
  };

  const handleImageUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    update('productImageUrl', url);
  };

  const handleAudienceChange = (val: string) => {
    if (val === 'Custom (type below)') {
      setShowCustomAudience(true);
      update('targetAudience', customAudience);
    } else {
      setShowCustomAudience(false);
      update('targetAudience', val);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 text-[13.5px] text-[#1E1E24] bg-white/60 backdrop-blur-sm border border-stone-200/70 rounded-xl focus:bg-white focus:outline-none focus:border-[#A8798C] focus:ring-2 focus:ring-[#A8798C]/15 transition-all shadow-[0_1px_2px_rgba(0,0,0,0.02)] placeholder:text-[#A1A1AA]';
  const labelCls =
    'block text-[11.5px] font-medium tracking-normal text-[#3F3F46] mb-1.5 flex items-center gap-1.5';

  return (
    <div className="bg-white/75 backdrop-blur-xl border border-stone-200/60 rounded-3xl overflow-hidden shadow-[0_4px_24px_-2px_rgba(0,0,0,0.03),0_1px_2px_rgba(0,0,0,0.02)] transition-all">
      {/* Header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-b from-white/80 to-white/40 border-b border-stone-200/50 hover:bg-white/90 transition-all cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#C5A5B3]/20 border border-[#C5A5B3]/30 flex items-center justify-center text-[#A8798C]">
            <Package className="w-4 h-4" />
          </div>
          <span className="font-display font-semibold text-[14px] text-[#1E1E24] tracking-[-0.01em]">
            Product Brief & Context
          </span>
          {brief.productName && (
            <span className="font-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-[#C5A5B3]/15 text-[#A8798C] border border-[#C5A5B3]/30 max-w-[200px] truncate font-medium">
              {brief.productName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[#71717A] text-[12px] font-medium">
          <span>{collapsed ? 'Expand Details' : 'Hide Details'}</span>
          <div className="w-5 h-5 rounded-md bg-stone-100/80 flex items-center justify-center">
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </div>
        </div>
      </button>

      {!collapsed && (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Product Name */}
          <div>
            <label className={labelCls}>
              <Tag className="w-3.5 h-3.5 text-[#A8798C]" /> Product Name <span className="text-[#A8798C]">*</span>
            </label>
            <input
              type="text"
              value={brief.productName}
              onChange={(e) => update('productName', e.target.value)}
              placeholder="e.g. Merino Everyday Tee"
              className={inputCls}
            />
          </div>

          {/* Brand Name */}
          <div>
            <label className={labelCls}>
              <Briefcase className="w-3.5 h-3.5 text-[#A8798C]" /> Brand Name
            </label>
            <input
              type="text"
              value={brief.brandName}
              onChange={(e) => update('brandName', e.target.value)}
              placeholder="e.g. Studio Merino"
              className={inputCls}
            />
          </div>

          {/* Product Description */}
          <div className="md:col-span-2">
            <label className={labelCls}>
              <Package className="w-3.5 h-3.5 text-[#A8798C]" /> Product Description <span className="text-[#A8798C]">*</span>
            </label>
            <textarea
              rows={3}
              value={brief.productDescription}
              onChange={(e) => update('productDescription', e.target.value)}
              placeholder="Describe materials, design, key qualities, what makes it unique..."
              className={`${inputCls} resize-none leading-relaxed`}
            />
          </div>

          {/* Category */}
          <div>
            <label className={labelCls}>
              <Tag className="w-3.5 h-3.5 text-[#A8798C]" /> Category
            </label>
            <select
              value={brief.productCategory}
              onChange={(e) => update('productCategory', e.target.value)}
              className={inputCls}
            >
              <option value="">Select a category...</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Price */}
          <div>
            <label className={labelCls}>
              <DollarSign className="w-3.5 h-3.5 text-[#A8798C]" /> Price (Optional)
            </label>
            <input
              type="text"
              value={brief.price}
              onChange={(e) => update('price', e.target.value)}
              placeholder="e.g. $49 or $29–$59"
              className={inputCls}
            />
          </div>

          {/* Key Features */}
          <div className="md:col-span-2">
            <label className={labelCls}>
              <Star className="w-3.5 h-3.5 text-[#A8798C]" /> Key Features & Benefits
            </label>
            <textarea
              rows={2}
              value={brief.keyFeatures}
              onChange={(e) => update('keyFeatures', e.target.value)}
              placeholder="e.g. Odor-resistant, machine washable, 100% organic cotton, 4-way stretch..."
              className={`${inputCls} resize-none leading-relaxed`}
            />
          </div>

          {/* Target Audience */}
          <div>
            <label className={labelCls}>
              <Users className="w-3.5 h-3.5 text-[#A8798C]" /> Target Audience
            </label>
            <select
              value={
                showCustomAudience ? 'Custom (type below)' : brief.targetAudience
              }
              onChange={(e) => handleAudienceChange(e.target.value)}
              className={inputCls}
            >
              <option value="">Select audience...</option>
              {AUDIENCE_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            {showCustomAudience && (
              <input
                type="text"
                value={customAudience}
                onChange={(e) => {
                  setCustomAudience(e.target.value);
                  update('targetAudience', e.target.value);
                }}
                placeholder="Describe your target audience..."
                className={`${inputCls} mt-2.5`}
              />
            )}
          </div>

          {/* Product Image Upload */}
          <div>
            <label className={labelCls}>
              <Upload className="w-3.5 h-3.5 text-[#A8798C]" /> Product Image (Optional)
            </label>
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f && f.type.startsWith('image/')) handleImageUpload(f);
              }}
              className="relative border border-dashed border-stone-300 hover:border-[#A8798C] bg-stone-50/40 hover:bg-white/80 rounded-xl p-3 cursor-pointer transition-all flex items-center gap-3 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f);
                }}
              />
              {brief.productImageUrl ? (
                <>
                  <img
                    src={brief.productImageUrl}
                    alt="Product"
                    className="w-10 h-10 object-cover rounded-lg border border-stone-200/80 shadow-xs"
                  />
                  <span className="text-[12px] text-[#1E1E24] font-medium">
                    Image uploaded — click to change
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      update('productImageUrl', '');
                    }}
                    className="ml-auto p-1 text-[#71717A] hover:text-rose-600 rounded-md hover:bg-rose-50 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <div className="w-9 h-9 rounded-lg bg-white border border-stone-200/80 shadow-xs flex items-center justify-center shrink-0 text-[#71717A]">
                    <Upload className="w-4 h-4" />
                  </div>
                  <span className="text-[12px] text-[#71717A]">
                    Drop image or click to select
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
