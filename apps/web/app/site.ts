export const repo = "https://github.com/DealPatrol/porchpost";
export const base =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000");
export const plans = {
  pilot: "Founding pilot",
  standard: "Standard",
  pro: "Pro",
  agency: "Hosted for agencies",
  self: "Self-host",
};
