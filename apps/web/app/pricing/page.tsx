import Link from "next/link";
import { Check } from "lucide-react";
import {
  checkoutHref,
  plans,
  repo,
  stripeAgencyLink,
  stripePlatformsLink,
} from "../site";
import { PRICE_PER_PLATFORM } from "../consent";
import PlatformPicker from "./platform-picker";
import { pageMeta } from "../seo";
export const metadata = pageMeta({
  title: "Pricing",
  description: `$${PRICE_PER_PLATFORM}/month per platform. Facebook is the base; add Instagram, Google Business Profile, Nextdoor, TikTok and more. Page setup included.`,
  path: "/pricing",
});
const platformsLink = checkoutHref;
const agencyLink = stripeAgencyLink;
const included = [
  "Facebook is the base platform",
  "Add Instagram, Google Business Profile, Nextdoor, TikTok and more",
  "Text a job photo, approve the draft by replying Y",
  "No page yet? We create it with local keywords, categories and bio, included",
];
export default function Pricing() {
  return (
    <section className="wrap py-16">
      <h1>Pricing</h1>
      <p className="mt-4 text-lg max-w-2xl">
        One simple price: ${PRICE_PER_PLATFORM}/month for each platform we post
        to. Facebook is the base; each extra platform adds ${PRICE_PER_PLATFORM}
        /month.
      </p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
        <article className="card flex flex-col gap-4 lg:col-span-2 border-orange-300">
          <h3>Social posting</h3>
          <strong className="text-4xl">
            ${PRICE_PER_PLATFORM}/month{" "}
            <span className="text-xl font-bold">per platform</span>
          </strong>
          <ul className="grid gap-2 flex-1">
            {included.map((item) => (
              <li key={item} className="flex gap-2 text-slate-600">
                <Check className="text-orange-700 shrink-0" size={20} />
                {item}
              </li>
            ))}
          </ul>
          <PlatformPicker />
          <a className="btn" href={platformsLink}>
            {stripePlatformsLink ? "Checkout" : "Get started"}
          </a>
          <small className="text-slate-500">
            Choose 1 to 6 platforms at checkout.
            {stripePlatformsLink && (
              <>
                {" "}
                Not ready to pay?{" "}
                <Link
                  href="/onboarding?plan=platforms"
                  className="font-bold text-slate-900 underline underline-offset-2"
                >
                  Send your details first
                </Link>
                .
              </>
            )}
          </small>
        </article>
        <div className="grid gap-5">
          <article className="card flex flex-col gap-4">
            <h3>{plans.agency}</h3>
            <strong className="text-4xl">$29/mo</strong>
            <p className="flex-1">Hosted PorchPost for agencies.</p>
            <a className="btn" href={agencyLink || "/onboarding?plan=agency"}>
              {agencyLink ? "Checkout" : "Get started"}
            </a>
          </article>
          <article className="card flex flex-col gap-4">
            <h3>{plans.self}</h3>
            <strong className="text-4xl">Free</strong>
            <p className="flex-1">
              Run the MIT code on your infrastructure. Provider costs apply.
            </p>
            <a className="btn" href={repo}>
              View on GitHub
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
