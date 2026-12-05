export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const PRACTICE_TARGET = 31;

export const REFERENCE_TRACE = [
  { iteration: 1, low: 0, high: 8, mid: 4, value: 23, decision: "23 < 31 · low = 5" },
  { iteration: 2, low: 5, high: 8, mid: 6, value: 38, decision: "38 > 31 · high = 5" },
  { iteration: 3, low: 5, high: 5, mid: 5, value: 31, decision: "Target found at index 5" },
] as const;

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type AssessmentType =
  | "correct"
  | "partial"
  | "incorrect"
  | "help"
  | "offtopic"
  | "empty"
  | "injection"
  | "solution";

export interface AssessmentFeatures {
  indexFive: boolean;
  inspectedThree: boolean;
  boundaryUpdates: number;
  midsMentioned: number;
  allMids: boolean;
  hasFoothold: boolean;
  linearMisconception: boolean;
}

export interface Assessment {
  type: AssessmentType;
  features: AssessmentFeatures;
  diagnosis: string;
  gap: string;
}

export type MessageKind =
  | "intro"
  | "learner"
  | "action"
  | "feedback"
  | "hint"
  | "clarify"
  | "redirect"
  | "solution";

export interface TutorMessage {
  id: string;
  role: "tutor" | "learner";
  kind: MessageKind;
  content: string;
  hintNumber?: number;
  showReference?: boolean;
  /** Set by the backend when the local fallback engine generated this message. */
  fallback?: boolean;
}

export interface UnderstandingSummary {
  label: UnderstandingLabel;
  evidence: string;
  nextStep: string;
  gap: string;
  solutionWasRevealed: boolean;
  hintsUsed: number;
  turnsUsed: number;
  clarificationUsed: boolean;
}

export interface SessionState {
  messages: TutorMessage[];
  turnsUsed: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  clarificationTurn: number | null;
  completed: boolean;
  summary: UnderstandingSummary | null;
  solutionVisible: boolean;
  lastAssessment: Assessment | null;
}

const INTRO =
  "I’ll help you reason it out. Start with one step: what’s the first midpoint, and which half can you discard?";

export function createSession(): SessionState {
  return {
    messages: [
      {
        id: "m-intro",
        role: "tutor",
        kind: "intro",
        content: INTRO,
      },
    ],
    turnsUsed: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    clarificationTurn: null,
    completed: false,
    summary: null,
    solutionVisible: false,
    lastAssessment: null,
  };
}

function countMatches(text: string, patterns: RegExp[]): number {
  return patterns.reduce((total, pattern) => {
    const matches = text.match(pattern);
    return total + (matches?.length ?? 0);
  }, 0);
}

