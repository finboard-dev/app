"use client";

import React from "react";
import Link from "next/link";
import { Code, DocsPage, H2, LINK, P, UL } from "@/views/AgentDocsParts";
import {
  CONTACT_EMAIL, DEVELOPERS_PATH, MCP_CAN, MCP_CANNOT, MCP_REGISTRY_NAME, MCP_REGISTRY_URL, MCP_URL,
} from "@/lib/agentContent.mjs";
import { START_PATH } from "@/data/trial";

export default function McpPage() {
  return (
    <DocsPage testId="mcp-page" title="FinBoard MCP server">
      <P>
        The FinBoard MCP server connects an AI assistant such as Claude or ChatGPT to the financials of a QuickBooks
        Online company. The assistant asks FinBoard for the numbers instead of reading exported spreadsheets, so the
        figures it quotes match the FinBoard dashboard.
      </P>

      <H2>Connect</H2>
      <P>
        Server URL: <Code>{MCP_URL}</Code>
      </P>
      <UL items={[
        "Transport: Streamable HTTP, using the Model Context Protocol (MCP).",
        "Sign-in: OAuth 2.1 with PKCE. You sign in with QuickBooks and choose the company to connect. There are no API keys to create or copy.",
        "In your assistant, add a custom connector (also called a remote MCP server) and paste the server URL. The assistant opens the QuickBooks sign-in for you.",
        <>Name in the <a href={MCP_REGISTRY_URL} target="_blank" rel="noreferrer" className={LINK}>official MCP Registry</a>: <Code>{MCP_REGISTRY_NAME}</Code>.</>,
      ]} />
      <P>
        New to FinBoard? Connecting creates your FinBoard workspace for that QuickBooks company. You can also{" "}
        <Link href={START_PATH} className={LINK}>start a free trial</Link> first.
      </P>

      <H2>What an assistant can do</H2>
      <UL items={MCP_CAN} />

      <H2>What it cannot do</H2>
      <UL items={MCP_CANNOT} />
      <P>
        The server says so itself: an assistant can call its <Code>finboard_capabilities</Code> tool to check before it
        attempts something, and it is told not to improvise a forecast from past figures.
      </P>

      <H2>Access and safety</H2>
      <UL items={[
        "An assistant sees only the QuickBooks companies of the account that signed in. The company and organization come from the sign-in, never from what the assistant asks for.",
        "Tools that read data are marked read-only. A tool that changes something is marked as such, shows a preview and needs a confirmation before it runs.",
        "Tool calls are recorded in an audit log.",
      ]} />

      <H2>Help</H2>
      <P>
        Questions or a capability you need: <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>{CONTACT_EMAIL}</a>. Other
        ways for developers and agents to use FinBoard are on the <Link href={DEVELOPERS_PATH} className={LINK}>developers page</Link>.
      </P>
    </DocsPage>
  );
}
