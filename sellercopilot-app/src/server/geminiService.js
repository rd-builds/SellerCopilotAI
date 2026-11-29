// ============================================================
// Server-side Gemini API Service (generateContent REST + gemini-2.5-flash)
// Uses direct REST API with thinkingBudget:0 for ~1-2s response times.
// Falls back to gemini-3.8-flash on 404.
// ============================================================

export const GEMINI_MODEL = 'gemini-2.5-flash';

/**
 * Classifies error into user-friendly message and HTTP status code.
 */
export function classifyGeminiError(err) {
  const errMsg = (err?.message || String(err)).toLowerCase();
  const status = err?.status || err?.statusCode || 500;

  if (
    status === 401 ||
    status === 403 ||
    errMsg.includes('api_key_invalid') ||
    errMsg.includes('api key not valid') ||
    errMsg.includes('unauthorized') ||
    errMsg.includes('forbidden') ||
    errMsg.includes('credential')
  ) {
    return {
      statusCode: 401,
      code: 'INVALID_API_KEY',
      message: 'The configured Gemini API key is invalid or unauthorized. Please verify your GEMINI_API_KEY.',
      details: err?.message,
    };
  }

  if (
    status === 429 ||
    errMsg.includes('429') ||
    errMsg.includes('resource_exhausted') ||
    errMsg.includes('quota') ||
    errMsg.includes('rate limit') ||
    errMsg.includes('too many requests')
  ) {
    return {
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.',
      details: err?.message,
    };
  }

  if (
    status === 404 ||
    errMsg.includes('not found') ||
    (errMsg.includes('model') && errMsg.includes('not available'))
  ) {
    return {
      statusCode: 404,
      code: 'MODEL_UNAVAILABLE',
      message: `The model ${GEMINI_MODEL} is currently unavailable.`,
      details: err?.message,
    };
  }

  if (
    status === 503 ||
    status === 502 ||
    errMsg.includes('unavailable') ||
    errMsg.includes('overloaded') ||
    errMsg.includes('econnrefused') ||
    errMsg.includes('fetch failed') ||
    errMsg.includes('timed out') ||
    errMsg.includes('timeout') ||
    errMsg.includes('abort')
  ) {
    return {
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Google Gemini service is temporarily unavailable or experiencing high load. Please try again shortly.',
      details: err?.message,
    };
  }

  return {
    statusCode: typeof status === 'number' && status >= 400 && status < 600 ? status : 500,
    code: 'API_ERROR',
    message: err?.message || 'An error occurred during Gemini AI content generation.',
    details: err?.message,
  };
}

/**
 * Executes a text-generation request using the Gemini generateContent REST API.
 * Uses gemini-2.5-flash with thinkingBudget:0 for ~1-2s latency.
 * Falls back to gemini-3.8-flash on 404 (model unavailable for this key tier).
 */
export async function generateContentServer({ prompt, systemInstruction, apiKey: overrideKey }) {
  const apiKey = overrideKey || process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '' || apiKey.trim() === 'your_gemini_api_key_here') {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Please set GEMINI_API_KEY in your environment or .env.local file.'
    );
    err.statusCode = 500;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const models = [GEMINI_MODEL, 'gemini-3.8-flash'];

  const buildBody = () => {
    const contents = [{ role: 'user', parts: [{ text: prompt }] }];
    const body = {
      contents,
      generationConfig: {
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 900,
        temperature: 0.7,
      },
    };
    if (systemInstruction) {
      body.system_instruction = { parts: [{ text: systemInstruction }] };
    }
    return JSON.stringify(body);
  };

  const callModel = async (model) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: buildBody(),
      signal: AbortSignal.timeout(25000),
    });
  };

  try {
    let response = await callModel(models[0]);

    // Auto-retry with fallback model on 404 (key tier doesn't have 2.5-flash)
    if (response.status === 404) {
      response = await callModel(models[1]);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errMsg = data?.error?.message || `Gemini API error ${response.status}`;
      const classified = classifyGeminiError({ message: errMsg, status: response.status });
      const customErr = new Error(classified.message);
      customErr.statusCode = classified.statusCode;
      customErr.code = classified.code;
      customErr.details = classified.details;
      throw customErr;
    }

    const outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';

    if (!outputText) {
      throw new Error('Gemini API returned an empty response.');
    }

    return {
      text: outputText,
      status: 'completed',
      model: response.url?.includes(models[0]) ? models[0] : models[1],
    };
  } catch (err) {
    if (err.statusCode) throw err; // already classified
    const classified = classifyGeminiError(err);
    const customErr = new Error(classified.message);
    customErr.statusCode = classified.statusCode;
    customErr.code = classified.code;
    customErr.details = classified.details;
    throw customErr;
  }
}

