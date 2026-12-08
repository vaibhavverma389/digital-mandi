const { GoogleGenAI } = require('@google/genai');

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let cachedClient = null;
let cachedApiKey = null;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

function stripMarkdownCodeFence(text) {
  let cleaned = String(text || '').trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

/**
 * Calls Gemini via @google/genai and parses a JSON response, returning null if unavailable or invalid.
 */
async function generateJsonFromGemini(prompt, timeoutMs = 8000) {
  const ai = getGeminiClient();
  if (!ai) return null;

  let timer;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Gemini request timed out')), timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();
    });

    const response = await Promise.race([
      ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      }),
      timeoutPromise,
    ]);

    const rawText = response?.text;
    if (!rawText) return null;

    return JSON.parse(stripMarkdownCodeFence(rawText));
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

module.exports = { generateJsonFromGemini };
