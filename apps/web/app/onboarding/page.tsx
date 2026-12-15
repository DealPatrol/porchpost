import Form from "./form";
import { plans } from "../site";
export const metadata = { title: "Get started" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const { plan } = await searchParams;
  return (
    <section className="wrap max-w-3xl py-12">
      <h1>Tell us about your business</h1>
      <p className="my-6">
        Use the mobile number you’ll text from. Separate services with commas.
        This form does not take payment.
      </p>
      {!process.env.ONBOARDING_WEBHOOK_URL && (
        <p className="mb-4">
          Preview mode. Only trade and plan are logged. Contact details won’t be
          saved.
        </p>
      )}
      <Form
        plan={
          typeof plan === "string" && Object.hasOwn(plans, plan)
            ? plan
            : "pilot"
        }
      />
    </section>
  );
}
