import { smsHandler } from "../../sms";

// Twilio "A message comes in" webhook (HTTP POST, form-encoded).
// The handler reads the raw body itself so the signature check sees exactly what Twilio sent.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = smsHandler;
