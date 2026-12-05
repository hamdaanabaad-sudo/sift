import {
  ArrowUpRight,
  CircleHelp,
  Lightbulb,
  MessageSquareText,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useRef } from "react";
import {
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  type SessionState,
} from "../lib/tutor";
import { cn } from "../utils/cn";
import { ChatMessage } from "./ChatMessage";
import { Composer } from "./Composer";
import { SummaryCard } from "./SummaryCard";

interface TutorPanelProps {
  session: SessionState;
  thinking: boolean;
  pendingText: string | null;
  onSend: (text: string) => void;
  onShowSolution: () => void;
  onNewRun: () => void;
  onShowProblem: () => void;
}

function LimitCounter({
  icon: Icon,
  label,
  used,
  max,
  active,
}: {
  icon: typeof MessageSquareText;
  label: string;
  used: number;
  max: number;
  active: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-semibold tabular-nums transition-colors",
        active
          ? "border-[#cfdcb3] bg-[#f2f6e8] text-[#4e652c]"
          : "border-line/80 bg-white/50 text-muted/60",
      )}
      aria-label={`${label}: ${used} of ${max}`}
    >
      <Icon size={10.5} strokeWidth={2.2} />
      <span className="hidden xl:inline">{label}</span>
      <span className="font-extrabold text-current">
        {used}
        <span className="font-medium opacity-50">/{max}</span>
      </span>
    </span>
  );
}

