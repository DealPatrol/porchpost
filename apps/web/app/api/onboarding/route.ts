import { createSqlQuery, randomId } from "@porchpost/engine";
import { schema } from "../../schema";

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
    paid,
  });

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    try {
      await createSqlQuery(databaseUrl)(
        `INSERT INTO onboarding_submissions
          (id, business_name, owner_name, mobile, trade, town, state, services,
           google_url, facebook_url, tone, plan, paid, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)`,
        [
          randomId("sub"),
          data.businessName,
          data.ownerName,
          data.mobile,
          data.trade,
          data.town,
          data.state,
          data.services,
          data.googleUrl || null,
          data.facebookUrl || null,
          data.tone,
          data.plan,
          paid,
          JSON.stringify({ ...data, paid }),
        ],
      );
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
      body: JSON.stringify({ ...data, paid }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response?.ok)
      return Response.json({ error: "Delivery failed" }, { status: 502 });
  }
  return Response.json({ success: true });
}
