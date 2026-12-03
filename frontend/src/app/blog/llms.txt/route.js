import { getAllPosts } from "@/lib/blog";
import { blogLlmsText } from "@/lib/agentContent.mjs";

// Every blog article, one line each. Derived from content/blog at build time,
// so publishing a post updates it with no manual edit.

export const dynamic = "force-static";

export function GET() {
  return new Response(blogLlmsText(getAllPosts()), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
