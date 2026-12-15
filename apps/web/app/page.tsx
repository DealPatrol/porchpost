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
export default function Home() {
  return (
    <>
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
            <Link className="btn" href="/onboarding">
              Get started <ArrowRight size={20} />
            </Link>
            <Link href="#how" className="underline underline-offset-4">
              See how it works
            </Link>
          </div>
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
      <div className="wrap flex flex-wrap justify-center sm:justify-between gap-6 border-y py-7 font-extrabold">
        {(
          [
            [Leaf, "Lawn care"],
            [Snowflake, "HVAC"],
            [House, "Roofing"],
            [Sparkles, "Cleaning"],
          ] as const
        ).map(([Icon, label]) => (
          <div className="flex gap-2" key={String(label)}>
            <Icon className="text-orange-700" />
            {String(label)}
          </div>
        ))}
      </div>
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
      <section id="pricing" className="wrap pb-20">
        <div className="card grid md:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <div className="tag">Pricing</div>
            <h2 className="mb-3">$89/month per platform</h2>
            <p>
              Facebook is the base platform. Add Instagram, Google Business
              Profile, Nextdoor, TikTok and more for $89/month each. No page
              yet? Setup is included: we create it with the right local
              keywords, categories and bio to bring in traffic and leads.
            </p>
          </div>
          <Link href="/pricing" className="btn">
            See pricing <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="wrap max-w-3xl pb-20">
        <h2>Common questions</h2>
        {[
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
            "Can I run it myself?",
            "Yes. The code is free under MIT. Messaging, AI and hosting costs may apply.",
          ],
        ].map(([q, a]) => (
          <details key={q} className="border-b">
            <summary>{q}</summary>
            <p className="pb-5">{a}</p>
          </details>
        ))}
        <Link href="/pricing" className="btn mt-8">
          See pricing <ArrowRight />
        </Link>
      </section>
    </>
  );
}
