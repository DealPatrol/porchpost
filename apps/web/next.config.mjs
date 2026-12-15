import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Trace files from the monorepo root so the @porchpost/* workspace packages
  // used by the SMS and onboarding API routes are included in Vercel functions.
  outputFileTracingRoot: join(here, "../.."),
};

export default nextConfig;