/**
 * Handles incoming HTTP requests for /api/generate and /api/health
 */
export async function handleGenerateHttp(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/tts' && req.method === 'GET') {
    const lang = url.searchParams.get('lang') || 'hi';
    const q = url.searchParams.get('q') || '';
    if (!q) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Missing query parameter "q"' }));
      return;
    }

    try {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(ttsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.end(`Upstream TTS error: ${upstream.statusText}`);
        return;
      }

      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const arrayBuffer = await upstream.arrayBuffer();
      res.end(Buffer.from(arrayBuffer));
      return;
    } catch (err) {
      res.statusCode = 502;
      res.end(`TTS fetch failed: ${err.message}`);
      return;
    }
  }

  if (url.pathname === '/api/health' && req.method === 'GET') {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
    );
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'SellerCopilot Gemini API Server',
        model: GEMINI_MODEL,
        apiKeyConfigured: hasKey,
      })
    );
    return;
  }

  if (url.pathname === '/api/generate' && req.method === 'POST') {
    let bodyText = '';
    req.on('data', (chunk) => {
      bodyText += chunk;
    });

    req.on('end', async () => {
      try {
        let body = {};
        if (bodyText) {
          try {
            body = JSON.parse(bodyText);
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: { code: 'INVALID_JSON', message: 'Malformed JSON payload.' } }));
            return;
          }
        }

        const isStructured = !body.prompt && Boolean(body.productName);

        let prompt = body.prompt;
        if (isStructured) {
          prompt = `You are an expert e-commerce marketing assistant.
Create promotional content for the following product:
- Product: ${body.productName}
- Description: ${body.description || 'Quality product'}
- Target Audience: ${body.audience || 'Shoppers'}
- Tone: ${body.tone || 'Modern'}
- Content Type: ${body.contentType || 'Product Description'}

Return a JSON object with this exact shape:
{
  "headline": "A punchy headline",
  "body": "Engaging copy tailored to the audience and tone (2-4 sentences)",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
}`;
        }

        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: {
                code: 'MISSING_PROMPT',
                message: 'The request body must include a "prompt" or "productName" property.',
              },
            })
          );
          return;
        }

        const result = await generateContentServer({
          prompt: prompt.trim(),
          systemInstruction: body.systemInstruction,
        });

        if (isStructured) {
          let structuredData = null;
          try {
            const jsonMatch = result.text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              structuredData = JSON.parse(jsonMatch[0]);
            }
          } catch {
            // fallback
          }

          if (structuredData?.headline && structuredData?.body) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                headline: structuredData.headline,
                body: structuredData.body,
                hashtags: Array.isArray(structuredData.hashtags) ? structuredData.hashtags : [],
                meta: `AUDIENCE: ${(body.audience || 'COMMUTERS').toUpperCase()} • TONE: ${(body.tone || 'MODERN').toUpperCase()}`,
                model: GEMINI_MODEL,
                text: result.text,
              })
            );
            return;
          }
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result));
      } catch (err) {
        const statusCode = err.statusCode || 500;
        res.statusCode = statusCode;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: {
              code: err.code || 'API_ERROR',
              message: err.message || 'Generation failed.',
              details: err.details,
            },
          })
        );
      }
    });
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } }));
}
