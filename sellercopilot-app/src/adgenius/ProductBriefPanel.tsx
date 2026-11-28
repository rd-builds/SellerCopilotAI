// ============================================================
// AdGenius — Shared Product Brief Panel
// Reusable across Social Studio and Ad Campaign Generator
// ============================================================

import React, { useRef, useState } from 'react';
import { Upload, X, Package, Tag, Users, DollarSign, Star, Briefcase } from 'lucide-react';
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
    'w-full px-3 py-2.5 text-[13.5px] text-[#09090B] bg-[#FAFAFB] border border-[#E2E3E8] rounded-[3px] focus:outline-none focus:border-[#4F46E5] transition placeholder:text-[#A1A1AA]';
  const labelCls =
    'block font-mono text-[10.5px] uppercase tracking-wider text-[#52525B] mb-1.5 flex items-center gap-1.5';

  return (
    <div className="bg-white border border-[#E2E3E8] rounded-[4px] overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full flex items-center justify-between px-5 py-3.5 bg-[#FAFAFB] border-b border-[#E2E3E8] hover:bg-[#F4F4F6] transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-[3px] bg-[#4F46E5] flex items-center justify-center">
            <Package className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#09090B]">
            Product Brief
          </span>
          {brief.productName && (
            <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-[2px] bg-[#4F46E5]/10 text-[#4F46E5] border border-[#4F46E5]/20 max-w-[180px] truncate">
              {brief.productName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-[#52525B]">
            {collapsed ? 'EXPAND' : 'COLLAPSE'}
          </span>
          <span className="text-[#52525B] text-[14px]">{collapsed ? '▸' : '▾'}</span>
        </div>
      </button>

      {!collapsed && (
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Product Name */}
          <div>
            <label className={labelCls}>
              <Tag className="w-3 h-3" /> Product Name *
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
              <Briefcase className="w-3 h-3" /> Brand Name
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
              <Package className="w-3 h-3" /> Product Description *
            </label>
            <textarea
              rows={3}
              value={brief.productDescription}
              onChange={(e) => update('productDescription', e.target.value)}
              placeholder="Describe materials, design, key qualities, what makes it unique..."
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Category */}
          <div>
            <label className={labelCls}>
              <Tag className="w-3 h-3" /> Category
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
              <DollarSign className="w-3 h-3" /> Price (Optional)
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
              <Star className="w-3 h-3" /> Key Features & Benefits
            </label>
            <textarea
              rows={2}
              value={brief.keyFeatures}
              onChange={(e) => update('keyFeatures', e.target.value)}
              placeholder="e.g. Odor-resistant, machine washable, 100% organic cotton, 4-way stretch..."
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Target Audience */}
          <div>
            <label className={labelCls}>
              <Users className="w-3 h-3" /> Target Audience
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
                className={`${inputCls} mt-2`}
              />
            )}
          </div>

          {/* Product Image Upload */}
          <div>
            <label className={labelCls}>
              <Upload className="w-3 h-3" /> Product Image (Optional)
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
              className="relative border border-dashed border-[#52525B]/40 hover:border-[#4F46E5] rounded-[3px] p-3 cursor-pointer transition flex items-center gap-3"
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
                    className="w-10 h-10 object-cover rounded-[2px] border border-[#E2E3E8]"
                  />
                  <span className="font-mono text-[11px] text-[#09090B]">
                    Image uploaded — click to change
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      update('productImageUrl', '');
                    }}
                    className="ml-auto text-[#52525B] hover:text-red-500 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <div className="w-9 h-9 rounded-[3px] bg-[#F4F4F6] border border-[#E2E3E8] flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4 text-[#52525B]" />
                  </div>
                  <span className="font-mono text-[11px] text-[#52525B]">
                    Drop image or click to upload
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
