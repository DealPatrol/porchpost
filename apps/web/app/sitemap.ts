import { base } from "./site";
import { tradePages } from "./lib/trades";
export default function sitemap() {
  return [
    "",
    "/pricing",
    ...tradePages.map((t) => `/${t.slug}`),
    "/docs",
    "/onboarding",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: new URL(path, base).href,
  }));
}
