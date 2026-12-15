import Link from "next/link";
export const metadata = { title: "Thank you", robots: { index: false } };
export default function Thanks() {
  return (
    <section className="wrap py-24">
      <h1>Thank you!</h1>
      <p className="my-6">
        Your details passed validation.{" "}
        {process.env.ONBOARDING_WEBHOOK_URL
          ? "Your submission was forwarded."
          : "Preview only. Contact details were discarded."}
      </p>
      <Link className="btn" href="/">
        Back home
      </Link>
    </section>
  );
}
export const dynamic = "force-dynamic";
