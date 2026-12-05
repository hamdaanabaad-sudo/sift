import type { SessionState } from "./tutor";

// Client for the Sift backend. When the backend is unreachable (for example
// the static build is hosted without the server), callers fall back to the
// local engine and the UI labels it.

const API_BASE = import.meta.env.VITE_API_URL ?? "";
const TIMEOUT_MS = 20000;
const SESSION_KEY = "sift.sessionId";

export interface AiInfo {
  configured: boolean;
  provider: string | null;
  model: string | null;
}

export interface SessionResponse {
  sessionId: string;
  session: SessionState;
  ai: AiInfo;
}

export interface TurnResponse {
  sessionId: string;
  session: SessionState;
  aiUsed: boolean;
  fallback: boolean;
}

export interface HealthResponse {
  ok: boolean;
  ai: AiInfo;
  sessions: number;
  uptimeSec: number;
}

export interface SolverMessage {
  role: "user" | "assistant";
  content: string;
}

export interface SolverResponse {
  answer: string;
  ai: AiInfo;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;
      throw new Error(body?.message ?? body?.error ?? `Request failed (${response.status})`);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export function apiHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/api/health");
}

export function apiCreateSession(): Promise<SessionResponse> {
  return request<SessionResponse>("/api/tutor/session", { method: "POST" });
}

export function apiGetSession(sessionId: string): Promise<SessionResponse> {
  return request<SessionResponse>(
    `/api/tutor/session/${encodeURIComponent(sessionId)}`,
  );
}

export function apiTurn(sessionId: string, message: string): Promise<TurnResponse> {
  return request<TurnResponse>("/api/tutor/turn", {
    method: "POST",
    body: JSON.stringify({ sessionId, message }),
  });
}

export function apiSolution(sessionId: string): Promise<TurnResponse> {
  return request<TurnResponse>("/api/tutor/solution", {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
}

export function apiSolve(
  question: string,
  history: SolverMessage[],
): Promise<SolverResponse> {
  return request<SolverResponse>("/api/solve", {
    method: "POST",
    body: JSON.stringify({ question, history }),
  });
}

export function rememberSession(sessionId: string): void {
  try {
    window.localStorage.setItem(SESSION_KEY, sessionId);
  } catch {
    // Storage unavailable — the run simply won't survive a reload.
  }
}

export function rememberedSession(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}
