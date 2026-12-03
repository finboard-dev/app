# finboard

Official SDK and command-line tool for the FinBoard Site Content API. It lets a program, a script or an AI agent read what is on [finboard.ai](https://finboard.ai): search the site, list the products and get current pricing.

It reads the public website only. It does not reach a company's financial data; for that, connect the FinBoard MCP server at https://mcp.finboard.ai/mcp.

No API key is needed. No dependencies. Node 18 or newer.

## Command line

```sh
npx finboard search consolidation
npx finboard products
npx finboard pricing
npx finboard pricing --json
```

Add `--json` to any command for the raw API answer. `finboard --help` lists everything.

## In code

```sh
npm install finboard
```

```js
import { createClient, FinBoardApiError } from "finboard";

const client = createClient();

const { results, nextCursor } = await client.search("consolidation", { limit: 5 });
const more = nextCursor ? await client.search("consolidation", { limit: 5, cursor: nextCursor }) : null;
const extra = await client.listProducts();
const pricing = await client.getPricing();
```

Errors are thrown as `FinBoardApiError` with a stable `code` (for example `invalid_parameter` or `rate_limited`), the HTTP `status`, a `detail` that says what to fix, and `retryAfter` in seconds when the API asks you to wait.

## Limits

The API allows 60 requests per minute for each client address.

## Links

- API documentation: https://finboard.ai/developers
- OpenAPI description: https://finboard.ai/openapi.json
- Contact: https://finboard.ai/contact
