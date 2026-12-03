"use client";

import React from "react";
import Link from "next/link";
import { Code, DocsPage, H2, LINK, P, UL } from "@/views/AgentDocsParts";
import { BLOG_LLMS_PATH, CONTACT_EMAIL, MCP_DOCS_PATH, MCP_URL } from "@/lib/agentContent.mjs";
import { API, API_PATH, DEPRECATION_TEXT, DOCS_MCP, ERROR_CODE, OPENAPI_PATH, RATE_LIMIT_TEXT, SDK, SEARCH_LIMIT } from "@/lib/agentApi.mjs";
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

      <H2 id="api">Site content API</H2>
      <P>
        The {API.title} is a small REST API over this website&apos;s public content: search the site, list products and
        get current pricing. Every call is a read-only GET that returns JSON. It does not reach a company&apos;s financial
        data; that is the MCP server above.
      </P>
      <UL items={[
        <>Base URL: <Code>{API.baseUrl}</Code></>,
        <>OpenAPI 3.1 description: <a href={OPENAPI_PATH} className={LINK}>{API.openApiUrl}</a></>,
        "Authentication: none. It returns only public website content, so it needs no key, account or token.",
      ]} />
      <P><Code>GET {API_PATH}/search</Code> finds pages and blog articles, best match first.</P>
      <UL items={[
        <><Code>q</Code> (required, 2 to 200 characters): words to look for.</>,
        <><Code>limit</Code> (optional, 1 to {SEARCH_LIMIT.max}, default {SEARCH_LIMIT.default}): how many results to return in one page.</>,
        <><Code>cursor</Code> (optional): to get the next page, pass the <Code>nextCursor</Code> value from the previous answer unchanged. It is <Code>null</Code> on the last page.</>,
        <>Example: <Code>curl -s &apos;{API.baseUrl}/search?q=consolidation&amp;limit=3&apos;</Code></>,
      ]} />
      <P><Code>GET {API_PATH}/products</Code> lists FinBoard&apos;s products with a one-line summary and page URL each.</P>
      <UL items={[<>Example: <Code>curl -s {API.baseUrl}/products</Code></>]} />
      <P><Code>GET {API_PATH}/pricing</Code> returns plans, prices in US dollars and free trial terms.</P>
      <UL items={[<>Example: <Code>curl -s {API.baseUrl}/pricing</Code></>]} />
      <P>
        Errors answer with content type <Code>application/problem+json</Code> (RFC 9457). Use the <Code>code</Code> field
        in programs; <Code>detail</Code> says what to fix. The codes are{" "}
        {ERROR_CODE.map((code, i) => (
          <React.Fragment key={code}>{i ? " and " : ""}<Code>{code}</Code></React.Fragment>
        ))}
        . On <Code>rate_limited</Code> (HTTP 429) or <Code>content_unavailable</Code> (HTTP 503), wait for the seconds
        in the <Code>Retry-After</Code> header and retry.
      </P>
      <P>
        Rate limit: {RATE_LIMIT_TEXT} The count is kept per server, so treat the numbers as close rather than exact.
      </P>
      <P>
        Versioning: the version is in the path. Inside a version we only add fields or endpoints, so ignore fields you
        do not know. A change that would break existing callers gets a new path version.
      </P>
      <P id="deprecation-policy">{DEPRECATION_TEXT}</P>

      <H2 id="sdk">SDK and command-line tool</H2>
      <P>
        The <a className={LINK} href={SDK.npmUrl} target="_blank" rel="noopener noreferrer"><Code>{SDK.name}</Code> package on npm</a>{" "}
        is the official JavaScript and TypeScript SDK for the site content API, and it also installs a{" "}
        <Code>{SDK.name}</Code> command. It has no dependencies and needs Node 18 or newer. Like the API, it reads this
        website only and cannot see any financial data.
      </P>
      <UL items={[
        <>Command line: <Code>npx {SDK.name} search consolidation</Code>, <Code>npx {SDK.name} products</Code>, <Code>npx {SDK.name} pricing --json</Code></>,
        <>Install: <Code>npm install {SDK.name}</Code></>,
        <>In code: <Code>{`import { createClient } from "${SDK.name}"; const client = createClient(); const { results } = await client.search("consolidation");`}</Code></>,
        <>Other calls: <Code>client.listProducts()</Code> and <Code>client.getPricing()</Code>. Errors are thrown as <Code>FinBoardApiError</Code> with the same <Code>code</Code>, the HTTP status and <Code>retryAfter</Code> in seconds when the API asks you to wait.</>,
      ]} />

      <H2>Documentation MCP server</H2>
      <P>
        The same three reads are available over MCP at <Code>{DOCS_MCP.url}</Code> (Streamable HTTP, no sign-in), for
        an assistant that should answer questions about FinBoard from this website. It is separate from the product
        MCP server and cannot see any financial data.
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
        "A REST API or API keys for financial data. Access to a company's figures goes through the product MCP server.",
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
