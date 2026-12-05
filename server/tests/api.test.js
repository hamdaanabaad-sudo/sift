import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createApp } from "../index.js";

const AI_HINT = {
  assessment: "partial",
  misconception: null,
  gap: "boundary updates missing",
  action: "hint",
  hintLevel: 1,
  message: "Which boundary moves when the value is below 31?",
};

function mockProvider() {
  return {
    name: "mock",
    model: "mock-1",
    async generateTutorResponse() {
      return AI_HINT;
    },
  };
}

let server;
let base;
let distDir;

before(async () => {
  distDir = mkdtempSync(join(tmpdir(), "sift-dist-"));
  writeFileSync(join(distDir, "index.html"), "<!doctype html><title>Sift</title>");
  const { app } = createApp({
    provider: mockProvider(),
    distDir,
    rateLimitPerMin: 1000,
    env: { AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-key" },
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
});

async function post(path, body) {
  return fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("HTTP API", () => {
  it("health reports provider status without keys", async () => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.ai.configured, true);
    assert.equal(body.ai.provider, "mock");
    assert.equal(JSON.stringify(body).includes("test-key"), false);
  });

  it("creates and restores sessions", async () => {
    const created = await post("/api/tutor/session", {});
    assert.equal(created.status, 201);
    const { sessionId, session } = await created.json();
    assert.ok(sessionId);
    assert.equal(session.turnsUsed, 0);
    assert.equal(session.messages.length, 1);

    const restored = await fetch(`${base}/api/tutor/session/${sessionId}`);
    assert.equal(restored.status, 200);
    const restoredBody = await restored.json();
    assert.equal(restoredBody.sessionId, sessionId);

    const missing = await fetch(`${base}/api/tutor/session/does-not-exist`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error, "session-not-found");
  });

  it("runs a full AI-backed turn", async () => {
    const { sessionId } = await (await post("/api/tutor/session", {})).json();
    const res = await post("/api/tutor/turn", {
      sessionId,
      message:
        "The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.",
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.aiUsed, true);
    assert.equal(body.fallback, false);
    assert.equal(body.session.turnsUsed, 1);
    assert.equal(body.session.hintsUsed, 1);
    assert.equal(body.session.messages.at(-1).kind, "hint");
  });

  it("enforces the three-turn cap server-side", async () => {
    const { sessionId } = await (await post("/api/tutor/session", {})).json();
    for (let i = 0; i < 3; i += 1) {
      await post("/api/tutor/turn", { sessionId, message: "mid is 4" });
    }
    const fourth = await post("/api/tutor/turn", { sessionId, message: "mid is 4" });
    const body = await fourth.json();
    assert.equal(body.session.turnsUsed, 3);
    assert.equal(body.session.completed, true);
    assert.equal(body.session.solutionVisible, true);
  });

  it("solution endpoint ends the run", async () => {
    const { sessionId } = await (await post("/api/tutor/session", {})).json();
    const res = await post("/api/tutor/solution", { sessionId });
    const body = await res.json();
    assert.equal(body.session.completed, true);
    assert.equal(body.session.solutionVisible, true);
    assert.equal(body.session.summary.label, "Getting Started");
  });

  it("validates input", async () => {
    const noId = await post("/api/tutor/turn", { message: "hi" });
    assert.equal(noId.status, 400);

    const { sessionId } = await (await post("/api/tutor/session", {})).json();
    const badType = await post("/api/tutor/turn", { sessionId, message: 42 });
    assert.equal(badType.status, 400);

    const tooLong = await post("/api/tutor/turn", {
      sessionId,
      message: "x".repeat(1201),
    });
    assert.equal(tooLong.status, 400);
    assert.equal((await tooLong.json()).error, "message-too-long");

    const unknown = await post("/api/tutor/turn", {
      sessionId: "nope",
      message: "hi",
    });
    assert.equal(unknown.status, 404);
  });

  it("serves the built frontend with SPA fallback", async () => {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Sift/);

    const deep = await fetch(`${base}/concept`);
    assert.equal(deep.status, 200);
    assert.match(await deep.text(), /Sift/);
  });

  it("rate limits abusive clients", async () => {
    const { app } = createApp({
      provider: mockProvider(),
      distDir,
      rateLimitPerMin: 3,
      env: {},
    });
    const limited = app.listen(0);
    await new Promise((resolve) => limited.once("listening", resolve));
    const limitedBase = `http://127.0.0.1:${limited.address().port}`;
    try {
      const statuses = [];
      for (let i = 0; i < 5; i += 1) {
        const res = await fetch(`${limitedBase}/api/health`);
        statuses.push(res.status);
      }
      assert.ok(statuses.includes(429));
      assert.equal(statuses.filter((s) => s === 200).length, 3);
    } finally {
      limited.close();
    }
  });

  it("reports unconfigured AI honestly", async () => {
    const { app } = createApp({ provider: null, distDir, env: {} });
    const unconfigured = app.listen(0);
    await new Promise((resolve) => unconfigured.once("listening", resolve));
    const unconfiguredBase = `http://127.0.0.1:${unconfigured.address().port}`;
    try {
      const res = await fetch(`${unconfiguredBase}/api/health`);
      const body = await res.json();
      assert.equal(body.ai.configured, false);
    } finally {
      unconfigured.close();
    }
  });
});
