import { redirect } from "next/navigation";

// Stripe Payment Links may be configured to return here; forward to onboarding
// with the query string (e.g. ?plan=pro&paid=1) intact.
export default async function ThankYou({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value)
      ? value
      : value === undefined
        ? []
        : [value])
      params.append(key, v);
  }
  const query = params.toString();
  redirect(query ? `/onboarding?${query}` : "/onboarding");
}
