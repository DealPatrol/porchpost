/**
 * Vercel serverless entry. In a Vercel project, create `api/[...path].ts` with:
 *
 *   export { default } from "@porchpost/sms/vercel";
 *
 * Routes: /api/twilio/inbound, /api/cron/auto-post, /api/health.
 */
import { handlerFromEnv } from "./env.js";

const handler = handlerFromEnv();
export default handler;
