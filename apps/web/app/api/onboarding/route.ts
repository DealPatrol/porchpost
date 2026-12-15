import { schema } from "../../schema";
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
  // TODO: Persist submissions in protected storage. Keep contact details out of logs.
  const { plan, trade } = result.data;
  console.info("Onboarding submission", { plan, trade });
  const url = process.env.ONBOARDING_WEBHOOK_URL;
  if (url) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result.data),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response?.ok)
      return Response.json({ error: "Delivery failed" }, { status: 502 });
  }
  return Response.json({ success: true });
}
