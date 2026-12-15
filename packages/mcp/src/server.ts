import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createConnector, isLive, type PostingConnector, type PublishResult } from "@porchpost/connectors";
import {
  TRADES,
  formatPost,
  generatePost,
  hasXaiKey,
  reviewToPost,
  weeklyCalendar,
  type Business,
  type GenerateOptions,
} from "@porchpost/engine";
import { z } from "zod";

export const VERSION = "0.1.0";

export const businessSchema = z.object({
  name: z.string().min(1).describe("Business name, e.g. 'Green Acres Lawn Co'"),
  trade: z.enum(TRADES).describe("One of lawn, hvac, roofing, cleaning"),
  town: z.string().min(1).describe("Town for local SEO, e.g. 'Round Rock'"),
  state: z.string().min(2).describe("State, e.g. 'TX'"),
  services: z.array(z.string()).default([]).describe("Services offered (SEO keywords)"),
  tone: z.string().optional().describe("Voice, e.g. 'friendly', 'professional'"),
  phone: z.string().optional().describe("Phone for the call to action"),
  website: z.string().optional(),
});

const profileIdsSchema = z
  .array(z.string())
  .optional()
  .describe("Buffer profile ids to post to (defaults to BUFFER_PROFILE_IDS)");

export interface PorchPostServerOptions {
  /** Post for real via Buffer. Defaults to PORCHPOST_LIVE=1. */
  live?: boolean;
  /** Override the connector (defaults to Buffer when live, dry-run otherwise). */
  connector?: PostingConnector;
  /** xAI options (apiKey, model, fetch...). */
  xai?: GenerateOptions;
}

type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

const ok = (data: unknown): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const fail = (err: unknown): ToolResult => ({
  content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
  isError: true,
});

/** Creates the PorchPost MCP server with draft_post, schedule_week and review_to_post. */
export function createPorchPostServer(opts: PorchPostServerOptions = {}): McpServer {
  const live = opts.live ?? isLive();
  let connector = opts.connector;
  // Created lazily so a missing BUFFER_ACCESS_TOKEN only fails the tool call that needs it.
  const getConnector = () => (connector ??= createConnector({ live }));
  const mode = live ? "live" : "dry-run";
  // In dry-run mode a missing XAI key falls back to template posts so people can try it.
  const genOpts: GenerateOptions = { offlineFallback: !live, ...opts.xai };
  const generator = () => (hasXaiKey(genOpts) ? "grok" : "offline-template");

  const server = new McpServer({ name: "porchpost", version: VERSION });

  server.registerTool(
    "draft_post",
    {
      title: "Draft a job post",
      description:
        "Write a before/after social post for a finished job (from a photo URL and/or notes), with town and service keywords for local SEO. Publishes via Buffer only when publish=true AND the server runs with PORCHPOST_LIVE=1; otherwise it is a dry run.",
      inputSchema: {
        business: businessSchema,
        photoUrl: z.string().url().optional().describe("Public URL of the job photo"),
        notes: z.string().optional().describe("What was done, e.g. 'replaced 20 shingles after hail'"),
        publish: z.boolean().default(false).describe("Publish now (live mode only)"),
        profileIds: profileIdsSchema,
      },
    },
    async ({ business, photoUrl, notes, publish, profileIds }) => {
      try {
        const post = await generatePost({ business: business as Business, photoUrl, notes }, genOpts);
        const text = formatPost(post);
        let result: PublishResult | undefined;
        if (publish) result = await getConnector().publish({ text, photoUrl }, { profileIds });
        return ok({ mode, generator: generator(), post, text, published: result ?? null });
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "schedule_week",
    {
      title: "Schedule a week of seasonal posts",
      description:
        "Build 7 days of seasonal filler posts for the business's trade (lawn, hvac, roofing, cleaning) starting at startDate, and schedule them in Buffer when PORCHPOST_LIVE=1 (dry run otherwise).",
      inputSchema: {
        business: businessSchema,
        startDate: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("YYYY-MM-DD; defaults to tomorrow"),
        hourUtc: z.number().int().min(0).max(23).default(15).describe("Hour (UTC) to post each day; 15 = 10am US Central"),
        profileIds: profileIdsSchema,
      },
    },
    async ({ business, startDate, hourUtc, profileIds }) => {
      try {
        const start = startDate ?? new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
        const items = weeklyCalendar(business as Business, start);
        const c = getConnector();
        const scheduled = [];
        for (const item of items) {
          const when = new Date(`${item.date}T${String(hourUtc).padStart(2, "0")}:00:00Z`);
          const text = formatPost(item.content);
          const result = await c.schedule({ text }, when, { profileIds });
          scheduled.push({ date: item.date, when: when.toISOString(), theme: item.theme, text, result });
        }
        return ok({ mode, scheduled });
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "review_to_post",
    {
      title: "Turn a 5-star review into a post",
      description:
        "Turn a 5-star customer review into a thank-you post with local SEO hashtags. Reviews under 5 stars are rejected. Publishes only when publish=true AND PORCHPOST_LIVE=1.",
      inputSchema: {
        business: businessSchema,
        review: z.object({
          author: z.string().min(1),
          rating: z.number().min(1).max(5),
          text: z.string().min(1),
          date: z.string().optional(),
          source: z.string().optional(),
        }),
        publish: z.boolean().default(false),
        profileIds: profileIdsSchema,
      },
    },
    async ({ business, review, publish, profileIds }) => {
      try {
        const post = reviewToPost(review, business as Business);
        const text = formatPost(post);
        const result = publish ? await getConnector().publish({ text }, { profileIds }) : undefined;
        return ok({ mode, post, text, published: result ?? null });
      } catch (err) {
        return fail(err);
      }
    },
  );

  return server;
}

/** Runs the server over stdio (what `npx @porchpost/mcp` does). */
export async function startStdioServer(opts: PorchPostServerOptions = {}): Promise<McpServer> {
  const server = createPorchPostServer(opts);
  await server.connect(new StdioServerTransport());
  const live = opts.live ?? isLive();
  // stdout is the protocol channel; log to stderr only.
  console.error(`porchpost-mcp ${VERSION} running on stdio (${live ? "LIVE: posts go to Buffer" : "dry run; set PORCHPOST_LIVE=1 to post"})`);
  return server;
}
