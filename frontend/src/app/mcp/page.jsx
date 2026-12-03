import McpPage from "@/views/McpPage";
import { MCP_DOCS_PATH } from "@/lib/agentContent.mjs";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "FinBoard MCP Server | QuickBooks Financials for Claude and ChatGPT",
  description:
    "Connect Claude, ChatGPT or another AI assistant to a QuickBooks Online company's financials with the FinBoard MCP server. OAuth sign-in, no API keys.",
  path: MCP_DOCS_PATH,
});

export default function Page() {
  return <McpPage />;
}
