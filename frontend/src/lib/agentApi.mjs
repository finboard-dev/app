/**
 * The read-only surfaces agents can call on this site, all answering from the
 * site's own public content:
 *
 * - the site content API (REST, /api/v1) and its OpenAPI description,
 * - the documentation MCP server (/api/mcp),
 * - the in-page tools script (/agent/webmcp.js).
 *
 * None of them reaches a customer's financial data. That is the product MCP
 * server at mcp.finboard.ai, which needs a QuickBooks sign-in.
 *
 * Plain ES module with relative imports, so node tests can import it.
 */
import { START_PATH } from "../data/trial.js";
import { MCP_APP_MIME, PRICING_VIEW, pricingViewHtml } from "./agentApp.mjs";
import {
  AGENT_INDEX_PATH, CONTACT_PATH, DEMO_URL, DEVELOPERS_PATH, MCP_DOCS_PATH, MCP_URL, SDK_NPM_URL, SDK_PACKAGE, SECTIONS, decodeCursor, pricingInfo, searchPage,
} from "./agentContent.mjs";
import { SITE_URL } from "./seo.js";

export const API_PATH = "/api/v1";
export const OPENAPI_PATH = "/openapi.json";
export const DOCS_MCP_PATH = "/api/mcp";
export const WEBMCP_SCRIPT_PATH = "/agent/webmcp.js";
export const API = {
  title: "FinBoard Site Content API",
  version: "1.0.0",
  baseUrl: `${SITE_URL}${API_PATH}`,
  docsUrl: `${SITE_URL}${DEVELOPERS_PATH}`,
  openApiUrl: `${SITE_URL}${OPENAPI_PATH}`,
  /** How long a retired version keeps answering after its Deprecation header first appears. */
  sunsetNoticeDays: 90,
};
export const SEARCH_LIMIT = { default: 5, max: 20 };
export const PROBLEM_TYPE = "application/problem+json";

export function productList() {
  return SECTIONS.find((section) => section.heading === "Products").pages.map(
    ({ title, path, description }) => ({ name: title, url: `${SITE_URL}${path}`, description })
  );
}

// ---- Reading the page list -------------------------------------------------

const INDEX_TTL_MS = 5 * 60 * 1000;
const READ_TIMEOUT_MS = 5000;
let cached;

/**
 * The page list the build wrote as a static file on this same site. Kept in
 * memory for a few minutes; a failed read is not kept.
 */
export function readSiteIndex(origin) {
  if (cached && cached.origin === origin && Date.now() - cached.at < INDEX_TTL_MS) return cached.index;
  const index = fetch(new URL(AGENT_INDEX_PATH, origin), { signal: AbortSignal.timeout(READ_TIMEOUT_MS) }).then((response) => {
    if (!response.ok) throw new Error(`index ${response.status}`);
    return response.json();
  });
  cached = { origin, at: Date.now(), index };
  index.catch(() => { if (cached && cached.index === index) cached = undefined; });
  return index;
}

/** Checks search input. Returns `{ query, limit, offset }`, or `{ error, parameter }` saying what to fix. */
export function searchInput(rawQuery, rawLimit, rawCursor) {
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  if (query.length < 2 || query.length > 200) return { error: "q is required: pass 2 to 200 characters of text to search for.", parameter: "q" };
  const limit = rawLimit === undefined || rawLimit === null ? SEARCH_LIMIT.default : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > SEARCH_LIMIT.max) {
    return { error: `limit must be a whole number from 1 to ${SEARCH_LIMIT.max}.`, parameter: "limit" };
  }
  const offset = rawCursor === undefined || rawCursor === null ? 0 : decodeCursor(rawCursor);
  if (offset === undefined) {
    return { error: "cursor is not valid: pass the nextCursor value from the previous answer unchanged, or leave it out to start from the first result.", parameter: "cursor" };
  }
  return { query, limit, offset };
}

// ---- REST answers ----------------------------------------------------------

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Accept" };
export const apiJson = (body) => Response.json(body, { headers: { ...CORS, "Cache-Control": "no-store" } });
export const apiOptions = () => new Response(null, { status: 204, headers: { ...CORS, "Access-Control-Max-Age": "86400" } });

/** Machine-readable error codes. Each is also listed in the OpenAPI description. */
export const ERROR_CODE = ["invalid_parameter", "rate_limited", "content_unavailable"];
const ERROR_TITLE = { invalid_parameter: "Invalid parameter", rate_limited: "Too many requests", content_unavailable: "Content unavailable" };

