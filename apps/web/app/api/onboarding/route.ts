import { createSqlQuery } from "@porchpost/engine";
import { schema } from "../../schema";
import { saveOnboarding } from "../../lib/onboarding";
import { SMS_CONSENT_TEXT } from "../../consent";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success)
    return Response.json(
      {
        error: "Invalid submission",
        fields: result.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  const data = result.data;
  // Set by the form when Stripe redirected with ?paid=1. Self-reported: confirm in Stripe.
  const paid = ["1", "true", "yes"].includes(
    new URL(request.url).searchParams.get("paid") ?? "",
  );
  // Never log contact details.
  console.info("Onboarding submission", {
    plan: data.plan,
    trade: data.trade,
    platforms: data.platforms.length,
    smsConsent: data.smsConsent,
    paid,
  });

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    try {
      await saveOnboarding(createSqlQuery(databaseUrl), data, { paid });
    } catch (err) {
      console.error("Onboarding insert failed", {
        message: err instanceof Error ? err.message.slice(0, 200) : "unknown",
      });
      return Response.json({ error: "Could not save" }, { status: 500 });
    }
  }

  const url = process.env.ONBOARDING_WEBHOOK_URL;
  if (url) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        paid,
        smsConsentText: data.smsConsent ? SMS_CONSENT_TEXT : null,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response?.ok)
      return Response.json({ error: "Delivery failed" }, { status: 502 });
  }
  return Response.json({ success: true });
}
