/**
 * voiceCopilotService.js
 * Pure Conversational AI Voice Chatbot for SellerCopilot, powered by Gemini.
 *
 * - Answers any e-commerce, marketing, pricing, social media, or brand question directly.
 * - Maintains full conversation history so follow-up questions work naturally.
 * - Responds in the user's chosen language (en-IN, Hinglish, hi-IN, pa-IN, bn-IN,
 *   ta-IN, te-IN, mr-IN, gu-IN, kn-IN, ml-IN).
 * - Silent local fallback when API key is missing or quota is exceeded.
 * - NO AdGenius redirection, NO draftPayload, NO onLaunchCampaign calls.
 */

import { detectLanguageFromText } from './voiceEngine.js';

// ─── API Key Check ────────────────────────────────────────────────────────────

export function isGeminiKeyConfigured() {
  const key = import.meta.env?.VITE_GEMINI_API_KEY;
  return !!(key && key.trim() && key !== 'your_api_key_here');
}

// ─── Local Fallback Responses (quota / offline) ───────────────────────────────

const LOCAL_FALLBACKS = {
  en: [
    'Great question! To grow your brand, focus on consistent social media posts, customer testimonials, and targeted promotions for your top products.',
    'For Instagram captions, keep them short, punchy, and end with a question to boost engagement — your audience loves to respond.',
    'Pricing tip: Research competitors, then position 10–15 % above the cheapest option and highlight what makes your product worth it.',
    'Running a flash sale for 24 hours can spike sales fast. Pair it with an urgency-driven caption and a countdown story.',
    'Product descriptions sell best when they open with the customer problem, then show how your product solves it in 2–3 lines.',
  ],
  hi: [
    'आपके ब्रांड को बढ़ाने के लिए नियमित सोशल मीडिया पोस्ट, ग्राहकों की समीक्षाएं और टॉप प्रोडक्ट पर ऑफर बहुत ज़रूरी हैं।',
    'इंस्टाग्राम कैप्शन छोटा, दमदार हो और अंत में एक सवाल ज़रूर जोड़ें — इससे एंगेजमेंट बढ़ती है।',
    'अपने प्रोडक्ट को सबसे सस्ते विकल्प से 10–15 % महंगा रखें और उसकी खासियत समझाएं।',
    '24 घंटे की फ्लैश सेल बिक्री तेज़ी से बढ़ाती है — इसे काउंटडाउन स्टोरी के साथ प्रमोट करें।',
    'प्रोडक्ट डिस्क्रिप्शन में पहले ग्राहक की समस्या बताएं, फिर 2–3 लाइन में समाधान।',
  ],
  pa: [
    'ਤੁਹਾਡੇ ਬ੍ਰਾਂਡ ਨੂੰ ਵਧਾਉਣ ਲਈ ਨਿਯਮਿਤ ਸੋਸ਼ਲ ਮੀਡੀਆ ਪੋਸਟਾਂ ਅਤੇ ਗਾਹਕਾਂ ਦੀਆਂ ਸਮੀਖਿਆਵਾਂ ਬਹੁਤ ਜ਼ਰੂਰੀ ਹਨ।',
    'ਇੰਸਟਾਗ੍ਰਾਮ ਕੈਪਸ਼ਨ ਛੋਟਾ ਅਤੇ ਦਮਦਾਰ ਰੱਖੋ ਅਤੇ ਅੰਤ ਵਿੱਚ ਇੱਕ ਸਵਾਲ ਜ਼ਰੂਰ ਜੋੜੋ।',
    '24 ਘੰਟੇ ਦੀ ਫਲੈਸ਼ ਸੇਲ ਵਿਕਰੀ ਤੇਜ਼ੀ ਨਾਲ ਵਧਾਉਂਦੀ ਹੈ — ਕਾਊਂਟਡਾਊਨ ਸਟੋਰੀ ਦੇ ਨਾਲ ਪ੍ਰਮੋਟ ਕਰੋ।',
  ],
  bn: [
    'আপনার ব্র্যান্ড বাড়াতে নিয়মিত সোশ্যাল মিডিয়া পোস্ট, গ্রাহক রিভিউ এবং শীর্ষ পণ্যে অফার দিন।',
    'ইনস্টাগ্রাম ক্যাপশন ছোট ও আকর্ষণীয় রাখুন এবং শেষে একটি প্রশ্ন রাখুন — এটি এনগেজমেন্ট বাড়ায়।',
    '২৪ ঘণ্টার ফ্ল্যাশ সেল বিক্রয় দ্রুত বাড়ায় — কাউন্টডাউন স্টোরির সাথে প্রমোট করুন।',
  ],
  ta: [
    'உங்கள் பிராண்டை வளர்க்க சமூக ஊடக இடுகைகள், வாடிக்கையாளர் மதிப்புரைகள், சிறப்பு சலுகைகள் அவசியம்.',
    'இன்ஸ்டாகிராம் தலைப்புகளை சிறியதாகவும் கவர்ச்சியாகவும் வையுங்கள், கடைசியில் ஒரு கேள்வி சேர்க்கவும்.',
    '24 மணி நேர ஃபிளாஷ் சேல் விற்பனையை வேகமாக அதிகரிக்கும்.',
  ],
  te: [
    'మీ బ్రాండ్‌ని పెంచడానికి సోషల్ మీడియా పోస్టులు, కస్టమర్ రివ్యూలు, ప్రత్యేక ఆఫర్లు అవసరం.',
    'ఇన్‌స్టాగ్రామ్ క్యాప్షన్ చిన్నగా, ఆకర్షణీయంగా ఉంచండి మరియు చివర ఒక ప్రశ్న జోడించండి.',
    '24 గంటల ఫ్లాష్ సేల్ అమ్మకాలను వేగంగా పెంచుతుంది.',
  ],
  mr: [
    'तुमच्या ब्रँडला वाढवण्यासाठी नियमित सोशल मीडिया पोस्ट, ग्राहकांचे रिव्यू आणि ऑफर्स महत्त्वाचे आहेत.',
    'इंस्टाग्राम कॅप्शन छोटे आणि आकर्षक ठेवा आणि शेवटी एक प्रश्न जोडा — यामुळे एंगेजमेंट वाढते.',
    '२४ तासांची फ्लॅश सेल विक्री वेगाने वाढवते — काउंटडाउन स्टोरीसह प्रमोट करा.',
  ],
  gu: [
    'તમારા બ્રાન્ડ વધારવા માટે નિયમિત સોશ્યલ મીડિયા પોસ્ટ, ગ્રાહકોની સમીક્ષા અને ઑફર આપો.',
    'ઇન્સ્ટાગ્રામ કૅપ્શન ટૂંકું અને આકર્ષક રાખો અને અંતે એક સવાલ ઉમેરો.',
    '૨૪ કલાકની ફ્લેશ સેલ વેચાણ ઝડપથી વધારે — કાઉન્ટડાઉન સ્ટોરી સાથે પ્રમોટ કરો.',
  ],
  kn: [
    'ನಿಮ್ಮ ಬ್ರಾಂಡ್ ಬೆಳೆಸಲು ನಿಯಮಿತ ಸಾಮಾಜಿಕ ಮಾಧ್ಯಮ ಪೋಸ್ಟ್‌ಗಳು, ಗ್ರಾಹಕ ವಿಮರ್ಶೆಗಳು ಮತ್ತು ಆಫರ್‌ಗಳು ಅಗತ್ಯ.',
    'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಶೀರ್ಷಿಕೆಯನ್ನು ಚಿಕ್ಕದಾಗಿ ಮತ್ತು ಆಕರ್ಷಕವಾಗಿ ಇರಿಸಿ, ಕೊನೆಯಲ್ಲಿ ಒಂದು ಪ್ರಶ್ನೆ ಸೇರಿಸಿ.',
    '೨೪ ಗಂಟೆ ಫ್ಲ್ಯಾಶ್ ಸೇಲ್ ಮಾರಾಟ ಹೆಚ್ಚಿಸುತ್ತದೆ — ಕೌಂಟ್‌ಡೌನ್ ಸ್ಟೋರಿಯೊಂದಿಗೆ ಪ್ರಮೋಟ್ ಮಾಡಿ.',
  ],
  ml: [
    'നിങ്ങളുടെ ബ്രാൻഡ് വളർത്താൻ ക്രമമായ സോഷ്യൽ മീഡിയ പോസ്റ്റുകൾ, ഉപഭോക്തൃ അഭിപ്രായങ്ങൾ, ഓഫറുകൾ ആവശ്യമാണ്.',
    'ഇൻസ്റ്റഗ്രാം ക്യാപ്ഷൻ ചെറുതും ആകർഷകവുമായി ഇടൂ, അവസാനം ഒരു ചോദ്യം ചേർക്കൂ.',
    '൨൪ മണിക്കൂർ ഫ്ലാഷ് സേൽ വിൽപ്പന വേഗത്തിൽ വർധിപ്പിക്കും.',
  ],
};

