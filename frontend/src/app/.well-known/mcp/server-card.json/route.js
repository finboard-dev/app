import { docsMcpServerCard } from "@/lib/agentApi.mjs";

export const dynamic = "force-static";

export function GET() {
  return Response.json(docsMcpServerCard());
}
