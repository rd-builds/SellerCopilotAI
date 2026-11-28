// ============================================================
// AdGenius — AI Service Client (Secure Server-Side Calls)
// Calls server-side /api/generate powered by Gemini 3.8 Flash
// via Google's official Interactions API (@google/genai SDK)
// ============================================================

import type {
  ProductBrief,
  ContentTone,
  SocialContentType,
  AdContentType,
  AdObjective,
  AdPlatform,
  SocialPlatform,
} from './types';

export const GEMINI_MODEL = 'gemini-3.8-flash';

// ── Helpers ─────────────────────────────────────────────────

function buildProductContext(brief: ProductBrief): string {
  const parts = [
    `Product Name: ${brief.productName}`,
    `Category: ${brief.productCategory || 'General'}`,
    brief.brandName ? `Brand: ${brief.brandName}` : '',
    `Description: ${brief.productDescription}`,
    brief.keyFeatures ? `Key Features & Benefits: ${brief.keyFeatures}` : '',
    brief.price ? `Price: ${brief.price}` : '',
    `Target Audience: ${brief.targetAudience}`,
  ];
  return parts.filter(Boolean).join('\n');
}

function getToneGuidance(tone: ContentTone): string {
  const map: Record<ContentTone, string> = {
    Professional:
      'Use a polished, authoritative voice. Formal language. Business-appropriate.',
    Friendly:
      'Warm, conversational, approachable. Speak like a trusted friend.',
    Playful:
      'Fun, energetic, witty. Use emojis sparingly. Light-hearted.',
    Luxury:
      'Elevated, aspirational. Sophisticated language. Evoke exclusivity and craftsmanship.',
    Persuasive:
      'Bold, action-oriented, compelling. Focus on benefits and urgency.',
  };
  return map[tone];
}

// ── Social Media Prompt Builder ──────────────────────────────

export function buildSocialPrompt(
  brief: ProductBrief,
  contentType: SocialContentType,
  platform: SocialPlatform,
  tone: ContentTone,
  marketingObjective: string
): string {
  const ctx = buildProductContext(brief);
  const toneGuide = getToneGuidance(tone);

  const typeInstructions: Record<SocialContentType, string> = {
    'Instagram Caption': `Write a compelling Instagram caption (150–220 words). Include a strong hook, product benefits, and a CTA. End with 5–8 relevant hashtags on a new line.`,
    'Instagram Carousel': `Write content for a 5-slide Instagram carousel. Format as:\nSlide 1 (Hook): ...\nSlide 2 (Problem): ...\nSlide 3 (Solution): ...\nSlide 4 (Features): ...\nSlide 5 (CTA): ...\nInclude a hashtag set at the end.`,
    'Instagram Reel Hook': `Write 3 punchy Instagram Reel hook lines (first 3 seconds of video), then write a full caption for the reel. The hooks should stop the scroll immediately.`,
    'Facebook Post': `Write a Facebook post (100–200 words). Conversational, shareable. Include a question or CTA to drive engagement. Add 3–5 hashtags.`,
    'LinkedIn Post': `Write a professional LinkedIn post (150–250 words). Tell a brief story or insight related to the product and audience. Include a CTA. Add 5 relevant hashtags.`,
    'Hashtag Set': `Generate 3 sets of hashtags:\n1. BRANDED (5 hashtags) — brand/product specific\n2. NICHE (8 hashtags) — targeted community tags\n3. DISCOVERY (7 hashtags) — trending broad reach\nFormat each set clearly labeled.`,
    'Content Ideas': `Generate 10 unique social media content ideas for this product. Format as a numbered list. Each idea should have a title and a 1-sentence description. Mix formats: carousels, reels, stories, polls, UGC prompts.`,
    'Weekly Content Calendar': `Create a 7-day social media content calendar. For each day include:\n- Day & Platform\n- Content Type\n- Topic/Theme\n- Brief (1–2 sentences)\nFormat as a clean table or structured list.`,
  };

  return `You are an expert e-commerce marketing copywriter specializing in social media content.

TONE: ${toneGuide}
PLATFORM: ${platform}
MARKETING OBJECTIVE: ${marketingObjective}

PRODUCT INFORMATION:
${ctx}

TASK: ${typeInstructions[contentType]}

Write the content now. Be specific, creative, and tailored to the product. Do not add any preamble or meta-commentary — start the content directly.`;
}

// ── Ad Campaign Prompt Builder ───────────────────────────────

