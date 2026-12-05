// AI provider adapters.
//
// Two providers are supported, both on free tiers:
//   - Gemini (default): GEMINI_API_KEY, GEMINI_MODEL (default gemini-2.5-flash)
//   - OpenAI-compatible: OPENAI_API_KEY, OPENAI_MODEL, OPENAI_BASE_URL
//
// Keys live only in server-side environment variables. Each adapter exposes
// generateTutorResponse({ system, user }) -> parsed JSON object, with a
// timeout and one retry on transient failures. Anything else throws, and
// the caller falls back to the labelled local engine.

import { TUTOR_RESPONSE_SCHEMA } from "./prompt.js";

const TIMEOUT_MS = 15000;

async function fetchWithTimeout(url, options, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function withRetry(operation) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const status = error?.status;
      const retryable =
        status === undefined || status === 429 || status >= 500;
      if (!retryable || attempt === 1) throw error;
    }
  }
  throw lastError;
}

function httpError(status, bodyText) {
  const error = new Error(`Provider request failed with status ${status}`);
  error.status = status;
  error.body = bodyText?.slice(0, 300);
  return error;
}

class GeminiProvider {
  constructor({ apiKey, model }) {
    this.name = "gemini";
    this.model = model;
    this.apiKey = apiKey;
  }

  async generateTutorResponse({ system, user }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
    return withRetry(async () => {
      const response = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700,
            responseMimeType: "application/json",
            responseSchema: TUTOR_RESPONSE_SCHEMA,
          },
        }),
      });
      if (!response.ok) {
        throw httpError(response.status, await response.text());
      }
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Gemini returned no content");
      return JSON.parse(text);
    });
  }
}

class OpenAICompatibleProvider {
  constructor({ apiKey, model, baseUrl }) {
    this.name = "openai-compatible";
    this.model = model;
    this.apiKey = apiKey;
    this.baseUrl = (baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
  }

  async generateTutorResponse({ system, user }) {
    const url = `${this.baseUrl}/chat/completions`;
    return withRetry(async () => {
      const response = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
          max_tokens: 700,
        }),
      });
      if (!response.ok) {
        throw httpError(response.status, await response.text());
      }
      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error("Provider returned no content");
      return JSON.parse(text);
    });
  }
}

export function createProvider(env = process.env) {
  const kind = (env.AI_PROVIDER || "gemini").toLowerCase();

  if (kind === "openai") {
    if (!env.OPENAI_API_KEY) return null;
    return new OpenAICompatibleProvider({
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL || "gpt-4o-mini",
      baseUrl: env.OPENAI_BASE_URL,
    });
  }

  if (kind === "gemini") {
    if (!env.GEMINI_API_KEY) return null;
    return new GeminiProvider({
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL || "gemini-2.5-flash",
    });
  }

  return null;
}

export function providerInfo(env = process.env) {
  const provider = createProvider(env);
  if (!provider) {
    return { configured: false, provider: null, model: null };
  }
  return { configured: true, provider: provider.name, model: provider.model };
}
