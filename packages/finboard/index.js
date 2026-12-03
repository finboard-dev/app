/**
 * Client for the FinBoard Site Content API (https://finboard.ai/developers).
 * It reads the public website only. It does not reach a company's financial data; for that, connect the FinBoard MCP server at https://mcp.finboard.ai/mcp.
 *
 * No dependencies. Needs Node 18 or newer, or any runtime with fetch.
 */
export const DEFAULT_BASE_URL = "https://finboard.ai/api/v1";

/** An error answer from the API. `code` is stable and meant for programs; `detail` says what to fix. */
export class FinBoardApiError extends Error {
  constructor({ status, code, detail, parameter, retryAfter }) {
    super(detail || `FinBoard API answered HTTP ${status}`);
    this.name = "FinBoardApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.parameter = parameter;
    /** Seconds to wait before retrying, when the API said so (rate limit or temporary failure). */
    this.retryAfter = retryAfter;
  }
}

/**
 * Creates a client. Options:
 * - `baseUrl`: another API address, for testing.
 * - `fetch`: another fetch function, for testing or a custom runtime.
 */
export function createClient({ baseUrl = DEFAULT_BASE_URL, fetch: fetchFn = globalThis.fetch } = {}) {
  if (typeof fetchFn !== "function") throw new TypeError("fetch is not available: use Node 18 or newer, or pass a fetch function.");
  const base = baseUrl.replace(/\/+$/, "");

  async function get(path, params = {}) {
    const url = new URL(base + path);
    for (const [name, value] of Object.entries(params)) if (value !== undefined && value !== null) url.searchParams.set(name, String(value));
    const response = await fetchFn(url, { headers: { Accept: "application/json" } });
    const text = await response.text();
    let body;
    try { body = text ? JSON.parse(text) : undefined; } catch { body = undefined; }
    if (!response.ok) {
      const retry = Number(response.headers.get("retry-after"));
      throw new FinBoardApiError({
        status: response.status,
        code: body?.code ?? "http_error",
        detail: body?.detail ?? `FinBoard API answered HTTP ${response.status}`,
        parameter: body?.parameter,
        retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
      });
    }
    if (body === undefined) throw new FinBoardApiError({ status: response.status, code: "invalid_response", detail: "The API answer was not JSON." });
    return body;
  }

  return {
    /**
     * Search finboard.ai pages and blog articles, best match first.
     * `nextCursor` in the answer is null on the last page; pass it back as `cursor` for the next one.
     */
    search: (query, { limit, cursor } = {}) => {
      if (typeof query !== "string" || query.trim().length < 2) throw new TypeError("query is required: pass at least 2 characters.");
      return get("/search", { q: query.trim(), limit, cursor });
    },
    /** List FinBoard's products with a one-line summary and page URL each. */
    listProducts: () => get("/products"),
    /** Current plans and prices. */
    getPricing: () => get("/pricing"),
  };
}
