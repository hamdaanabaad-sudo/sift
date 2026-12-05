import {
  ArrowRight,
  BadgeCheck,
  Footprints,
  Lightbulb,
  LockKeyhole,
  MessageSquareText,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

interface GuidePageProps {
  onPractice: () => void;
}

const LIMITS = [
  { value: "3", label: "attempts" },
  { value: "2", label: "hints" },
  { value: "1", label: "clarification" },
  { value: "1", label: "next step" },
];

const FLOW = [
  {
    icon: MousePointer2,
    step: "01",
    title: "Attempt",
    copy: "Send your trace — complete or not.",
  },
  {
    icon: Lightbulb,
    step: "02",
    title: "Nudge",
    copy: "Get one targeted hint at a time.",
  },
  {
    icon: BadgeCheck,
    step: "03",
    title: "Result",
    copy: "See your label and next step.",
  },
];

const OUTCOMES = [
  {
    icon: BadgeCheck,
    label: "Demonstrated Understanding",
    detail: "Correct, no hint",
    color: "bg-[#edf4db] text-[#57712c]",
  },
  {
    icon: TrendingUp,
    label: "Developing",
    detail: "Correct, with a hint",
    color: "bg-[#faf0d4] text-[#806524]",
  },
  {
    icon: Footprints,
    label: "Getting Started",
    detail: "Solution revealed",
    color: "bg-[#fae9e1] text-[#8a4e38]",
  },
];

const GUARDRAILS = [
  "No answer before the reveal point",
  "Hints target your exact gap",
  "Injection can’t change the rules",
  "Binary Search only — nothing off-topic",
];

export function GuidePage({ onPractice }: GuidePageProps) {
  return (
    <div className="animate-rise mx-auto w-full max-w-[1080px]">
      <section className="relative overflow-hidden rounded-[28px] bg-ink px-5 py-7 text-white shadow-[0_24px_55px_-30px_rgba(15,29,22,0.55)] sm:px-8 sm:py-9">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border-[32px] border-white/[0.035]"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-lime/80">
              <Sparkles size={11} />
              How Sift works
            </span>
            <h1 className="mt-3 max-w-[520px] font-display text-[36px] font-medium leading-[1.04] tracking-[-0.03em] sm:text-[50px]">
              Teach, <em className="font-normal italic text-lime">don’t tell.</em>
            </h1>
            <p className="mt-2 text-[12.5px] text-white/60">
              You reason. Sift nudges.
            </p>
          </div>

          <button
            type="button"
            onClick={onPractice}
            className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-4 text-[11px] font-extrabold text-ink transition-all hover:bg-lime-strong active:scale-[0.98]"
          >
            Start practice
            <ArrowRight
              size={13}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LIMITS.map((limit) => (
          <div
            key={limit.label}
            className="rounded-[20px] border border-line bg-surface px-4 py-4 text-center shadow-[0_12px_32px_-28px_rgba(23,37,30,0.4)]"
          >
            <span className="font-display text-[32px] font-medium leading-none text-ink">
              {limit.value}
            </span>
            <p className="mt-1.5 text-[9px] font-extrabold uppercase tracking-[0.11em] text-muted">
              {limit.label}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-[24px] border border-line bg-surface p-5 shadow-[0_14px_40px_-32px_rgba(23,37,30,0.4)] sm:p-6">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
          <MessageSquareText size={14} className="text-[#718c3f]" />
          A run in three moves
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {FLOW.map((item) => (
            <div
              key={item.step}
              className="relative rounded-[18px] border border-line/80 bg-[#faf8f1] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-lime">
                  <item.icon size={14} />
                </span>
                <span className="text-[10px] font-extrabold tabular-nums text-[#9aac72]">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-3 text-[14px] font-bold text-ink">
                {item.title}
              </h3>
              <p className="mt-1 text-[10.5px] leading-[1.55] text-muted">
                {item.copy}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[0_14px_40px_-32px_rgba(23,37,30,0.4)] sm:p-6">
          <h2 className="text-[13px] font-extrabold text-ink">Your result</h2>
          <div className="mt-3 space-y-2">
            {OUTCOMES.map((outcome) => (
              <div
                key={outcome.label}
                className="flex items-center gap-3 rounded-[15px] border border-line/75 bg-white px-3 py-2.5"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${outcome.color}`}
                >
                  <outcome.icon size={14} />
                </span>
                <span className="min-w-0 flex-1 text-[11px] font-bold text-ink">
                  {outcome.label}
                </span>
                <span className="shrink-0 text-[9px] font-medium text-muted/65">
                  {outcome.detail}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9.5px] text-muted/60">
            A clarification never lowers your result.
          </p>
        </div>

        <div className="rounded-[24px] border border-[#dce4c9] bg-[#f4f7ea] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-[13px] font-extrabold text-[#415a27]">
            <ShieldCheck size={14} />
            Guardrails
          </h2>
          <ul className="mt-3 space-y-2.5">
            {GUARDRAILS.map((rule) => (
              <li
                key={rule}
                className="flex items-start gap-2 text-[11px] font-medium leading-[1.5] text-[#52643d]"
              >
                <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#7e9a45]" />
                {rule}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-start gap-2.5 rounded-[15px] border border-[#d8e2c2] bg-white/55 p-3">
            <LockKeyhole size={13} className="mt-0.5 shrink-0 text-[#657a42]" />
            <p className="text-[9.5px] leading-[1.55] text-[#5d7046]">
              Local demo — no API key, no learner data, no external calls.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
