import { apiJson, apiOptions } from "@/lib/agentApi.mjs";
import { pricingInfo } from "@/lib/agentContent.mjs";
import { rateLimited } from "@/lib/rateLimit.mjs";

/** Current plans. Documented at /developers and in /openapi.json. */
export const GET = rateLimited(() => apiJson(pricingInfo()));

export const OPTIONS = apiOptions;
