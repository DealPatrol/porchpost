import Form from "./form";
import { planFromQuery } from "../site";
import { tradeFromQuery } from "../lib/trades";
import { pageMeta } from "../seo";
export const metadata = pageMeta({
  title: "Get started",
  description:
    "Tell us about your business: your mobile number, town, services and platforms. We connect your number and text you when PorchPost is ready.",
  path: "/onboarding",
});
type Search = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const query = await searchParams;
  // Old pilot/standard/pro links map to the current per-platform plan.
  const plan = planFromQuery(first(query.plan));
  // Trade landing pages link here with ?trade=lawn-care etc.
  const trade = tradeFromQuery(first(query.trade));
  // Stripe Payment Links redirect here with ?plan=<plan>&paid=1 after checkout.
  const paid = ["1", "true", "yes"].includes(first(query.paid) ?? "");
  const stored = Boolean(
    process.env.DATABASE_URL || process.env.ONBOARDING_WEBHOOK_URL,
  );
  return (
    <section className="wrap max-w-3xl py-12">
      <h1>Tell us about your business</h1>
      {paid && (
        <p className="my-6 font-bold" role="status">
          Payment received, thank you! Finish setup below so we can connect your
          number.
        </p>
      )}
      <p className="my-6">
        Use the mobile number you’ll text from. Separate services with commas.
        This form does not take payment
        {paid ? "." : "; you can check out right after sending it."}
      </p>
      {!stored && (
        <p className="mb-4">
          Preview mode. Only trade, plan and platform count are logged. Contact
          details won’t be saved.
        </p>
      )}
      <Form plan={plan} paid={paid} trade={trade} />
    </section>
  );
}
