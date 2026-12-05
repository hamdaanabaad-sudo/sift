import {
  BookOpen,
  Check,
  ChevronDown,
  Lightbulb,
  ListChecks,
  Target,
} from "lucide-react";
import { PRACTICE_ARRAY, PRACTICE_TARGET } from "../lib/tutor";
import { cn } from "../utils/cn";

interface PracticePanelProps {
  conceptOpen: boolean;
  onConceptToggle: () => void;
}

const TASKS = [
  "Initial low and high",
  "Each mid and array[mid]",
  "Each boundary update",
  "Final index",
  "Midpoint count",
];

function TaskList({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={cn("space-y-2.5", compact && "space-y-2")}>
      {TASKS.map((task, index) => (
        <li key={task} className="flex items-start gap-2.5">
          <span
            className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-[9px] font-bold tabular-nums text-lime"
            aria-hidden="true"
          >
            {index + 1}
          </span>
          <span className="text-[12.5px] font-medium leading-[1.5] text-white/75">
            {task}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function PracticePanel({
  conceptOpen,
  onConceptToggle,
}: PracticePanelProps) {
  return (
    <aside
      id="practice-card"
      className="relative scroll-mt-32 overflow-hidden rounded-[26px] bg-[#17261f] text-white shadow-[0_20px_50px_-28px_rgba(15,29,22,0.55)] lg:sticky lg:top-[88px]"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#5f7d31]/20 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
        aria-hidden="true"
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">
            <span className="flex h-4 items-center rounded-sm border border-white/15 px-1.5 text-[8px] text-lime">
              03
            </span>
            Practice problem
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.055] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.09em] text-white/60">
            <Check size={10} strokeWidth={2.5} className="text-lime" />
            Sorted asc.
          </span>
        </div>

        <div className="mt-4">
          <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-white sm:text-[39px]">
            Find <span className="italic text-lime">31</span>.
          </h2>
        </div>

        <div className="mt-5 rounded-[19px] border border-white/[0.11] bg-white/[0.055] p-3.5 sm:p-4">
          <div className="flex items-center justify-end gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 text-[10px] font-extrabold text-ink">
              <Target size={11} strokeWidth={2.6} />
              {PRACTICE_TARGET}
            </span>
          </div>

          <div
            className="mt-3.5 flex gap-[3px]"
            role="img"
            aria-label={`Sorted array containing ${PRACTICE_ARRAY.join(", ")}. Target is ${PRACTICE_TARGET}.`}
          >
            {PRACTICE_ARRAY.map((value, index) => (
              <div key={index} className="min-w-0 flex-1">
                <div className="flex h-[41px] items-center justify-center rounded-[7px] border border-white/[0.13] bg-white/[0.07] text-[12px] font-bold tabular-nums text-white/90 sm:h-[44px] sm:text-[13px]">
                  {value}
                </div>
                <div className="mt-1.5 text-center text-[8px] font-semibold tabular-nums text-white/30 sm:text-[9px]">
                  {index}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-1.5 flex items-center justify-between border-t border-dashed border-white/10 pt-2">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-white/45">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
              low = 0
            </span>
            <span className="text-[9px] font-medium tabular-nums text-white/25">
              9 elements · zero-indexed
            </span>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-white/45">
              high = 8
              <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
            </span>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.08] bg-black/10 px-3 py-2 text-center">
          <code className="text-[11px] font-semibold tracking-tight text-white/80">
            mid = <span className="text-lime">⌊</span>(low + high) / 2
            <span className="text-lime">⌋</span>
          </code>
        </div>

        <div className="mt-5">
          <h2 className="mb-3 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/60">
            <ListChecks size={13} className="text-lime" />
            Your trace needs
          </h2>

          <div className="hidden sm:block">
            <TaskList />
          </div>

          <div className="grid grid-cols-1 gap-1.5 sm:hidden">
            {TASKS.map((task, index) => (
              <div key={task} className="flex items-center gap-2 text-[10.5px] text-white/65">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[8px] font-bold text-lime">
                  {index + 1}
                </span>
                {task}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-white/[0.09] pt-4">
          <button
            type="button"
            onClick={onConceptToggle}
            aria-expanded={conceptOpen}
            aria-controls="concept-notes"
            className="flex w-full items-center justify-between rounded-xl text-left"
          >
            <span className="flex items-center gap-2 text-[11px] font-bold text-white/75">
              <BookOpen size={13} className="text-white/40" />
              Concept refresher
            </span>
            <ChevronDown
              size={14}
              className={cn(
                "text-white/35 transition-transform duration-200",
                conceptOpen && "rotate-180",
              )}
            />
          </button>

          {conceptOpen && (
            <div
              id="concept-notes"
              className="animate-fade mt-3 space-y-2.5 rounded-[15px] border border-white/10 bg-black/15 p-3.5 text-[10.5px] leading-[1.55] text-white/60"
            >
              <p>
                Check the middle, then discard the half that cannot hold the
                target.
              </p>
              <div className="space-y-1 border-t border-white/10 pt-2.5">
                <p>
                  <span className="font-bold text-white/80">Equal:</span> found
                </p>
                <p>
                  <span className="font-bold text-white/80">Smaller:</span>{" "}
                  <code className="text-lime">low = mid + 1</code>
                </p>
                <p>
                  <span className="font-bold text-white/80">Larger:</span>{" "}
                  <code className="text-lime">high = mid − 1</code>
                </p>
                <p>
                  <span className="font-bold text-white/80">Stop:</span> found,
                  or <code className="text-lime">low &gt; high</code>
                </p>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-lime/10 px-2.5 py-2 text-[9px] leading-[1.45] text-lime/80">
                <Lightbulb size={11} className="mt-0.5 shrink-0" />
                Binary Search only works on sorted input.
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
