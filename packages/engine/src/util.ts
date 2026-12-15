import type { Business, PostContent } from "./types.js";
import { normalizeHashtags } from "./xai.js";

/** "Round Rock" -> "RoundRock" for hashtags. */
export function tagify(text: string): string {
  return text
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join("");
}

export const TRADE_LABEL: Record<Business["trade"], string> = {
  lawn: "lawn care",
  hvac: "heating & cooling",
  roofing: "roofing",
  cleaning: "cleaning",
};

/** Primary service keyword for a business (first service, or the trade label). */
export function primaryService(business: Business): string {
  return business.services.find((s) => s.trim() !== "")?.trim() ?? TRADE_LABEL[business.trade];
}

/** Local-SEO hashtags: town, town+trade, services. */
export function localHashtags(business: Business, extra: string[] = []): string[] {
  const town = tagify(business.town);
  const trade = tagify(TRADE_LABEL[business.trade]);
  return normalizeHashtags([
    ...extra,
    `${town}${trade}`,
    town,
    ...business.services.slice(0, 3).map(tagify),
    `${town}${tagify(business.state)}`,
  ]);
}

export function defaultCta(business: Business): string {
  const contact = business.phone ?? business.website;
  const where = `${business.town}, ${business.state}`;
  return contact
    ? `Need ${primaryService(business)} in ${where}? Call or text ${contact} for a free quote.`
    : `Need ${primaryService(business)} in ${where}? Message ${business.name} for a free quote.`;
}

/** Renders a post as the plain text that goes to social networks or SMS. */
export function formatPost(post: PostContent): string {
  return [post.headline, post.body, post.cta, post.hashtags.join(" ")]
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n\n");
}

/** YYYY-MM-DD in UTC. */
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function randomId(prefix = "drf"): string {
  const rand = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${rand.replace(/-/g, "").slice(0, 16)}`;
}
