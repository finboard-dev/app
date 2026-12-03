import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  SECTIONS, ardCatalog, blogLlmsText, homeMarkdown, llmsText, notFoundMarkdown, pageIndex, pricingInfo, searchIndex,
} from "../src/lib/agentContent.mjs";
import { PRICE_PER_ENTITY } from "../src/data/trial.js";

const FRONTEND_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_DIR = path.join(FRONTEND_DIR, "src", "app");

/** True when the app has a page for this path: its own folder, or a dynamic segment in its place. */
function hasRoute(pagePath) {
  let dir = APP_DIR;
  for (const segment of pagePath.split("/").filter(Boolean)) {
    const exact = path.join(dir, segment);
    if (fs.existsSync(exact)) { dir = exact; continue; }
    const dynamic = fs.readdirSync(dir).find((name) => name.startsWith("["));
    if (!dynamic) return false;
    dir = path.join(dir, dynamic);
  }
  return fs.existsSync(path.join(dir, "page.jsx"));
}

test("every page listed for agents exists on the site", () => {
  for (const section of SECTIONS) {
    for (const page of section.pages) assert.ok(hasRoute(page.path), `no page for ${page.path}`);
  }
});

test("llms.txt stays a short index however many posts there are", () => {
  const text = llmsText(5000);
  assert.ok(text.startsWith("# FinBoard\n"));
  assert.ok(text.length < 30000, `llms.txt is ${text.length} characters`);
  assert.match(text, /\/blog\/llms\.txt/);
  assert.match(text, /https:\/\/mcp\.finboard\.ai\/mcp/);
});

test("the blog index lists each article on one line", () => {
  const text = blogLlmsText([{ title: "Close\n faster", slug: "close-faster", excerpt: "How  to\nclose." }]);
  assert.match(text, /- \[Close faster\]\(https:\/\/finboard\.ai\/blog\/close-faster\) — How to close\./);
});

test("the Markdown home page carries pricing and no HTML", () => {
  const markdown = homeMarkdown();
  assert.ok(markdown.startsWith("# "));
  assert.ok(markdown.includes(PRICE_PER_ENTITY));
  assert.doesNotMatch(markdown, /<\/?[a-z]+[^>]*>/i);
  assert.equal(pricingInfo().plans[0].price, PRICE_PER_ENTITY);
});

test("the Markdown 404 points to the index and cannot be broken out of", () => {
  const markdown = notFoundMarkdown("/nope`\n# injected");
  assert.match(markdown, /https:\/\/finboard\.ai\/llms\.txt/);
  assert.ok(!markdown.includes("\n# injected"));
});

test("search ranks a title match first and returns nothing for no match", () => {
  const index = pageIndex();
  assert.equal(searchIndex(index, "consolidation", 3)[0].url, "https://finboard.ai/products/consolidation");
  assert.deepEqual(searchIndex(index, "zzzz", 3), []);
  assert.deepEqual(searchIndex(index, "", 3), []);
});

test("the discovery catalog points at this site and the MCP server", () => {
  const catalog = ardCatalog();
  assert.equal(catalog.entries[0].url, "https://mcp.finboard.ai/mcp");
  for (const entry of catalog.entries) {
    assert.ok(entry.identifier.startsWith("urn:air:finboard.ai:"));
    assert.equal(entry.trustManifest.identity, "https://finboard.ai");
  }
});

// ---- Site content API, documentation MCP server and in-page tools ----------

const {
  API, PROBLEM_TYPE, apiProblem, docsMcpToolList, handleMcpMessage, openApiSpec, productList, searchInput, webMcpScript,
} = await import("../src/lib/agentApi.mjs");

test("search input is checked and says which parameter is wrong", () => {
  assert.deepEqual(searchInput(" close ", null), { query: "close", limit: 5, offset: 0 });
  assert.equal(searchInput("close", null, "nope").parameter, "cursor");
  assert.equal(searchInput("close", "2", "o2").offset, 2);
  assert.equal(searchInput("", null).parameter, "q");
  assert.equal(searchInput("close", "99").parameter, "limit");
  assert.equal(searchInput("close", "2.5").parameter, "limit");
});

test("an API error is a problem document with a stable code", async () => {
  const response = apiProblem(503, "content_unavailable", "Try again shortly.");
  assert.equal(response.headers.get("content-type"), PROBLEM_TYPE);
  assert.equal(response.headers.get("retry-after"), "30");
  assert.equal((await response.json()).code, "content_unavailable");
});

test("the OpenAPI document describes every operation and error", () => {
  const spec = openApiSpec();
  const operations = Object.values(spec.paths).map((item) => item.get);
  assert.equal(new Set(operations.map((operation) => operation.operationId)).size, 3);
  for (const operation of operations) {
    assert.ok(operation.description.length > 20);
    for (const [status, response] of Object.entries(operation.responses)) {
      assert.deepEqual(Object.keys(response.content), [status === "200" ? "application/json" : PROBLEM_TYPE]);
    }
  }
  assert.equal(spec.servers[0].url, API.baseUrl);
});