let _fallbackIdx = 0;

function getLocalFallback(langCode = 'en-IN') {
  const prefix = langCode.split('-')[0].toLowerCase();
  const pack = LOCAL_FALLBACKS[prefix] || LOCAL_FALLBACKS.en;
  const reply = pack[_fallbackIdx % pack.length];
  _fallbackIdx++;
  return reply;
}

// ─── Main Chat Function ───────────────────────────────────────────────────────

/**
 * askVoiceCopilot — pure conversational AI chatbot call.
 *
 * @param {string}   query              The user's current message.
 * @param {object}   _brandContext      Kept for signature compatibility; not used for gating.
 * @param {string}   preferredLang      BCP-47 or 'auto'.
 * @param {Array}    conversationHistory Previous messages [{sender, text}].
 * @returns {Promise<{replyText, detectedLang, badge, isGeminiLive}>}
 */
export async function askVoiceCopilot(
  query,
  _brandContext = {},
  preferredLang = 'auto',
  conversationHistory = []
) {
  const cleanQuery = (query || '').trim();

  // Resolve language
  const detectedUserLang = detectLanguageFromText(cleanQuery);
  const langCode =
    !preferredLang || preferredLang === 'auto'
      ? detectedUserLang
      : preferredLang;

  const apiKey = (import.meta.env?.VITE_GEMINI_API_KEY || '').trim();

  // No API key — use smart local fallback
  if (!apiKey || apiKey === 'your_api_key_here') {
    return {
      replyText: getLocalFallback(langCode),
      detectedLang: langCode,
      badge: 'LOCAL // OFFLINE',
      isGeminiLive: false,
    };
  }

  // ── Build system instruction ─────────────────────────────────────────────
  const systemInstruction = `You are SellerCopilot, a friendly and highly knowledgeable e-commerce and brand growth advisor for Indian sellers.

RULES:
1. Answer the user's EXACT question directly and naturally — whether it's about their brand, a marketing tip, pricing strategy, social media captions, ad copy, product descriptions, sales growth, competitor analysis, or any business topic.
2. NEVER refuse to answer or ask the user to provide brand details before answering. If they haven't mentioned a brand, just answer the general question directly.
3. If the user introduces their brand or product, acknowledge it warmly and immediately give them useful, personalized advice.
4. Respond in EXACTLY the same language the user wrote in: ${langCode}. If they switch language mid-conversation, follow them.
5. Keep your response to 2–4 natural, conversational spoken sentences. No bullet points, no markdown, no asterisks — plain flowing text.
6. Be warm, smart, and actionable. Every reply must end with either a useful insight or a gentle follow-up question.`;

  // ── Build conversation history (last 8 turns) ─────────────────────────────
  const recentHistory = (conversationHistory || [])
    .filter((m) => m.sender === 'seller' || m.sender === 'assistant')
    .slice(-8)
    .map((m) => ({
      role: m.sender === 'seller' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

  const contents = [
    ...recentHistory,
    { role: 'user', parts: [{ text: cleanQuery }] },
  ];

  // ── Fetch with 15-second timeout ──────────────────────────────────────────
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  // Try gemini-2.5-flash first, fall back to gemini-3.8-flash on 404
  const models = ['gemini-2.5-flash', 'gemini-3.8-flash'];

  const makeBody = () =>
    JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 2048,
        temperature: 0.75,
      },
    });

  try {
    let response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${models[0]}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: makeBody(),
      }
    );

    // Fallback model on 404
    if (response.status === 404) {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${models[1]}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: makeBody(),
        }
      );
    }

    clearTimeout(timer);

    if (!response.ok) {
      console.warn(`[SellerCopilot] Gemini ${response.status} — using local fallback`);
      return {
        replyText: getLocalFallback(langCode),
        detectedLang: langCode,
        badge: 'LOCAL // QUOTA FALLBACK',
        isGeminiLive: false,
      };
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!rawText) {
      return {
        replyText: getLocalFallback(langCode),
        detectedLang: langCode,
        badge: 'LOCAL // EMPTY RESPONSE',
        isGeminiLive: false,
      };
    }

    // Strip any stray markdown characters Gemini might still emit
    const cleanReply = rawText
      .replace(/\*\*/g, '')
      .replace(/^#+\s*/gm, '')
      .replace(/^[-•]\s+/gm, '')
      .trim();

    return {
      replyText: cleanReply,
      detectedLang: langCode,
      badge: 'GEMINI // LIVE',
      isGeminiLive: true,
    };
  } catch (err) {
    clearTimeout(timer);
    console.warn('[SellerCopilot] Request failed or timed out:', err?.message);
    return {
      replyText: getLocalFallback(langCode),
      detectedLang: langCode,
      badge: 'LOCAL // NETWORK ERROR',
      isGeminiLive: false,
    };
  }
}
