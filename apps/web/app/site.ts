export const repo = "https://github.com/DealPatrol/porchpost";
export const base =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000");
export const company = "Front Porch Growth";
export const postalAddress = {
  streetAddress: "12476 County Road 747",
  addressLocality: "Hanceville",
  addressRegion: "AL",
  postalCode: "35077",
  addressCountry: "US",
};
export const address = `${postalAddress.streetAddress}, ${postalAddress.addressLocality}, ${postalAddress.addressRegion} ${postalAddress.postalCode}`;
// Stripe Payment Links (public, inlined at build). Without one, "checkout"
// falls back to the onboarding form so the button never dead-ends.
export const stripePlatformsLink =
  process.env.NEXT_PUBLIC_STRIPE_LINK_PLATFORMS?.trim() || "";
export const stripeAgencyLink =
  process.env.NEXT_PUBLIC_STRIPE_LINK_AGENCY?.trim() || "";
export const checkoutHref = stripePlatformsLink || "/onboarding?plan=platforms";
export const plans = {
  platforms: "$89/month per platform",
  agency: "Hosted for agencies",
  self: "Self-host",
};
// Retired plans still arrive on old links (?plan=pilot); send them to the current offer.
const legacy: Record<string, keyof typeof plans> = {
  pilot: "platforms",
  standard: "platforms",
  pro: "platforms",
};
export function planFromQuery(value: string | undefined): keyof typeof plans {
  const v = value?.trim().toLowerCase() ?? "";
  if (Object.hasOwn(plans, v)) return v as keyof typeof plans;
  return legacy[v] ?? "platforms";
}
