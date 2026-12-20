import Link from "next/link";
import {
  ArrowRight,
  Camera,
  House,
  Leaf,
  Snowflake,
  Sparkles,
  CheckCheck,
  MessageCircle,
  Send,
} from "lucide-react";
import Yard from "./yard";
import { checkoutHref } from "./site";
import { PRICE_PER_PLATFORM } from "./consent";
import { tradePages } from "./lib/trades";
import { JsonLd, faqPage, pageMeta, softwareApplication } from "./seo";
export const metadata = pageMeta({
  title: "PorchPost | Social posts for local trades",
  description:
    "Text a job photo and get a local Facebook or Google post back to approve. For lawn care, HVAC, roofing and cleaning: $89/month per platform.",
  path: "/",
});
const tradeIcons = {
  "lawn-care": Leaf,
  hvac: Snowflake,
  roofing: House,
  cleaning: Sparkles,
} as const;
const faq = [
  [
    "Where do posts go?",
    "Buffer sends posts to connected channels. Direct Google Business Profile and Facebook integrations are planned.",
  ],
  [
    "What happens on slow weeks?",
    "PorchPost turns five-star reviews into posts automatically and uses a weekly calendar of seasonal tips for your trade.",
  ],
  [
    "What does it cost?",
    "$89/month per platform. Facebook is the base, and each extra platform adds $89/month. If you don't have a page on a platform yet, we set it up for you at no extra cost.",
  ],
  [
    "What happens after I check out?",
    "You fill out a short setup form with your mobile number, town and services. We connect your number and text you, then you text your first job photo.",
  ],
  [
    "Can I run it myself?",
    "Yes. The code is free under MIT. Messaging, AI and hosting costs may apply.",
  ],
] as const;
export default function Home() {
  return (
    <>
      <JsonLd data={softwareApplication} />
      <JsonLd data={faqPage(faq)} />
      <section className="wrap grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center py-10 lg:py-16">
        <div>
          <div className="tag flex items-center gap-2">
            <span className="w-7 h-0.5 bg-orange-600" />
            For local service businesses
          </div>
          <h1>
            Text a job photo. Your Google and Facebook posts{" "}
            <span className="text-orange-700">write themselves.</span>
          </h1>
          <p className="mt-6 text-lg max-w-lg">
            Send a photo from the job site. PorchPost writes a local caption and
            texts it back. Reply Y to publish through Buffer.
          </p>
          <div className="flex flex-wrap items-center gap-6 mt-8 font-bold">
            <a className="btn text-lg" href={checkoutHref}>
              Start for ${PRICE_PER_PLATFORM}/month <ArrowRight size={20} />
            </a>
            <Link href="#how" className="underline underline-offset-4">
              See how it works
            </Link>
          </div>
          <p className="mt-4 text-sm">
            Facebook is the base platform · No page yet? Setup is included ·{" "}
            <Link
              href="/onboarding"
              className="font-bold text-slate-900 underline underline-offset-4"
            >
              Or send your details first
            </Link>
          </p>
        </div>
        <figure
          className="relative rounded-[2.5rem] bg-[#ffdfbe] py-7 px-4 overflow-hidden"
          style={{
            backgroundImage: "radial-gradient(#edb78a 1px,transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          <div className="relative max-w-[350px] mx-auto bg-white shadow-xl rounded-[2rem] p-5 text-sm">
            <div className="flex items-center gap-3 pb-3 border-b mb-3">
              <House
                size={36}
                className="bg-orange-600 text-white rounded-full p-2"
              />
              <b>PorchPost</b>
              <small className="ml-auto text-slate-500">Sample texts</small>
            </div>
            <div className="ml-auto w-4/5">
              <Yard />
            </div>
            <div className="mt-3 bg-stone-100 rounded-2xl rounded-bl-sm p-4 mr-5">
              <b className="flex gap-2 text-orange-700 mb-2">
                <Sparkles size={18} />
                Post draft
              </b>
              From overgrown edges to crisp stripes 🌱 Fresh mowing and edging
              in Cullman, AL. Need a lawn cleanup? Message us for a quote.
              <br />
              <br />
              Reply Y to post or text your edits.
            </div>
            <div className="ml-auto w-fit bg-[#214fb8] text-white py-2 px-5 rounded-full rounded-br-sm my-2">
              Y
            </div>
            <div className="flex gap-1 justify-end text-xs text-emerald-800 font-bold">
              <CheckCheck size={16} /> Sent to Buffer
            </div>
          </div>
        </figure>
      </section>
      <section id="trades" className="wrap border-y py-10 scroll-mt-6">
        <div className="tag text-center sm:text-left">Built for your trade</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {tradePages.map((t) => {
            const Icon = tradeIcons[t.slug];
            return (
              <Link
                key={t.slug}
                href={`/${t.slug}`}
                className="group card flex flex-col gap-3 hover:border-orange-400 hover:!opacity-100 transition-colors"
              >
                <Icon className="text-orange-700" size={28} />
                <b className="text-lg tracking-tight">{t.label}</b>
                <span className="text-sm text-slate-600 flex-1">
                  {t.headline}.
                </span>
                <span className="text-sm font-extrabold text-orange-700 flex items-center gap-1">
                  See {t.label === "HVAC" ? "HVAC" : t.label.toLowerCase()}{" "}
                  posts
                  <ArrowRight
                    size={16}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
      <section id="how" className="wrap py-20">
        <div className="tag">How it works</div>
        <h2>From job site to social feed</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {(
            [
              [
                Camera,
                "Text a photo",
                "Send a job photo by MMS to your PorchPost number.",
              ],
              [
                MessageCircle,
                "Review the draft",
                "Grok writes a before-and-after caption using your town and services. Text back any edits.",
              ],
              [
                Send,
                "Publish",
                "Reply Y to send it to Buffer. With no reply, the post publishes automatically after 24 hours.",
              ],
            ] as const
          ).map(([Icon, title, copy], i) => (
            <article className="card" key={i}>
              <Icon className="mb-6 text-orange-700" />
              <h3>
                {i + 1}. {String(title)}
              </h3>
              <p>{String(copy)}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="pricing" className="wrap pb-20 scroll-mt-6">
        <div className="rounded-[2.5rem] bg-slate-900 text-white p-8 sm:p-12 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div>
            <div className="tag !text-orange-300">Pricing</div>
            <h2 className="mb-4 text-white">
              ${PRICE_PER_PLATFORM}/month{" "}
              <span className="text-orange-300">per platform</span>
            </h2>
            <p className="text-slate-300">
              Facebook is the base platform. Add Instagram, Google Business
              Profile, Nextdoor, TikTok and more for ${PRICE_PER_PLATFORM}
              /month each. No page yet? Setup is included: we create it with the
              right local keywords, categories and bio to bring in traffic and
              leads.
            </p>
            <div className="flex flex-wrap items-center gap-6 mt-8 font-bold">
              <a className="btn" href={checkoutHref}>
                Checkout <ArrowRight />
              </a>
              <Link href="/pricing" className="underline underline-offset-4">
                Compare plans
              </Link>
            </div>
          </div>
          <ol className="grid gap-4">
            {[
              ["Check out", "Pick 1 to 6 platforms at checkout."],
              [
                "Tell us about your business",
                "A short form: your mobile number, town and services.",
              ],
              [
                "Text your first job photo",
                "We connect your number and text you. Then snap, reply Y, done.",
              ],
            ].map(([title, copy], i) => (
              <li
                key={title}
                className="flex gap-4 items-start bg-white/5 rounded-2xl p-4"
              >
                <span className="shrink-0 grid place-items-center w-9 h-9 rounded-full bg-orange-600 font-extrabold">
                  {i + 1}
                </span>
                <span>
                  <b className="block">{title}</b>
                  <span className="text-sm text-slate-300">{copy}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="wrap max-w-3xl pb-20">
        <h2>Common questions</h2>
        {faq.map(([q, a]) => (
          <details key={q} className="border-b">
            <summary>{q}</summary>
            <p className="pb-5">{a}</p>
          </details>
        ))}
        <div className="flex flex-wrap items-center gap-6 mt-8 font-bold">
          <a href={checkoutHref} className="btn">
            Start for ${PRICE_PER_PLATFORM}/month <ArrowRight />
          </a>
          <Link href="/pricing" className="underline underline-offset-4">
            See pricing
          </Link>
        </div>
      </section>
    </>
  );
}
