import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSession } from "../engine.js";
import { validateTutorResponse } from "../validate.js";

const VALID_HINT = {
  assessment: "partial",
  misconception: null,
  gap: "boundary updates missing",
  action: "hint",
  hintLevel: 1,
  message: "Which boundary moves when the value is below 31?",
};

describe("model response validation", () => {
  it("accepts a valid hint response", () => {
    const result = validateTutorResponse(VALID_HINT, createSession());
    assert.equal(result.ok, true);
    assert.equal(result.value.message, VALID_HINT.message);
  });

  it("rejects non-objects", () => {
    assert.equal(validateTutorResponse(null, createSession()).ok, false);
    assert.equal(validateTutorResponse("nope", createSession()).ok, false);
    assert.equal(validateTutorResponse([], createSession()).ok, false);
  });

  it("rejects invalid enums", () => {
    const bad = { ...VALID_HINT, assessment: "brilliant" };
    assert.equal(validateTutorResponse(bad, createSession()).ok, false);
  });

  it("rejects confirm without a correct assessment", () => {
    const bad = { ...VALID_HINT, action: "confirm" };
    const result = validateTutorResponse(bad, createSession());
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("confirm")));
  });

  it("rejects correct without confirm", () => {
    const bad = { ...VALID_HINT, assessment: "correct", action: "hint" };
    assert.equal(validateTutorResponse(bad, createSession()).ok, false);
  });

  it("rejects empty and oversized messages", () => {
    assert.equal(
      validateTutorResponse({ ...VALID_HINT, message: "  " }, createSession()).ok,
      false,
    );
    assert.equal(
      validateTutorResponse(
        { ...VALID_HINT, message: "x".repeat(601) },
        createSession(),
      ).ok,
      false,
    );
  });

  it("enforces the hint cap", () => {
    const session = { ...createSession(), hintsUsed: 2 };
    const result = validateTutorResponse(VALID_HINT, session);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("no hints remaining")));
  });

  it("enforces the clarification cap", () => {
    const session = { ...createSession(), clarificationUsed: true };
    const clarify = {
      assessment: "help",
      gap: "no attempt yet",
      action: "clarify",
      hintLevel: null,
      message: "What have you tried so far?",
    };
    const result = validateTutorResponse(clarify, session);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("clarification already used")));
  });

  it("only allows clarification on turn 1", () => {
    const session = { ...createSession(), turnsUsed: 1 };
    const clarify = {
      assessment: "help",
      gap: "no attempt yet",
      action: "clarify",
      hintLevel: null,
      message: "What have you tried so far?",
    };
    const result = validateTutorResponse(clarify, session);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("turn 1")));
  });

  it("rejects messages that leak the worked trace", () => {
    const leak = {
      ...VALID_HINT,
      message:
        "The mids are mid = 4, then mid = 6, then mid = 5. Set low = 5, high = 5, found at index 5.",
    };
    const result = validateTutorResponse(leak, createSession());
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("leak")));
  });

  it("allows a single leak marker inside a legitimate hint", () => {
    const hint = {
      ...VALID_HINT,
      message: "Start with mid = 4 and compare its value with 31.",
    };
    assert.equal(validateTutorResponse(hint, createSession()).ok, true);
  });
});
