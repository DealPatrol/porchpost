import { smsHandler } from "../../sms";

// Publishes drafts with no owner reply for 24h. Vercel Cron calls this with GET
// and "Authorization: Bearer $CRON_SECRET"; POST is accepted for other schedulers.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = smsHandler;
export const POST = smsHandler;