/** An error in RFC 9457 problem details form, with a stable `code` for programs and a `detail` that says what to fix. */
export function apiProblem(status, code, detail, parameter) {
  const body = { type: `${API.docsUrl}#${code}`, title: ERROR_TITLE[code], status, code, detail, ...(parameter ? { parameter } : {}) };
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": PROBLEM_TYPE, "Cache-Control": "no-store", ...(status === 503 ? { "Retry-After": "30" } : {}) },
  });
}
export const UNAVAILABLE = "The site content could not be read right now. Try again shortly.";

// ---- OpenAPI ---------------------------------------------------------------

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const header = (description) => ({ description, schema: { type: "integer" } });
const dateHeader = (description) => ({ description, required: false, schema: { type: "string" } });
/** Shown in the OpenAPI description and on the documentation page. Keep in step with RATE_LIMIT in rateLimit.mjs. */
// The official SDK and command-line tool, one npm package.
export const SDK = Object.freeze({ name: SDK_PACKAGE, npmUrl: SDK_NPM_URL });
export const RATE_LIMIT_TEXT = "60 requests per minute for each client address. Every response carries RateLimit-Limit, RateLimit-Remaining and RateLimit-Reset (seconds until the count starts again). Over the limit, the answer is HTTP 429 with a Retry-After header.";
export const DEPRECATION_TEXT = `Deprecation policy: when a version is to be retired, every response from it carries a Deprecation header (the date it was deprecated) and a Sunset header (the date it stops answering), at least ${API.sunsetNoticeDays} days apart. A version that is not being retired sends neither header.`;
const RESPONSE_HEADERS = {
  "RateLimit-Limit": header("Requests allowed per minute."),
  "RateLimit-Remaining": header("Requests left in the current minute."),
  "RateLimit-Reset": header("Seconds until the count starts again."),
  Deprecation: dateHeader("Sent only by a version that is being retired: the date it was deprecated (RFC 9745)."),
  Sunset: dateHeader("Sent only by a version that is being retired: the date it stops answering (RFC 8594)."),
};
const jsonBody = (schema, description) => ({ description, headers: RESPONSE_HEADERS, content: { "application/json": { schema: ref(schema) } } });
const problem = (description) => ({ description, content: { [PROBLEM_TYPE]: { schema: ref("Problem") } } });
const TOO_MANY = {
  ...problem("Too many requests. Retry after the number of seconds in the Retry-After header."),
  headers: { ...RESPONSE_HEADERS, "Retry-After": header("Seconds to wait before retrying.") },
};

