// ============================================================
// AdGenius — AI Service Client (Secure Server-Side Calls)
// - Single /api/generate call per generation (no waterfall)
// - AbortSignal.timeout(6000) — instant fallback if API stalls
// - High-quality local templates when server is slow/unavailable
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

export const GEMINI_MODEL = 'gemini-2.5-flash';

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

// ── High-Quality Local Fallback Templates ────────────────────

function buildLocalSocialFallback(
  brief: ProductBrief,
  contentType: SocialContentType,
  platform: SocialPlatform,
  tone: ContentTone
): string {
  const p = brief.productName || 'our product';
  const b = brief.brandName || 'our brand';
  const d = brief.productDescription || 'premium quality and outstanding value';
  const a = brief.targetAudience || 'discerning customers';
  const feat = brief.keyFeatures || d;
  const price = brief.price ? ` Starting at ${brief.price}.` : '';

  const tonePrefix: Record<ContentTone, string> = {
    Professional: `Introducing`,
    Friendly: `Hey everyone! Meet`,
    Playful: `✨ Say hello to`,
    Luxury: `We are proud to present`,
    Persuasive: `Don't miss out on`,
  };

  const prefix = tonePrefix[tone] || 'Introducing';

  switch (contentType) {
    case 'Instagram Caption':
      return `${prefix} ${p} by ${b}! 🚀\n\n${d}\n\n✅ ${feat}\n\nPerfect for ${a} who demand the best.${price} Swipe up or tap the link in bio to get yours today!\n\n#${b.replace(/\s+/g, '')} #${p.replace(/\s+/g, '')} #NewArrivals #ShopNow #MustHave #QualityFirst #OnlineShopping`;

    case 'Instagram Carousel':
      return `Slide 1 (Hook): 🔥 ${p} — the upgrade you've been waiting for!\n\nSlide 2 (Problem): Tired of products that overpromise and underdeliver? ${a} deserve better.\n\nSlide 3 (Solution): ${b} brings you ${p} — ${d}\n\nSlide 4 (Features): ⭐ ${feat}\n\nSlide 5 (CTA): Ready to level up?${price} Tap the link in bio to order now! DM us for exclusive deals.\n\n#${b.replace(/\s+/g, '')} #${p.replace(/\s+/g, '')} #NewLaunch`;

    case 'Instagram Reel Hook':
      return `REEL HOOKS (first 3 seconds):\n1. "Wait — you've been doing it wrong this whole time..."\n2. "This ${p} changed everything for ${a} 👀"\n3. "POV: You just found your new favourite ${p} 🔥"\n\n---\nREEL CAPTION:\n${d}. ${b} brings you ${p} — crafted for ${a} who refuse to compromise.${price}\n\nShare this with someone who needs to see it! 👇\n#${b.replace(/\s+/g, '')} #Reels #Trending #${p.replace(/\s+/g, '')}`;

    case 'Facebook Post':
      return `🎉 Exciting news, everyone!\n\n${b} is thrilled to announce ${p}!\n\n${d}\n\nHere's what makes it special:\n• ${feat}\n• Built specifically for ${a}\n• ${price || 'Competitive pricing'}\n\nWant to learn more? Click the link below or drop a comment and we'll get back to you!\n\n👇 Tag a friend who'd love this!\n\n#${b.replace(/\s+/g, '')} #${p.replace(/\s+/g, '')} #MustHave`;

    case 'LinkedIn Post':
      return `Exciting product update from ${b}.\n\nWe've been working hard to solve a real problem for ${a}, and today we're proud to introduce ${p}.\n\n${d}\n\nKey highlights:\n→ ${feat}\n\nOur mission has always been to deliver exceptional value. This product is a step forward in that commitment.${price}\n\nWe'd love to hear your thoughts. What features matter most to you?\n\n#ProductLaunch #Innovation #${b.replace(/\s+/g, '')} #Ecommerce #BusinessGrowth`;

    case 'Hashtag Set':
      return `BRANDED HASHTAGS:\n#${b.replace(/\s+/g, '')} #${b.replace(/\s+/g, '')}Official #${p.replace(/\s+/g, '')} #${b.replace(/\s+/g, '')}Life #${p.replace(/\s+/g, '')}Brand\n\nNICHE HASHTAGS:\n#${a.replace(/\s+/g, '')} #QualityProducts #ShopSmall #HandpickedFinds #ProductOfTheDay #BestBuy #RecommendedProducts #HiddenGem\n\nDISCOVERY HASHTAGS:\n#NewArrivals #OnlineShopping #MustHave #Trending #ShopNow #BuyNow #TopPick #DailyFind #ProductHunt`;

    case 'Content Ideas':
      return `10 Social Media Content Ideas for ${p}:\n\n1. "Before & After" post showing transformation after using ${p}\n2. Customer review spotlight — share a glowing testimonial with product image\n3. Behind-the-scenes Reel of how ${p} is made/packaged\n4. "5 Ways to Use ${p}" carousel post\n5. Poll: "Which feature do you love most?" (feature A vs feature B)\n6. UGC repost — reshare a customer's photo using your hashtag\n7. "Day in the life" story showing ${p} in everyday use\n8. Limited-time flash sale announcement with countdown\n9. FAQ post addressing top questions about ${p}\n10. Comparison post: "${p} vs alternatives — here's why we're different"`;

    case 'Weekly Content Calendar':
      return `7-Day Social Media Calendar for ${p}:\n\nDay 1 (Monday) | Instagram | Carousel\nTopic: "5 Reasons ${a} Love ${p}"\nBrief: Educational carousel highlighting key features and benefits.\n\nDay 2 (Tuesday) | Facebook | Post\nTopic: Customer testimonial spotlight\nBrief: Share a 5-star review with product image and CTA.\n\nDay 3 (Wednesday) | Instagram | Reel\nTopic: Behind-the-scenes / product demo\nBrief: Short engaging video showing ${p} in action.\n\nDay 4 (Thursday) | LinkedIn | Post\nTopic: Brand story and mission\nBrief: Share why ${b} built ${p} and the problem it solves.\n\nDay 5 (Friday) | Instagram | Caption\nTopic: Flash sale / weekend offer\nBrief: Urgency-driven post with discount code and CTA.\n\nDay 6 (Saturday) | Facebook | Poll/Story\nTopic: Interactive poll — audience preference\nBrief: Poll asking which variant/feature they prefer most.\n\nDay 7 (Sunday) | Instagram | Story\nTopic: "Get ready for the week" tip featuring ${p}\nBrief: Lifestyle tip that naturally incorporates the product.`;

    default:
      return `${prefix} ${p} by ${b}!\n\n${d}\n\nBuilt for ${a}. ${feat}.${price}\n\nShop now — link in bio!\n\n#${b.replace(/\s+/g, '')} #${p.replace(/\s+/g, '')} #ShopNow`;
  }
}

