import assert from "node:assert/strict";
import test from "node:test";

import { run, parseArgs } from "../cli.js";
import { createClient, DEFAULT_BASE_URL, FinBoardApiError } from "../index.js";

const calls = [];
/** A stand-in for the API: answers from fixed data and records the addresses asked for. */
const fakeFetch = async (url) => {
  calls.push(String(url));
  const { pathname, searchParams } = new URL(url);
  const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
  if (pathname.endsWith("/search")) {
    if (searchParams.get("q") === "too many") return json({ code: "rate_limited", detail: "Too many requests.", status: 429 }, 429, { "Retry-After": "12" });
    return json({ results: [{ url: "https://finboard.ai/pricing", title: "Pricing", description: "Plans.", kind: "page" }], nextCursor: searchParams.get("cursor") ? null : "o1" });
  }
  if (pathname.endsWith("/pages")) return json({ url: "https://finboard.ai/pricing", title: "Pricing", markdown: "# Pricing" });
  if (pathname.endsWith("/products")) return json({ products: [{ name: "Consolidation", url: "https://finboard.ai/products/consolidation", description: "Group reporting." }] });
  if (pathname.endsWith("/pricing")) return json({ currency: "USD", plans: [{ name: "Standard", price: "$50", interval: "per month", features: ["One"] }], addOns: [], pricingUrl: "https://finboard.ai/pricing", signupUrl: "https://x", startTrialUrl: "https://x", bookDemoUrl: "https://y" });
  return json({ code: "not_found", detail: "No such route." }, 404);
};

test("the client calls the right addresses and returns the answers", async () => {
  const client = createClient({ fetch: fakeFetch });
  const found = await client.search(" pricing ", { limit: 3, cursor: "o2" });
  assert.equal(found.results[0].title, "Pricing");
  const asked = new URL(calls.at(-1));
  assert.ok(String(asked).startsWith(DEFAULT_BASE_URL + "/search"));
  assert.deepEqual([asked.searchParams.get("q"), asked.searchParams.get("limit"), asked.searchParams.get("cursor")], ["pricing", "3", "o2"]);
  assert.equal((await client.listProducts()).products[0].name, "Consolidation");
  assert.ok(calls.at(-1).endsWith("/products"));
  assert.equal((await client.getPricing()).currency, "USD");
  assert.throws(() => client.search("a"), TypeError);
});

test("an error answer becomes a typed error with the code and the wait time", async () => {
  const client = createClient({ fetch: fakeFetch });
  await assert.rejects(client.search("too many"), (error) => {
    assert.ok(error instanceof FinBoardApiError);
    assert.deepEqual([error.status, error.code, error.retryAfter], [429, "rate_limited", 12]);
    return true;
  });
});

test("the command line prints results, explains mistakes and returns exit codes", async () => {
  const out = [];
  const err = [];
  const io = { print: (line) => out.push(line), printError: (line) => err.push(line), fetch: fakeFetch };
  assert.equal(await run(["search", "pricing", "--limit", "1"], io), 0);
  assert.match(out[0], /Pricing\n  https:\/\/finboard\.ai\/pricing/);
  assert.match(out[1], /--cursor o1/);
  assert.equal(await run(["products"], io), 0);
  assert.match(out.at(-1), /Consolidation/);
  assert.equal(await run(["pricing"], io), 0);
  assert.equal(await run(["pricing", "--json"], io), 0);
  assert.equal(JSON.parse(out.at(-1)).currency, "USD");
  assert.equal(await run(["search", "too", "many"], io), 1);
  assert.match(err.at(-1), /rate_limited, HTTP 429/);
  assert.equal(await run(["--help"], io), 0);
  assert.match(out.at(-1), /Usage:/);
  assert.equal(await run(["search", "x", "--limit"], io), 1);
  assert.deepEqual(parseArgs(["search", "law", "firms", "--limit=2", "--json"]), { command: "search", positional: ["law", "firms"], flags: { limit: "2", json: true } });
});
