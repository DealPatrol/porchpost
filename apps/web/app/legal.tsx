import { address, company } from "./site";

export const LAST_UPDATED = "December 15, 2026";
export const SITE_HOST = "porchpost-beta.vercel.app";

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="wrap max-w-3xl py-16 space-y-5 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:sm:text-3xl [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:text-slate-600 [&_a]:underline [&_a]:underline-offset-2">
      <h1>{title}</h1>
      <p className="font-bold">Last updated: {LAST_UPDATED}</p>
      {children}
    </article>
  );
}

export function ContactBlock() {
  return (
    <>
      <p>
        {company}
        <br />
        {address}
      </p>
      <p>
        You can also reach us through the contact details on{" "}
        <a href={`https://${SITE_HOST}`}>{SITE_HOST}</a>.
      </p>
    </>
  );
}
