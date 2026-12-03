import { getAllPosts } from "@/lib/blog";
import { pageIndex } from "@/lib/agentContent.mjs";
import { SITE_URL } from "@/lib/seo";

// The site's pages and blog articles as one search list, written at build
// time. The in-page search tool for browser agents reads it.

export const dynamic = "force-static";

const oneLine = (text) => String(text || "").replace(/\s+/g, " ").trim();

export function GET() {
  const posts = getAllPosts().map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`, title: oneLine(post.title), description: oneLine(post.excerpt), kind: "article",
  }));
  return Response.json([...pageIndex(), ...posts], { headers: { "X-Robots-Tag": "noindex" } });
}
