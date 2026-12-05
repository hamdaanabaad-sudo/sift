import { CircleHelp, Lightbulb, Sparkles } from "lucide-react";
import type { TutorMessage } from "../lib/tutor";
import { cn } from "../utils/cn";
import { ReferenceSolution } from "./ReferenceSolution";

interface ChatMessageProps {
  message: TutorMessage;
}

const TUTOR_AVATAR: Record<string, string> = {
  hint: "bg-lime text-ink",
  clarify: "bg-[#dfe9ea] text-[#385454]",
  redirect: "bg-[#ece8dd] text-muted",
  feedback: "bg-ink text-lime",
  intro: "bg-ink text-lime",
  solution: "bg-[#f2d9cf] text-[#8b402a]",
};

export function ChatMessage({ message }: ChatMessageProps) {
  if (message.role === "learner") {
    return (
      <div className="animate-rise flex flex-col items-end">
        <span className="mb-1 mr-1 text-[8.5px] font-bold uppercase tracking-[0.1em] text-muted/55">
          You
        </span>
        <div
          className={cn(
            "max-w-[88%] rounded-[17px] rounded-tr-[5px] px-3.5 py-2.5 text-[12.5px] leading-[1.6] shadow-sm sm:max-w-[80%] sm:text-[13px]",
            message.kind === "action"
              ? "border border-[#e2c7bb] bg-[#fbede6] italic text-[#7a4a37]"
              : "bg-ink text-white/90",
          )}
        >
          {message.content}
        </div>
      </div>
    );
  }

  const isHint = message.kind === "hint";
  const isClarify = message.kind === "clarify";
  const isRedirect = message.kind === "redirect";
  const isSolution = message.kind === "solution";

  const avatarClass =
    TUTOR_AVATAR[message.kind] ?? "bg-ink text-lime";

  return (
    <div className="animate-rise flex items-start gap-2 sm:gap-2.5">
      <div
        className={cn(
          "mt-0.5 flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-full shadow-sm",
          avatarClass,
        )}
        aria-hidden="true"
      >
        {isHint ? (
          <Lightbulb size={12.5} strokeWidth={2.5} />
        ) : isClarify ? (
          <CircleHelp size={12.5} strokeWidth={2.4} />
        ) : (
          <Sparkles size={12} strokeWidth={2.3} />
        )}
      </div>

      <div className="min-w-0 max-w-[92%] flex-1 sm:max-w-[88%]">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="text-[9px] font-bold text-ink">Sift</span>
          {isHint && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ebf1d7] px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.09em] text-[#5f782d]">
              Hint {message.hintNumber ?? 1} of 2
            </span>
          )}
          {isClarify && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e4eeef] px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.09em] text-[#486a6a]">
              Clarifying question
            </span>
          )}
          {message.fallback && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#faf0d4] px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.09em] text-[#806524]">
              Local fallback
            </span>
          )}
        </div>

        <div
          className={cn(
            "rounded-[16px] rounded-tl-[4px] border px-3.5 py-2.5 text-[12.5px] leading-[1.65] sm:text-[13px]",
            isHint &&
              "border-[#dbe3bc] bg-[#f8f9ec] text-[#3f4d31] shadow-[0_6px_18px_-16px_rgba(23,37,30,.4)]",
            isClarify && "border-[#d3e1e2] bg-[#f2f8f8] text-[#314c4b]",
            isRedirect && "border-line bg-[#f8f5ed] text-muted",
            isSolution && "border-[#ead7ce] bg-[#fdf7f3] text-[#54372d]",
            !isHint &&
              !isClarify &&
              !isRedirect &&
              !isSolution &&
              "border-line/70 bg-white text-ink shadow-[0_5px_20px_-18px_rgba(23,37,30,.4)]",
          )}
        >
          <p>{message.content}</p>
        </div>

        {message.showReference && (
          <div className="mt-2.5">
            <ReferenceSolution />
          </div>
        )}
      </div>
    </div>
  );
}
