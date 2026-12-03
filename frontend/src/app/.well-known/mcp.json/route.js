import { docsMcpManifest } from "@/lib/agentApi.mjs";

export const dynamic = "force-static";

/** Describes the documentation MCP server (/api/mcp) to agents that look here. */
export function GET() {
  return Response.json(docsMcpManifest());
}
