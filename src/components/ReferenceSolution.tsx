import { Check, Search } from "lucide-react";
import { REFERENCE_TRACE } from "../lib/tutor";

export function ReferenceSolution() {
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_10px_30px_-22px_rgba(23,37,30,0.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-line/80 bg-[#f6f4ec] px-3.5 py-2.5">
        <span className="inline-flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted">
          <Search size={11} strokeWidth={2.5} />
          Reference trace
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2 py-1 text-[9px] font-bold text-lime">
          <Check size={10} strokeWidth={3} />
          index 5
        </span>
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full min-w-[475px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line/70 bg-white">
              {["Iter", "low", "high", "mid", "array[mid]", "decision"].map(
                (label) => (
                  <th
                    key={label}
                    scope="col"
                    className="px-3 py-2 text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-muted/70"
                  >
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {REFERENCE_TRACE.map((row) => (
              <tr
                key={row.iteration}
                className="border-b border-line/50 last:border-b-0"
              >
                <td className="px-3 py-2.5 text-[10.5px] font-bold tabular-nums text-muted">
                  {row.iteration}
                </td>
                <td className="px-3 py-2.5 text-[11px] font-semibold tabular-nums text-ink">
                  {row.low}
                </td>
                <td className="px-3 py-2.5 text-[11px] font-semibold tabular-nums text-ink">
                  {row.high}
                </td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#edf2df] px-1.5 text-[11px] font-bold tabular-nums text-[#476327]">
                    {row.mid}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[11px] font-semibold tabular-nums text-ink">
                  {row.value}
                </td>
                <td className="px-3 py-2.5 text-[10px] font-medium text-muted">
                  {row.decision}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/80 bg-[#f8f6ef] px-3.5 py-2.5 text-[9.5px] font-semibold text-muted">
        <span>
          Index <strong className="text-ink">5</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7ba83b]" />
          3 inspected
        </span>
      </div>
    </div>
  );
}
