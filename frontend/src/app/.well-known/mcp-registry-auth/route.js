export const dynamic = "force-static";

// Proves to the official MCP Registry (registry.modelcontextprotocol.io) that
// this domain owns the `ai.finboard/*` server names. The value is a public
// key; the matching private key is not in this repository.
const PROOF = "v=MCPv1; k=ed25519; p=Rhrcq56buMECnNkfTimu6aKwSHBYIx7vvgH9I0zBo2w=";

export function GET() {
  return new Response(`${PROOF}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
