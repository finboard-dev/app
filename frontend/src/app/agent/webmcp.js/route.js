import { webMcpScript } from "@/lib/agentApi.mjs";

export const dynamic = "force-static";

/** The in-page tools script for browser agents. The root layout loads it. */
export function GET() {
  return new Response(webMcpScript(), { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
}
