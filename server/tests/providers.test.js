import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createProvider, providerInfo } from "../providers.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

describe("provider adapters", () => {
  it("returns null when no key is configured", () => {
    assert.equal(createProvider({ AI_PROVIDER: "gemini" }), null);
    assert.equal(createProvider({ AI_PROVIDER: "openai" }), null);
    assert.equal(createProvider({ AI_PROVIDER: "unknown", GEMINI_API_KEY: "k" }), null);
  });

  it("providerInfo reports unconfigured state without leaking keys", () => {
    const info = providerInfo({ AI_PROVIDER: "gemini" });
    assert.equal(info.configured, false);
    assert.equal(info.provider, null);
  });

  it("gemini adapter parses structured output", async () => {
    const payload = {
      assessment: "partial",
      misconception: null,
      gap: "boundary updates missing",
      action: "hint",
      hintLevel: 1,
      message: "Which boundary moves?",
    };
    let seenUrl;
    let seenBody;
    globalThis.fetch = async (url, options) => {
      seenUrl = url;
      seenBody = JSON.parse(options.body);
      return jsonResponse({
        candidates: [
          { content: { parts: [{ text: JSON.stringify(payload) }] } },
        ],
      });
    };

    const provider = createProvider({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-key",
    });
    const result = await provider.generateTutorResponse({
      system: "sys",
      user: "usr",
    });
    assert.deepEqual(result, payload);
    assert.match(seenUrl, /gemini-2\.5-flash:generateContent/);
    assert.equal(seenBody.systemInstruction.parts[0].text, "sys");
    assert.equal(seenBody.contents[0].parts[0].text, "usr");
    assert.equal(seenBody.generationConfig.responseMimeType, "application/json");
    assert.ok(seenBody.generationConfig.responseSchema);
  });

  it("openai-compatible adapter parses chat completions", async () => {
    const payload = {
      assessment: "incorrect",
      misconception: "linear scan",
      gap: "halving the range",
      action: "hint",
      hintLevel: 1,
      message: "Binary Search skips halves.",
    };
    globalThis.fetch = async (url, options) => {
      assert.match(url, /chat\/completions/);
      const body = JSON.parse(options.body);
      assert.equal(body.response_format.type, "json_object");
      return jsonResponse({
        choices: [{ message: { content: JSON.stringify(payload) } }],
      });
    };

    const provider = createProvider({
      AI_PROVIDER: "openai",
      OPENAI_API_KEY: "test-key",
    });
    const result = await provider.generateTutorResponse({
      system: "sys",
      user: "usr",
    });
    assert.deepEqual(result, payload);
  });

  it("retries once on a 500 then succeeds", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      if (calls === 1) return jsonResponse({ error: "boom" }, { ok: false, status: 500 });
      return jsonResponse({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    assessment: "help",
                    gap: "no attempt",
                    action: "clarify",
                    hintLevel: null,
                    message: "What have you tried?",
                  }),
                },
              ],
            },
          },
        ],
      });
    };

    const provider = createProvider({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-key",
    });
    const result = await provider.generateTutorResponse({ system: "s", user: "u" });
    assert.equal(result.assessment, "help");
    assert.equal(calls, 2);
  });

  it("throws after repeated provider failures", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return jsonResponse({ error: "down" }, { ok: false, status: 503 });
    };

    const provider = createProvider({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-key",
    });
    await assert.rejects(() =>
      provider.generateTutorResponse({ system: "s", user: "u" }),
    );
    assert.equal(calls, 2);
  });

  it("does not retry on client errors", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return jsonResponse({ error: "bad key" }, { ok: false, status: 400 });
    };

    const provider = createProvider({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-key",
    });
    await assert.rejects(() =>
      provider.generateTutorResponse({ system: "s", user: "u" }),
    );
    assert.equal(calls, 1);
  });
});
