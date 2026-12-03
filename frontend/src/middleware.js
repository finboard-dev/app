import { NextResponse } from "next/server";

import { homeMarkdown, notFoundMarkdown } from "@/lib/agentContent.mjs";

/**
 * Markdown for AI agents. Runs only for requests whose Accept header names
 * `text/markdown` (see `config.matcher`), so browsers and crawlers that ask
 * for HTML never pass through here.
 *
 * - The home page is answered as Markdown.
 * - A path that does not exist is answered with a Markdown 404.
 * - Every other page passes through and is served as HTML.
 */
const MARKDOWN = "text/markdown";
const HEADERS = { "Content-Type": `${MARKDOWN}; charset=utf-8`, Vary: "Accept" };
const EXISTS_TIMEOUT_MS = 4000;

/** Quality of one media type in an Accept header: 0 when it is absent. */
function quality(accept, type) {
  for (const part of accept.split(",")) {
    const [name, ...params] = part.trim().toLowerCase().split(";").map((piece) => piece.trim());
    if (name !== type) continue;
    const q = params.find((param) => param.startsWith("q="));
    const value = q === undefined ? 1 : Number(q.slice(2));
    return Number.isFinite(value) ? value : 0;
  }
  return 0;
}

/** Markdown wins only when the client ranks it above HTML, so a browser-like header keeps getting HTML. */
export function prefersMarkdown(accept) {
  const markdown = quality(accept, MARKDOWN);
  return markdown > 0 && markdown > quality(accept, "text/html");
}

/** Asks this site for the same path as HTML. That request does not name Markdown, so it skips this middleware. */
async function isMissing(request) {
  try {
    const response = await fetch(request.nextUrl, {
      method: "HEAD", redirect: "manual",
      headers: { Accept: "text/html", "User-Agent": request.headers.get("user-agent") ?? "" },
      signal: AbortSignal.timeout(EXISTS_TIMEOUT_MS),
    });
    return response.status === 404;
  } catch {
    return false;
  }
}

export async function middleware(request) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  if (!prefersMarkdown(request.headers.get("accept") ?? "")) return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (pathname === "/") return new NextResponse(homeMarkdown(), { headers: HEADERS });
  if (await isMissing(request)) return new NextResponse(notFoundMarkdown(pathname), { status: 404, headers: HEADERS });
  return NextResponse.next();
}

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/|\\.well-known/).*)",
      has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
    },
  ],
};
