import { apiJson, apiOptions, productList } from "@/lib/agentApi.mjs";

/** FinBoard's products. Documented at /developers and in /openapi.json. */
export function GET() {
  return apiJson({ products: productList() });
}

export const OPTIONS = apiOptions;
