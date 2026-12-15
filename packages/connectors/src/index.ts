export * from "./types.js";
export * from "./buffer.js";
export * from "./stubs.js";
export * from "./dry-run.js";

import { BufferConnector, type BufferConnectorOptions } from "./buffer.js";
import { DryRunConnector } from "./dry-run.js";
import type { PostingConnector } from "./types.js";

/** True when PORCHPOST_LIVE=1 (or "true"). */
export function isLive(env: Record<string, string | undefined> = process.env): boolean {
  const v = (env.PORCHPOST_LIVE ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** Buffer when live, otherwise a dry-run recorder. */
export function createConnector(opts: { live?: boolean; buffer?: BufferConnectorOptions } = {}): PostingConnector {
  const live = opts.live ?? isLive();
  return live ? new BufferConnector(opts.buffer) : new DryRunConnector();
}
