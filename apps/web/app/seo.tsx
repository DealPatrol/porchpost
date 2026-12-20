import type { Metadata } from "next";
import { base, company, postalAddress, repo } from "./site";
import { PRICE_PER_PLATFORM } from "./consent";

const siteName = "PorchPost";

/** Title, description, canonical URL and social tags for one page. */
export function pageMeta({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  // The root layout's template appends " | PorchPost"; social titles get it too.
  const full = path === "/" ? title : `${title} | ${siteName}`;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName,
      locale: "en_US",
      url: path,
      title: full,
      description,
    },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

/** Renders schema.org data as a JSON-LD script tag. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Escape "<" so content can never close the script tag.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

const url = (path: string) => new URL(path, base).href;

export const organization = {
  "@type": "Organization",
  "@id": url("/#organization"),
  name: company,
  url: url("/"),
  address: { "@type": "PostalAddress", ...postalAddress },
  sameAs: [repo],
};

export const softwareApplication = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: siteName,
  url: url("/"),
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web, SMS",
  description:
    "Text a job photo and get a local social media post draft back by text. Reply Y to publish.",
  publisher: { "@id": url("/#organization") },
  offers: {
    "@type": "Offer",
    price: String(PRICE_PER_PLATFORM),
    priceCurrency: "USD",
    url: url("/pricing"),
    description: `$${PRICE_PER_PLATFORM}/month per platform. Facebook is the base platform.`,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: String(PRICE_PER_PLATFORM),
      priceCurrency: "USD",
      unitText: "month",
      referenceQuantity: {
        "@type": "QuantitativeValue",
        value: 1,
        unitCode: "MON",
      },
    },
  },
};

export function faqPage(items: readonly (readonly [string, string])[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function breadcrumbs(items: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: url(path),
    })),
  };
}
