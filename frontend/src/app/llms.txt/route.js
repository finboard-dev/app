import { getAllPosts } from "@/lib/blog";
import { llmsText } from "@/lib/agentContent.mjs";

// Build-generated llms.txt. The sections are authored in lib/agentContent.mjs.
// Blog articles are listed in /blog/llms.txt, so this index stays well under
// the 30,000 characters agents read reliably however many posts are published.

export const dynamic = "force-static";

export function GET() {
  return new Response(llmsText(getAllPosts().length), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
