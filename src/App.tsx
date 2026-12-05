import {
  ArrowUpRight,
  BookOpen,
  CircleDot,
  FlaskConical,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "./components/Header";
import { PracticePanel } from "./components/PracticePanel";
import { ProblemSolver } from "./components/ProblemSolver";
import { TutorPanel } from "./components/TutorPanel";
import {
  apiCreateSession,
  apiGetSession,
  apiSolution,
  apiTurn,
  rememberedSession,
  rememberSession,
} from "./lib/api";
import { PAGE_ROUTES, pageFromHash, type PageId } from "./lib/pages";
import {
  applyLearnerTurn,
  createSession,
  requestWorkedSolution,
  type SessionState,
} from "./lib/tutor";
import { ChecksPage } from "./pages/ChecksPage";
import { ConceptPage } from "./pages/ConceptPage";
import { GuidePage } from "./pages/GuidePage";

type BackendMode = "connecting" | "api" | "local";
export type AiStatus = "connecting" | "ai" | "fallback" | "local";

export default function App() {
  const [page, setPage] = useState<PageId>(() =>
    typeof window === "undefined" ? "practice" : pageFromHash(window.location.hash),
  );
  const [session, setSession] = useState<SessionState>(() => createSession());
  const [runKey, setRunKey] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [solverMode, setSolverMode] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatus>("connecting");
  const timerRef = useRef<number | null>(null);
  const backendModeRef = useRef<BackendMode>("connecting");
  const sessionIdRef = useRef<string | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    function syncPageFromHash() {
      setPage(pageFromHash(window.location.hash));
    }
    window.addEventListener("hashchange", syncPageFromHash);
    return () => window.removeEventListener("hashchange", syncPageFromHash);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);

  // Connect to the backend and restore or create the run. If the backend is
  // unreachable, the local engine takes over and the UI labels it.
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const savedId = rememberedSession();
        if (savedId) {
          try {
            const restored = await apiGetSession(savedId);
            if (cancelled) return;
            backendModeRef.current = "api";
            sessionIdRef.current = restored.sessionId;
            setSession(restored.session);
            setAiStatus(restored.ai.configured ? "ai" : "fallback");
            return;
          } catch {
            // Expired or unknown session — fall through to a fresh one.
          }
        }
        const created = await apiCreateSession();
        if (cancelled) return;
        backendModeRef.current = "api";
        sessionIdRef.current = created.sessionId;
        rememberSession(created.sessionId);
        setSession(created.session);
        setAiStatus(created.ai.configured ? "ai" : "fallback");
      } catch {
        if (cancelled) return;
        backendModeRef.current = "local";
        setAiStatus("local");
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const navigate = useCallback((nextPage: PageId) => {
    const route = PAGE_ROUTES[nextPage];
    if (window.location.hash !== route) {
      window.location.hash = route;
    } else {
      setPage(nextPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleNewRun = useCallback(async () => {
    clearTimer();
    setThinking(false);
    setPendingText(null);
    setRunKey((key) => key + 1);

    if (backendModeRef.current === "api") {
      try {
        const created = await apiCreateSession();
        sessionIdRef.current = created.sessionId;
        rememberSession(created.sessionId);
        setSession(created.session);
        setAiStatus(created.ai.configured ? "ai" : "fallback");
        navigate("practice");
        return;
      } catch {
        backendModeRef.current = "local";
        setAiStatus("local");
      }
    }

    setSession(createSession());
    navigate("practice");
  }, [clearTimer, navigate]);

  const handleSend = useCallback(
    async (text: string) => {
      if (session.completed || thinking || session.turnsUsed >= 3) return;
      setThinking(true);
      setPendingText(text.trim() || "(empty response)");
      clearTimer();

      if (backendModeRef.current === "api" && sessionIdRef.current) {
        try {
          const result = await apiTurn(sessionIdRef.current, text);
          setSession(result.session);
          setAiStatus(result.fallback ? "fallback" : "ai");
          setThinking(false);
          setPendingText(null);
          return;
        } catch {
          // Backend dropped mid-run — continue with the local engine.
          backendModeRef.current = "local";
          setAiStatus("local");
        }
      }

      timerRef.current = window.setTimeout(() => {
        setSession((current) => applyLearnerTurn(current, text));
        setThinking(false);
        setPendingText(null);
        timerRef.current = null;
      }, 620);
    },
    [clearTimer, session.completed, session.turnsUsed, thinking],
  );

  const handleShowSolution = useCallback(async () => {
    if (session.completed || thinking) return;
    clearTimer();
    setPendingText(null);

    if (backendModeRef.current === "api" && sessionIdRef.current) {
      setThinking(true);
      try {
        const result = await apiSolution(sessionIdRef.current);
        setSession(result.session);
        setAiStatus(result.fallback ? "fallback" : "ai");
        setThinking(false);
        return;
      } catch {
        backendModeRef.current = "local";
        setAiStatus("local");
        setThinking(false);
      }
    }

    setSession((current) => requestWorkedSolution(current));
  }, [clearTimer, session.completed, thinking]);

  const handleShowProblem = useCallback(() => {
    document
      .getElementById("practice-card")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleStartPractice = useCallback(() => {
    navigate("practice");
    window.setTimeout(() => {
      document
        .getElementById("learner-response")
        ?.focus({ preventScroll: true });
    }, 180);
  }, [navigate]);

  const hasProgress = session.turnsUsed > 0 || session.hintsUsed > 0;

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#/practice"
        className="sr-only z-[100] rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to practice
      </a>

      <Header
        activePage={page}
        aiStatus={aiStatus}
        hasProgress={hasProgress}
        completed={session.completed}
        onNavigate={navigate}
        onNewRun={() => void handleNewRun()}
      />

      <main
        id="main"
        className="mx-auto max-w-[1460px] px-3 pb-8 pt-5 sm:px-6 sm:pt-6 lg:px-8"
      >
        {page === "practice" && (
          <div className="animate-rise">
            <div
              className="mb-5 inline-flex rounded-full border border-line bg-white/70 p-1"
              aria-label="Choose a learning mode"
            >
              <button
                type="button"
                aria-pressed={!solverMode}
                onClick={() => setSolverMode(false)}
                className={`min-h-9 rounded-full px-4 text-[10px] font-bold transition-colors ${
                  !solverMode
                    ? "bg-ink text-white"
                    : "text-muted hover:bg-[#f1eee5] hover:text-ink"
                }`}
              >
                Guided practice
              </button>
              <button
                type="button"
                aria-pressed={solverMode}
                onClick={() => setSolverMode(true)}
                className={`min-h-9 rounded-full px-4 text-[10px] font-bold transition-colors ${
                  solverMode
                    ? "bg-ink text-white"
                    : "text-muted hover:bg-[#f1eee5] hover:text-ink"
                }`}
              >
                Solve anything
              </button>
            </div>
            {solverMode ? (
              <>
                <section className="mb-5 sm:mb-6">
                  <h1 className="text-balance font-display text-[34px] font-medium leading-[1.02] tracking-[-0.03em] text-ink sm:text-[42px] lg:text-[45px]">
                    Bring a{" "}
                    <em className="font-normal italic text-moss">problem.</em>
                  </h1>
                  <p className="mt-1.5 text-[11.5px] leading-[1.55] text-muted sm:text-[12px]">
                    Get help with coding, math, science, and more.
                  </p>
                </section>
                <ProblemSolver />
              </>
            ) : (
              <>
            <section className="mb-5 sm:mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/60 px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-muted">
                <CircleDot size={9} className="text-[#7c9949]" />
                Binary Search · Lesson 03
              </span>

              <h1 className="mt-2.5 text-balance font-display text-[34px] font-medium leading-[1.02] tracking-[-0.03em] text-ink sm:text-[42px] lg:text-[45px]">
                Trace the{" "}
                <em className="font-normal italic text-moss">search.</em>
              </h1>
              <p className="mt-1.5 text-[11.5px] leading-[1.55] text-muted sm:text-[12px]">
                Find 31 — and explain every move.
              </p>
            </section>

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
              <div className="order-2 min-w-0 lg:order-1 lg:col-span-5">
                <PracticePanel
                  conceptOpen={conceptOpen}
                  onConceptToggle={() => setConceptOpen((open) => !open)}
                />
              </div>

              <div
                id="tutor"
                className="order-1 min-w-0 scroll-mt-32 lg:order-2 lg:col-span-7"
              >
                <TutorPanel
                  key={runKey}
                  session={session}
                  thinking={thinking}
                  pendingText={pendingText}
                  onSend={(text) => void handleSend(text)}
                  onShowSolution={() => void handleShowSolution()}
                  onNewRun={() => void handleNewRun()}
                  onShowProblem={handleShowProblem}
                />
              </div>
            </div>
              </>
            )}
          </div>
        )}

        {page === "concept" && (
          <ConceptPage onPractice={handleStartPractice} />
        )}

        {page === "guide" && <GuidePage onPractice={handleStartPractice} />}

        {page === "checks" && <ChecksPage />}

        <footer className="mt-8 flex flex-col justify-between gap-3 border-t border-line/80 pt-4 text-[9px] text-muted/55 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck size={11} className="text-[#7e9555]" />
              Private by default
            </span>
            <button
              type="button"
              onClick={() => navigate("concept")}
              className="inline-flex items-center gap-1 transition-colors hover:text-ink"
            >
              <BookOpen size={10} />
              Concept
            </button>
            <button
              type="button"
              onClick={() => navigate("guide")}
              className="inline-flex items-center gap-1 transition-colors hover:text-ink"
            >
              <Sparkles size={10} />
              Guide
            </button>
            <button
              type="button"
              onClick={() => navigate("checks")}
              className="inline-flex items-center gap-1 transition-colors hover:text-ink"
            >
              <FlaskConical size={10} />
              Checks
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate("practice")}
            className="flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            Practice
            <ArrowUpRight size={10} className="text-muted/35" />
          </button>
        </footer>
      </main>
    </div>
  );
}
