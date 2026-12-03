"use client";

import React from "react";
import Link from "next/link";
import { Code, DocsPage, H2, LINK, P, UL } from "@/views/AgentDocsParts";
import { BLOG_LLMS_PATH, CONTACT_EMAIL, MCP_DOCS_PATH, MCP_URL } from "@/lib/agentContent.mjs";
import { SHEETS_ADDON_URL, START_PATH } from "@/data/trial";

export default function DevelopersPage() {
  return (
    <DocsPage testId="developers-page" title="FinBoard for developers">
      <P>
        This page lists what developers and AI agents can use to work with FinBoard today, and what does not exist, so
        you do not have to guess.
      </P>

      <H2>MCP server</H2>
      <P>
        The way to reach a company&apos;s financials from code or from an AI assistant is the FinBoard MCP server at{" "}
        <Code>{MCP_URL}</Code>. It uses OAuth 2.1 with a QuickBooks sign-in, so there are no API keys.{" "}
        <Link href={MCP_DOCS_PATH} className={LINK}>Read the MCP server documentation</Link>.
      </P>

      <H2>Quickstart</H2>
      <UL items={[
        <>In an MCP client such as Claude or ChatGPT, add a custom connector with the URL <Code>{MCP_URL}</Code>.</>,
        "Sign in with QuickBooks when the client opens the sign-in page, and pick the company.",
        "Ask for a profit and loss, balance sheet or cash flow statement for a period. The client calls FinBoard and gets the governed figures.",
      ]} />

      <H2>Google Sheets add-on</H2>
      <P>
        For spreadsheets, the <a href={SHEETS_ADDON_URL} target="_blank" rel="noreferrer" className={LINK}>FinBoard add-on for Google Sheets</a>{" "}
        pulls QuickBooks Online reports into a sheet and refreshes them. <Link href={START_PATH} className={LINK}>Start a free trial</Link> to use it.
      </P>

      <H2>Machine-readable site files</H2>
      <UL items={[
        <><a href="/llms.txt" className={LINK}>/llms.txt</a>: an index of this site for AI agents, with when to use FinBoard.</>,
        <><a href={BLOG_LLMS_PATH} className={LINK}>{BLOG_LLMS_PATH}</a>: every blog article with a one-line summary.</>,
        <>The home page as Markdown: request <Code>https://finboard.ai/</Code> with the header <Code>Accept: text/markdown</Code>.</>,
        <><a href="/.well-known/ard.json" className={LINK}>/.well-known/ard.json</a>: a catalog of FinBoard&apos;s resources for agents.</>,
        <><a href="/sitemap.xml" className={LINK}>/sitemap.xml</a>: every page.</>,
      ]} />

      <H2>What does not exist</H2>
      <UL items={[
        "A public REST API or API keys. Access to financial data goes through the MCP server.",
        "An SDK or a command-line tool.",
        "A public test environment. To try the MCP server safely, connect a QuickBooks company you use for testing.",
      ]} />

      <H2>Help</H2>
      <P>
        Tell us what you are building at <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>{CONTACT_EMAIL}</a>.
      </P>
    </DocsPage>
  );
}
