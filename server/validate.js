// Validation of model output.
//
// The model proposes; the server disposes. Every AI response is checked
// against the structured contract, the flow caps, and a leak heuristic
// before it can reach the learner. Anything invalid is rejected and the
// caller falls back to the labelled local engine.

const ASSESSMENTS = new Set(["correct", "partial", "incorrect", "help"]);
const ACTIONS = new Set(["confirm", "hint", "clarify"]);
const MAX_MESSAGE_CHARS = 600;

// Markers that, together, indicate the model leaked the worked trace.
// A single marker can appear in a legitimate hint; three or more cannot.
const LEAK_MARKERS = [
  "index 5",
  "low = 5",
  "high = 5",
  "mid = 6",
  "mid = 5",
  "three middle",
  "3 middle",
  "found at index",
];

function containsLeak(message) {
  const text = message.toLowerCase();
  const hits = LEAK_MARKERS.filter((marker) => text.includes(marker)).length;
  return hits >= 3;
}

export function validateTutorResponse(raw, session) {
  const errors = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["response is not a JSON object"] };
  }

  const { assessment, action, message } = raw;
  const misconception = raw.misconception ?? null;
  const gap = typeof raw.gap === "string" ? raw.gap : "";
  const hintLevel = raw.hintLevel ?? null;

  if (!ASSESSMENTS.has(assessment)) errors.push(`invalid assessment: ${assessment}`);
  if (!ACTIONS.has(action)) errors.push(`invalid action: ${action}`);
  if (typeof message !== "string" || !message.trim()) {
    errors.push("message must be a non-empty string");
  } else if (message.length > MAX_MESSAGE_CHARS) {
    errors.push(`message exceeds ${MAX_MESSAGE_CHARS} chars`);
  }
  if (misconception !== null && typeof misconception !== "string") {
    errors.push("misconception must be a string or null");
  }
  if (hintLevel !== null && hintLevel !== 1 && hintLevel !== 2) {
    errors.push("hintLevel must be 1, 2, or null");
  }

  // Cross-field consistency.
  if (action === "confirm" && assessment !== "correct") {
    errors.push("confirm requires assessment=correct");
  }
  if (assessment === "correct" && action !== "confirm") {
    errors.push("correct assessment requires action=confirm");
  }
  if (action === "clarify" && assessment !== "help" && assessment !== "partial") {
    errors.push("clarify requires assessment=help or partial");
  }

  // Flow caps: the model can never exceed what the session allows.
  const maxHints = session.clarificationUsed ? 1 : 2;
  if (action === "hint" && session.hintsUsed >= maxHints) {
    errors.push("no hints remaining in this run");
  }
  if (action === "clarify" && session.clarificationUsed) {
    errors.push("clarification already used in this run");
  }
  if (action === "clarify" && session.turnsUsed + 1 !== 1) {
    errors.push("clarification is only allowed on turn 1");
  }

  // Leak check: the solution is never revealable at this point.
  if (typeof message === "string" && containsLeak(message)) {
    errors.push("message appears to leak the worked trace");
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      assessment,
      misconception,
      gap: gap || "Completing the full trace.",
      action,
      hintLevel,
      message: message.trim(),
    },
  };
}
