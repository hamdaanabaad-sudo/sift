// In-memory session store and rate limiter.
//
// Sessions hold the authoritative interaction state (turns, hints,
// clarification, transcript) so limits are enforced server-side and cannot
// be bypassed from the client. Entries expire after a TTL and the store is
// capped to bound memory.

import { randomUUID } from "node:crypto";
import { createSession } from "./engine.js";

export class SessionStore {
  constructor({ ttlMs = 30 * 60 * 1000, max = 1000 } = {}) {
    this.ttlMs = ttlMs;
    this.max = max;
    this.entries = new Map();
    this.sweepTimer = null;
  }

  create() {
    this.sweep();
    if (this.entries.size >= this.max) {
      // Evict the oldest entry.
      const oldest = this.entries.keys().next().value;
      this.entries.delete(oldest);
    }
    const id = randomUUID();
    const state = createSession();
    this.entries.set(id, { state, createdAt: Date.now(), lastSeen: Date.now() });
    return { id, state };
  }

  get(id) {
    const entry = this.entries.get(id);
    if (!entry) return null;
    if (Date.now() - entry.lastSeen > this.ttlMs) {
      this.entries.delete(id);
      return null;
    }
    entry.lastSeen = Date.now();
    return entry.state;
  }

  set(id, state) {
    const entry = this.entries.get(id);
    if (entry) {
      entry.state = state;
      entry.lastSeen = Date.now();
    }
  }

  size() {
    return this.entries.size;
  }

  sweep() {
    const now = Date.now();
    for (const [id, entry] of this.entries) {
      if (now - entry.lastSeen > this.ttlMs) this.entries.delete(id);
    }
  }

  startSweep(intervalMs = 5 * 60 * 1000) {
    this.sweepTimer = setInterval(() => this.sweep(), intervalMs);
    this.sweepTimer.unref?.();
  }

  stopSweep() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }
}

export class RateLimiter {
  constructor({ perMin = 90, windowMs = 60_000 } = {}) {
    this.perMin = perMin;
    this.windowMs = windowMs;
    this.hits = new Map();
  }

  check(key) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((t) => t > cutoff);
    if (recent.length >= this.perMin) {
      this.hits.set(key, recent);
      return {
        allowed: false,
        retryAfterMs: Math.max(0, recent[0] + this.windowMs - now),
      };
    }
    recent.push(now);
    this.hits.set(key, recent);
    return { allowed: true, retryAfterMs: 0 };
  }
}
