import { apiJson, apiOptions } from "@/lib/agentApi.mjs";
import { pricingInfo } from "@/lib/agentContent.mjs";

/** Current plans. Documented at /developers and in /openapi.json. */
export function GET() {
  return apiJson(pricingInfo());
}

export const OPTIONS = apiOptions;
