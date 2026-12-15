import "@fontsource-variable/manrope";
import "./style.css";
import Link from "next/link";
import { House, ArrowUpRight } from "lucide-react";
import { base, company, repo } from "./site";
export const metadata = {
  metadataBase: new URL(base),
  title: {
    default: "PorchPost | Social posts for local trades",
    template: "%s | PorchPost",
  },
  description:
    "Turn job photos and five-star reviews into local social posts. Review drafts by text and publish through Buffer.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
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
            <Link href="/pricing">Pricing</Link>
            <Link href="/docs">Docs</Link>
            <Link
              className="hidden sm:flex bg-slate-900 text-white rounded-full px-5 py-3 gap-2"
              href="/onboarding"
            >
              Get started <ArrowUpRight size={18} />
            </Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="wrap flex flex-col sm:flex-row gap-4 justify-between border-t py-8 text-sm">
          <Link href="/">PorchPost by {company}</Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/pricing">Pricing</Link>
            <Link href="/onboarding">Onboarding</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/docs">Docs</Link>
            <a href={repo}>Open source · MIT ↗</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
