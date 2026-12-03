/**
 * Request limit for the site content API: a fixed number of requests per
 * client address per minute.
 *
 * Counts are kept in this server instance's memory. The site runs on more than
 * one instance, so a client spread across instances can get somewhat more than
 * the limit. That is fine for what this protects (cheap, read-only answers);
 * it is not a billing meter.
 */
import { apiProblem } from "./agentApi.mjs";

export const RATE_LIMIT = { requests: 60, windowSeconds: 60 };
const MAX_CLIENTS = 5000;
const windows = new Map();

const clientKey = (request) => (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

/** Counts one request. `remaining` is what is left in this window; `reset` is the seconds until it starts again. */
export function takeRequest(key, now = Date.now()) {
  const span = RATE_LIMIT.windowSeconds * 1000;
  let window = windows.get(key);
  if (!window || now - window.start >= span) {
    if (windows.size >= MAX_CLIENTS) for (const [other, seen] of windows) if (now - seen.start >= span) windows.delete(other);
    if (windows.size >= MAX_CLIENTS) windows.clear();
    window = { start: now, count: 0 };
    windows.set(key, window);
  }
  window.count += 1;
  return {
    allowed: window.count <= RATE_LIMIT.requests,
    remaining: Math.max(0, RATE_LIMIT.requests - window.count),
    reset: Math.max(1, Math.ceil((window.start + span - now) / 1000)),
  };
}

/**
 * Wraps an API handler: every answer carries the RateLimit headers, and a
 * client over the limit gets a 429. Answers are not cached by the CDN, because
 * a cached answer would carry someone else's counts.
 */
export function rateLimited(handler) {
  return async (request) => {
    const { allowed, remaining, reset } = takeRequest(clientKey(request));
    const response = allowed
      ? await handler(request)
      : apiProblem(429, "rate_limited", `Too many requests: the limit is ${RATE_LIMIT.requests} per ${RATE_LIMIT.windowSeconds} seconds. Retry after ${reset} seconds.`);
    response.headers.set("RateLimit-Limit", String(RATE_LIMIT.requests));
    response.headers.set("RateLimit-Remaining", String(remaining));
    response.headers.set("RateLimit-Reset", String(reset));
    response.headers.set("RateLimit-Policy", `${RATE_LIMIT.requests};w=${RATE_LIMIT.windowSeconds}`);
    response.headers.set("Cache-Control", "no-store");
    if (!allowed) response.headers.set("Retry-After", String(reset));
    return response;
  };
}
