import {
  Check,
  CircleAlert,
  FlaskConical,
  RefreshCw,
  Server,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiHealth, type HealthResponse } from "../lib/api";
import { runQACases } from "../lib/qa";

type BackendState =
  | { status: "checking" }
  | { status: "online"; health: HealthResponse }
  | { status: "offline" };

function BackendStatus() {
  const [state, setState] = useState<BackendState>({ status: "checking" });

  useEffect(() => {
    let cancelled = false;
    apiHealth()
      .then((health) => {
        if (!cancelled) setState({ status: "online", health });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "offline" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border border-line/80 bg-surface px-4 py-3 shadow-[0_10px_28px_-26px_rgba(23,37,30,0.45)]">
      <span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">
        <Server size={12} className="text-[#718c3f]" />
        Backend
      </span>
      {state.status === "checking" && (
        <span className="text-[11px] font-medium text-muted/70">
          Checking connection…
        </span>
      )}
      {state.status === "offline" && (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#a2543b]">
          <CircleAlert size={12} />
          Unreachable — local engine active
        </span>
      )}
      {state.status === "online" && state.health.ai.configured && (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#53702a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7ba83b]" />
          AI connected · {state.health.ai.provider}/{state.health.ai.model}
        </span>
      )}
      {state.status === "online" && !state.health.ai.configured && (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#806524]">
          <CircleAlert size={12} />
          AI not configured — local fallback active
        </span>
      )}
      {state.status === "online" && (
        <span className="ml-auto text-[9.5px] font-medium tabular-nums text-muted/55">
          {state.health.sessions} session{state.health.sessions === 1 ? "" : "s"} ·
          up {state.health.uptimeSec}s
        </span>
      )}
    </div>
  );
}

export function ChecksPage() {
  const [runKey, setRunKey] = useState(0);
  const results = useMemo(() => runQACases(), [runKey]);
  const passed = results.filter((result) => result.passed).length;
  const allPassed = passed === results.length;

  return (
    <div className="animate-rise mx-auto w-full max-w-[900px]">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/60 px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.13em] text-muted">
            <FlaskConical size={10} className="text-[#7c9949]" />
            Quality lab
          </span>
          <h1 className="mt-3 font-display text-[36px] font-medium leading-[1.03] tracking-[-0.03em] text-ink sm:text-[48px]">
            Tutor <em className="font-normal italic text-moss">checks</em>
          </h1>
          <p className="mt-2 text-[12px] text-muted">
            Limits, assessment and injection.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-[10px] font-extrabold ${
              allPassed
                ? "bg-[#edf4db] text-[#53702a]"
                : "bg-[#fbe9e2] text-[#884631]"
            }`}
          >
            {allPassed ? <ShieldCheck size={13} /> : <CircleAlert size={13} />}
            {passed}/{results.length} passing
          </span>
          <button
            type="button"
            onClick={() => setRunKey((key) => key + 1)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[10px] font-bold text-ink transition-colors hover:bg-white"
          >
            <RefreshCw size={11} />
            Re-run
          </button>
        </div>
      </section>

      <BackendStatus />

      <section className="mt-6 space-y-2">
        {results.map((result, index) => (
          <details
            key={result.name}
            open={index === 0}
            className={`group overflow-hidden rounded-[17px] border shadow-[0_10px_28px_-26px_rgba(23,37,30,0.45)] ${
              result.passed
                ? "border-line/80 bg-surface"
                : "border-[#ecc8b8] bg-[#fff8f5]"
            }`}
          >
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 px-4 py-3">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  result.passed
                    ? "bg-[#edf4db] text-[#5c7c2e]"
                    : "bg-[#f8ddd3] text-[#974a31]"
                }`}
              >
                {result.passed ? (
                  <Check size={12} strokeWidth={3} />
                ) : (
                  <X size={12} strokeWidth={3} />
                )}
              </span>
              <span className="min-w-0 flex-1 text-[12px] font-semibold text-ink">
                {result.name}
              </span>
              <span className="hidden rounded-full bg-[#f5f2e9] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.08em] text-muted/60 sm:inline">
                {result.category}
              </span>
              <span
                className={`text-[8.5px] font-extrabold uppercase tracking-wider ${
                  result.passed ? "text-[#6c873d]" : "text-[#a2543b]"
                }`}
              >
                {result.passed ? "Pass" : "Fail"}
              </span>
            </summary>

            <div className="border-t border-line/65 px-4 py-3">
              {result.error ? (
                <p className="text-[10px] text-[#91402a]">{result.error}</p>
              ) : (
                <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                  {result.checks.map(([label, status]) => (
                    <li
                      key={label}
                      className="flex items-center gap-2 text-[9.5px] font-medium text-muted"
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          status ? "bg-[#87a853]" : "bg-[#d67f61]"
                        }`}
                      />
                      {label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        ))}
      </section>

      <p className="mt-4 text-center text-[9px] text-muted/55">
        Runs against the local tutor engine.
      </p>
    </div>
  );
}