test("the documentation MCP server lists its tools, answers calls and explains mistakes", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json(pageIndex()));
  const origin = "https://docs-mcp.test";
  const call = (name, args) => handleMcpMessage({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, origin);
  assert.equal(docsMcpToolList().length, 3);
  assert.equal((await handleMcpMessage({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, origin)).result.serverInfo.name, "finboard-site");
  const found = await call("search_finboard_site", { query: "consolidation", limit: 1 });
  assert.equal(found.result.structuredContent.results[0].url, "https://finboard.ai/products/consolidation");
  assert.equal((await call("get_finboard_pricing")).result.structuredContent.plans[0].price, PRICE_PER_ENTITY);
  assert.equal((await call("list_finboard_products")).result.structuredContent.products.length, productList().length);
  assert.equal((await call("search_finboard_site", {})).result.isError, true);
  assert.equal((await call("nope")).error.code, -32602);
  assert.equal(await handleMcpMessage({ jsonrpc: "2.0", method: "notifications/initialized" }, origin), null);
});

test("the in-page tools script is valid JavaScript that registers five tools on document.modelContext", () => {
  const script = webMcpScript();
  assert.doesNotThrow(() => new Function(script));
  assert.match(script, /document\.modelContext\.registerTool\(tool\)/);
  const registered = [];
  const document = { modelContext: { registerTool: (tool) => registered.push(tool) } };
  new Function("document", "navigator", "window", script)(document, {}, {});
  assert.deepEqual(registered.map((tool) => tool.name), ["search_site", "get_pricing", "list_products", "start_free_trial", "book_demo"]);
  assert.equal(JSON.parse(registered[1].execute().content[0].text).plans[0].price, PRICE_PER_ENTITY);
});

// ---- Rate limit --------------------------------------------------------------

const { RATE_LIMIT, rateLimited, takeRequest } = await import("../src/lib/rateLimit.mjs");

test("the rate limit counts down, refuses past the limit and starts again after the window", () => {
  const start = 1_000_000;
  assert.deepEqual(takeRequest("client-a", start), { allowed: true, remaining: RATE_LIMIT.requests - 1, reset: RATE_LIMIT.windowSeconds });
  for (let made = 1; made < RATE_LIMIT.requests; made += 1) takeRequest("client-a", start + made);
  assert.deepEqual(takeRequest("client-a", start + 30_000), { allowed: false, remaining: 0, reset: 30 });
  assert.equal(takeRequest("client-b", start + 30_000).allowed, true);
  assert.equal(takeRequest("client-a", start + RATE_LIMIT.windowSeconds * 1000).allowed, true);
});

test("API answers carry RateLimit headers, and a client over the limit gets 429 with Retry-After", async () => {
  const handler = rateLimited(() => Response.json({ ok: true }));
  const request = () => handler(new Request("https://finboard.ai/api/v1/pricing", { headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" } }));
  const first = await request();
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("ratelimit-remaining"), String(RATE_LIMIT.requests - 1));
  assert.equal(first.headers.get("cache-control"), "no-store");
  let last = first;
  for (let made = 1; made <= RATE_LIMIT.requests; made += 1) last = await request();
  assert.equal(last.status, 429);
  assert.equal(last.headers.get("content-type"), PROBLEM_TYPE);
  assert.ok(Number(last.headers.get("retry-after")) > 0);
  assert.equal((await last.json()).code, "rate_limited");
});

// ---- Search paging and the MCP Apps pricing view ----------------------------

const { decodeCursor, searchPage } = await import("../src/lib/agentContent.mjs");

test("search paging walks every match once and ends with a null cursor", () => {
  const index = pageIndex();
  const all = searchIndex(index, "reporting", 1000);
  assert.ok(all.length > 3);
  const seen = [];
  let offset = 0;
  for (let page = 0; page < 1000; page += 1) {
    const { results, nextCursor } = searchPage(index, "reporting", 2, offset);
    seen.push(...results.map((hit) => hit.url));
    if (nextCursor === null) break;
    offset = decodeCursor(nextCursor);
  }
  assert.deepEqual(seen, all.map((hit) => hit.url));
  assert.equal(decodeCursor("12"), undefined);
});

test("the pricing tool is linked to a view the documentation MCP server can list and read", async () => {
  const origin = "https://docs-mcp-app.test";
  const send = (method, params) => handleMcpMessage({ jsonrpc: "2.0", id: 1, method, params }, origin);
  const uri = docsMcpToolList().find((tool) => tool.name === "get_finboard_pricing")._meta.ui.resourceUri;
  assert.match(uri, /^ui:\/\//);
  const listed = (await send("resources/list")).result.resources;
  assert.equal(listed[0].uri, uri);
  assert.equal(listed[0].mimeType, "text/html;profile=mcp-app");
  const view = (await send("resources/read", { uri })).result.contents[0];
  assert.equal(view.mimeType, "text/html;profile=mcp-app");
  assert.ok(view.text.startsWith("<!DOCTYPE html>"));
  assert.ok(view.text.includes(PRICE_PER_ENTITY));
  assert.doesNotMatch(view.text, /src=|href="http/);
  assert.equal((await send("resources/read", { uri: "ui://nope" })).error.code, -32002);
});