/** OpenAPI 3.1 description of the site content API, served at /openapi.json. */
export function openApiSpec() {
  return {
    openapi: "3.1.0",
    info: {
      title: API.title,
      version: API.version,
      summary: "Read-only access to the public content of finboard.ai.",
      description: [
        "Search finboard.ai, list FinBoard's products and get current pricing. Every operation is a read-only GET that returns JSON and needs no key.",
        `This API does not reach a company's financial data. For that, connect the FinBoard MCP server at ${MCP_URL}, which uses OAuth 2.1 with a QuickBooks sign-in. See ${SITE_URL}${MCP_DOCS_PATH}.`,
        `Versioning: the version is in the path (${API_PATH}). Changes inside a version only add fields or operations. A breaking change gets a new path version, and the old one keeps answering for at least ${API.sunsetNoticeDays} days with Deprecation and Sunset response headers that give the end date.`,
        DEPRECATION_TEXT,
        "Errors use RFC 9457 problem details with a stable `code` field.",
        `Rate limit: ${RATE_LIMIT_TEXT}`,
      ].join("\n\n"),
      contact: { name: "FinBoard support", url: `${SITE_URL}${CONTACT_PATH}` },
      termsOfService: `${SITE_URL}/terms`,
    },
    externalDocs: { description: "Documentation with example requests", url: API.docsUrl },
    servers: [{ url: API.baseUrl, description: "Production" }],
    security: [],
    tags: [{ name: "Site content", description: "Read the public content of finboard.ai." }],
    paths: {
      "/search": {
        get: {
          operationId: "searchSite", tags: ["Site content"], summary: "Search the FinBoard website",
          description: "Find pages and blog articles on finboard.ai that match a topic. Returns titles, URLs and short descriptions, best match first. An empty list means nothing matched. Results are paged with a cursor: when `nextCursor` is not null, send it back as `cursor` with the same `q` to get the next page.",
          parameters: [
            { name: "q", in: "query", required: true, description: "Words to look for, for example `consolidation` or `month-end close checklist`.", schema: { type: "string", minLength: 2, maxLength: 200 }, example: "consolidation" },
            { name: "limit", in: "query", required: false, description: "How many results to return in one page.", schema: { type: "integer", minimum: 1, maximum: SEARCH_LIMIT.max, default: SEARCH_LIMIT.default } },
            { name: "cursor", in: "query", required: false, description: "Where to continue from: the `nextCursor` value of the previous answer, unchanged. Leave it out for the first page.", schema: { type: "string", maxLength: 16 } },
          ],
          responses: {
            "200": jsonBody("SearchResults", "Matching pages, best match first."),
            "400": problem("`q`, `limit` or `cursor` is missing, out of range or not valid."),
            "429": TOO_MANY,
            "503": problem("The site content could not be read right now. Retry after the number of seconds in the Retry-After header."),
          },
        },
      },
      "/products": {
        get: {
          operationId: "listProducts", tags: ["Site content"], summary: "List FinBoard's products",
          description: "FinBoard's products with a one-line summary and page URL each. Takes no parameters.",
          responses: { "200": jsonBody("Products", "The product list."), "429": TOO_MANY },
        },
      },
      "/pricing": {
        get: {
          operationId: "getPricing", tags: ["Site content"], summary: "Get FinBoard pricing",
          description: "Current plans, prices in US dollars and free trial terms, with links to start a trial or book a demo. Takes no parameters.",
          responses: { "200": jsonBody("Pricing", "Current plans."), "429": TOO_MANY },
        },
      },
    },
    components: {
      schemas: {
        SearchHit: {
          type: "object", required: ["url", "title", "description", "kind"],
          properties: {
            url: { type: "string", format: "uri", description: "The page's public URL." },
            title: { type: "string" },
            description: { type: "string" },
            kind: { type: "string", enum: ["page", "article"], description: "`article` for a blog article, `page` for everything else." },
          },
        },
        SearchResults: {
          type: "object", required: ["results", "nextCursor"],
          properties: {
            results: { type: "array", items: ref("SearchHit") },
            nextCursor: { type: ["string", "null"], description: "Pass as `cursor` to get the next page. Null when there are no more results." },
          },
        },
        Product: {
          type: "object", required: ["name", "url", "description"],
          properties: { name: { type: "string" }, url: { type: "string", format: "uri" }, description: { type: "string" } },
        },
        Products: { type: "object", required: ["products"], properties: { products: { type: "array", items: ref("Product") } } },
        Plan: {
          type: "object", required: ["name", "price", "interval"],
          properties: {
            name: { type: "string" },
            price: { type: "string", description: "Price as shown on the site." },
            interval: { type: "string", description: "What the price is charged per." },
            trial: { type: "string" },
            detail: { type: "string" },
          },
        },
        Pricing: {
          type: "object", required: ["currency", "plans", "pricingUrl", "startTrialUrl", "bookDemoUrl"],
          properties: {
            currency: { type: "string", enum: ["USD"] },
            plans: { type: "array", items: ref("Plan") },
            pricingUrl: { type: "string", format: "uri" },
            startTrialUrl: { type: "string", format: "uri" },
            bookDemoUrl: { type: "string", format: "uri" },
          },
        },
        Problem: {
          type: "object", required: ["type", "title", "status", "code", "detail"],
          description: "An error in RFC 9457 problem details form.",
          properties: {
            type: { type: "string", format: "uri", description: "Link to the documentation of this error." },
            title: { type: "string", description: "Short name of the error." },
            status: { type: "integer", description: "The HTTP status code." },
            code: { type: "string", enum: [...ERROR_CODE], description: "Stable machine-readable error code." },
            detail: { type: "string", description: "What went wrong and how to fix it." },
            parameter: { type: "string", description: "The query parameter the error is about, when there is one." },
          },
        },
      },
    },
  };
}

// ---- Documentation MCP server ----------------------------------------------

export const MCP_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const DOCS_MCP = {
  name: "finboard-site",
  title: "FinBoard website",
  version: "1.0.0",
  description: "Read-only access to finboard.ai: search the site, list products and get current pricing. It does not reach financial data.",
  url: `${SITE_URL}${DOCS_MCP_PATH}`,
};
const INSTRUCTIONS = [
  "This server answers questions about FinBoard, an AI-native finance platform for multi-entity operators on QuickBooks Online, from the public website finboard.ai.",
  "Use search_finboard_site to find a page, get_finboard_pricing for plans and prices, and list_finboard_products for what FinBoard offers.",
  `All tools are read-only and none reaches a company's financial data. For a company's actual figures, connect the product MCP server at ${MCP_URL}.`,
].join(" ");
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const NO_INPUT = { type: "object", additionalProperties: false, properties: {} };

