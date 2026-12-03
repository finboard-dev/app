import DevelopersPage from "@/views/DevelopersPage";
import { DEVELOPERS_PATH } from "@/lib/agentContent.mjs";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "FinBoard for Developers | MCP Server, Sheets Add-on and Docs",
  description:
    "What developers and AI agents can use with FinBoard: the MCP server for QuickBooks Online financials, the Google Sheets add-on and machine-readable site files.",
  path: DEVELOPERS_PATH,
});

export default function Page() {
  return <DevelopersPage />;
}
