#!/usr/bin/env node
import { createServer } from "node:http";
import { handlerFromEnv } from "./env.js";

const port = Number(process.env.PORT ?? 3000);
const handler = handlerFromEnv();
createServer((req, res) => void handler(req, res)).listen(port, () => {
  console.log(`[porchpost-sms] listening on http://localhost:${port} (POST /twilio/inbound, POST /cron/auto-post)`);
});
