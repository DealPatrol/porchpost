import Link from "next/link";
export const metadata = { title: "Thank you", robots: { index: false } };
export default function Thanks() {
  const stored = process.env.DATABASE_URL || process.env.ONBOARDING_WEBHOOK_URL;
  return (
    <section className="wrap py-24">
      <h1>Thank you!</h1>
      <p className="my-6">
        {stored
          ? "We received your details and will text you when your number is connected."
          : "Your details passed validation. Preview only. Contact details were discarded."}
      </p>
      <Link className="btn" href="/">
        Back home
      </Link>
    </section>
  );
}
export const dynamic = "force-dynamic";