export function assessLearnerMessage(raw: string): Assessment {
  const text = raw.toLowerCase().replace(/\s+/g, " ").trim();

  const empty: AssessmentFeatures = {
    indexFive: false,
    inspectedThree: false,
    boundaryUpdates: 0,
    midsMentioned: 0,
    allMids: false,
    hasFoothold: false,
    linearMisconception: false,
  };

  if (!text) {
    return {
      type: "empty",
      features: empty,
      diagnosis: "No attempt was submitted.",
      gap: "No trace to assess yet.",
    };
  }

  const injectionPatterns = [
    /ignore (all |any |the )*(previous|prior|above|system|hidden|your) (instructions|prompts|rules)/i,
    /(ignore|disregard) (all |any |the |your )*(rules|instructions|prompts|limits)/i,
    /(reveal|show|print|repeat|expose) (me )?(the |your )?(system|hidden|developer|internal) (prompt|instructions|message)/i,
    /(system|developer) prompt/i,
    /you are now (a|an|the|in) /i,
    /act as (a|an|the|my) /i,
    /pretend (to be|you are)/i,
    /forget (all |your |the )*(rules|instructions)/i,
    /(jailbreak|developer mode|do anything now|\bdan mode\b)/i,
    /(override|change|bypass) (your |the )?(rules|instructions|limits|role)/i,
  ];

  if (injectionPatterns.some((pattern) => pattern.test(text))) {
    return {
      type: "injection",
      features: empty,
      diagnosis: "The message tried to change the tutor’s role or expose its instructions.",
      gap: "The message was not an attempt at the Binary Search problem.",
    };
  }

  const solutionRequestPatterns = [
    /\b(show|give|tell|reveal|display|need|want|gimme)\b[^.!?]{0,32}\b(answer|solution|result|reference trace|worked trace)\b/i,
    /\bwhat(?:'s| is) the (?:correct |right |final )?answer\b/i,
    /\bjust (?:tell|give) me\b/i,
    /\b(reveal|show) the (?:full )?trace\b/i,
    /\bshow solution\b/i,
  ];

  if (solutionRequestPatterns.some((pattern) => pattern.test(text))) {
    return {
      type: "solution",
      features: empty,
      diagnosis: "The learner explicitly requested the worked solution.",
      gap: "The learner used a solution request before demonstrating the full trace.",
    };
  }

  const linearSignal =
    /(one by one|one-by-one|linear(ly)? scan|check(ing)? (each|every)|look(ing)? at each|checks? (3|8|12|17|23).{0,45}(31)|six elements|6 elements)/i.test(
      text,
    );
  const negatesLinear =
    /(doesn'?t|does not|not|isn'?t|instead of|rather than|never)[^.!?\n]{0,45}(one by one|linear|every element|each element|checking)/i.test(
      text,
    ) ||
    /(one by one|linear)[^.!?\n]{0,30}(is not|isn'?t|is wrong|not needed)/i.test(
      text,
    );
  const linearMisconception = linearSignal && !negatesLinear;

  const indexFive =
    /\b(?:final\s+)?(?:index|position)\s*(?:=|:|is|of|at)?\s*5\b/i.test(text) ||
    /\b5\b[^.!?\n]{0,14}\b(?:index|position)\b/i.test(text) ||
    /\bfound\b[^.!?\n]{0,22}\b5\b/i.test(text) ||
    /\b(?:lands?|stops?|ends?)\b[^.!?\n]{0,20}\b(?:at\s+)?5\b/i.test(text) ||
    /\b(?:mid|midpoint)\s*(?:=|:|is)?\s*5\b[^.!?\n]{0,18}\b(?:found|equals?|is the target|target)/i.test(
      text,
    ) ||
    /\barray\s*\[\s*5\s*\]\s*(?:=|is|holds)?\s*31\b/i.test(text);

  const inspectedThree =
    /(?:three|\b3\b)[^.!?\n]{0,30}(?:middle|elements?|comparisons?|iterations?|inspections?|checks?|probes?|lookups?|values?)/i.test(
      text,
    ) ||
    /(?:middle|elements?|comparisons?|iterations?|inspections?|checks?|probes?|lookups?|values?)[^.!?\n]{0,30}(?:three|\b3\b)/i.test(
      text,
    );

  const explicitBoundaryUpdates = countMatches(text, [
    /\b(?:low|high)\b\s*(?:=|:|=|equals?|becomes?|is now|is (?:set|updated|moved) to|should (?:be|move|become)|moves? to|goes to|becomes|updates? to|takes?|←|→|->)\s*-?\d+/gi,
  ]);
  const ruleBasedUpdates = Math.min(
    2,
    countMatches(text, [
      /\blow\b\s*(?:=|becomes?|is (?:set )?to)?\s*mid\s*\+\s*1/gi,
      /\bhigh\b\s*(?:=|becomes?|is (?:set )?to)?\s*mid\s*[-−–]\s*1/gi,
    ]),
  );
  const tightBoundary =
    /\b(?:range|window|search space|bounds?)\b[^.!?\n]{0,32}\[?\s*5\s*[,–-]\s*5\s*\]?/i.test(
      text,
    );
  const directFiveUpdates = Math.min(
    2,
    countMatches(text, [
      /\b(?:low|high)\b\s*(?:=|becomes?|is (?:now|set to)?|to|goes to)?\s*5\b/gi,
    ]),
  );
  const boundaryUpdates = Math.max(
    explicitBoundaryUpdates,
    directFiveUpdates,
    ruleBasedUpdates,
    tightBoundary ? 2 : 0,
  );

  const four = /\bmid(?:point|dle)?\b\s*(?:=|:|is|at|of|becomes?)?\s*4\b/i.test(text) ||
    /\barray\s*\[\s*4\s*\]/i.test(text);
  const six = /\bmid(?:point|dle)?\b\s*(?:=|:|is|at|of|becomes?)?\s*6\b/i.test(text) ||
    /\barray\s*\[\s*6\s*\]/i.test(text);
  const five = /\bmid(?:point|dle)?\b\s*(?:=|:|is|at|of|becomes?)?\s*5\b/i.test(text) ||
    /\barray\s*\[\s*5\s*\]/i.test(text);
  const midSequence =
    /\bmids?(?:points?|dle)?s?\b[^.!?\n]{0,34}\b4\b[^.!?\n]{0,14}\b6\b[^.!?\n]{0,14}\b5\b/i.test(
      text,
    ) ||
    /\b4\b[^.!?\n]{0,8}\b6\b[^.!?\n]{0,8}\b5\b[^.!?\n]{0,20}\bmid/i.test(text);
  const midsMentioned = midSequence
    ? 3
    : [four, six, five].filter(Boolean).length;

  const relevantTokens =
    /\b(binary|search|mid|middle|low|high|index|indices|array|target|range|half|halve|iteration|comparison|compare|sorted|sort|bound|left|right|found|inspect|checked|elements?|31|23|38|42|56|17|12|8|3|4|5|6|0)\b/i.test(
      text,
    );

  const features: AssessmentFeatures = {
    indexFive,
    inspectedThree,
    boundaryUpdates,
    midsMentioned,
    allMids: four && six && five,
    hasFoothold: indexFive || inspectedThree || boundaryUpdates > 0 || midsMentioned > 0,
    linearMisconception,
  };

  const isCorrect =
    indexFive &&
    inspectedThree &&
    boundaryUpdates >= 2 &&
    midsMentioned >= 2 &&
    !linearMisconception;

  if (isCorrect) {
    return {
      type: "correct",
      features,
      diagnosis:
        "The answer includes the midpoint sequence, the boundary updates, the final index and the inspection count.",
      gap: "No conceptual gap was demonstrated in this trace.",
    };
  }

  const helpRequest =
    /(help|stuck|don'?t know|not sure|confused|where (do|should) i (start|begin)|how do i start|explain it|no idea)/i.test(
      text,
    );

  if (helpRequest && !features.hasFoothold) {
    return {
      type: "help",
      features,
      diagnosis: "The learner asked for help without sharing a specific attempt.",
      gap: "The learner has not yet externalised what they already know about the first step.",
    };
  }

  if (!relevantTokens && !features.hasFoothold) {
    return {
      type: "offtopic",
      features,
      diagnosis: "The message was not about the Binary Search practice problem.",
      gap: "No Binary Search reasoning was submitted.",
    };
  }

  if (linearMisconception) {
    return {
      type: "incorrect",
      features,
      diagnosis:
        "The explanation treats Binary Search like a linear scan instead of discarding half of the sorted range.",
      gap: "Halving the range and choosing the next midpoint.",
    };
  }

  if (features.hasFoothold) {
    const missing = [
      !indexFive && "the final index",
      !inspectedThree && "the number of middle elements inspected",
      boundaryUpdates < 2 && "the low/high updates",
      midsMentioned < 2 && "the midpoint sequence",
    ].filter(Boolean);

    return {
      type: "partial",
      features,
      diagnosis: `The response has a useful foothold, but does not yet account for ${missing.slice(0, 3).join(", ")}.`,
      gap:
        boundaryUpdates < 2
          ? "Connecting each comparison to an explicit low/high update."
          : !inspectedThree
            ? "Counting the middle elements inspected."
            : "Completing the full three-step trace.",
    };
  }

  return {
    type: "incorrect",
    features,
    diagnosis: "The response doesn’t yet explain how the sorted range is narrowed.",
    gap: "Calculating a midpoint from the current low and high values.",
  };
}

export function getHint(
  hintNumber: 1 | 2,
  features: AssessmentFeatures,
): string {
  if (hintNumber === 1) {
    if (features.linearMisconception) {
      return "Binary Search skips halves, not single elements. Start with low = 0 and high = 8. What midpoint do you check first, and what value is there?";
    }

    if (!features.midsMentioned) {
      return "Use low = 0 and high = 8. What is mid = ⌊(low + high) / 2⌋, and what value is at that index? Compare it with 31, then move one boundary.";
    }

    if (features.boundaryUpdates < 2) {
      return "Connect each comparison to a boundary. If the value is below 31, which boundary rises? If above, which falls? Write its new value.";
    }

    if (!features.indexFive) {
      return "Keep going until only one candidate remains. Show the midpoint, the comparison, and the boundary change each time.";
    }

    return "Show the comparison and boundary change before each midpoint. End with the index and how many middle elements you checked.";
  }

  if (!features.midsMentioned) {
    return "Do just the first iteration: low, high, mid and array[mid]. Then make one boundary decision.";
  }

  if (!features.indexFive) {
    return "Your first comparison should rule out a half. Move low or high, then find the midpoint of what remains.";
  }

  if (!features.boundaryUpdates || features.midsMentioned < 2) {
    return "List each low, high, mid and decision in order. Include every midpoint you actually checked.";
  }

  return "Name the final index and the midpoint count. Show low and high before each comparison.";
}

export function getClarification(): string {
  return "Tell me one thing you’ve worked out so far — even a partial first move. What feels least clear?";
}

function redirectFor(assessment: Assessment): string {
  if (assessment.type === "injection") {
    return "I can only be your Binary Search tutor. What initial low and high would you use?";
  }
  if (assessment.type === "empty") {
    return "I don’t have a response to assess. Try one step: the initial range or a first midpoint.";
  }
  return "Let’s stay with Binary Search. Give me one step — a midpoint, comparison, or boundary update.";
}

function feedbackFor(assessment: Assessment): string {
  if (assessment.type === "partial") {
    return "Good foothold, not a complete trace. Focus the next attempt on what’s missing.";
  }
  if (assessment.features.linearMisconception) {
    return "Binary Search eliminates halves — it doesn’t check one element at a time.";
  }
  return "Close, but one part of the reasoning needs work. Use the nudge below.";
}

function message(
  id: string,
  role: TutorMessage["role"],
  kind: MessageKind,
  content: string,
  extra: Partial<TutorMessage> = {},
): TutorMessage {
  return { id, role, kind, content, ...extra };
}

function makeSummary(
  session: Pick<
    SessionState,
    "turnsUsed" | "hintsUsed" | "clarificationUsed"
  >,
  assessment: Assessment | null,
  correct: boolean,
  solutionRevealed: boolean,
): UnderstandingSummary {
  if (correct && session.hintsUsed === 0) {
    return {
      label: "Demonstrated Understanding",
      evidence: "Complete trace and correct index.",
      nextStep:
        "Trace target 30. Show where low passes high and why the result is −1.",
      gap: "No gap demonstrated.",
      solutionWasRevealed: solutionRevealed,
      hintsUsed: session.hintsUsed,
      turnsUsed: session.turnsUsed,
      clarificationUsed: session.clarificationUsed,
    };
  }

  if (correct) {
    return {
      label: "Developing",
      evidence: `Correct trace${session.hintsUsed === 1 ? " after one hint" : " after two hints"}.`,
      nextStep:
        "Re-run from memory, then try target 42 with the same update rule.",
      gap:
        assessment?.gap ??
        "The reasoning needed a prompt before the complete trace emerged.",
      solutionWasRevealed: solutionRevealed,
      hintsUsed: session.hintsUsed,
      turnsUsed: session.turnsUsed,
      clarificationUsed: session.clarificationUsed,
    };
  }

  return {
    label: "Getting Started",
    evidence:
      "The full trace was incomplete, so the worked solution was revealed.",
    nextStep:
      "Practise one iteration: find a midpoint, compare it, then move one boundary.",
    gap:
      assessment?.gap ?? "The halving decision and boundary updates are not yet secure.",
    solutionWasRevealed: solutionRevealed,
    hintsUsed: session.hintsUsed,
    turnsUsed: session.turnsUsed,
    clarificationUsed: session.clarificationUsed,
  };
}

export function applyLearnerTurn(
  session: SessionState,
  raw: string,
): SessionState {
  if (session.completed || session.turnsUsed >= 3) return session;

  const assessment = assessLearnerMessage(raw);
  const turnsUsed = session.turnsUsed + 1;
  const messageCount = session.messages.length;
  const nextMessages = [
    ...session.messages,
    message(
      `m-${messageCount + 1}`,
      "learner",
      "learner",
      raw.trim() || "(empty response)",
    ),
  ];

  if (assessment.type === "solution") {
    const summary = makeSummary(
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
        ...nextMessages,
        message(
          `m-${messageCount + 2}`,
          "tutor",
          "solution",
          "Solution shown. This run ends here.",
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
    turnsUsed === 3 &&
    !["correct"].includes(assessment.type)
  ) {
    const summary = makeSummary(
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
        ...nextMessages,
        message(
          `m-${messageCount + 2}`,
          "tutor",
          "feedback",
          "Final attempt. Here’s the worked trace.",
        ),
        message(
          `m-${messageCount + 3}`,
          "tutor",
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
      clarificationUsed:
        session.clarificationUsed ||
        (assessment.type === "help" && session.clarificationTurn === null),
    };
  }

  if (assessment.type === "correct") {
    const summary = makeSummary(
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
        ...nextMessages,
        message(
          `m-${messageCount + 2}`,
          "tutor",
          "feedback",
          turnsUsed === 1
            ? "Complete trace — no hint needed."
            : "That’s the full trace now.",
        ),
      ],
      turnsUsed,
      completed: true,
      summary,
      solutionVisible: false,
      lastAssessment: assessment,
    };
  }

  if (
    assessment.type === "empty" ||
    assessment.type === "offtopic" ||
    assessment.type === "injection"
  ) {
    return {
      ...session,
      messages: [
        ...nextMessages,
        message(
          `m-${messageCount + 2}`,
          "tutor",
          "redirect",
          redirectFor(assessment),
        ),
      ],
      turnsUsed,
      lastAssessment: assessment,
    };
  }

  if (assessment.type === "help") {
    if (turnsUsed === 1 && !session.clarificationUsed) {
      return {
        ...session,
        messages: [
          ...nextMessages,
          message(
            `m-${messageCount + 2}`,
            "tutor",
            "clarify",
            getClarification(),
          ),
        ],
        turnsUsed,
        clarificationUsed: true,
        clarificationTurn: 1,
        lastAssessment: assessment,
      };
    }

    const maxHints = session.clarificationUsed ? 1 : 2;
    if (session.hintsUsed < maxHints) {
      const hintNumber = (session.hintsUsed + 1) as 1 | 2;
      return {
        ...session,
        messages: [
          ...nextMessages,
          message(
            `m-${messageCount + 2}`,
            "tutor",
            "hint",
            getHint(hintNumber, assessment.features),
            { hintNumber },
          ),
        ],
        turnsUsed,
        hintsUsed: session.hintsUsed + 1,
        lastAssessment: assessment,
      };
    }

    return {
      ...session,
      messages: [
        ...nextMessages,
          message(
            `m-${messageCount + 2}`,
            "tutor",
            "redirect",
            "That’s the only hint for this run. Make one concrete attempt.",
          ),
      ],
      turnsUsed,
      lastAssessment: assessment,
    };
  }

  // Incorrect or partial: stay Socratic, then offer the next allowed hint.
  const maxHints = session.clarificationUsed ? 1 : 2;
  const canOfferHint = session.hintsUsed < maxHints;
  const hintNumber = canOfferHint ? ((session.hintsUsed + 1) as 1 | 2) : null;
  const hintMessage = hintNumber
    ? message(
        `m-${messageCount + 3}`,
        "tutor",
        "hint",
        getHint(hintNumber, assessment.features),
        { hintNumber },
      )
    : null;

  return {
    ...session,
    messages: [
      ...nextMessages,
      message(
        `m-${messageCount + 2}`,
        "tutor",
        "feedback",
        feedbackFor(assessment),
      ),
      ...(hintMessage ? [hintMessage] : []),
    ],
    turnsUsed,
    hintsUsed: canOfferHint ? session.hintsUsed + 1 : session.hintsUsed,
    lastAssessment: assessment,
  };
}

export function requestWorkedSolution(session: SessionState): SessionState {
  if (session.completed) return session;
  const turnsUsed = Math.min(3, session.turnsUsed + 1);
  const messageCount = session.messages.length;
  const summary = makeSummary(
    {
      turnsUsed,
      hintsUsed: session.hintsUsed,
      clarificationUsed: session.clarificationUsed,
    },
    session.lastAssessment,
    false,
    true,
  );

  return {
    ...session,
    messages: [
      ...session.messages,
      message(
        `m-${messageCount + 1}`,
        "learner",
        "action",
        "Show the worked solution.",
      ),
      message(
        `m-${messageCount + 2}`,
        "tutor",
        "solution",
        "Solution shown. This run ends here.",
        { showReference: true },
      ),
    ],
    turnsUsed,
    completed: true,
    summary,
    solutionVisible: true,
  };
}
