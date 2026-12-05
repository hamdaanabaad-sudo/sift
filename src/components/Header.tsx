import {
  BookOpen,
  FlaskConical,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import type { AiStatus } from "../App";
import type { PageId } from "../lib/pages";
import { cn } from "../utils/cn";

interface HeaderProps {
  activePage: PageId;
  aiStatus: AiStatus;
  hasProgress: boolean;
  completed: boolean;
  onNavigate: (page: PageId) => void;
  onNewRun: () => void;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: typeof Target;
}> = [
  { id: "practice", label: "Practice", icon: Target },
  { id: "concept", label: "Concept", icon: BookOpen },
  { id: "guide", label: "Guide", icon: Sparkles },
  { id: "checks", label: "Checks", icon: FlaskConical },
];

const AI_BADGE: Record<
  AiStatus,
  { label: string; dot: string; ping: boolean }
> = {
  connecting: { label: "Connecting…", dot: "bg-muted/50", ping: true },
  ai: { label: "AI tutor", dot: "bg-[#7ba83b]", ping: true },
  fallback: { label: "Local fallback", dot: "bg-[#d9a03c]", ping: false },
  local: { label: "Local engine", dot: "bg-muted/50", ping: false },
};

function BrandMark() {
  return (
    <div
      className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-ink"
      aria-hidden="true"
    >
      <span className="absolute -left-2.5 -top-2.5 h-7 w-7 rounded-full border-[5px] border-lime" />
      <span className="absolute -bottom-3 -right-2 h-8 w-8 rounded-full border-[5px] border-white/75" />
      <span className="absolute left-[17px] top-[17px] h-1.5 w-1.5 rounded-full bg-lime" />
    </div>
  );
}

export function Header({
  activePage,
  aiStatus,
  onNavigate,
  onNewRun,
}: HeaderProps) {
  const badge = AI_BADGE[aiStatus];

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[64px] max-w-[1460px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate("practice")}
          className="flex min-w-0 items-center gap-3 rounded-lg text-left"
          aria-label="Sift home — go to practice"
        >
          <BrandMark />
          <span className="flex min-w-0 items-baseline gap-2.5">
            <span className="font-display text-[25px] font-semibold leading-none tracking-[-0.035em] text-ink">
              Sift
            </span>
            <span className="hidden border-l border-line pl-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted xl:block">
              AI tutor
            </span>
          </span>
        </button>

        <nav
          className="hidden items-center gap-1 rounded-full border border-line/80 bg-white/50 p-1 md:flex"
          aria-label="Pages"
        >
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                  active
                    ? "bg-ink text-white shadow-sm"
                    : "text-muted hover:bg-white hover:text-ink",
                )}
              >
                <item.icon size={12} strokeWidth={2.2} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div
            className="hidden items-center gap-2 rounded-full border border-line/80 bg-white/55 py-1.5 pl-2.5 pr-3 text-[10px] font-semibold text-muted sm:flex"
            role="status"
            aria-label={`Tutor status: ${badge.label}`}
          >
            <span className="relative flex h-2 w-2">
              {badge.ping && (
                <span
                  className={cn(
                    "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
                    badge.dot,
                  )}
                />
              )}
              <span
                className={cn(
                  "relative inline-flex h-2 w-2 rounded-full",
                  badge.dot,
                )}
              />
            </span>
            {badge.label}
          </div>

          <button
            type="button"
            onClick={onNewRun}
            className="group inline-flex h-9 items-center gap-2 rounded-full border border-ink/15 bg-surface px-3 text-[11px] font-bold text-ink shadow-[0_1px_0_rgba(23,37,30,0.04)] transition-all hover:border-ink/30 hover:bg-white active:scale-[0.98]"
            title="Start a fresh run"
          >
            <RotateCcw
              size={13.5}
              className="transition-transform group-hover:-rotate-45"
            />
            <span className="hidden sm:inline">New run</span>
          </button>
        </div>
      </div>

      <nav
        className="border-t border-line/60 md:hidden"
        aria-label="Pages"
      >
        <div className="mx-auto grid max-w-[1460px] grid-cols-4 px-2">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[42px] flex-col items-center justify-center gap-0.5 text-[9px] font-bold transition-colors",
                  active ? "text-ink" : "text-muted/60 hover:text-ink",
                )}
              >
                <item.icon size={14} strokeWidth={2.2} />
                {item.label}
                <span
                  className={cn(
                    "absolute inset-x-5 bottom-0 h-0.5 rounded-full bg-lime-strong transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
