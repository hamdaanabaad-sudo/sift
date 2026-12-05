import {
  ArrowRight,
  ArrowDownWideNarrow,
  Binary,
  Equal,
  Repeat2,
  ScanSearch,
  Split,
  Timer,
  TriangleAlert,
} from "lucide-react";
import { PRACTICE_ARRAY, PRACTICE_TARGET } from "../lib/tutor";

interface ConceptPageProps {
  onPractice: () => void;
}

const RULES = [
  { icon: ArrowDownWideNarrow, label: "Sorted ascending" },
  { icon: Binary, label: "Indexes start at 0" },
  { icon: Split, label: "Halve every round" },
  { icon: Timer, label: "O(log n) time · O(1) space" },
];

const DECISIONS = [
  {
    condition: "array[mid] < target",
    action: "low = mid + 1",
    note: "Search right",
  },
  {
    condition: "array[mid] > target",
    action: "high = mid − 1",
    note: "Search left",
  },
  {
    condition: "array[mid] = target",
    action: "Return mid",
    note: "Found",
  },
];

export function ConceptPage({ onPractice }: ConceptPageProps) {
  return (
    <div className="animate-rise mx-auto w-full max-w-[1180px]">
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/60 px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.13em] text-muted">
            <ScanSearch size={10} className="text-[#7c9949]" />
            Concept Card 03
          </span>
          <h1 className="mt-3 font-display text-[38px] font-medium leading-[1.02] tracking-[-0.03em] text-ink sm:text-[52px]">
            Binary <em className="font-normal italic text-moss">Search</em>
          </h1>
          <p className="mt-2 max-w-[460px] text-[12.5px] leading-[1.6] text-muted">
            Check the middle. Discard a half. Repeat.
          </p>
        </div>

        <button
          type="button"
          onClick={onPractice}
          className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-[11px] font-bold text-white transition-all hover:bg-moss active:scale-[0.98]"
        >
          Practice target {PRACTICE_TARGET}
          <ArrowRight
            size={13}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </button>
      </section>

      <section className="relative mt-6 overflow-hidden rounded-[26px] bg-[#17261f] p-5 text-white shadow-[0_20px_50px_-28px_rgba(15,29,22,0.55)] sm:p-7">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/45">
              One range, three markers
            </h2>
            <span className="rounded-full bg-lime px-2.5 py-1 text-[9px] font-extrabold text-ink">
              mid = ⌊(low + high) / 2⌋
            </span>
          </div>

          <div className="mt-6 flex gap-[4px]" aria-label="Array positions with low, middle and high markers">
            {PRACTICE_ARRAY.map((value, index) => {
              const marker =
                index === 0 ? "low" : index === 4 ? "mid" : index === 8 ? "high" : null;
              return (
                <div key={index} className="min-w-0 flex-1">
                  <div
                    className={`relative flex h-12 items-center justify-center rounded-[9px] border text-[13px] font-bold tabular-nums sm:h-14 sm:text-[15px] ${
                      marker === "mid"
                        ? "border-lime bg-lime text-ink"
                        : "border-white/[0.13] bg-white/[0.07] text-white/90"
                    }`}
                  >
                    {value}
                    {marker && (
                      <span
                        className={`absolute -top-2.5 rounded-full px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-wider ${
                          marker === "mid"
                            ? "bg-white text-ink"
                            : "bg-[#2b4237] text-lime"
                        }`}
                      >
                        {marker}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-center text-[8px] font-semibold tabular-nums text-white/30">
                    {index}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {RULES.map((rule) => (
              <span
                key={rule.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-[9px] font-semibold text-white/70"
              >
                <rule.icon size={11} className="text-lime" />
                {rule.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[0_14px_40px_-32px_rgba(23,37,30,0.4)] sm:p-6">
          <h2 className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
            <Repeat2 size={14} className="text-[#718c3f]" />
            The loop
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { step: "01", title: "Set bounds", copy: "low = first index\nhigh = last index" },
              { step: "02", title: "Check mid", copy: "Compare array[mid]\nwith the target" },
              { step: "03", title: "Move one bound", copy: "Discard the half\nthat can’t match" },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-[17px] border border-line/80 bg-[#faf8f1] p-3.5"
              >
                <span className="text-[9px] font-extrabold tabular-nums text-[#91a765]">
                  {item.step}
                </span>
                <h3 className="mt-1.5 text-[12px] font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1 whitespace-pre-line text-[10px] leading-[1.55] text-muted">
                  {item.copy}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 overflow-hidden rounded-[17px] border border-line">
            {DECISIONS.map((row, index) => (
              <div
                key={row.condition}
                className={`grid grid-cols-[1fr_auto] items-center gap-3 px-3.5 py-3 sm:grid-cols-[1fr_auto_90px] ${
                  index !== DECISIONS.length - 1 ? "border-b border-line/70" : ""
                } bg-white`}
              >
                <code className="text-[10.5px] font-semibold text-ink">
                  {row.condition}
                </code>
                <code className="rounded-md bg-[#eef3df] px-2 py-1 text-[10px] font-bold text-[#526d2c]">
                  {row.action}
                </code>
                <span className="hidden text-right text-[9px] font-semibold text-muted/60 sm:block">
                  {row.note}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[9.5px] font-medium text-muted/70">
            <Equal size={11} />
            Stop when found, or when <code>low &gt; high</code>.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-[24px] border border-[#ecd8cd] bg-[#fdf3ee] p-5">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[#99573f]">
              <TriangleAlert size={13} />
              Common trap
            </div>
            <p className="mt-3 font-display text-[25px] font-medium leading-[1.15] text-[#593226]">
              Checking one by one is <em>linear</em> search.
            </p>
            <p className="mt-2 text-[11px] leading-[1.6] text-[#8a6758]">
              Binary Search uses the sorted order to remove half the range at
              every step.
            </p>
          </div>

          <div className="rounded-[24px] bg-ink p-5 text-white">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-lime/80">
              Ready?
            </p>
            <p className="mt-2 font-display text-[25px] font-medium leading-[1.15]">
              Trace the search for {PRACTICE_TARGET}.
            </p>
            <button
              type="button"
              onClick={onPractice}
              className="group mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-lime px-4 text-[10.5px] font-extrabold text-ink transition-transform hover:bg-lime-strong active:scale-[0.98]"
            >
              Open practice
              <ArrowRight
                size={12}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
