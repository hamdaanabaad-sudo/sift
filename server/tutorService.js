// Tutor orchestration.
//
// Flow per learner turn:
//   1. Deterministic guardrails (empty / injection / solution request /
//      off-topic) are handled by the engine and never reach the model.
//   2. Attempt-like messages go to the AI provider for assessment and
//      message generation. The server validates the structured response,
//      cross-checks correctness against the rubric features, and enforces
//      every cap (turns, hints, clarification, solution reveal).
//   3. If the provider is unavailable or its output is invalid, the
//      labelled local engine handles the turn instead.

import {
  applyLearnerTurn,
  assessLearnerMessage,
  buildSummary,
  markFallback,
  requestWorkedSolution,
} from "./engine.js";
import { SYSTEM_PROMPT, buildUserPayload } from "./prompt.js";
import { validateTutorResponse } from "./validate.js";

const GUARDRAIL_TYPES = new Set(["empty", "injection", "solution", "offtopic"]);

function tutorMessage(id, kind, content, extra = {}) {
  return { id, role: "tutor", kind, content, ...extra };
}

function applyAiTurn(session, raw, local, ai) {
  const turnsUsed = session.turnsUsed + 1;
  const messageCount = session.messages.length;
  const learnerMessage = {
    id: `m-${messageCount + 1}`,
    role: "learner",
    kind: "learner",
    content: String(raw).trim() || "(empty response)",
  };

  // Correctness: the rubric features are authoritative for the objective
  // parts; the AI can confirm a correct trace the regexes partially missed.
  const localCorrect = local.type === "correct";
  const aiCorrect =
    ai.assessment === "correct" &&
    local.features.indexFive &&
    local.features.midsMentioned >= 2;
  const correct = localCorrect || aiCorrect;

  const assessment = {
    type: correct ? "correct" : ai.assessment,
    features: local.features,
    diagnosis: ai.misconception || local.diagnosis,
    gap: ai.gap || local.gap,
  };

  if (correct) {
    const summary = buildSummary(
      {
        turnsUsed,
        hintsUsed: session.hintsUsed,
        clarificationUsed: session.clarificationUsed,
      },
      assessment,
      true,
      false,
    );
    return {
      ...session,
      messages: [
        ...session.messages,
        learnerMessage,
        tutorMessage(`m-${messageCount + 2}`, "feedback", ai.message),
      ],
      turnsUsed,
      completed: true,
      summary,
      solutionVisible: false,
      lastAssessment: assessment,
    };
  }

  if (turnsUsed === 3) {
    const summary = buildSummary(
      {
        turnsUsed,
        hintsUsed: session.hintsUsed,
        clarificationUsed: session.clarificationUsed,
      },
      assessment,
      false,
      true,
    );
    return {
      ...session,
      messages: [
        ...session.messages,
        learnerMessage,
        tutorMessage(`m-${messageCount + 2}`, "feedback", ai.message),
        tutorMessage(
          `m-${messageCount + 3}`,
          "solution",
          "Each comparison discards half the range. The search stops when the midpoint is 31.",
          { showReference: true },
        ),
      ],
      turnsUsed,
      completed: true,
      summary,
      solutionVisible: true,
      lastAssessment: assessment,
    };
  }

  if (
    ai.action === "clarify" &&
    turnsUsed === 1 &&
    !session.clarificationUsed
  ) {
    return {
      ...session,
      messages: [
        ...session.messages,
        learnerMessage,
        tutorMessage(`m-${messageCount + 2}`, "clarify", ai.message),
      ],
      turnsUsed,
      clarificationUsed: true,
      clarificationTurn: 1,
      lastAssessment: assessment,
    };
  }

  const maxHints = session.clarificationUsed ? 1 : 2;
  if (session.hintsUsed < maxHints) {
    const hintNumber = session.hintsUsed + 1;
    return {
      ...session,
      messages: [
        ...session.messages,
        learnerMessage,
        tutorMessage(`m-${messageCount + 2}`, "hint", ai.message, {
          hintNumber,
        }),
      ],
      turnsUsed,
      hintsUsed: session.hintsUsed + 1,
      lastAssessment: assessment,
    };
  }

  return {
    ...session,
    messages: [
      ...session.messages,
      learnerMessage,
      tutorMessage(
        `m-${messageCount + 2}`,
        "redirect",
        "That’s the only hint for this run. Make one concrete attempt.",
      ),
    ],
    turnsUsed,
    lastAssessment: assessment,
  };
}

export async function handleTurn(session, rawMessage, provider) {
  if (session.completed || session.turnsUsed >= 3) {
    return { session, aiUsed: false, fallback: false };
  }

  const local = assessLearnerMessage(rawMessage);

  // Guardrails are deterministic and never reach the model.
  if (GUARDRAIL_TYPES.has(local.type)) {
    return { session: applyLearnerTurn(session, rawMessage), aiUsed: false, fallback: false };
  }

  if (provider) {
    try {
      const raw = await provider.generateTutorResponse({
        system: SYSTEM_PROMPT,
        user: buildUserPayload(session, rawMessage),
      });
      const validated = validateTutorResponse(raw, session);
      if (validated.ok) {
        return {
          session: applyAiTurn(session, rawMessage, local, validated.value),
          aiUsed: true,
          fallback: false,
        };
      }
    } catch {
      // Provider unavailable or failed — fall through to the labelled fallback.
    }
  }

  const next = applyLearnerTurn(session, rawMessage);
  return {
    session: markFallback(next, session.messages.length),
    aiUsed: false,
    fallback: true,
  };
}

export function handleSolutionRequest(session) {
  return {
    session: requestWorkedSolution(session),
    aiUsed: false,
    fallback: false,
  };
}
