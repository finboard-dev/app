export declare const DEFAULT_BASE_URL: string;

export type SearchHit = { url: string; title: string; description: string; kind: "page" | "article" };
export type SearchResults = { results: SearchHit[]; nextCursor?: string | null };
export type Product = { name: string; url: string; description: string };
export type Pricing = { currency: "USD"; plans: { name: string; price: string; interval: string; trial?: string; detail?: string }[]; pricingUrl: string; startTrialUrl: string; bookDemoUrl: string };

export declare class FinBoardApiError extends Error {
  status: number;
  /** Stable machine-readable code, for example "invalid_parameter" or "rate_limited". */
  code: string;
  detail: string;
  parameter?: string;
  /** Seconds to wait before retrying, when the API said so. */
  retryAfter?: number;
}

export type ClientOptions = { baseUrl?: string; fetch?: typeof fetch };
export type Client = {
  search(query: string, options?: { limit?: number; cursor?: string }): Promise<SearchResults>;
  listProducts(): Promise<{ products: Product[] }>;
  getPricing(): Promise<Pricing>;
};
export declare function createClient(options?: ClientOptions): Client;