function TypingIndicator() {
  return (
    <div className="animate-fade flex items-start gap-2.5" aria-label="Tutor is thinking">
      <div className="mt-0.5 flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-full bg-ink text-lime shadow-sm">
        <Sparkles size={12} />
      </div>
      <div className="rounded-[16px] rounded-tl-[4px] border border-line/70 bg-white px-3.5 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[#8fa55c]" />
          <span
            className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[#8fa55c]"
            style={{ animationDelay: "160ms" }}
          />
          <span
            className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[#8fa55c]"
            style={{ animationDelay: "320ms" }}
          />
          <span className="ml-1.5 text-[9px] font-semibold text-muted/50">
            Considering your reasoning…
          </span>
        </div>
      </div>
    </div>
  );
}

export function TutorPanel({
  session,
  thinking,
  pendingText,
  onSend,
  onShowSolution,
  onNewRun,
  onShowProblem,
}: TutorPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageCount = session.messages.length;

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const frame = requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [messageCount, thinking, pendingText, session.completed]);

  return (
    <section
      className="flex min-h-[560px] flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_18px_55px_-38px_rgba(23,37,30,0.48)] md:h-[calc(100dvh-232px)] md:max-h-[820px] md:min-h-[560px]"
      aria-label="Socratic tutor"
    >
      <header className="shrink-0 border-b border-line/80 bg-surface px-3.5 pb-3 pt-3.5 sm:px-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-ink text-lime shadow-sm">
              <Sparkles size={16} strokeWidth={2.2} />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-[#8dbf48]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">
                  Socratic tutor
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f4e6] px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.08em] text-[#637a39]">
                  <Sparkles size={7.5} />
                  Guided
                </span>
              </div>
              <p className="mt-0.5 truncate text-[9px] font-medium text-muted/65">
                Concept Card 03 · Binary Search
              </p>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
            <LimitCounter
              icon={MessageSquareText}
              label="Turns"
              used={session.turnsUsed}
              max={3}
              active={session.turnsUsed > 0 && !session.completed}
            />
            <LimitCounter
              icon={Lightbulb}
              label="Hints"
              used={session.hintsUsed}
              max={2}
              active={session.hintsUsed > 0}
            />
            <LimitCounter
              icon={CircleHelp}
              label="Clarify"
              used={session.clarificationUsed ? 1 : 0}
              max={1}
              active={session.clarificationUsed}
            />
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 sm:hidden">
          <div className="flex items-center gap-1.5">
            <LimitCounter
              icon={MessageSquareText}
              label="Turns"
              used={session.turnsUsed}
              max={3}
              active={session.turnsUsed > 0 && !session.completed}
            />
            <LimitCounter
              icon={Lightbulb}
              label="Hints"
              used={session.hintsUsed}
              max={2}
              active={session.hintsUsed > 0}
            />
            <LimitCounter
              icon={CircleHelp}
              label="Clarify"
              used={session.clarificationUsed ? 1 : 0}
              max={1}
              active={session.clarificationUsed}
            />
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-[8px] font-semibold text-muted/45">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-[#8dbf48]" />
            {thinking ? "Thinking" : session.completed ? "Complete" : "Ready"}
          </span>
        </div>

        <div className="mt-2.5 flex h-[3px] gap-1" aria-hidden="true">
          {[1, 2, 3].map((segment) => (
            <span
              key={segment}
              className={cn(
                "h-full flex-1 rounded-full transition-colors duration-500",
                session.turnsUsed >= segment
                  ? segment === 3
                    ? "bg-[#d9a17d]"
                    : "bg-[#b8d15f]"
                  : "bg-[#e9e5d9]",
              )}
            />
          ))}
        </div>
      </header>

      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line/70 bg-[#f8f5ed] px-3 py-2 no-scrollbar md:hidden">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2 py-1 text-[8.5px] font-bold text-lime">
          <Target size={9} />
          31
        </span>
        <div className="flex shrink-0 gap-1" aria-hidden="true">
          {PRACTICE_ARRAY.map((value, index) => (
            <span
              key={index}
              className="flex h-5 min-w-5 items-center justify-center rounded border border-line bg-white px-1 text-[8.5px] font-bold tabular-nums text-ink/75"
            >
              {value}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={onShowProblem}
          className="ml-auto shrink-0 rounded-full border border-line bg-white px-2 py-1 text-[8px] font-bold text-muted transition-colors hover:text-ink"
        >
          Problem ↓
        </button>
      </div>

      <div
        ref={scrollRef}
        className="chat-paper scrollbar-thin flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
        aria-live="polite"
        aria-relevant="additions"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-white/70 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.09em] text-muted/55">
            <span className="h-1.5 w-1.5 rounded-full bg-[#b8d15f]" />
            {session.completed ? "Complete" : "In progress"}
          </span>
          <span className="text-[8px] font-medium text-muted/40">
            Target {PRACTICE_TARGET}
          </span>
        </div>

        <div className="space-y-3.5">
          {session.messages.map((chatMessage) => (
            <ChatMessage key={chatMessage.id} message={chatMessage} />
          ))}

          {pendingText !== null && (
            <ChatMessage
              message={{
                id: "pending-learner",
                role: "learner",
                kind: "learner",
                content: pendingText,
              }}
            />
          )}

          {thinking && <TypingIndicator />}

          {session.turnsUsed === 0 && !thinking && !session.completed && (
            <div className="animate-fade pl-8 sm:pl-9">
              <p className="mb-2 text-[8.5px] font-bold uppercase tracking-[0.11em] text-muted/50">
                Try a starting point
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "I’m not sure where to start.",
                  "I’d start with low = 0 and high = 8.",
                ].map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => onSend(starter)}
                    className="group inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-line bg-white/80 px-2.5 text-left text-[10px] font-semibold text-muted transition-all hover:border-[#c3ceaa] hover:bg-[#f7f9ee] hover:text-ink active:scale-[0.985]"
                  >
                    {starter}
                    <ArrowUpRight
                      size={10}
                      className="shrink-0 text-muted/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#6c853c]"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {session.summary && (
            <div className="pt-1.5">
              <SummaryCard summary={session.summary} onNewRun={onNewRun} />
            </div>
          )}
        </div>
        <div className="h-1" />
      </div>

      {session.completed ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line/80 bg-[#f8f5ed] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-lime">
              <Sparkles size={10} />
            </span>
            <p className="text-[9.5px] font-semibold text-muted">
              Tutor paused.
            </p>
          </div>
          <span className="rounded-full border border-line bg-white px-2 py-1 text-[8px] font-bold uppercase tracking-[0.08em] text-muted/55">
            No more turns
          </span>
        </div>
      ) : (
        <Composer
          turnsUsed={session.turnsUsed}
          disabled={thinking}
          onSend={onSend}
          onShowSolution={onShowSolution}
        />
      )}
    </section>
  );
}
