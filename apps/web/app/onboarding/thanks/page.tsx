import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  planFromQuery,
  stripeAgencyLink,
  stripePlatformsLink,
} from "../../site";
import { PRICE_PER_PLATFORM } from "../../consent";
export const metadata = { title: "Thank you", robots: { index: false } };
type Search = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;
export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const query = await searchParams;
  const stored = process.env.DATABASE_URL || process.env.ONBOARDING_WEBHOOK_URL;
  const paid = ["1", "true", "yes"].includes(first(query.paid) ?? "");
  const plan = planFromQuery(first(query.plan));
  // Unpaid submissions finish at checkout; self-host has nothing to pay.
  const checkout =
    paid || plan === "self"
      ? ""
      : plan === "agency"
        ? stripeAgencyLink
        : stripePlatformsLink;
  return (
    <section className="wrap max-w-3xl py-24">
      <h1>Thank you!</h1>
      <p className="my-6">
        {stored
          ? "We received your details and will text you when your number is connected."
          : "Your details passed validation. Preview only. Contact details were discarded."}
      </p>
      {checkout ? (
        <div className="card grid gap-4 border-orange-300">
          <div className="tag !mb-0">Last step</div>
          <h2 className="!mb-0">Start your subscription</h2>
          <p>
            {plan === "agency"
              ? "Check out to start hosted PorchPost for your agency at $29/month."
              : `$${PRICE_PER_PLATFORM}/month per platform. Choose 1 to 6 platforms at checkout.`}
          </p>
          <div className="flex flex-wrap items-center gap-6 font-bold">
            <a className="btn" href={checkout}>
              Checkout <ArrowRight />
            </a>
            <Link href="/" className="underline underline-offset-4">
              Back home
            </Link>
          </div>
        </div>
      ) : (
        <Link className="btn" href="/">
          Back home
        </Link>
      )}
    </section>
  );
}
