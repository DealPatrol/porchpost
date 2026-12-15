import { webHandlerFromEnv, type WebHandler } from "@porchpost/sms";

// One handler per function instance; dependencies are created on first use
// from process.env (DATABASE_URL, TWILIO_AUTH_TOKEN, PUBLIC_BASE_URL, ...).
let handler: WebHandler | undefined;

export function smsHandler(request: Request): Promise<Response> {
  handler ??= webHandlerFromEnv(process.env);
  return handler(request);
}