export function buildAdPrompt(
  brief: ProductBrief,
  contentType: AdContentType,
  platform: AdPlatform,
  tone: ContentTone,
  objective: AdObjective,
  targetAudience: string
): string {
  const ctx = buildProductContext(brief);
  const toneGuide = getToneGuidance(tone);

  const typeInstructions: Record<AdContentType, string> = {
    'Ad Copy': `Write 3 complete ad copy variations for ${platform}. Each variation should include:\n- Primary Text (125 chars max for social)\n- Headline (40 chars max)\n- Description (30 chars max)\n- CTA button suggestion\nLabel each variation clearly.`,
    'Google Headlines & Descriptions': `Write for Google Responsive Search Ads:\n- 15 unique Headlines (30 chars max each)\n- 4 unique Descriptions (90 chars max each)\nFormat as numbered lists. Each must be distinct and highlight different benefits.`,
    'Promotional Campaign Ideas': `Generate 5 promotional campaign concepts. For each include:\n- Campaign Name\n- Core Concept (2–3 sentences)\n- Platform(s)\n- Duration suggestion\n- Key Message\n- Creative angle`,
    'Headline Variations': `Write 20 ad headline variations for this product. Vary the angle: benefit-led, curiosity-gap, social proof, urgency, question-based, numbered. 40 chars max each. Format as numbered list.`,
    'CTA Recommendations': `Write 15 CTA (Call-to-Action) recommendations for this product and objective. Include button text AND supporting micro-copy (1 short sentence). Organize by funnel stage: Awareness, Consideration, Conversion.`,
    'A/B Test Variations': `Create 3 complete A/B test pairs for ${platform} ads. For each pair:\n- Version A: [approach/angle]\n- Version B: [approach/angle]\nInclude full ad copy (headline + body + CTA) for each version. Explain what hypothesis each test validates.`,
  };

  return `You are a performance marketing expert specializing in paid advertising for e-commerce.

TONE: ${toneGuide}
PLATFORM: ${platform}
CAMPAIGN OBJECTIVE: ${objective}
TARGET AUDIENCE: ${targetAudience || brief.targetAudience}

PRODUCT INFORMATION:
${ctx}

TASK: ${typeInstructions[contentType]}

Write the content now. Be direct, conversion-focused, and specific. Do not add preamble — start the content directly.`;
}

// ── Secure Server-Side API Call ─────────────────────────────

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined' && (window as unknown as { __SELLERCOPILOT_API_URL__?: string }).__SELLERCOPILOT_API_URL__) {
    return (window as unknown as { __SELLERCOPILOT_API_URL__: string }).__SELLERCOPILOT_API_URL__.replace(/\/+$/, '');
  }
  return '';
}

/**
 * Checks server health and whether GEMINI_API_KEY is configured on the backend.
 */
export async function checkServerHealth(): Promise<{
  ok: boolean;
  apiKeyConfigured: boolean;
  model: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/health`, { method: 'GET' });
    if (!res.ok) {
      return { ok: false, apiKeyConfigured: false, model: GEMINI_MODEL, error: `Health check returned ${res.status}` };
    }
    const data = await res.json();
    return {
      ok: true,
      apiKeyConfigured: Boolean(data?.apiKeyConfigured),
      model: data?.model || GEMINI_MODEL,
    };
  } catch (err) {
    return {
      ok: false,
      apiKeyConfigured: false,
      model: GEMINI_MODEL,
      error: err instanceof Error ? err.message : 'Unable to connect to backend',
    };
  }
}

/**
 * Sends a generation request to the secure server-side endpoint.
 */
export async function callGemini(prompt: string): Promise<string> {
  const url = `${getApiBaseUrl()}/api/generate`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
  } catch {
    throw new Error(
      'Unable to connect to the SellerCopilot AI backend service. Please ensure the dev server or backend is running.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errObj = data?.error;
    const code = errObj?.code;
    const message = errObj?.message || `Server request failed with status ${response.status}`;

    const err = new Error(message);
    (err as unknown as { code?: string; status?: number }).code = code;
    (err as unknown as { code?: string; status?: number }).status = response.status;
    throw err;
  }

  const text = data?.text;
  if (!text) {
    throw new Error('Gemini API returned an empty response.');
  }

  return text.trim();
}

// ── Main Entry Points ────────────────────────────────────────

export async function generateSocialContent(params: {
  brief: ProductBrief;
  contentType: SocialContentType;
  platform: SocialPlatform;
  tone: ContentTone;
  marketingObjective: string;
}): Promise<string> {
  const { brief, contentType, platform, tone, marketingObjective } = params;

  if (!brief.productName.trim()) {
    throw new Error('Please enter a product name before generating.');
  }
  if (!brief.productDescription.trim()) {
    throw new Error('Please enter a product description before generating.');
  }

  const prompt = buildSocialPrompt(
    brief,
    contentType,
    platform,
    tone,
    marketingObjective
  );
  return callGemini(prompt);
}

export async function generateAdContent(params: {
  brief: ProductBrief;
  contentType: AdContentType;
  platform: AdPlatform;
  tone: ContentTone;
  objective: AdObjective;
  targetAudience: string;
}): Promise<string> {
  const { brief, contentType, platform, tone, objective, targetAudience } =
    params;

  if (!brief.productName.trim()) {
    throw new Error('Please enter a product name before generating.');
  }
  if (!brief.productDescription.trim()) {
    throw new Error('Please enter a product description before generating.');
  }

  const prompt = buildAdPrompt(
    brief,
    contentType,
    platform,
    tone,
    objective,
    targetAudience
  );
  return callGemini(prompt);
}
