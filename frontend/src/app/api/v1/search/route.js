import { UNAVAILABLE, apiJson, apiOptions, apiProblem, readSiteIndex, searchInput } from "@/lib/agentApi.mjs";
import { searchIndex } from "@/lib/agentContent.mjs";
import { rateLimited } from "@/lib/rateLimit.mjs";

/** Search the site. Documented at /developers and in /openapi.json. */
async function answer(request) {
  const url = new URL(request.url);
  const input = searchInput(url.searchParams.get("q"), url.searchParams.get("limit"));
  if (input.error) return apiProblem(400, "invalid_parameter", input.error, input.parameter);
  try {
    return apiJson({ results: searchIndex(await readSiteIndex(url.origin), input.query, input.limit) });
  } catch {
    return apiProblem(503, "content_unavailable", UNAVAILABLE);
  }
}

export const GET = rateLimited(answer);
export const OPTIONS = apiOptions;
