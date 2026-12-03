/**
 * MCP Apps (https://github.com/modelcontextprotocol/ext-apps): an HTML view a
 * chat app can show in the conversation when the documentation MCP server's
 * pricing tool is called, instead of only text.
 *
 * Plain ES module with relative imports, so node tests can import it.
 */
import { pricingInfo } from "./agentContent.mjs";

export const MCP_APP_MIME = "text/html;profile=mcp-app";
export const PRICING_VIEW = {
  uri: "ui://finboard-site/pricing",
  name: "finboard_pricing",
  title: "FinBoard pricing",
  description: "FinBoard's plans and prices as a small pricing table, with links to start a trial or book a demo.",
};

/** JSON that is safe inside a <script> element. */
const scriptJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * The pricing view. It is self-contained: styles and script are inline and it
 * loads nothing from the network, so it works under the strictest content
 * policy a host applies. It draws the pricing that was current when the site
 * was built, and redraws from the tool result the host sends.
 */
export function pricingViewHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${PRICING_VIEW.title}</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 12px; font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
  h1 { font-size: 15px; margin: 0 0 10px; }
  .plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
  .plan { border: 1px solid color-mix(in srgb, currentColor 22%, transparent); border-radius: 10px; padding: 12px; }
  .plan h2 { font-size: 14px; margin: 0; }
  .price { font-size: 22px; font-weight: 650; margin: 4px 0 0; }
  .muted { opacity: 0.72; font-size: 12.5px; margin: 2px 0 0; }
  .links { margin-top: 12px; display: flex; gap: 14px; flex-wrap: wrap; }
  a { color: inherit; font-weight: 600; }
</style>
</head>
<body>
<h1>${PRICING_VIEW.title}</h1>
<div id="view"></div>
<script>
(() => {
  const view = document.getElementById("view");
  const add = (parent, tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  };
  const link = (parent, text, href) => {
    const node = add(parent, "a", text);
    node.href = href;
    node.target = "_blank";
    node.rel = "noopener";
  };
  function draw(pricing) {
    if (!pricing || !Array.isArray(pricing.plans)) return;
    view.textContent = "";
    const plans = add(view, "div", "", "plans");
    for (const plan of pricing.plans) {
      const card = add(plans, "section", "", "plan");
      add(card, "h2", plan.name);
      add(card, "p", plan.price + " " + plan.interval, "price");
      if (plan.trial) add(card, "p", plan.trial, "muted");
      if (plan.detail) add(card, "p", plan.detail, "muted");
    }
    const links = add(view, "div", "", "links");
    if (pricing.startTrialUrl) link(links, "Start free trial", pricing.startTrialUrl);
    if (pricing.bookDemoUrl) link(links, "Book a demo", pricing.bookDemoUrl);
    if (pricing.pricingUrl) link(links, "Full pricing page", pricing.pricingUrl);
  }
  draw(${scriptJson(pricingInfo())});

  // MCP Apps handshake with the host, over postMessage. Outside a host there is no parent to talk to.
  if (window.parent === window) return;
  const send = (message) => window.parent.postMessage({ jsonrpc: "2.0", ...message }, "*");
  const reportSize = () => send({ method: "ui/notifications/size-changed", params: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight } });
  window.addEventListener("message", (event) => {
    const message = event.data;
    if (!message || message.jsonrpc !== "2.0") return;
    if (message.id === 1 && message.result) {
      send({ method: "ui/notifications/initialized" });
      reportSize();
    }
    if (message.method === "ui/notifications/tool-result" && message.params && message.params.structuredContent) {
      draw(message.params.structuredContent);
      reportSize();
    }
  });
  send({ id: 1, method: "ui/initialize", params: { protocolVersion: "2026-01-26", appInfo: { name: "FinBoard pricing", version: "1.0.0" }, appCapabilities: { availableDisplayModes: ["inline"] } } });
  if (typeof ResizeObserver === "function") new ResizeObserver(reportSize).observe(document.documentElement);
})();
</script>
</body>
</html>
`;
}
