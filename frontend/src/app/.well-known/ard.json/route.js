import { ardCatalog } from "@/lib/agentContent.mjs";

export const dynamic = "force-static";

export function GET() {
  return Response.json(ardCatalog());
}
