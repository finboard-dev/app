import { apiJson, apiOptions, productList } from "@/lib/agentApi.mjs";
import { rateLimited } from "@/lib/rateLimit.mjs";

/** FinBoard's products. Documented at /developers and in /openapi.json. */
export const GET = rateLimited(() => apiJson({ products: productList() }));

export const OPTIONS = apiOptions;
