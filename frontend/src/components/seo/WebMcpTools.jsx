"use client";

import { useEffect } from "react";

/**
 * WebMCP: registers this site's actions as tools a browser agent can call
 * (https://webmachinelearning.github.io/webmcp/). Browsers without the API
 * skip it. The data comes in as props from the server layout, so no site
 * content is bundled here.
 */
const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] });
const failure = (message) => ({ ...text(message), isError: true });
const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };
const SEARCH_LIMIT = 8;

export default function WebMcpTools({ pricing, products, indexPath, startPath, demoUrl }) {
  useEffect(() => {
    // document is the current entry point; older builds expose the same API on navigator.
    // Written without optional chaining on purpose: the build rewrites `?.` into
    // temporary variables, and scanners then cannot see the registerTool calls.
    if (!document.modelContext && !navigator.modelContext) return undefined;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let index;
    const tools = [
      {
        name: "search_site",
        description: "Search finboard.ai pages and blog articles by topic. Returns titles, URLs and short descriptions, best match first.",
        inputSchema: {
          type: "object", required: ["query"], additionalProperties: false,
          properties: { query: { type: "string", description: "Words to look for, such as \"consolidation\" or \"month-end close checklist\"." } },
        },
        annotations: { readOnlyHint: true },
        execute: async ({ query }) => {
          if (typeof query !== "string" || query.trim().length < 2) return failure("query is required: pass at least 2 characters.");
          try {
            index ??= fetch(indexPath).then((response) => {
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              return response.json();
            });
            const { searchIndex } = await import("@/lib/agentContent.mjs");
            return text({ results: searchIndex(await index, query, SEARCH_LIMIT) });
          } catch {
            index = undefined;
            return failure("Search is unavailable right now. Try again shortly.");
          }
        },
      },
      {
        name: "get_pricing",
        description: "Get FinBoard's plans, prices in US dollars and free trial terms, with links to start a trial or book a demo.",
        inputSchema: NO_INPUT,
        annotations: { readOnlyHint: true },
        execute: () => text(pricing),
      },
      {
        name: "list_products",
        description: "List FinBoard's products (month-end close, consolidation, analytics, FP&A, procure-to-pay, order-to-cash) with a one-line summary and page URL each.",
        inputSchema: NO_INPUT,
        annotations: { readOnlyHint: true },
        execute: () => text({ products }),
      },
      {
        name: "start_free_trial",
        description: "Go to the free trial page in this tab. The person installs the FinBoard add-on for Google Sheets and connects QuickBooks Online there.",
        inputSchema: NO_INPUT,
        execute: () => {
          window.location.assign(startPath);
          return text(`Opening ${startPath}`);
        },
      },
      {
        name: "book_demo",
        description: "Go to FinBoard's demo booking calendar in this tab. The person picks a time and confirms the booking themselves.",
        inputSchema: NO_INPUT,
        execute: () => {
          window.location.assign(demoUrl);
          return text(`Opening ${demoUrl}`);
        },
      },
    ];
    tools.forEach((tool) => {
      try {
        if (document.modelContext) document.modelContext.registerTool(tool, options);
        else navigator.modelContext.registerTool(tool, options);
      } catch { /* already registered, or the browser rejected it */ }
    });
    return () => controller.abort();
  }, [pricing, products, indexPath, startPath, demoUrl]);
  return null;
}
