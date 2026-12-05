import {
  ArrowRight,
  BadgeCheck,
  Footprints,
  Lightbulb,
  MessageSquareText,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import type {
  UnderstandingLabel,
  UnderstandingSummary,
} from "../lib/tutor";
import { cn } from "../utils/cn";

interface SummaryCardProps {
  summary: UnderstandingSummary;
  onNewRun: () => void;
}

const LABEL_META: Record<
  UnderstandingLabel,
  {
    icon: typeof BadgeCheck;
    chip: string;
    accent: string;
    caption: string;
  }
> = {
  "Demonstrated Understanding": {
    icon: BadgeCheck,
    chip: "bg-lime text-ink",
    accent: "text-lime",
    caption: "No hints used",
  },
  Developing: {
    icon: TrendingUp,
    chip: "bg-[#f1d27b] text-[#3b3215]",
    accent: "text-[#f1d27b]",
    caption: "Correct with support",
  },
  "Getting Started": {
    icon: Footprints,
    chip: "bg-[#f2a382] text-[#372018]",
    accent: "text-[#f2a382]",
    caption: "Solution revealed",
  },
};

export function SummaryCard({ summary, onNewRun }: SummaryCardProps) {
  const meta = LABEL_META[summary.label];
  const Icon = meta.icon;

  return (
    <section className="animate-rise overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_18px_42px_-30px_rgba(23,37,30,0.4)]">
      <div className="relative overflow-hidden bg-ink px-4 pb-5 pt-4 text-white sm:px-5">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full border-[22px] border-white/[0.035]"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/40">
            Summary
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-white/30">
            Complete
          </span>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              meta.chip,
            )}
          >
            <Icon size={17} strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <p className={cn("text-[9.5px] font-bold uppercase tracking-[0.1em]", meta.accent)}>
              {meta.caption}
            </p>
            <h2 className="mt-0.5 font-display text-[25px] font-medium leading-[1.12] tracking-[-0.02em] text-white sm:text-[28px]">
              {summary.label}
            </h2>
          </div>
        </div>

        <p className="mt-3 max-w-[590px] text-[11.5px] leading-[1.65] text-white/65">
          {summary.evidence}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-white/10 pt-3 text-[9px] font-semibold text-white/40">
          <span className="inline-flex items-center gap-1.5">
            <MessageSquareText size={10.5} />
            {summary.turnsUsed}/3 attempts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lightbulb size={10.5} />
            {summary.hintsUsed}/2 hints
          </span>
          {summary.clarificationUsed && <span>1 clarification</span>}
        </div>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="rounded-[14px] border border-[#dce5c5] bg-[#f1f5e6] p-3.5">
          <div className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.13em] text-[#58732e]">
            <ArrowRight size={11.5} strokeWidth={2.5} />
            Next step
          </div>
          <p className="mt-1.5 text-[11.5px] font-medium leading-[1.65] text-[#3e512c]">
            {summary.nextStep}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-end">
          <button
            type="button"
            onClick={onNewRun}
            className="group inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-4 text-[11px] font-bold text-white transition-all hover:bg-moss active:scale-[0.985]"
          >
            <RotateCcw
              size={13}
              className="transition-transform group-hover:-rotate-45"
            />
            New run
            <ArrowRight
              size={13}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
