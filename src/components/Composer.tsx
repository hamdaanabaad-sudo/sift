import { ArrowUp, Eye, MessageSquareText } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

interface ComposerProps {
  turnsUsed: number;
  disabled: boolean;
  onSend: (text: string) => void;
  onShowSolution: () => void;
}

export function Composer({
  turnsUsed,
  disabled,
  onSend,
  onShowSolution,
}: ComposerProps) {
  const [value, setValue] = useState("");
  const isFinalTurn = turnsUsed >= 2;

  function submit() {
    if (disabled) return;
    onSend(value);
    setValue("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="shrink-0 border-t border-line/80 bg-surface px-3 pb-3 pt-2.5 sm:px-4 sm:pb-3.5">
      <div className="rounded-[17px] border border-line bg-white shadow-[0_4px_18px_-12px_rgba(23,37,30,0.25)] transition-colors focus-within:border-[#a9b887]">
        <label htmlFor="learner-response" className="sr-only">
          Explain your Binary Search trace
        </label>
        <textarea
          id="learner-response"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          maxLength={1200}
          disabled={disabled}
          placeholder={
            isFinalTurn
              ? "Final attempt — give the full trace."
              : "Explain your next step…"
          }
          className="block max-h-32 min-h-[61px] w-full resize-none bg-transparent px-3.5 pt-3 text-[12.5px] leading-[1.6] text-ink placeholder:text-muted/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[13px]"
        />

        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
          <button
            type="button"
            onClick={onShowSolution}
            disabled={disabled}
            className="group inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[10px] font-semibold text-muted transition-colors hover:bg-[#f6f3e9] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            title="Reveals the answer and ends this run"
          >
            <Eye size={12.5} />
            Show solution
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden text-[9px] font-medium tabular-nums text-muted/55 md:block">
              {Math.min(turnsUsed + 1, 3)} of 3 attempts
            </span>
            <button
              type="button"
              onClick={submit}
              disabled={disabled}
              className="group inline-flex min-h-9 items-center gap-2 rounded-full bg-ink px-3.5 text-[10.5px] font-bold text-white shadow-sm transition-all hover:bg-moss active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send your attempt"
            >
              Send
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime text-ink transition-transform group-hover:-translate-y-0.5">
                <ArrowUp size={12} strokeWidth={3} />
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        <span className="inline-flex items-center gap-1.5 text-[8.5px] font-medium text-muted/55">
          <MessageSquareText size={10} className="shrink-0" />
          1 message = 1 attempt
        </span>
        <span className="text-[8.5px] font-medium text-muted/40">
          Enter to send
        </span>
      </div>
    </div>
  );
}
