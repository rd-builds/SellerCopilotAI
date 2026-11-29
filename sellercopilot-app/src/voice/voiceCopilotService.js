/**
 * voiceCopilotService.js
 * Ultra-fast Real-time AI Reasoning with Gemini 2.5 Flash for SellerCopilot AI.
 * 
 * Features:
 * 1. Immediate Onboarding Transition: When user replies with ANY message, immediately extracts
 *    brandName, productName, and productDescription, transitions isConfigured: true, and moves forward.
 * 2. Never loops or repeats the onboarding prompt.
 * 3. Automatic Inline AdGenius Studio Synchronization with smooth scrolling.
 * 4. Zero broken generic templates: Never outputs "from ." or "your products" or "#HomeDecor".
 * 5. Instant silent local generator fallback on 429 / 404 / 503 / network errors.
 * 6. Multilingual support across English and 10 Indian regional languages.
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
 * Extract brand details from user's message.
 * Extracts brandName, productName, productDescription, brandType, and audience.
 * ALWAYS transitions to isConfigured: true when user provides input so onboarding never gets stuck!
 */
export function extractBrandDetails(query, currentBrandContext = {}) {
  const text = (query || '').trim();

  if (!text) {
    return {
      isConfigured: !!(currentBrandContext.brandName || currentBrandContext.productName),
      brandName: currentBrandContext.brandName || '',
      brandType: currentBrandContext.brandType || 'Retail',
      productName: currentBrandContext.productName || '',
      products: currentBrandContext.productName || '',
      productDescription: currentBrandContext.productDescription || '',
      audience: currentBrandContext.audience || 'General Customers',
      targetAudience: currentBrandContext.audience || 'General Customers',
    };
  }

  let brandName = (currentBrandContext.brandName || '').trim();
  let brandType = (currentBrandContext.brandType || '').trim();
  let productName = (currentBrandContext.productName || currentBrandContext.products || '').trim();
  let productDescription = (currentBrandContext.productDescription || '').trim();
  let audience = (currentBrandContext.audience || currentBrandContext.targetAudience || 'General Customers').trim();

  // 1. Patterns for brand name
  const brandNamePatterns = [
    /(?:my brand is|brand name is|brand is|called|named|mera brand|humara brand|hamara brand|brand ka naam|company is|business is|store is|dukaan ka naam)\s+["']?([A-Za-z0-9\u0900-\u0D7F\s&'-]+?)(?:["']|[.,\n]|\bhai\b|\band we\b|\bwe sell\b|\bwe promote\b|\bhum\b|\baur ham\b|\bselling\b|\bjo ki\b|$)/i,
    /^([A-Za-z0-9\u0900-\u0D7F\s&'-]{2,30})\.\s*(?:we sell|i sell|promoting|we make|hum|hamara)/i,
    /(?:brand\s*:?\s*)([A-Za-z0-9\u0900-\u0D7F\s&'-]{2,25})/i,
  ];

  for (const pat of brandNamePatterns) {
    const match = text.match(pat);
    if (match && match[1]) {
      let candidate = match[1].trim().replace(/^["']|["']$/g, '');
      candidate = candidate.replace(/^(my|our|we are|we sell|i sell|mera brand|mera|hum|hamara)\s+/i, '').trim();
      if (
        candidate.length > 1 &&
        candidate.length < 35 &&
        !/^(an|a|the|our|my|mera|humara|hamara|we|i|sell|bechte|hain|hai)$/i.test(candidate) &&
        !/(caption|instagram|ad|campaign|promote|product)/i.test(candidate)
      ) {
        brandName = candidate;
        break;
      }
    }
  }

  // 2. Patterns for product name
  const productPatterns = [
    /(?:product is|product to promote is|promote|promoting|product name is|item is|we sell|i sell|selling|bechte hain|hamara product|mera product|we make|i make|we craft|handcrafting|specialise in|deals in)\s+["']?([A-Za-z0-9\u0900-\u0D7F\s&'-]+?)(?:["']|[.,;\n]|with|which has|featuring|made of|for|jisme|aur|$)/i,
    /(?:product|item|collection)\s*:\s*([^.,\n]+)/i,
  ];

  for (const pat of productPatterns) {
    const match = text.match(pat);
    if (match && match[1]) {
      const candidate = match[1].trim().replace(/^["']|["']$/g, '');
      if (
        candidate.length > 2 &&
        !/^(caption|instagram|ad|campaign|post|marketing|description|growth)$/i.test(candidate)
      ) {
        productName = candidate;
        break;
      }
    }
  }

  // 3. Patterns for product description / features
  const descPatterns = [
    /(?:description is|details are|features are|with|featuring|which is|which has|made of|crafted with|bana hai|bana hua|specifications are)\s+([^.\n]+)/i,
    /(?:description|details|features)\s*:\s*([^.\n]+)/i,
  ];

  for (const pat of descPatterns) {
    const match = text.match(pat);
    if (match && match[1]) {
      const candidate = match[1].trim();
      if (candidate.length > 3 && !/(instagram|caption|ad copy)/i.test(candidate)) {
        productDescription = candidate;
        break;
      }
    }
  }

  // 4. Intelligent Fallbacks if explicit regex didn't extract both fields
  const stopwords = new Set([
    'we', 'i', 'sell', 'sells', 'selling', 'make', 'makes', 'our', 'my', 'the', 'a', 'an', 'is', 'are', 'in', 'of',
    'mera', 'meri', 'mere', 'hum', 'humara', 'hamara', 'hai', 'hain', 'bechte', 'bana', 'aur', 'ka', 'ke', 'ki',
  ]);
  const cleanTokens = text
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stopwords.has(w.toLowerCase()));

  // If brandName is still empty, derive a clean title-cased phrase from input
  if (!brandName) {
    if (productName && text.toLowerCase().includes(productName.toLowerCase()) && !text.toLowerCase().startsWith(productName.toLowerCase())) {
      const beforeProduct = text
        .split(new RegExp(productName, 'i'))[0]
        .replace(/^(my|our|we are|this is|we sell|i sell|mera|humara|hamara|hum bechte hain)\s+/i, '')
        .trim();
      if (beforeProduct.length > 1 && beforeProduct.length < 35 && !stopwords.has(beforeProduct.toLowerCase())) {
        brandName = beforeProduct.replace(/[,.-]+$/, '').trim();
      }
    }
    if (!brandName && cleanTokens.length > 0) {
      const sample = cleanTokens.slice(0, Math.min(2, cleanTokens.length));
      brandName = sample.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    if (!brandName) {
      brandName = 'My Brand';
    }
  }

  // If productName is still empty, use remaining words or core phrase
  if (!productName) {
    let remainder = text;
    if (brandName && remainder.toLowerCase().includes(brandName.toLowerCase())) {
      remainder = remainder.replace(new RegExp(brandName, 'gi'), '').trim();
    }
    remainder = remainder
      .replace(/^(my brand is|we sell|i sell|mera brand|humara|brand|is|called|named|deals in|we make|i make|hamara|hai)\s+/i, '')
      .replace(/^[,\s-]+/, '')
      .trim();

    if (remainder.length > 2) {
      const clause = remainder.split(/[.,;\n]/)[0].trim();
      productName = clause || remainder;
    } else {
      productName = brandName;
    }
  }

  // Strip leading connectors from productName like "hai", "is", "we sell"
  productName = productName.replace(/^(hai|is|are|we sell|i sell|bechte hain)\s+/i, '').trim();

  // Always use their full spoken/typed description directly if not explicitly extracted
  if (!productDescription) {
    productDescription = text;
  }

  // 5. Patterns for brand type / category
  const typeMatch = text.match(
    /(?:category is|brand type is|kind of brand is|it's a|it is a|type is)\s+([A-Za-z0-9\s]+?)(?:brand|store|business|dukaan|[.,\n]|$)/i
  );
  if (typeMatch && typeMatch[1]) {
    brandType = typeMatch[1].trim();
  }

  // 6. Patterns for audience
  const audienceMatch = text.match(
    /(?:target audience is|audience is|catering to|designed for|built for)\s+([^.,\n]+)/i
  );
  if (audienceMatch && audienceMatch[1]) {
    audience = audienceMatch[1].trim();
  }

  // Immediately set isConfigured: true when user sends ANY reply!
  return {
    isConfigured: true,
    brandName,
    brandType: brandType || 'Retail',
    productName,
    products: productName,
    productDescription,
    audience: audience || 'General Customers',
    targetAudience: audience || 'General Customers',
  };
}

/**
 * Multilingual local responses dictionary for smart offline / quota-fallback generation.
 * STRICTLY eliminates any hardcoded home decor or broken templates.
 */
const LOCAL_RESPONSES = {
  en: {
    caption: (b, p, d, tag) =>
      `Introducing the exquisite ${p} from ${b}! ${d ? d + '. ' : ''}Crafted with premium quality and meticulous attention to detail. Experience the best today! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `Looking for the perfect ${p}? ${b} offers top-tier quality ${d ? '(' + d + ')' : ''} with exclusive offers and fast delivery. Order yours now!`,
    desc: (b, p, d) =>
      `The ${p} by ${b} combines thoughtful engineering with premium materials. ${d ? d + '. ' : ''}A perfect choice built to last.`,
    growth: (b, p) =>
      `Three ways to grow ${b}: run targeted Instagram reels for ${p}, bundle complementary accessories, and share real customer reviews.`,
    general: (b, p) =>
      `SellerCopilot is ready to assist ${b}! What marketing campaign or caption should we draft for ${p}?`,
  },
  hi: {
    caption: (b, p, d, tag) =>
      `${b} प्रस्तुत करता है हमारा खास ${p}! ${d ? d + '। ' : ''}प्रीमियम गुणवत्ता और बेहतरीन कारीगरी का अनुभव करें। आज ही ऑर्डर करें! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `क्या आप बेहतरीन ${p} की तलाश में हैं? ${b} लेकर आया है प्रीमियम क्वालिटी ${d ? '(' + d + ')' : ''} और विशेष डिस्काउंट। अभी ऑर्डर करें!`,
    desc: (b, p, d) =>
      `${b} का यह ${p} उच्च गुणवत्ता और आधुनिक डिजाइन का उत्तम संगम है। ${d ? d + '। ' : ''}दैनिक उपयोग और उपहार के लिए आदर्श।`,
    growth: (b, p) =>
      `${b} की बिक्री बढ़ाने के 3 तरीके: ${p} की छोटी वीडियो रील्स बनाएं, पहले ऑर्डर पर छूट दें, और ग्राहकों के रिव्यू शेयर करें।`,
    general: (b, p) =>
      `सेलरकोपायलट ${b} की मदद के लिए तैयार है! हम ${p} के लिए कौन सा विज्ञापन या कैप्शन तैयार करें?`,
  },
  pa: {
    caption: (b, p, d, tag) =>
      `${b} ਪੇਸ਼ ਕਰਦਾ ਹੈ ਸਾਡਾ ਖਾਸ ${p}! ${d ? d + '। ' : ''}ਸ਼ਾਨਦਾਰ ਕੁਆਲਿਟੀ ਅਤੇ ਭਰੋਸੇ ਦਾ ਪ੍ਰਤੀਕ। ਅੱਜ ਹੀ ਖਰੀਦੋ! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `ਕੀ ਤੁਸੀਂ ਵਧੀਆ ${p} ਲੱਭ ਰਹੇ ਹੋ? ${b} ਲੈ ਕੇ ਆਇਆ ਹੈ ਸ਼ਾਨਦਾਰ ਕੁਆਲਿਟੀ ਅਤੇ ਖਾਸ ਪੇਸ਼ਕਸ਼ਾਂ। ਅੱਜ ਹੀ ਆਰਡਰ ਕਰੋ!`,
    desc: (b, p, d) =>
      `${b} ਦਾ ਇਹ ${p} ਸ਼ਾਨਦਾਰ ਡਿਜ਼ਾਈਨ ਅਤੇ ਉੱਚ ਗੁਣਵੱਤਾ ਨਾਲ ਤਿਆਰ ਕੀਤਾ ਗਿਆ ਹੈ। ਰੋਜ਼ਾਨਾ ਵਰਤੋਂ ਲਈ ਬਿਲਕੁਲ ਸਹੀ।`,
    growth: (b, p) =>
      `${b} ਦੀ ਵਿਕਰੀ ਵਧਾਉਣ ਲਈ: ${p} ਦੀਆਂ ਵੀਡੀਓ ਰੀਲਜ਼ ਬਣਾਓ, ਨਵੇਂ ਗਾਹਕਾਂ ਨੂੰ ਛੋਟ ਦਿਓ, ਅਤੇ ਰਿਵਿਊ ਸਾਂਝੇ ਕਰੋ।`,
    general: (b, p) =>
      `ਸੈਲਰਕੋਪਾਇਲਟ ${b} ਦੀ ਮਦਦ ਲਈ ਤਿਆਰ ਹੈ! ਅਸੀਂ ${p} ਲਈ ਕੀ ਬਣਾਈਏ?`,
  },
  bn: {
    caption: (b, p, d, tag) =>
      `${b} নিয়ে এলো আমাদের বিশেষ ${p}! ${d ? d + '। ' : ''}প্রিমিয়াম মান এবং চমৎকার কারিগরির নিখুঁত সমন্বয়। আজই অর্ডার করুন! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `সেরা ${p} খুঁজছেন? ${b} নিয়ে এসেছে প্রিমিয়াম মান এবং চমৎকার অফার। এখনই সংগ্রহ করুন!`,
    desc: (b, p, d) =>
      `${b}-এর এই ${p} নান্দনিক ডিজাইন ও নির্ভরযোগ্য গুণের পরিচয় বহন করে। ব্যবহার ও উপহারের জন্য সেরা।`,
    growth: (b, p) =>
      `${b}-এর বিক্রি বাড়াতে: ${p}-এর জন্য ভিডিও রিলস বানান, প্রথম অর্ডারে ডিসকাউন্ট দিন, এবং ক্রেতাদের রিভিউ তুলে ধরুন।`,
    general: (b, p) =>
      `সেলারকোপাইলট ${b}-এর পাশে আছে! ${p}-এর জন্য কী প্রচারণা তৈরি করতে চান?`,
  },
  ta: {
    caption: (b, p, d, tag) =>
      `${b} வழங்கும் எங்களின் பிரத்யேக ${p}! ${d ? d + '. ' : ''}உயர்தர நேர்த்தி மற்றும் நம்பகத்தன்மை. இன்றே வாங்கி மகிழுங்கள்! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `சிறந்த ${p} தேடுகிறீர்களா? ${b} உங்களுக்கு பிரீமியம் தரம் மற்றும் சிறப்பு சலுகைகளை வழங்குகிறது. இன்றே வாங்குங்கள்!`,
    desc: (b, p, d) =>
      `${b} தயாரித்த இந்த ${p} அழகு மற்றும் தரத்தின் சிறந்த சேர்க்கையாகும். நீண்ட கால பயன்பாட்டிற்கு ஏற்றது.`,
    growth: (b, p) =>
      `${b} விற்பனையை அதிகரிக்க: ${p} வீடியோ ரீல்ஸ் பகிருங்கள், சலுகைகள் அளியுங்கள், வாடிக்கையாளர் கருத்துக்களைப் பகிருங்கள்.`,
    general: (b, p) =>
      `செல்லர்கோபைலட் ${b} உதவிக்கு தயார்! ${p} தயாரிப்புக்கு என்ன விளம்பரம் உருவாக்கலாம்?`,
  },
  te: {
    caption: (b, p, d, tag) =>
      `${b} అందిస్తున్న మా ప్రత్యేకమైన ${p}! ${d ? d + '. ' : ''}అత్యుత్తమ నాణ్యత మరియు నైపుణ్యం. ఇప్పుడే ఆర్డర్ చేయండి! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `అత్యుత్తమ ${p} కోసం చూస్తున్నారా? ${b} ప్రీమియం నాణ్యత మరియు ప్రత్యేక ఆఫర్లను అందిస్తోంది. ఇప్పుడే కొనండి!`,
    desc: (b, p, d) =>
      `${b} రూపొందించిన ఈ ${p} అద్భుతమైన నాణ్యత మరియు ఆకర్షణీయమైన డిజైన్ కలయిక. ఎంతో మన్నికైనది.`,
    growth: (b, p) =>
      `${b} అమ్మకాలను పెంచడానికి: ${p} పై రీల్స్ చేయండి, తగ్గింపు ఇవ్వండి, కస్టమర్ రివ్యూలను ప్రదర్శించండి.`,
    general: (b, p) =>
      `సెల్లర్‌కోపైలట్ ${b} సహాయానికి సిద్ధంగా ఉంది! ${p} కోసం ఏమి రూపొందిద్దాం?`,
  },
  mr: {
    caption: (b, p, d, tag) =>
      `${b} सादर करत आहे आमचे खास ${p}! ${d ? d + '। ' : ''}उत्कृष्ट दर्जा आणि विश्वासार्हता. आजच ऑर्डर करा! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `उत्कृष्ट ${p} शोधत आहात? ${b} घेऊन आले आहे सर्वोत्तम गुणवत्ता आणि खास ऑफर. आजच खरेदी करा!`,
    desc: (b, p, d) =>
      `${b} चे हे ${p} उत्कृष्ट डिझाइन आणि विश्वासार्ह दर्जाचे प्रतीक आहे. वापरासाठी अत्यंत योग्य.`,
    growth: (b, p) =>
      `${b} ची विक्री वाढवण्यासाठी: ${p} चे व्हिडिओ रील्स बनवा, सवलत द्या, आणि ग्राहकांच्या प्रतिक्रिया दाखवा.`,
    general: (b, p) =>
      `सेलरकोपायलट ${b} च्या मदतीसाठी सज्ज आहे! ${p} साठी कोणती जाहिरात तयार करायची?`,
  },
  gu: {
    caption: (b, p, d, tag) =>
      `${b} લાવ્યું છે અમારું ખાસ ${p}! ${d ? d + '. ' : ''}પ્રીમિયમ ગુણવત્તા અને શ્રેષ્ઠ કારીગરી. આજે જ ઓર્ડર કરો! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `શ્રેષ્ઠ ${p} શોધી રહ્યા છો? ${b} લાવ્યું છે પ્રીમિયમ ક્વોલિટી અને વિશેષ ઑફર્સ. હમણાં જ ઓર્ડર કરો!`,
    desc: (b, p, d) =>
      `${b} નું આ ${p} શ્રેષ્ઠ ડિઝાઇન અને ટકાઉ ગુણવત્તાનું અનોખું મિશ્રણ છે. ખૂબ જ ઉપયોગી.`,
    growth: (b, p) =>
      `${b} નું વેચાણ વધારવા: ${p} ની રીલ્સ બનાવો, ડિસ્કાઉન્ટ આપો, અને રિવ્યૂ શેર કરો.`,
    general: (b, p) =>
      `સેલરકોપાયલટ ${b} ની મદદ માટે તૈયાર છે! ${p} માટે શું બનાવવું છે?`,
  },
  kn: {
    caption: (b, p, d, tag) =>
      `${b} ಪ್ರಸ್ತುತಪಡಿಸುತ್ತಿದೆ ನಮ್ಮ ವಿಶೇಷ ${p}! ${d ? d + '. ' : ''}ಉನ್ನತ ಗುಣಮಟ್ಟ ಮತ್ತು ಭರವಸೆಯ ಆಯ್ಕೆ. ಇಂದೇ ಖರೀದಿಸಿ! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `ಉತ್ತಮ ಗುಣಮಟ್ಟದ ${p} ಹುಡುಕುತ್ತಿದ್ದೀರಾ? ${b} ಪ್ರೀಮಿಯಂ ಗುಣಮಟ್ಟ ಮತ್ತು ರಿಯಾಯಿತಿ ನೀಡುತ್ತಿದೆ. ಇಂದೇ ಖರೀದಿಸಿ!`,
    desc: (b, p, d) =>
      `${b} ನ ಈ ${p} ಆಕರ್ಷಕ ವಿನ್ಯಾಸ ಮತ್ತು ಬಾಳಿಕೆ ಬರುವ ಗುಣಮಟ್ಟವನ್ನು ಹೊಂದಿದೆ. ಅತ್ಯುತ್ತಮ ಆಯ್ಕೆ.`,
    growth: (b, p) =>
      `${b} ಮಾರಾಟ ಹೆಚ್ಚಿಸಲು: ${p} ನ ವೀಡಿಯೊ ರೀಲ್ಸ್ ಮಾಡಿ, ರಿಯಾಯಿತಿ ನೀಡಿ, ವಿಮರ್ಶೆಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.`,
    general: (b, p) =>
      `ಸೆಲ್ಲರ್‌ಕೋಪೈಲಟ್ ${b} ನ ಸಹಾಯಕ್ಕೆ ಸಿದ್ಧವಾಗಿದೆ! ${p} ಗಾಗಿ ಏನು ರಚಿಸೋಣ?`,
  },
  ml: {
    caption: (b, p, d, tag) =>
      `${b} അവതരിപ്പിക്കുന്നു ഞങ്ങളുടെ പ്രത്യേക ${p}! ${d ? d + '. ' : ''}ഉയർന്ന നിലവാരവും മികച്ച ഈടും. ഇപ്പോൾ തന്നെ സ്വന്തമാക്കൂ! #${tag} #${p.replace(/[^A-Za-z0-9]/g, '')}`,
    ad: (b, p, d) =>
      `മികച്ച ${p} അന്വേഷിക്കുകയാണോ? ${b} നിങ്ങൾക്ക് പ്രീമിയം ഗുണനിലവാരവും പ്രത്യേക ഓഫറുകളും നൽകുന്നു. ഇപ്പോൾ വാങ്ങൂ!`,
    desc: (b, p, d) =>
      `${b}-ന്റെ ഈ ${p} ഉയർന്ന ഗുണമേന്മയും ആകർഷകമായ രൂപകൽപ്പനയും ഒത്തുചേർന്നതാണ്. ഏറ്റവും അനുയോജ്യം.`,
    growth: (b, p) =>
      `${b} വിൽപ്പന ഉയർത്താൻ: ${p} റീൽസ് വീഡിയോകൾ പങ്കിടുക, കിഴിവ് നൽകുക, ഉപഭോക്തൃ അഭിപ്രായങ്ങൾ പങ്കിടുക.`,
    general: (b, p) =>
      `സെല്ലർകോപൈലറ്റ് ${b} സഹായിക്കാൻ തയ്യാറാണ്! ${p} നായി എന്ത് തയ്യാറാക്കണം?`,
  },
};

/**
 * Smart local brand-aware response generator.
 * Runs instantly when Gemini returns 429, 404, or network error.
 * ALWAYS moves forward and generates copy on user input.
 */
export function generateLocalBrandResponse(prompt, brandContext = {}, selectedLanguage = 'en-IN') {
  const query = (prompt || '').trim();
  const lower = query.toLowerCase();

  // Extract brand details from this turn and merge with current context
  const extracted = extractBrandDetails(query, brandContext);
  const brandName = extracted.brandName;
  const productName = extracted.productName;
  const productDescription = extracted.productDescription;
  const audience = extracted.audience || 'General Customers';

  const brandTag = brandName.replace(/[^A-Za-z0-9]/g, '') || 'Brand';

  // Resolve language
  const langKey = (selectedLanguage || 'en-IN').split('-')[0].toLowerCase();
  const langPack = LOCAL_RESPONSES[langKey] || LOCAL_RESPONSES.en;

  const isGrowth =
    lower.includes('sales') ||
    lower.includes('increase') ||
    lower.includes('grow') ||
    lower.includes('growth') ||
    lower.includes('advice') ||
    lower.includes('tips') ||
    lower.includes('badhaye');

  const isAd =
    lower.includes('ad') ||
    lower.includes('advertisement') ||
    lower.includes('campaign') ||
    lower.includes('promotion') ||
    lower.includes('ads') ||
    lower.includes('vigyapan');

  const isDesc =
    lower.includes('description') ||
    lower.includes('product detail') ||
    lower.includes('vivran') ||
    lower.includes('details');

  let replyText = '';
  if (isGrowth) {
    replyText = langPack.growth(brandName, productName);
  } else if (isAd) {
    replyText = langPack.ad(brandName, productName, productDescription);
  } else if (isDesc) {
    replyText = langPack.desc(brandName, productName, productDescription);
  } else {
    replyText = langPack.caption(brandName, productName, productDescription, brandTag);
  }

  const updatedBrand = {
    isConfigured: true,
    brandName,
    brandType: extracted.brandType || 'Retail',
    productName,
    products: productName,
    productDescription,
    audience,
    targetAudience: audience,
  };

  const draftPayload = {
    brandName,
    productName,
    description: productDescription,
    audience: audience || 'General Customers',
    tone: 'Clean & Modern',
    contentType: isAd ? 'Ad Copy' : isDesc ? 'Product Description' : 'Instagram Caption',
  };

  return {
    replyText,
    detectedLang: selectedLanguage || 'en-IN',
    badge: 'ADGENIUS // SYNC',
    extractedBrand: updatedBrand,
    updatedBrandContext: updatedBrand,
    shouldOpenAdGenius: true,
    draftPayload,
    actionLabel: 'Open in AdGenius Studio',
    isGeminiLive: false,
  };
}

/**
 * Ask Voice Copilot with ultra-fast Gemini 2.5 Flash reasoning.
 * Single fetch with 12s AbortController timeout, zero thinking delay, and silent quota fallback.
 */
export async function askVoiceCopilot(query, brandContext = {}, preferredLang = 'auto', conversationHistory = []) {
  const apiKey = (import.meta.env?.VITE_GEMINI_API_KEY || '').trim();

  const detectedUserLang = detectLanguageFromText(query);
  const langCode = preferredLang === 'auto' ? detectedUserLang : (preferredLang || 'en-IN');

  // Immediately extract brand & product keywords from the user's input
  const localExtraction = extractBrandDetails(query, brandContext);

  // If no API key is provided, silently run the smart local generator
  if (!apiKey || apiKey === 'your_api_key_here') {
    return generateLocalBrandResponse(query, brandContext, langCode);
  }

  // Concise system prompt: immediately accept user's brand/product and generate marketing copy
  const systemPrompt = `You are SellerCopilot, a fast conversational AI copilot for Indian e-commerce sellers.
Seller's Message: "${query}"
Known Brand Info:
- Brand Name: ${localExtraction.brandName}
- Product to Promote: ${localExtraction.productName}
- Product Description/Features: ${localExtraction.productDescription}

RULES:
1. The seller is introducing or asking about their brand and product. IMMEDIATELY accept their input, acknowledge their brand, and generate a creative, high-converting 2 to 3 sentence marketing response (such as an Instagram caption or ad copy) tailored directly to their product.
2. DO NOT repeat onboarding questions or ask for their brand name again.
3. Reply directly in natural conversational speech in ${langCode}. Do NOT use bullet points, markdown, asterisks, or quotes.
4. At the very end of your response, ALWAYS append:
   [BRAND: ${localExtraction.brandName} | ${localExtraction.productName} | ${localExtraction.productDescription} | General Customers]
Keep response under 45 words so it speaks aloud rapidly.`;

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

  // Models list in priority order
  const models = ['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-3-flash-preview'];

  try {
    let endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${models[0]}:generateContent?key=${apiKey}`;

    let response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents,
        generationConfig: {
          thinkingConfig: { thinkingBudget: 0 },
          maxOutputTokens: 1024,
          temperature: 0.6,
        },
      }),
    });

    // Fast retry with fallback model if primary returns 404
    if (response.status === 404) {
      endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${models[1]}:generateContent?key=${apiKey}`;
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents,
          generationConfig: {
            thinkingConfig: { thinkingBudget: 0 },
            maxOutputTokens: 1024,
            temperature: 0.6,
          },
        }),
      });
    }

    clearTimeout(timeoutTimer);

    // Silent fallback if response is not ok (429, 404, 503, etc.) - NEVER show raw error JSON
    if (!response.ok) {
      console.warn(`[SellerCopilot] Gemini returned status ${response.status}. Using smart local brand generator.`);
      return generateLocalBrandResponse(query, brandContext, langCode);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!rawText) {
      return generateLocalBrandResponse(query, brandContext, langCode);
    }

    // Parse [BRAND: Name | Product | Description | Audience] tag
    const brandTagMatch = rawText.match(
      /\[BRAND:\s*([^|\]]+)(?:\|\s*([^|\]]+))?(?:\|\s*([^|\]]+))?(?:\|\s*([^\]]+))?\]/i
    );
    let cleanReply = rawText.replace(/\[BRAND:[^\]]+\]/gi, '').trim();

    let bName = localExtraction.brandName;
    let pName = localExtraction.productName;
    let pDesc = localExtraction.productDescription;
    let bAud = localExtraction.audience || 'General Customers';

    if (brandTagMatch) {
      if (brandTagMatch[1]?.trim()) bName = brandTagMatch[1].trim();
      if (brandTagMatch[2]?.trim()) pName = brandTagMatch[2].trim();
      if (brandTagMatch[3]?.trim()) pDesc = brandTagMatch[3].trim();
      if (brandTagMatch[4]?.trim()) bAud = brandTagMatch[4].trim();
    }

    const finalBrand = {
      isConfigured: true,
      brandName: bName,
      brandType: localExtraction.brandType || 'Retail',
      productName: pName,
      products: pName,
      productDescription: pDesc,
      audience: bAud,
      targetAudience: bAud,
    };

    const draftPayload = {
      brandName: bName,
      productName: pName,
      description: pDesc,
      audience: bAud,
      tone: 'Clean & Modern',
      contentType: 'Instagram Caption',
    };

    const detectedReplyLang = detectLanguageFromText(cleanReply);

    return {
      replyText: cleanReply,
      detectedLang: langCode !== 'auto' ? langCode : (detectedReplyLang || langCode || 'en-IN'),
      badge: 'ADGENIUS // SYNC',
      extractedBrand: finalBrand,
      updatedBrandContext: finalBrand,
      shouldOpenAdGenius: true,
      draftPayload,
      actionLabel: 'Open in AdGenius Studio',
      isGeminiLive: true,
    };
  } catch (err) {
    clearTimeout(timeoutTimer);
    console.warn('[SellerCopilot] Gemini request failed or timed out. Activating smart local brand fallback:', err);
    return generateLocalBrandResponse(query, brandContext, langCode);
  }
}
