import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createConnector, isLive, type PostingConnector } from "@porchpost/connectors";
import {
  formatPost,
  generatePost,
  hasXaiKey,
  isTrade,
  reviewToPost,
  weeklyCalendar,
  TRADES,
  type Business,
  type FetchLike,
} from "@porchpost/engine";

export const VERSION = "0.1.0";

export interface CliIO {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: Record<string, string | undefined>;
  /** Injected for tests (used for xAI calls). */
  fetch?: FetchLike;
  /** Injected for tests. */
  connector?: PostingConnector;
  /** Injected for tests. */
  serveMcp?: (opts: { live: boolean }) => Promise<unknown>;
}

export const HELP = `porchpost ${VERSION} - AI social posts for local service businesses

Usage:
  porchpost draft  [business flags] [--photo URL] [--notes TEXT] [--publish]
  porchpost week   [business flags] [--start YYYY-MM-DD] [--hour-utc 15]
  porchpost review [business flags] --author NAME --rating 5 --text TEXT [--publish]
  porchpost serve-mcp

Business flags:
  --name NAME          Business name                 (required)
  --trade TRADE        ${TRADES.join(" | ")}         (required)
  --town TOWN          Town for local SEO            (required)
  --state ST           State, e.g. TX                (required)
  --services LIST      Comma-separated services, e.g. "mowing,mulching"
  --tone TONE          e.g. friendly, professional
  --phone PHONE        Shown in the call to action
  --business FILE      JSON file with the fields above (flags override it)

Other flags:
  --live               Actually post via Buffer (same as PORCHPOST_LIVE=1). Default is a dry run.
  --profile-ids LIST   Buffer profile ids (default BUFFER_PROFILE_IDS)
  --json               Print JSON instead of text
  -h, --help           Show this help
  -v, --version        Show version

Environment: XAI_API_KEY, XAI_MODEL (default grok-4), BUFFER_ACCESS_TOKEN, BUFFER_PROFILE_IDS, PORCHPOST_LIVE.
Without XAI_API_KEY, dry runs use an offline template instead of Grok.
`;

class UsageError extends Error {}

const options = {
  name: { type: "string" },
  trade: { type: "string" },
  town: { type: "string" },
  state: { type: "string" },
  services: { type: "string" },
  tone: { type: "string" },
  phone: { type: "string" },
  business: { type: "string" },
  photo: { type: "string" },
  notes: { type: "string" },
  publish: { type: "boolean", default: false },
  start: { type: "string" },
  "hour-utc": { type: "string" },
  author: { type: "string" },
  rating: { type: "string" },
  text: { type: "string" },
  live: { type: "boolean", default: false },
  "profile-ids": { type: "string" },
  json: { type: "boolean", default: false },
  help: { type: "boolean", short: "h", default: false },
  version: { type: "boolean", short: "v", default: false },
} as const;

type Values = ReturnType<typeof parseArgs<{ options: typeof options; allowPositionals: true }>>["values"];

const list = (s: string | undefined) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

async function readBusiness(values: Values): Promise<Business> {
  let base: Partial<Business> = {};
  if (values.business) base = JSON.parse(await readFile(values.business, "utf8"));
  const trade = (values.trade ?? base.trade)?.toLowerCase();
  const business = {
    ...base,
    name: values.name ?? base.name,
    trade,
    town: values.town ?? base.town,
    state: values.state ?? base.state,
    services: values.services ? list(values.services) : (base.services ?? []),
    tone: values.tone ?? base.tone,
    phone: values.phone ?? base.phone,
  };
  const missing = (["name", "trade", "town", "state"] as const).filter((k) => !business[k]);
  if (missing.length) throw new UsageError(`Missing business info: ${missing.map((m) => `--${m}`).join(", ")}`);
  if (!isTrade(trade)) throw new UsageError(`--trade must be one of: ${TRADES.join(", ")}`);
  return business as Business;
}

/** Runs the CLI. Returns the process exit code. */
export async function main(argv: string[], io: CliIO): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    io.stderr(`${(err as Error).message}\n\n${HELP}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const command = positionals[0];
  if (values.version) {
    io.stdout(`${VERSION}\n`);
    return 0;
  }
  if (values.help || !command || command === "help") {
    io.stdout(HELP);
    return 0;
  }

  const live = values.live || isLive(io.env);
  const profileIds = values["profile-ids"] ? list(values["profile-ids"]) : undefined;
  const getConnector = () => io.connector ?? createConnector({ live, buffer: { profileIds } });
  // Read the key only from io.env (process.env in the bin) so tests control it.
  const xai = { fetch: io.fetch, apiKey: io.env.XAI_API_KEY ?? "", model: io.env.XAI_MODEL, offlineFallback: !live };
  const modeNote = live ? "" : "(dry run: nothing was posted; add --live to post via Buffer)\n";
  const print = (data: unknown, text: string) => io.stdout(values.json ? `${JSON.stringify(data, null, 2)}\n` : text);

  try {
    switch (command) {
      case "draft": {
        const business = await readBusiness(values);
        if (!hasXaiKey(xai) && !live) io.stderr("XAI_API_KEY not set: using the offline template instead of Grok.\n");
        const post = await generatePost({ business, photoUrl: values.photo, notes: values.notes }, xai);
        const text = formatPost(post);
        const published = values.publish ? await getConnector().publish({ text, photoUrl: values.photo }, { profileIds }) : null;
        const status = published ? `\n\nPublished (${published.status}): ${published.id}\n` : "\n";
        print({ live, post, text, published }, `${text}${status}${values.publish ? modeNote : ""}`);
        return 0;
      }
      case "week": {
        const business = await readBusiness(values);
        const start = values.start ?? new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
        const hour = values["hour-utc"] ? Number(values["hour-utc"]) : 15;
        if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new UsageError("--hour-utc must be 0-23");
        const items = weeklyCalendar(business, start);
        const connector = getConnector();
        const out = [];
        for (const item of items) {
          const when = new Date(`${item.date}T${String(hour).padStart(2, "0")}:00:00Z`);
          const text = formatPost(item.content);
          const result = await connector.schedule({ text }, when, { profileIds });
          out.push({ ...item, when: when.toISOString(), text, result });
        }
        print(
          { live, scheduled: out },
          out.map((o) => `=== ${o.date} (${o.theme}) ===\n${o.text}\n`).join("\n") + modeNote,
        );
        return 0;
      }
      case "review": {
        const business = await readBusiness(values);
        if (!values.author || !values.rating || !values.text) throw new UsageError("review needs --author, --rating and --text");
        const post = reviewToPost({ author: values.author, rating: Number(values.rating), text: values.text }, business);
        const text = formatPost(post);
        const published = values.publish ? await getConnector().publish({ text }, { profileIds }) : null;
        print({ live, post, text, published }, `${text}\n${values.publish ? modeNote : ""}`);
        return 0;
      }
      case "serve-mcp": {
        const serve =
          io.serveMcp ?? (async (o: { live: boolean }) => (await import("@porchpost/mcp")).startStdioServer({ live: o.live }));
        await serve({ live });
        return 0;
      }
      default:
        throw new UsageError(`Unknown command: ${command}`);
    }
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr(`${err.message}\n\nRun "porchpost --help" for usage.\n`);
      return 2;
    }
    io.stderr(`Error: ${(err as Error).message}\n`);
    return 1;
  }
}
