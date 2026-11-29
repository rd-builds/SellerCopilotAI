/**
 * voiceCopilotService.js
 * Ultra-fast Real-time AI Reasoning with Gemini Flash for SellerCopilot AI.
 * 
 * Direct single-call execution with 12s timeout, thinkingBudget: 0 for zero reasoning latency,
 * natural text output for Hindi & Indian languages, and instant AdGenius Studio synchronization.
 */

import { detectLanguageFromText } from './voiceEngine.js';

/**
 * Check if the Gemini API Key is available in the Vite environment.
 */
export function isGeminiKeyConfigured() {
  const key = import.meta.env?.VITE_GEMINI_API_KEY;
  return !!(key && key.trim() && key !== 'your_api_key_here');
}

/**
 * Extract brand details heuristics from user's message.
 */
export function extractBrandDetails(query, currentBrandContext = {}) {
  const text = query.trim();
  const lower = text.toLowerCase();

  let brandName = currentBrandContext.brandName || null;
  let brandType = currentBrandContext.brandType || null;
  let products = currentBrandContext.products || null;
  let audience = currentBrandContext.audience || currentBrandContext.targetAudience || null;

  // Patterns for brand name
  const brandNameMatch =
    text.match(/(?:my brand is|brand name is|brand is|called|named|humara brand|mera brand|naam hai|dukaan ka naam)\s+["']?([A-Za-z0-9\s&]+?)(?:["']|[.,\n]|and we sell|we sell|aur hum|jo ki|$)/i) ||
    text.match(/^([A-Za-z0-9\s&]{2,30})\.\s*(?:we sell|i sell|hum)/i);

  if (brandNameMatch && brandNameMatch[1]) {
    const candidate = brandNameMatch[1].trim();
    if (candidate.length > 1 && candidate.length < 40) {
      brandName = candidate;
    }
  }

  // Patterns for brand type (fashion, food, handmade, electronics, etc.)
  const typeMatch = text.match(/(?:type is|brand type is|category is|kind of brand is|it's a|it is a|hum ek)\s+([A-Za-z0-9\s]+?)(?:brand|store|business|dukaan|[.,\n]|$)/i);
  if (typeMatch && typeMatch[1]) {
    brandType = typeMatch[1].trim();
  }

  // Patterns for products sold
  const productsMatch =
    text.match(/(?:we sell|i sell|selling|products are|samaan|bechte hain|items are)\s+([^.,\n]+)/i);
  if (productsMatch && productsMatch[1]) {
    products = productsMatch[1].trim();
  }

  // Patterns for audience
  const audienceMatch =
    text.match(/(?:customers are|target audience is|audience is|target is|for)\s+([^.,\n]+)/i);
  if (audienceMatch && audienceMatch[1]) {
    audience = audienceMatch[1].trim();
  }

  const isConfigured = !!(brandName || products || brandType);

  return {
    isConfigured,
    brandName,
    brandType: brandType || (isConfigured ? 'Retail' : null),
    products,
    audience: audience || 'Modern Consumers',
    targetAudience: audience || 'Modern Consumers',
  };
}

/**
 * Ask Voice Copilot with ultra-fast Gemini Flash reasoning.
 * Single fetch with 12s AbortController timeout and zero thinking delay.
 */
export async function askVoiceCopilot(query, brandContext = {}, preferredLang = 'auto', conversationHistory = []) {
  const apiKey = (import.meta.env?.VITE_GEMINI_API_KEY || '').trim();

  // If no API key is provided, report the exact missing key error in the chat bubble
  if (!apiKey || apiKey === 'your_api_key_here') {
    return {
      replyText: '⚠️ Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file to enable live AI reasoning.',
      detectedLang: preferredLang === 'auto' ? 'en-IN' : preferredLang,
      badge: 'API KEY MISSING',
      extractedBrand: null,
      shouldOpenAdGenius: false,
      draftPayload: null,
      isGeminiLive: false,
    };
  }

  const detectedUserLang = detectLanguageFromText(query);
  const langCode = preferredLang === 'auto' ? detectedUserLang : preferredLang;

  const brandProfile = {
    brandName: brandContext?.brandName || null,
    brandType: brandContext?.brandType || null,
    products: brandContext?.products || null,
    audience: brandContext?.audience || brandContext?.targetAudience || null,
  };

  const brandSummary = brandProfile.brandName
    ? `Brand: "${brandProfile.brandName}" (${brandProfile.brandType || 'Retail'}), Products: ${brandProfile.products || 'Catalog'}.`
    : `Brand unknown. Warmly ask seller for their brand name and products.`;

  // Concise system prompt (under 150 words) to minimize latency
  const systemPrompt = `You are SellerCopilot, a fast spoken AI copilot for Indian merchants.
Current ${brandSummary}
RULES:
1. Reply directly in 2 to 3 natural spoken sentences in the seller's language (${langCode}).
2. Do NOT use bullet points, markdown, asterisks, or quotes so it speaks instantly.
3. If the user shares brand details (name, type, products), end with: [BRAND: Name | Type | Products].
Keep responses conversational, actionable, and under 40 words.`;

  // Only send the last 4 conversation turns to keep payload tiny
  const recentHistory = (conversationHistory || []).slice(-4).map((msg) => ({
    role: msg.sender === 'seller' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: `${systemPrompt}\n\nSELLER: "${query}"` }],
    },
  ];

  // 12-second abort timeout for fast turnaround
  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), 12000);

  // Fast Flash models
  const modelCandidate = 'gemini-3-flash-preview';

  try {
    let endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelCandidate}:generateContent?key=${apiKey}`;

    let response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents,
        generationConfig: {
          thinkingConfig: { thinkingBudget: 0 },
          maxOutputTokens: 280,
          temperature: 0.6,
        },
      }),
    });

    // Fast single fallback to gemini-3.8-flash if 404
    if (response.status === 404) {
      endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`;
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents,
          generationConfig: {
            thinkingConfig: { thinkingBudget: 0 },
            maxOutputTokens: 280,
            temperature: 0.6,
          },
        }),
      });
    }

    clearTimeout(timeoutTimer);

    if (!response.ok) {
      const errorBody = await response.text();
      return {
        replyText: `⚠️ Gemini API Error ${response.status}: ${errorBody.slice(0, 180)}`,
        detectedLang: langCode || 'en-IN',
        badge: `API ERROR // ${response.status}`,
        extractedBrand: null,
        shouldOpenAdGenius: false,
        draftPayload: null,
        isGeminiLive: false,
      };
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!rawText) {
      return {
        replyText: 'I am ready to help you grow your store. What would you like to create next?',
        detectedLang: langCode || 'en-IN',
        badge: 'COPILOT // LIVE',
        extractedBrand: null,
        shouldOpenAdGenius: false,
        draftPayload: null,
        isGeminiLive: true,
      };
    }

    // Parse optional [BRAND: Name | Type | Products] tag from natural response
    let extractedBrand = null;
    const brandTagMatch = rawText.match(/\[BRAND:\s*([^|\]]+)(?:\|\s*([^|\]]+))?(?:\|\s*([^\]]+))?\]/i);
    let cleanReply = rawText.replace(/\[BRAND:[^\]]+\]/gi, '').trim();

    if (brandTagMatch) {
      extractedBrand = {
        brandName: brandTagMatch[1]?.trim() || null,
        brandType: brandTagMatch[2]?.trim() || 'Retail',
        products: brandTagMatch[3]?.trim() || null,
        audience: brandProfile.audience || 'Modern Consumers',
        isConfigured: true,
      };
    } else if (!brandProfile.brandName) {
      const localExtraction = extractBrandDetails(query, brandContext);
      if (localExtraction.isConfigured) {
        extractedBrand = localExtraction;
      }
    }

    // Check if the query asks for marketing / captions to sync with AdGenius
    const lowerQ = query.toLowerCase();
    const isMarketing =
      lowerQ.includes('caption') ||
      lowerQ.includes('instagram') ||
      lowerQ.includes('ad') ||
      lowerQ.includes('marketing') ||
      lowerQ.includes('post') ||
      lowerQ.includes('promotion') ||
      lowerQ.includes('description');

    const effectiveBrandName = extractedBrand?.brandName || brandProfile.brandName || 'Your Brand';
    const effectiveProducts = extractedBrand?.products || brandProfile.products || 'Merchandise';

    const draftPayload = isMarketing
      ? {
          productName: `${effectiveBrandName} — ${effectiveProducts.split(',')[0]}`,
          description: cleanReply,
          audience: brandProfile.audience || 'Modern Consumers',
          tone: 'Clean & Modern',
          contentType: lowerQ.includes('caption') ? 'Instagram Caption' : 'Ad Copy',
        }
      : null;

    const detectedReplyLang = detectLanguageFromText(cleanReply);

    return {
      replyText: cleanReply,
      detectedLang: langCode !== 'auto' ? langCode : (detectedReplyLang || langCode || 'en-IN'),
      badge: isMarketing
        ? 'ADGENIUS // SYNC'
        : extractedBrand?.isConfigured
        ? 'BRAND // REGISTERED'
        : 'COPILOT // LIVE',
      extractedBrand,
      updatedBrandContext: extractedBrand,
      shouldOpenAdGenius: isMarketing,
      draftPayload,
      actionLabel: isMarketing ? 'Open in AdGenius Studio' : null,
      isGeminiLive: true,
    };
  } catch (err) {
    clearTimeout(timeoutTimer);
    const isAbort = err.name === 'AbortError';
    console.error('Gemini error:', err);
    return {
      replyText: isAbort
        ? '⚠️ Gemini request timed out after 12 seconds. Please check your network and try again.'
        : `⚠️ Gemini connection failed: ${err.message}`,
      detectedLang: langCode || 'en-IN',
      badge: isAbort ? 'TIMEOUT' : 'CONNECTION FAILED',
      extractedBrand: null,
      shouldOpenAdGenius: false,
      draftPayload: null,
      isGeminiLive: false,
    };
  }
}
