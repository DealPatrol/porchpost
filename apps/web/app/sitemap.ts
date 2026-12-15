import { base } from "./site";
export default function sitemap() {
  return ["", "/pricing", "/docs", "/onboarding", "/privacy", "/terms"].map((path) => ({
    url: new URL(path, base).href,
  }));
}
