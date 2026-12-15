import { base } from "./site";
export default function sitemap() {
  return ["", "/pricing", "/docs", "/onboarding"].map((path) => ({
    url: new URL(path, base).href,
  }));
}