const ok = (structured) => ({ content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured });
const toolError = (message) => ({ content: [{ type: "text", text: message }], isError: true });

const TOOLS = [
  {
    name: "search_finboard_site",
    title: "Search the FinBoard website",
    description: "Find pages and blog articles on finboard.ai that match a topic, such as a product, an industry or an accounting question. Returns titles, URLs and short descriptions, best match first, with a cursor for more. Use it when you need the right FinBoard page to cite or read; it searches the public website, not a company's financial data.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["query"],
      properties: {
        query: { type: "string", minLength: 2, maxLength: 200, description: "Words to look for, for example \"consolidation\" or \"month-end close checklist\"." },
        limit: { type: "integer", minimum: 1, maximum: SEARCH_LIMIT.max, description: `How many results to return. Defaults to ${SEARCH_LIMIT.default}.` },
        cursor: { type: "string", maxLength: 16, description: "To get more results, pass the nextCursor value from the previous call unchanged. Leave it out for the first page." },
      },
    },
    annotations: { title: "Search the FinBoard website", ...READ_ONLY },
    run: async (args, origin) => {
      const input = searchInput(args.query, args.limit, args.cursor);
      if (input.error) return toolError(input.error.replace(/^q is/, "query is"));
      return ok(searchPage(await readSiteIndex(origin), input.query, input.limit, input.offset));
    },
  },
  {
    name: "get_finboard_pricing",
    title: "Get FinBoard pricing",
    description: "Get FinBoard's current plans, prices in US dollars and free trial terms, with links to start a trial or book a demo. Use it for any question about what FinBoard costs instead of searching. Takes no input. Apps that support MCP Apps show the result as a pricing table.",
    inputSchema: NO_INPUT,
    annotations: { title: "Get FinBoard pricing", ...READ_ONLY },
    // MCP Apps: a host that supports it shows the result in this view.
    _meta: { ui: { resourceUri: PRICING_VIEW.uri } },
    run: () => ok(pricingInfo()),
  },
  {
    name: "list_finboard_products",
    title: "List FinBoard products",
    description: "List FinBoard's products (month-end close, consolidation, analytics, FP&A, procure-to-pay, order-to-cash) with a one-line summary and page URL each. Use it to answer what FinBoard does or to pick the product page for a need. Takes no input.",
    inputSchema: NO_INPUT,
    annotations: { title: "List FinBoard products", ...READ_ONLY },
    run: () => ok({ products: productList() }),
  },
];

export const docsMcpToolList = () => TOOLS.map(({ name, title, description, inputSchema, annotations, _meta }) => ({
  name, title, description, inputSchema, annotations, ...(_meta ? { _meta } : {}),
}));

/** Machine-readable description of the documentation server, served at /.well-known/mcp.json. */
export function docsMcpManifest() {
  return {
    name: DOCS_MCP.name, title: DOCS_MCP.title, kind: "docs", description: DOCS_MCP.description, version: DOCS_MCP.version,
    url: DOCS_MCP.url, transport: "streamable-http", documentation: `${SITE_URL}${DEVELOPERS_PATH}`,
    authentication: { type: "none" }, capabilities: { tools: true },
    tools: docsMcpToolList().map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
  };
}

/** The documentation server's card, served at /.well-known/mcp/server-card.json. */
export function docsMcpServerCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "ai.finboard/site", title: DOCS_MCP.title, version: DOCS_MCP.version, description: DOCS_MCP.description,
    websiteUrl: `${SITE_URL}${DEVELOPERS_PATH}`,
    remotes: [{ type: "streamable-http", url: DOCS_MCP.url, supportedProtocolVersions: [...MCP_PROTOCOL_VERSIONS] }],
    url: DOCS_MCP.url, transport: "streamable-http", kind: "docs",
  };
}

