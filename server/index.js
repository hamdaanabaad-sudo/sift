// Sift backend — serves the tutor API and the built frontend.
//
// Run:  npm run build && npm start        (production, one process)
//       npm run dev:server                (API only, for local development)
//
// The API key (GEMINI_API_KEY / OPENAI_API_KEY) is read from the
// environment and never sent to the browser.

import cors from "cors";
import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApiRouter } from "./api.js";
import { createProvider, providerInfo } from "./providers.js";
import { RateLimiter, SessionStore } from "./store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST = join(__dirname, "..", "dist");

function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' http://localhost:* https://*.googleapis.com; frame-ancestors 'none'",
  );
  next();
}

export function createApp(options = {}) {
  const env = options.env ?? process.env;
  const provider = options.provider !== undefined ? options.provider : createProvider(env);
  const store = options.store ?? new SessionStore();
  const rateLimiter = new RateLimiter({
    perMin: options.rateLimitPerMin ?? Number(env.RATE_LIMIT_PER_MIN || 90),
  });
  const distDir = options.distDir ?? DEFAULT_DIST;

  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);

  const corsOrigins = env.CORS_ORIGIN
    ? env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
    : [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/];
  app.use(cors({ origin: corsOrigins, methods: ["GET", "POST"], maxAge: 600 }));

  app.use(express.json({ limit: "64kb" }));

  app.use("/api", (req, res, next) => {
    const key = req.ip || "unknown";
    const { allowed, retryAfterMs } = rateLimiter.check(key);
    if (!allowed) {
      res.setHeader("Retry-After", String(Math.ceil(retryAfterMs / 1000)));
      return res
        .status(429)
        .json({ error: "rate-limited", message: "Too many requests. Try again shortly." });
    }
    next();
  });

  app.use("/api", createApiRouter({ store, provider, env }));

  // Serve the built frontend with an SPA fallback.
  if (existsSync(join(distDir, "index.html"))) {
    app.use(express.static(distDir, { index: false, maxAge: "1h" }));
    app.get(/^(?!\/api\/).*/, (req, res) => {
      res.sendFile(join(distDir, "index.html"));
    });
  }

  app.use((err, req, res, next) => {
    if (err?.type === "entity.too.large") {
      return res
        .status(413)
        .json({ error: "payload-too-large", message: "Request body too large." });
    }
    if (err instanceof SyntaxError) {
      return res
        .status(400)
        .json({ error: "invalid-json", message: "Request body is not valid JSON." });
    }
    console.error("[sift] unhandled error:", err?.message);
    res
      .status(500)
      .json({ error: "internal", message: "Something went wrong on our side." });
  });

  return { app, store, provider };
}

export function startServer(options = {}) {
  const { app, store } = createApp(options);
  const env = options.env ?? process.env;
  const port = Number(env.PORT || 8787);
  const server = app.listen(port, () => {
    const info = providerInfo(env);
    console.log(
      `[sift] listening on http://localhost:${port} · AI: ${
        info.configured ? `${info.provider}/${info.model}` : "not configured (local fallback)"
      }`,
    );
  });
  store.startSweep();
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