function buildLocalAdFallback(
  brief: ProductBrief,
  contentType: AdContentType,
  platform: AdPlatform,
  tone: ContentTone,
  objective: AdObjective
): string {
  const p = brief.productName || 'our product';
  const b = brief.brandName || 'our brand';
  const d = brief.productDescription || 'premium quality';
  const a = brief.targetAudience || 'customers';
  const feat = brief.keyFeatures || d;
  const price = brief.price ? ` From ${brief.price}.` : '';

  switch (contentType) {
    case 'Ad Copy':
      return `VARIATION 1 — Benefit-Led:\nPrimary Text: Discover ${p} by ${b}. ${d}. Trusted by ${a} everywhere.\nHeadline: Shop ${p} Today\nDescription: Quality you can feel.\nCTA: Shop Now\n\nVARIATION 2 — Problem/Solution:\nPrimary Text: Tired of settling for less? ${b}'s ${p} delivers ${feat} without compromise.${price}\nHeadline: Upgrade to ${p}\nDescription: Join thousands of happy customers.\nCTA: Get Yours Now\n\nVARIATION 3 — Urgency:\nPrimary Text: Limited stock alert! ${p} by ${b} is selling fast. ${d}. Don't miss out!\nHeadline: Last Chance: ${p}\nDescription: Order before it's gone!\nCTA: Buy Now`;

    case 'Google Headlines & Descriptions':
      return `HEADLINES (30 chars max):\n1. Buy ${p} Online\n2. ${b} — Official Store\n3. ${p} — Free Shipping\n4. Best ${p} Deals Today\n5. ${p} for ${a}\n6. Shop ${p} Now\n7. ${p} — Low Prices\n8. Top-Rated ${p}\n9. ${p} — ${feat.substring(0, 20)}\n10. Order ${p} Today\n11. ${b} ${p} Sale\n12. ${p} — Fast Delivery\n13. Premium ${p} Online\n14. Trusted by ${a}\n15. ${p} — Great Value\n\nDESCRIPTIONS (90 chars max):\n1. Shop ${p} from ${b}. ${d}. Free delivery on orders over ₹499. Buy now!\n2. ${feat}. Perfect for ${a}. Order today and get it delivered fast.\n3. ${b} brings you ${p} with guaranteed quality and easy returns. Shop now.\n4. Best ${p} at unbeatable prices. Trusted by ${a}. Limited stock available!`;

    case 'Promotional Campaign Ideas':
      return `CAMPAIGN 1: "Launch Week Spectacular"\nConcept: Introduce ${p} with a 7-day launch window featuring daily deals and giveaways.\nPlatform: Instagram + Facebook\nDuration: 7 days\nKey Message: "Something incredible is here — don't miss Day 1 of Launch Week!"\nCreative Angle: Countdown timer posts building anticipation.\n\nCAMPAIGN 2: "Customer Love" (UGC)\nConcept: Invite customers to share their ${p} photos for a chance to win a bundle.\nPlatform: Instagram\nDuration: 14 days\nKey Message: "Show us how you use ${p} — we're featuring the best posts!"\nCreative Angle: Real testimonials drive authenticity and trust.\n\nCAMPAIGN 3: "Flash Friday"\nConcept: Every Friday for 4 weeks, offer a 24-hour flash discount on ${p}.\nPlatform: Facebook + WhatsApp\nDuration: 4 weeks\nKey Message: "Friday Drops: 20% off ${p} — today only!"\nCreative Angle: Urgency + repeat purchase habit formation.\n\nCAMPAIGN 4: "Bundle & Save"\nConcept: Create value bundles pairing ${p} with complementary items at a discount.\nPlatform: Google Ads + Instagram\nDuration: 10 days\nKey Message: "Get more, spend less — the ${p} bundle is here."\nCreative Angle: Anchored pricing makes the bundle feel like a steal.\n\nCAMPAIGN 5: "Referral Rewards"\nConcept: Give existing customers a unique link — they earn store credit for every referral.\nPlatform: Email + WhatsApp\nDuration: Ongoing\nKey Message: "Love ${p}? Share it, earn rewards!"\nCreative Angle: Word-of-mouth amplified with incentives.`;

    case 'Headline Variations':
      return `20 Ad Headline Variations for ${p}:\n\n1. ${p}: The One You've Been Waiting For\n2. Why ${a} Choose ${b}\n3. ${p} — Finally, No Compromise\n4. 10,000+ Customers Can't Be Wrong\n5. Shop ${p} Before It Sells Out\n6. The Smarter Choice: ${p}\n7. ${p}: Built for ${a}\n8. Upgrade Your Life with ${p}\n9. ${p} — See the Difference Today\n10. Don't Settle — Choose ${p}\n11. The #1 ${p} for ${a}\n12. ${p}: Premium Quality, Real Value\n13. Last Chance: ${p} In Stock\n14. ${p} — Loved by Thousands\n15. Your Search for ${p} Ends Here\n16. ${p}: Fast. Reliable. Affordable.\n17. What Makes ${p} Different?\n18. Try ${p} — You Won't Look Back\n19. ${p} — Rated 5 Stars\n20. Shop ${p}: Today's Best Deal`;

    case 'CTA Recommendations':
      return `15 CTA Recommendations for ${p}:\n\nAWARENESS:\n1. "Learn More" — Discover why ${a} love ${p}.\n2. "Explore ${p}" — See what makes it special.\n3. "Watch the Demo" — Watch ${p} in action.\n4. "Read the Story" — See how ${b} built ${p}.\n5. "See the Difference" — Compare before and after.\n\nCONSIDERATION:\n6. "Get a Free Sample" — Try ${p} risk-free today.\n7. "View Pricing" — Find the plan that's right for you.\n8. "Compare Options" — See all variants at a glance.\n9. "Read Reviews" — See what customers are saying.\n10. "Add to Wishlist" — Save it for later.\n\nCONVERSION:\n11. "Buy Now" — Limited stock — order before it's gone.\n12. "Shop Today" — ${price || 'Get the best price available.'}\n13. "Claim Your Discount" — Get 10% off your first order.\n14. "Order Now" — Fast delivery guaranteed.\n15. "Get Yours Today" — Join thousands of happy customers.`;

    case 'A/B Test Variations':
      return `A/B TEST PAIR 1: Benefit vs Emotion\nVersion A (Benefit-led):\nHeadline: ${p} — ${feat.substring(0, 30)}\nBody: ${d}. Designed for ${a} who want results, not promises.\nCTA: Shop Now\nHypothesis: Rational feature focus converts research-mode buyers.\n\nVersion B (Emotion-led):\nHeadline: This is what ${a} deserve.\nBody: Stop settling. ${b}'s ${p} is built to make a real difference in your life.\nCTA: Get Yours Today\nHypothesis: Emotional appeal converts impulse-driven buyers.\n\nA/B TEST PAIR 2: Urgency vs Social Proof\nVersion A (Urgency):\nHeadline: Last few left — Order ${p} now!\nBody: Don't wait — ${p} is almost sold out. ${d}.\nCTA: Buy Before It's Gone\nHypothesis: Scarcity messaging boosts immediate conversion rate.\n\nVersion B (Social Proof):\nHeadline: Thousands of ${a} already love ${p}.\nBody: Join the community. See why ${b}'s ${p} has 5-star reviews.\nCTA: Join Them Now\nHypothesis: Social proof reduces purchase anxiety and builds trust.\n\nA/B TEST PAIR 3: Price vs Value\nVersion A (Price):\nHeadline: ${price || 'Unbeatable Price on ' + p}\nBody: Get ${p} at the best price online. Limited-time offer.\nCTA: See the Price\nHypothesis: Price-forward messaging attracts deal-seekers.\n\nVersion B (Value):\nHeadline: ${p} — Worth Every Rupee\nBody: ${d}. The investment that pays for itself.\nCTA: See Why It's Worth It\nHypothesis: Value framing attracts quality-conscious buyers.`;

    default:
      return `Ad copy for ${p} by ${b}:\n\n${d}\n\nBuilt for ${a}. ${feat}.${price}\n\nShop ${platform} — ${objective} campaign.\n\nCTA: Shop Now`;
  }
}