const RPC_ERROR = { parse: -32700, invalidRequest: -32600, methodNotFound: -32601, invalidParams: -32602, resourceNotFound: -32002 };
const reply = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
export const mcpParseError = () => fail(null, RPC_ERROR.parse, "Parse error: the request body is not valid JSON.");
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** Answers one JSON-RPC message. Returns null for a notification, which gets no reply. */
export async function handleMcpMessage(message, origin) {
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return fail(null, RPC_ERROR.invalidRequest, "Invalid request: expected a JSON-RPC 2.0 message with a method.");
  }
  if (typeof message.id !== "string" && typeof message.id !== "number") return null;
  const { id } = message;
  const params = isObject(message.params) ? message.params : {};
  switch (message.method) {
    case "initialize":
      return reply(id, {
        protocolVersion: MCP_PROTOCOL_VERSIONS.find((version) => version === params.protocolVersion) ?? MCP_PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: DOCS_MCP.name, title: DOCS_MCP.title, version: DOCS_MCP.version, websiteUrl: `${SITE_URL}${DEVELOPERS_PATH}` },
        instructions: INSTRUCTIONS,
      });
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, { tools: docsMcpToolList() });
    case "resources/list":
      return reply(id, { resources: [{ ...PRICING_VIEW, mimeType: MCP_APP_MIME }] });
    case "resources/templates/list":
      return reply(id, { resourceTemplates: [] });
    case "resources/read":
      if (params.uri !== PRICING_VIEW.uri) return fail(id, RPC_ERROR.resourceNotFound, `Resource not found: ${String(params.uri).slice(0, 200)}. Call resources/list for the resources this server has.`);
      return reply(id, { contents: [{ uri: PRICING_VIEW.uri, mimeType: MCP_APP_MIME, text: pricingViewHtml(), _meta: { ui: { prefersBorder: true } } }] });
    case "tools/call": {
      const tool = TOOLS.find((candidate) => candidate.name === params.name);
      if (!tool) return fail(id, RPC_ERROR.invalidParams, `Unknown tool: ${String(params.name).slice(0, 100)}. Call tools/list for the tools this server has.`);
      if (params.arguments !== undefined && !isObject(params.arguments)) return reply(id, toolError("arguments must be a JSON object."));
      try {
        return reply(id, await tool.run(params.arguments ?? {}, origin));
      } catch {
        return reply(id, toolError(UNAVAILABLE));
      }
    }
    default:
      return fail(id, RPC_ERROR.methodNotFound, `Method not found: ${message.method.slice(0, 100)}.`);
  }
}

// ---- In-page tools script --------------------------------------------------

/**
 * The script that registers this site's tools with a browser agent (WebMCP,
 * https://webmachinelearning.github.io/webmcp/). It is served as written, not
 * passed through the bundler: the bundler rewrites `?.` for older browsers and
 * tools that read the page's scripts can then no longer follow the
 * registerTool calls. Browsers without the API stop at the first line.
 */
export function webMcpScript() {
  const data = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
  return `(() => {
  if (!document.modelContext?.registerTool && !navigator.modelContext?.registerTool) return;
  const pricing = ${data(pricingInfo())};
  const products = ${data(productList())};
  const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] });
  const failure = (message) => ({ ...text(message), isError: true });
  for (const tool of [
    {
      name: "search_site",
      description: "Search finboard.ai pages and blog articles by topic. Returns titles, URLs and short descriptions, best match first.",
      inputSchema: {
        type: "object", required: ["query"], additionalProperties: false,
        properties: { query: { type: "string", description: "Words to look for, such as \\"consolidation\\" or \\"month-end close checklist\\"." } },
      },
      annotations: { readOnlyHint: true },
      execute: async ({ query }) => {
        if (typeof query !== "string" || query.trim().length < 2) return failure("query is required: pass at least 2 characters.");
        const response = await fetch(${data(`${API_PATH}/search`)} + "?limit=8&q=" + encodeURIComponent(query.trim()));
        if (!response.ok) return failure("Search is unavailable right now (HTTP " + response.status + ").");
        return text(await response.json());
      },
    },
    {
      name: "get_pricing",
      description: "Get FinBoard's plans, prices in US dollars and free trial terms, with links to start a trial or book a demo.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: () => text(pricing),
    },
    {
      name: "list_products",
      description: "List FinBoard's products (month-end close, consolidation, analytics, FP&A, procure-to-pay, order-to-cash) with a one-line summary and page URL each.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: () => text({ products }),
    },
    {
      name: "start_free_trial",
      description: "Go to the free trial page in this tab. The person installs the FinBoard add-on for Google Sheets and connects QuickBooks Online there.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        window.location.assign(${data(START_PATH)});
        return text("Opening the free trial page.");
      },
    },
    {
      name: "book_demo",
      description: "Go to FinBoard's demo booking calendar in this tab. The person picks a time and confirms the booking themselves.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        window.location.assign(${data(DEMO_URL)});
        return text("Opening the demo booking calendar.");
      },
    },
  ]) try { document.modelContext?.registerTool ? document.modelContext.registerTool(tool) : navigator.modelContext?.registerTool(tool) } catch {}
})();
`;
}
