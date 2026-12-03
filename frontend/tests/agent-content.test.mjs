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