// ── API Base URL ─────────────────────────────────────────────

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
    const res = await fetch(`${getApiBaseUrl()}/api/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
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
 * Hard timeout: 6 seconds. On timeout or error, throws so caller can use local fallback.
 */
export async function callGemini(prompt: string): Promise<string> {
  const url = `${getApiBaseUrl()}/api/generate`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal: AbortSignal.timeout(6000),
    });
  } catch (fetchErr) {
    const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
    if (msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('abort')) {
      throw new Error('TIMEOUT');
    }
    throw new Error(
      'Unable to connect to the SellerCopilot AI backend service. Please ensure the dev server or backend is running.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errObj = (data as { error?: { code?: string; message?: string } })?.error;
    const code = errObj?.code;
    const message = errObj?.message || `Server request failed with status ${response.status}`;

    const err = new Error(message);
    (err as unknown as { code?: string; status?: number }).code = code;
    (err as unknown as { code?: string; status?: number }).status = response.status;
    throw err;
  }

  const text = (data as { text?: string })?.text;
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

  const prompt = buildSocialPrompt(brief, contentType, platform, tone, marketingObjective);

  try {
    return await callGemini(prompt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    // On timeout or any server error — return local fallback instantly
    if (
      msg === 'TIMEOUT' ||
      msg.toLowerCase().includes('timeout') ||
      msg.toLowerCase().includes('unavailable') ||
      msg.toLowerCase().includes('quota') ||
      msg.toLowerCase().includes('rate limit') ||
      msg.toLowerCase().includes('unable to connect')
    ) {
      console.warn('[AdGenius] API unavailable, using local fallback template.');
      return buildLocalSocialFallback(brief, contentType, platform, tone);
    }
    throw err;
  }
}

export async function generateAdContent(params: {
  brief: ProductBrief;
  contentType: AdContentType;
  platform: AdPlatform;
  tone: ContentTone;
  objective: AdObjective;
  targetAudience: string;
}): Promise<string> {
  const { brief, contentType, platform, tone, objective, targetAudience } = params;

  if (!brief.productName.trim()) {
    throw new Error('Please enter a product name before generating.');
  }
  if (!brief.productDescription.trim()) {
    throw new Error('Please enter a product description before generating.');
  }

  const prompt = buildAdPrompt(brief, contentType, platform, tone, objective, targetAudience);

  try {
    return await callGemini(prompt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (
      msg === 'TIMEOUT' ||
      msg.toLowerCase().includes('timeout') ||
      msg.toLowerCase().includes('unavailable') ||
      msg.toLowerCase().includes('quota') ||
      msg.toLowerCase().includes('rate limit') ||
      msg.toLowerCase().includes('unable to connect')
    ) {
      console.warn('[AdGenius] API unavailable, using local fallback template.');
      return buildLocalAdFallback(brief, contentType, platform, tone, objective);
    }
    throw err;
  }
}
