// REST API for the Sift tutor.
//
//   GET  /api/health              provider status + session count
//   POST /api/tutor/session       create a fresh run
//   GET  /api/tutor/session/:id   restore a run (refresh-safe)
//   POST /api/tutor/turn          submit a learner message
//   POST /api/tutor/solution      explicit Show Solution action
//
// The server holds the authoritative session state; the client renders
// whatever it returns. Keys never leave the server.

import { Router } from "express";
import { providerInfo } from "./providers.js";
import { handleSolutionRequest, handleTurn } from "./tutorService.js";

const MAX_MESSAGE_CHARS = 1200;

function sendError(res, status, code, message) {
  res.status(status).json({ error: code, message });
}

export function createApiRouter({ store, provider, env = process.env }) {
  const router = Router();
  const aiInfo = () =>
    provider
      ? { configured: true, provider: provider.name, model: provider.model }
      : providerInfo(env);

  router.get("/health", (req, res) => {
    res.json({
      ok: true,
      ai: aiInfo(),
      sessions: store.size(),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  router.post("/tutor/session", (req, res) => {
    const { id, state } = store.create();
    res.status(201).json({ sessionId: id, session: state, ai: aiInfo() });
  });

  router.get("/tutor/session/:id", (req, res) => {
    const state = store.get(req.params.id);
    if (!state) {
      return sendError(res, 404, "session-not-found", "Session not found or expired.");
    }
    res.json({ sessionId: req.params.id, session: state, ai: aiInfo() });
  });

  router.post("/tutor/turn", async (req, res) => {
    const { sessionId, message } = req.body ?? {};
    if (typeof sessionId !== "string" || !sessionId) {
      return sendError(res, 400, "invalid-session", "sessionId is required.");
    }
    if (typeof message !== "string") {
      return sendError(res, 400, "invalid-message", "message must be a string.");
    }
    if (message.length > MAX_MESSAGE_CHARS) {
      return sendError(
        res,
        400,
        "message-too-long",
        `Message exceeds ${MAX_MESSAGE_CHARS} characters.`,
      );
    }

    const session = store.get(sessionId);
    if (!session) {
      return sendError(res, 404, "session-not-found", "Session not found or expired.");
    }

    const result = await handleTurn(session, message, provider);
    store.set(sessionId, result.session);
    res.json({
      sessionId,
      session: result.session,
      aiUsed: result.aiUsed,
      fallback: result.fallback,
    });
  });

  router.post("/tutor/solution", (req, res) => {
    const { sessionId } = req.body ?? {};
    if (typeof sessionId !== "string" || !sessionId) {
      return sendError(res, 400, "invalid-session", "sessionId is required.");
    }
    const session = store.get(sessionId);
    if (!session) {
      return sendError(res, 404, "session-not-found", "Session not found or expired.");
    }
    const result = handleSolutionRequest(session);
    store.set(sessionId, result.session);
    res.json({
      sessionId,
      session: result.session,
      aiUsed: result.aiUsed,
      fallback: result.fallback,
    });
  });

  return router;
}
