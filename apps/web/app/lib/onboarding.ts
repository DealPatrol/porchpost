// Server-side onboarding persistence. Pure apart from the injected query function,
// so it can be tested without a database (see onboarding.test.ts).
import { SMS_CONSENT_TEXT } from "../consent.ts";
import type { Submission } from "../schema.ts";

export type Query = (
  text: string,
  params?: unknown[],
) => Promise<Record<string, unknown>[]>;

/**
 * Normalizes a mobile number to E.164, the format inbound Twilio webhooks use
 * and apps/sms matches businesses.owner_phone against. 10-digit numbers are
 * assumed to be US (+1); 11 digits starting with 1 are US with the country code.
 */
export function toE164(mobile: string): string | undefined {
  const trimmed = mobile.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+"))
    return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : undefined;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return undefined;
}

const TRADES: Record<string, "lawn" | "hvac" | "roofing" | "cleaning"> = {
  "lawn care": "lawn",
  hvac: "hvac",
  roofing: "roofing",
  cleaning: "cleaning",
};
/** Maps the form's trade label ("Lawn care") to the engine's trade code ("lawn"). */
export function tradeCode(label: string) {
  return TRADES[label.trim().toLowerCase()];
}

export const splitServices = (services: string) =>
  services
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const id = (prefix: string) =>
  `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

/** What the server records about SMS consent. Only the boolean comes from the client. */
export function consentRecord(consented: boolean, now: Date) {
  return consented
    ? { smsConsent: true, smsConsentAt: now, smsConsentText: SMS_CONSENT_TEXT }
    : { smsConsent: false, smsConsentAt: null, smsConsentText: null };
}

export interface SaveResult {
  submissionId: string;
  businessId?: string;
}

/**
 * Inserts the onboarding submission, then upserts the owner's businesses row
 * (matched on E.164 owner_phone). A failed business upsert is logged without
 * contact details and does not fail the submission.
 */
export async function saveOnboarding(
  query: Query,
  data: Submission,
  { paid, now = new Date() }: { paid: boolean; now?: Date },
): Promise<SaveResult> {
  const consent = consentRecord(data.smsConsent, now);
  const submissionId = id("sub");
  await query(
    `INSERT INTO onboarding_submissions
      (id, business_name, owner_name, mobile, email, trade, town, state, services,
       google_url, facebook_url, tone, plan, paid, data,
       sms_consent, sms_consent_at, sms_consent_text, platforms, platforms_setup)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb,
       $16, $17, $18, $19, $20)`,
    [
      submissionId,
      data.businessName,
      data.ownerName,
      data.mobile,
      data.email || null,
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
      consent.smsConsent,
      consent.smsConsentAt,
      consent.smsConsentText,
      data.platforms,
      data.platformsSetup,
    ],
  );

  const phone = toE164(data.mobile);
  const trade = tradeCode(data.trade);
  if (!phone || !trade) {
    console.warn("Business upsert skipped", {
      reason: !phone ? "unrecognized phone format" : "unknown trade",
    });
    return { submissionId };
  }
  try {
    const rows = await query(
      `INSERT INTO businesses
        (id, name, trade, town, state, services, tone, owner_phone, owner_name, email, plan,
         sms_consent, sms_consent_at, platforms, platforms_setup)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       ON CONFLICT (owner_phone) DO UPDATE SET
         name = EXCLUDED.name,
         trade = EXCLUDED.trade,
         town = EXCLUDED.town,
         state = EXCLUDED.state,
         services = EXCLUDED.services,
         tone = EXCLUDED.tone,
         owner_name = EXCLUDED.owner_name,
         email = COALESCE(EXCLUDED.email, businesses.email),
         plan = EXCLUDED.plan,
         sms_consent = EXCLUDED.sms_consent,
         sms_consent_at = EXCLUDED.sms_consent_at,
         platforms = EXCLUDED.platforms,
         platforms_setup = EXCLUDED.platforms_setup,
         updated_at = now()
       RETURNING id`,
      [
        id("biz"),
        data.businessName,
        trade,
        data.town,
        data.state,
        splitServices(data.services),
        data.tone,
        phone,
        data.ownerName,
        data.email || null,
        data.plan,
        consent.smsConsent,
        consent.smsConsentAt,
        data.platforms,
        data.platformsSetup,
      ],
    );
    return { submissionId, businessId: rows[0]?.id as string | undefined };
  } catch (err) {
    console.error("Business upsert failed", {
      message: err instanceof Error ? err.message.slice(0, 200) : "unknown",
    });
    return { submissionId };
  }
}
