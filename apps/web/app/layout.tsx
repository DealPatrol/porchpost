import "@fontsource-variable/manrope";
import "./style.css";
import type { Metadata } from "next";
import Link from "next/link";
import { House, ArrowUpRight } from "lucide-react";
import { base, checkoutHref, company, repo } from "./site";
import { PRICE_PER_PLATFORM } from "./consent";
import { tradePages } from "./lib/trades";
import { JsonLd, organization } from "./seo";
const description =
  "Turn job photos and five-star reviews into local social posts. Review drafts by text and publish through Buffer.";
export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: {
    default: "PorchPost | Social posts for local trades",
    template: "%s | PorchPost",
  },
  description,
  applicationName: "PorchPost",
  openGraph: {
    type: "website",
    siteName: "PorchPost",
    locale: "en_US",
    title: "PorchPost | Social posts for local trades",
    description,
  },
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <JsonLd data={{ "@context": "https://schema.org", ...organization }} />
        <header className="wrap flex items-center justify-between py-6">
          <Link
            href="/"
            className="flex gap-2 items-center font-extrabold text-xl sm:text-2xl tracking-tight"
          >
            <House
              className="bg-orange-600 rounded-xl text-white p-1.5"
              size={36}
            />
            PorchPost
          </Link>
          <nav className="flex gap-4 sm:gap-9 items-center font-bold text-sm">
            <Link className="hidden md:block" href="/#how">
              How it works
            </Link>
            <Link className="hidden lg:block" href="/#trades">
              Trades
            </Link>
            <Link href="/pricing">Pricing</Link>
            <Link className="hidden sm:block" href="/docs">
              Docs
            </Link>
            <a
              className="flex bg-slate-900 text-white rounded-full px-4 sm:px-5 py-3 gap-2"
              href={checkoutHref}
            >
              Start
              <span className="hidden sm:inline">
                · ${PRICE_PER_PLATFORM}/mo
              </span>
              <ArrowUpRight size={18} />
            </a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="wrap grid sm:grid-cols-[1fr_auto_auto] gap-8 border-t py-10 text-sm">
          <div className="grid gap-2 content-start">
            <Link href="/" className="font-extrabold">
              PorchPost by {company}
            </Link>
            <span className="text-slate-500">
              ${PRICE_PER_PLATFORM}/month per platform · Page setup included
            </span>
          </div>
          <nav aria-label="Trades" className="grid gap-2 content-start">
            <b>Built for</b>
            {tradePages.map((t) => (
              <Link key={t.slug} href={`/${t.slug}`}>
                {t.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Footer" className="grid gap-2 content-start">
            <b>PorchPost</b>
            <Link href="/pricing">Pricing</Link>
            <Link href="/onboarding">Onboarding</Link>
            <Link href="/docs">Docs</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <a href={repo}>Open source · MIT ↗</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
