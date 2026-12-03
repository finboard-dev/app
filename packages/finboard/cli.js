#!/usr/bin/env node
import { createClient, FinBoardApiError } from "./index.js";

const VERSION = "1.0.0";
const HELP = `finboard ${VERSION}: read finboard.ai from the command line.

Usage:
  finboard search <words> [--limit <1-20>] [--cursor <cursor>]   Search pages and blog articles
  finboard products                                         List the products
  finboard pricing                                          Show plans and prices

Options:
  --json       Print the API answer as JSON
  --base-url   Use another API address (for testing)
  --help       Show this help
  --version    Show the version

It reads the public website only. It does not reach a company's financial data; for that, connect the FinBoard MCP server at https://mcp.finboard.ai/mcp.
Documentation: https://finboard.ai/developers`;

const VALUE_FLAGS = new Set(["limit", "cursor", "base-url"]);

/** Splits arguments into the command, its positional values and its flags. */
export function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const [name, inline] = arg.slice(2).split("=", 2);
    if (VALUE_FLAGS.has(name)) {
      const value = inline ?? argv[i += 1];
      if (value === undefined) throw new TypeError(`--${name} needs a value.`);
      flags[name] = value;
    } else flags[name] = true;
  }
  return { command: positional.shift(), positional, flags };
}

/** Runs one command. Returns the process exit code. */
export async function run(argv, { print = console.log, printError = console.error, fetch: fetchFn } = {}) {
  const fail = (message) => { printError(message); return 1; };
  let parsed;
  try { parsed = parseArgs(argv); } catch (error) { return fail(error.message); }
  const { command, positional, flags } = parsed;
  if (flags.version) { print(VERSION); return 0; }
  if (flags.help || !command || command === "help") { print(HELP); return 0; }
  const client = createClient({ ...(flags["base-url"] ? { baseUrl: flags["base-url"] } : {}), ...(fetchFn ? { fetch: fetchFn } : {}) });
  try {
    return (await handle(command, positional, flags, client, (text) => { print(text); }, fail)) ?? 0;
  } catch (error) {
    if (error instanceof FinBoardApiError) {
      return fail(`${error.detail}${error.retryAfter ? ` Retry after ${error.retryAfter} seconds.` : ""} (${error.code}, HTTP ${error.status})`);
    }
    if (error instanceof TypeError) return fail(error.message);
    return fail(`Could not reach finboard.ai: ${error.message}`);
  }
}

async function handle(command, positional, flags, client, print, fail) {
  switch (command) {
    case "search": {
      const query = positional.join(" ");
      if (query.trim().length < 2) return fail("finboard search needs at least 2 characters, for example: finboard search consolidation");
      const limit = flags.limit === undefined ? undefined : Number(flags.limit);
      const answer = await client.search(query, { limit, cursor: flags.cursor });
      if (flags.json) return print(JSON.stringify(answer, null, 2));
      if (!answer.results.length) return print("No results.");
      print(answer.results.map((hit) => `${hit.title}\n  ${hit.url}\n  ${hit.description}`).join("\n\n"));
      if (answer.nextCursor) print(`\nMore results: add --cursor ${answer.nextCursor}`);
      return;
    }
    case "products": {
      const answer = await client.listProducts();
      if (flags.json) return print(JSON.stringify(answer, null, 2));
      return print(answer.products.map((product) => `${product.name}\n  ${product.url}\n  ${product.description}`).join("\n\n"));
    }
    case "pricing": {
      const pricing = await client.getPricing();
      if (flags.json) return print(JSON.stringify(pricing, null, 2));
      print(pricing.plans.map((plan) => `${plan.name}: ${plan.price} ${plan.interval}${plan.trial ? `\n  ${plan.trial}` : ""}${plan.detail ? `\n  ${plan.detail}` : ""}`).join("\n\n"));
      return print(`\nStart free trial: ${pricing.startTrialUrl}\nBook a demo: ${pricing.bookDemoUrl}\nPricing page: ${pricing.pricingUrl}`);
    }
    default:
      return fail(`Unknown command: ${command}. Run "finboard --help" for the commands.`);
  }
}

// Run only when started as a program, not when a test imports this file.
const startedDirectly = process.argv[1] && import.meta.url === new URL(`file://${(await import("node:fs")).realpathSync(process.argv[1])}`).href;
if (startedDirectly) process.exitCode = await run(process.argv.slice(2));
