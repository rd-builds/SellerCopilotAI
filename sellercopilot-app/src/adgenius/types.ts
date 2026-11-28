// ============================================================
// AdGenius — Shared Types
// ============================================================

export interface ProductBrief {
  productName: string;
  productDescription: string;
  productCategory: string;
  keyFeatures: string;
  price: string;
  targetAudience: string;
  brandName: string;
  productImageUrl: string; // local object URL after upload
}

export type ContentTone =
  | 'Professional'
  | 'Friendly'
  | 'Playful'
  | 'Luxury'
  | 'Persuasive';

export type SocialPlatform =
  | 'Instagram'
  | 'Facebook'
  | 'LinkedIn'
  | 'General';

export type SocialContentType =
  | 'Instagram Caption'
  | 'Instagram Carousel'
  | 'Instagram Reel Hook'
  | 'Facebook Post'
  | 'LinkedIn Post'
  | 'Hashtag Set'
  | 'Content Ideas'
  | 'Weekly Content Calendar';

export type AdPlatform =
  | 'Facebook & Instagram'
  | 'Google Ads'
  | 'General';

export type AdContentType =
  | 'Ad Copy'
  | 'Google Headlines & Descriptions'
  | 'Promotional Campaign Ideas'
  | 'Headline Variations'
  | 'CTA Recommendations'
  | 'A/B Test Variations';

export type AdObjective =
  | 'Brand Awareness'
  | 'Traffic'
  | 'Lead Generation'
  | 'Conversions'
  | 'Retargeting';

export interface GeneratedResult {
  id: string;
  timestamp: number;
  module: 'social' | 'ads';
  contentType: string;
  platform: string;
  tone: ContentTone;
  content: string;
  brief: ProductBrief;
  saved: boolean;
}
