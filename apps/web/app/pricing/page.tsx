import { plans, repo } from "../site";
export const metadata = { title: "Pricing" };
const options = [
  [
    "pilot",
    "$149",
    "One payment for 30 days.",
    process.env.NEXT_PUBLIC_STRIPE_LINK_PILOT,
  ],
  [
    "standard",
    "$97/mo",
    "Photo drafts, review posts and weekly seasonal content.",
    process.env.NEXT_PUBLIC_STRIPE_LINK_STANDARD,
  ],
  [
    "pro",
    "$197/mo",
    "Everything in Standard plus review replies and a monthly report.",
    process.env.NEXT_PUBLIC_STRIPE_LINK_PRO,
  ],
  [
    "agency",
    "$29/mo",
    "Hosted PorchPost for agencies.",
    process.env.NEXT_PUBLIC_STRIPE_LINK_AGENCY,
  ],
  [
    "self",
    "Free",
    "Run the MIT code on your infrastructure. Provider costs apply.",
    repo,
  ],
] as const;
export default function Pricing() {
  return (
    <section className="wrap py-16">
      <h1>Pricing</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
        {options.map(([key, price, copy, url]) => (
          <article key={key} className="card flex flex-col gap-4">
            <h3>{plans[key]}</h3>
            <strong className="text-4xl">{price}</strong>
            <p className="flex-1">{copy}</p>
            <a className="btn" href={url?.trim() || "/onboarding?plan=" + key}>
              {key === "self"
                ? "View on GitHub"
                : url?.trim()
                  ? "Checkout"
                  : "Get started"}
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
