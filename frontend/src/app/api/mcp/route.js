import { handleMcpMessage, mcpParseError } from "@/lib/agentApi.mjs";

/**
 * Read-only documentation MCP server for this site (Streamable HTTP,
 * stateless). It answers from the public website only. The product MCP server,
 * which reaches financial data, is mcp.finboard.ai.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};
const MAX_BODY_BYTES = 64 * 1024;
const json = (body, status = 200) => Response.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store" } });

export async function POST(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json(mcpParseError(), 413);
  let message;
  try { message = JSON.parse(text); } catch { return json(mcpParseError(), 400); }
  const { origin } = new URL(request.url);
  if (Array.isArray(message)) {
    const replies = (await Promise.all(message.map((item) => handleMcpMessage(item, origin)))).filter((answer) => answer !== null);
    return replies.length ? json(replies) : new Response(null, { status: 202, headers: CORS });
  }
  const answer = await handleMcpMessage(message, origin);
  return answer === null ? new Response(null, { status: 202, headers: CORS }) : json(answer);
}

/** This server never pushes messages, so there is no event stream to open. */
export function GET() {
  return json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed: send JSON-RPC messages with POST. This server does not offer an event stream." } }, 405);
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
