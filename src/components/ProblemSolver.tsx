import { ArrowUp, LoaderCircle, Sparkles } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { apiSolve, type SolverMessage } from "../lib/api";

interface SolverEntry extends SolverMessage {
  id: number;
}

function AnswerContent({ content }: { content: string }) {
  const parts: Array<{ text: string; code: boolean }> = [];
  const codeBlock = /```[^\n]*\n([\s\S]*?)```/g;
  let offset = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlock.exec(content)) !== null) {
    if (match.index > offset) {
      parts.push({ text: content.slice(offset, match.index), code: false });
    }
    parts.push({ text: match[1], code: true });
    offset = match.index + match[0].length;
  }
  if (offset < content.length || parts.length === 0) {
    parts.push({ text: content.slice(offset), code: false });
  }

  return (
    <div className="space-y-3">
      {parts.map((part, index) =>
        part.code ? (
          <pre
            key={index}
            className="overflow-x-auto rounded-[12px] bg-[#f5f3ed] p-3 text-[11px] leading-relaxed text-ink"
          >
            <code>{part.text}</code>
          </pre>
        ) : (
          <p key={index} className="whitespace-pre-wrap">
            {part.text}
          </p>
        ),
      )}
    </div>
  );
}

const STARTERS = [
  "How do I find the longest substring without repeating characters?",
  "Solve 2x² - 5x - 3 = 0 and show the steps.",
  "Explain recursion with a small code example.",
];

export function ProblemSolver() {
  const [entries, setEntries] = useState<SolverEntry[]>([]);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextEntryId = useRef(0);

  async function submit(rawQuestion = question) {
    const currentQuestion = rawQuestion.trim();
    if (!currentQuestion || thinking) return;

    setThinking(true);
    setError(null);
    setQuestion("");
    const userEntry: SolverEntry = {
      id: ++nextEntryId.current,
      role: "user",
      content: currentQuestion,
    };
    setEntries((current) => [...current, userEntry]);

    try {
      const history = entries.slice(-8).map(({ role, content }) => ({
        role,
        content,
      }));
      const result = await apiSolve(currentQuestion, history);
      nextEntryId.current += 1;
      setEntries((current) => [
        ...current,
        {
          id: nextEntryId.current,
          role: "assistant",
          content: result.answer,
        },
      ]);
    } catch (requestError) {
      setEntries((current) =>
        current.filter((entry) => entry.id !== userEntry.id),
      );
      setQuestion(currentQuestion);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The AI solver could not answer right now. Please try again.",
      );
    } finally {
      setThinking(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <section className="mx-auto flex min-h-[560px] w-full max-w-[900px] flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_18px_55px_-38px_rgba(23,37,30,0.48)] md:min-h-[650px]">
      <header className="flex items-center gap-3 border-b border-line/80 px-5 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-ink text-lime">
          <Sparkles size={17} />
        </span>
        <div>
          <h2 className="text-[14px] font-extrabold text-ink">Problem solver</h2>
          <p className="mt-0.5 text-[10px] text-muted">
            Coding, math, science, and more
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {entries.length === 0 && (
          <div className="mx-auto max-w-[620px] py-10 text-center">
            <h3 className="font-display text-[28px] font-medium text-ink">
              What would you like to solve?
            </h3>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Share a coding problem, math question, or anything you want explained.
              Include constraints or your preferred programming language when relevant.
            </p>
            <div className="mt-6 flex flex-col items-stretch gap-2">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={thinking}
                  onClick={() => void submit(starter)}
                  className="rounded-[14px] border border-line bg-white px-4 py-3 text-left text-[11px] font-medium text-muted transition-colors hover:border-[#c3ceaa] hover:bg-[#f7f9ee] hover:text-ink disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {entries.map((entry) => (
          <div
            key={entry.id}
            className={entry.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={
                entry.role === "user"
                  ? "max-w-[88%] whitespace-pre-wrap rounded-[17px] rounded-tr-[5px] bg-ink px-4 py-3 text-[12px] leading-relaxed text-white"
                  : "max-w-full whitespace-pre-wrap rounded-[17px] rounded-tl-[5px] border border-line bg-white px-4 py-3 text-[12px] leading-[1.7] text-ink sm:text-[13px]"
              }
            >
              {entry.role === "assistant" ? (
                <AnswerContent content={entry.content} />
              ) : (
                entry.content
              )}
            </div>
          </div>
        ))}

        {thinking && (
          <div className="flex items-center gap-2 text-[11px] font-semibold text-muted">
            <LoaderCircle size={14} className="animate-spin" />
            Working through it…
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-[14px] border border-[#ead7ce] bg-[#fdf7f3] px-4 py-3 text-[11px] leading-relaxed text-[#7a4a37]"
          >
            {error}
          </div>
        )}
      </div>

      <div className="border-t border-line/80 bg-[#f8f5ed] p-3 sm:p-4">
        <div className="rounded-[17px] border border-line bg-white focus-within:border-[#a9b887]">
          <label htmlFor="problem-question" className="sr-only">
            Ask a coding, math, or other question
          </label>
          <textarea
            id="problem-question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={6000}
            rows={3}
            disabled={thinking}
            placeholder="Describe your problem… (Shift + Enter for a new line)"
            className="block max-h-40 min-h-[78px] w-full resize-y bg-transparent px-4 pt-3 text-[12px] leading-relaxed text-ink placeholder:text-muted/55 focus:outline-none disabled:opacity-60"
          />
          <div className="flex items-center justify-between gap-3 px-3 pb-3">
            <span className="max-w-[70%] text-[9px] leading-relaxed text-muted/55">
              Questions go to the configured AI provider. Avoid private information;
              test generated code and verify important results.
            </span>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={thinking || !question.trim()}
              className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-[10.5px] font-bold text-white transition-colors hover:bg-moss disabled:cursor-not-allowed disabled:opacity-45"
            >
              Solve
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime text-ink">
                <ArrowUp size={12} strokeWidth={3} />
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
