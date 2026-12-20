import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCheck,
  CloudSun,
  House,
  Leaf,
  Snowflake,
  Sparkles,
  Sun,
  Flower2,
} from "lucide-react";
import { checkoutHref } from "./site";
import { PRICE_PER_PLATFORM } from "./consent";
import { tradePage, tradePages, type TradePage } from "./lib/trades";
import { JsonLd, breadcrumbs, faqPage, pageMeta } from "./seo";

const icons = {
  "lawn-care": Leaf,
  hvac: Snowflake,
  roofing: House,
  cleaning: Sparkles,
} as const;
const seasonIcons = {
  Spring: Flower2,
  Summer: Sun,
  Fall: Leaf,
  Winter: Snowflake,
} as const;

export function tradeMeta(slug: TradePage["slug"]) {
  const t = tradePage(slug);
  return pageMeta({
    title: t.title,
    description: t.description,
    path: `/${slug}`,
  });
}

const priceFaq = (t: TradePage): [string, string] => [
  "What does it cost?",
  `$${PRICE_PER_PLATFORM}/month per platform. Facebook is the base, and each extra platform (Instagram, Google Business Profile, Nextdoor, TikTok) adds $${PRICE_PER_PLATFORM}/month. No page yet? We set it up for your ${t.label === "HVAC" ? "HVAC" : t.label.toLowerCase()} business at no extra cost.`,
];

export default function TradeLanding({ slug }: { slug: TradePage["slug"] }) {
  const t = tradePage(slug);
  const Icon = icons[slug];
  const faq = [...t.faq, priceFaq(t)];
  const onboarding = `/onboarding?trade=${slug}`;
  return (
    <>
      <JsonLd data={faqPage(faq)} />
      <JsonLd
        data={breadcrumbs([
          ["PorchPost", "/"],
          [t.label, `/${slug}`],
        ])}
      />
      <section className="wrap grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center py-10 lg:py-16">
        <div>
          <div className="tag flex items-center gap-2">
            <Icon size={16} /> For {t.who}
          </div>
          <h1>
            {t.headline} <span className="text-orange-700">{t.accent}</span>
          </h1>
          <p className="mt-6 text-lg max-w-lg">{t.intro}</p>
          <div className="flex flex-wrap items-center gap-6 mt-8 font-bold">
            <a className="btn text-lg" href={checkoutHref}>
              Start for ${PRICE_PER_PLATFORM}/month <ArrowRight size={20} />
            </a>
            <Link href={onboarding} className="underline underline-offset-4">
              Send my details first
            </Link>
          </div>
          <p className="mt-4 text-sm">
            ${PRICE_PER_PLATFORM}/month per platform · Facebook is the base ·
            Page setup included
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
            <div className="ml-auto w-4/5 rounded-2xl rounded-br-sm bg-[#214fb8] text-white p-4">
              <div className="grid place-items-center rounded-xl bg-white/15 aspect-[16/9] mb-2">
                <Camera size={32} aria-hidden />
              </div>
              <span className="text-xs">📷 {t.example.photo}</span>
            </div>
            <div className="mt-3 bg-stone-100 rounded-2xl rounded-bl-sm p-4 mr-5">
              <b className="flex gap-2 text-orange-700 mb-2">
                <Sparkles size={18} />
                Post draft
              </b>
              {t.example.draft}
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
          <figcaption className="sr-only">
            Example: a job photo texted to PorchPost and the post draft it sends
            back.
          </figcaption>
        </figure>
      </section>

      <section className="wrap py-16 border-t">
        <div className="tag flex items-center gap-2">
          <CloudSun size={16} /> Slow week? Already covered
        </div>
        <h2>A year of {t.who.replace(/ companies$/, "")} posts, planned</h2>
        <p className="-mt-3 mb-8 max-w-2xl">
          Between jobs, PorchPost drafts posts from a weekly calendar of
          seasonal topics for your trade, written for your town. A few of them:
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.seasons.map(({ season, ideas }) => {
            const SeasonIcon = seasonIcons[season];
            return (
              <article className="card" key={season}>
                <SeasonIcon className="mb-4 text-orange-700" />
                <h3>{season}</h3>
                <ul className="grid gap-2 text-sm text-slate-600">
                  {ideas.map((idea) => (
                    <li key={idea} className="flex gap-2">
                      <span className="text-orange-700 font-extrabold">→</span>
                      {idea}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      <section className="wrap max-w-3xl pb-16">
        <h2>Questions from {t.who}</h2>
        {faq.map(([q, a]) => (
          <details key={q} className="border-b">
            <summary>{q}</summary>
            <p className="pb-5">{a}</p>
          </details>
        ))}
      </section>

      <section className="wrap pb-20">
        <div className="rounded-[2.5rem] bg-slate-900 text-white p-8 sm:p-12 flex flex-col lg:flex-row gap-8 lg:items-center justify-between">
          <div>
            <h2 className="mb-3 text-white">
              Your next job is your next post.
            </h2>
            <p className="text-slate-300">
              ${PRICE_PER_PLATFORM}/month per platform. Check out, send your
              details, then text your first photo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-bold shrink-0">
            <a className="btn" href={checkoutHref}>
              Checkout <ArrowRight />
            </a>
            <Link href={onboarding} className="underline underline-offset-4">
              Send my details first
            </Link>
          </div>
        </div>
        <nav
          aria-label="Other trades"
          className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-sm font-bold"
        >
          <span className="text-slate-500">Also built for:</span>
          {tradePages
            .filter((o) => o.slug !== slug)
            .map((o) => (
              <Link
                key={o.slug}
                href={`/${o.slug}`}
                className="underline underline-offset-4"
              >
                {o.label}
              </Link>
            ))}
        </nav>
      </section>
    </>
  );
}
