import type { Business, Draft, PostContent, Review } from "./types.js";
import { chatJson, hasXaiKey, parsePostContent, type ChatContentPart, type XaiOptions } from "./xai.js";
import { TRADE_LABEL, defaultCta, localHashtags, primaryService } from "./util.js";

export interface GenerateOptions extends XaiOptions {
  /**
   * When no XAI_API_KEY is configured, return a template-based post instead
   * of throwing. Handy for dry runs and demos; off by default so production
   * misconfiguration is loud.
   */
  offlineFallback?: boolean;
}

export interface GeneratePostInput {
  business: Business;
  /** Public URL of the job photo (e.g. Twilio MediaUrl0). */
  photoUrl?: string;
  /** Free-text notes from the owner ("mulched 3 beds, edged walkway"). */
  notes?: string;
}

const JSON_SHAPE = `Respond with ONLY a JSON object of this exact shape:
{"headline": string (max 80 chars), "body": string (2-4 short sentences, max 600 chars), "hashtags": string[] (4-8 tags, each starting with #), "cta": string (one sentence)}`;

export function systemPrompt(business: Business): string {
  const tone = business.tone?.trim() || "friendly, proud of the work, plain-spoken";
  return [
    `You write social media posts for ${business.name}, a local ${TRADE_LABEL[business.trade]} business in ${business.town}, ${business.state}.`,
    `Services: ${business.services.join(", ") || TRADE_LABEL[business.trade]}.`,
    `Voice: ${tone}. Write like the owner talking to neighbors, not like an ad agency. No emojis overload (at most 2). Never invent prices, guarantees, awards or customer names.`,
    `Local SEO: naturally mention "${business.town}" and at least one service keyword in the headline or first sentence. Include a hashtag with the town name.`,
    JSON_SHAPE,
  ].join("\n");
}

/** Builds the chat messages for a job-photo post (exported for testing). */
export function buildPostMessages(input: GeneratePostInput) {
  const { business, photoUrl, notes } = input;
  const instructions = [
    "Write a before/after style post about a job we just finished.",
    photoUrl
      ? "The attached photo is from the job. Describe the visible result (the 'after') and the problem it solved (the 'before') without overclaiming details you cannot see."
      : "There is no photo; work from the notes.",
    notes?.trim() ? `Owner's notes: ${notes.trim()}` : "No notes were given; keep details general but specific to the trade.",
  ].join("\n");
  const userContent: ChatContentPart[] = [{ type: "text", text: instructions }];
  if (photoUrl) userContent.push({ type: "image_url", image_url: { url: photoUrl, detail: "high" } });
  return [
    { role: "system" as const, content: systemPrompt(business) },
    { role: "user" as const, content: userContent },
  ];
}

/** Ensures the post carries the town/service hashtags and a CTA. */
function finalize(post: PostContent, business: Business): PostContent {
  return {
    headline: post.headline,
    body: post.body,
    hashtags: localHashtags(business, post.hashtags),
    cta: post.cta || defaultCta(business),
  };
}

/** Template post used when no API key is configured and offlineFallback is on. */
export function templatePost(input: GeneratePostInput): PostContent {
  const { business, notes } = input;
  const service = primaryService(business);
  const detail = notes?.trim() ? ` ${notes.trim().replace(/\.?$/, ".")}` : "";
  return finalize(
    {
      headline: `Before & after: ${service} in ${business.town}`,
      body: `Another ${service} job wrapped up in ${business.town}, ${business.state}.${detail} We love leaving a place better than we found it. Thanks for trusting ${business.name}!`,
      hashtags: [],
      cta: "",
    },
    business,
  );
}

/**
 * Writes a before/after social post for a finished job using Grok (xAI).
 * Returns {headline, body, hashtags, cta}.
 */
export async function generatePost(input: GeneratePostInput, opts: GenerateOptions = {}): Promise<PostContent> {
  if (opts.offlineFallback && !hasXaiKey(opts)) return templatePost(input);
  const text = await chatJson(buildPostMessages(input), opts);
  return finalize(parsePostContent(text), input.business);
}

/**
 * Revises a draft according to the owner's edit text ("mention we fixed the
 * gutters too", "shorter", or a full replacement). Returns a new Draft object
 * with updated content and an incremented revision count.
 */
export async function reviseDraft(
  draft: Draft,
  editText: string,
  opts: GenerateOptions & { business?: Business; now?: Date } = {},
): Promise<Draft> {
  const edit = editText.trim();
  if (!edit) return draft;
  let content: PostContent;
  if (opts.offlineFallback && !hasXaiKey(opts)) {
    // Offline: treat the edit text as the new body.
    content = { ...draft.content, body: edit };
  } else {
    const system = opts.business
      ? systemPrompt(opts.business)
      : `You edit local business social media posts. Keep the town name and service keywords.\n${JSON_SHAPE}`;
    const text = await chatJson(
      [
        { role: "system", content: system },
        {
          role: "user",
          content: `Here is the current post as JSON:\n${JSON.stringify(draft.content)}\n\nThe business owner replied with this edit request:\n"""${edit}"""\n\nApply the request. If it reads like replacement text, use it as the body. Keep everything else that still fits. Return the full updated post JSON.`,
        },
      ],
      opts,
    );
    content = parsePostContent(text);
    if (opts.business) content = finalize(content, opts.business);
    else if (!content.cta) content.cta = draft.content.cta;
  }
  return {
    ...draft,
    content,
    revisions: draft.revisions + 1,
    updatedAt: (opts.now ?? new Date()).toISOString(),
  };
}

/** Only 5-star reviews become posts by default. */
export const MIN_REVIEW_RATING = 5;

/**
 * Turns a 5-star review into a post (deterministic, no API call).
 * Throws if the review is below `minRating` (default 5).
 */
export function reviewToPost(review: Review, business: Business, minRating = MIN_REVIEW_RATING): PostContent {
  if (!(review.rating >= minRating)) {
    throw new Error(`Review rating ${review.rating} is below the ${minRating}-star threshold for auto-posting.`);
  }
  const firstName = review.author.trim().split(/\s+/)[0] || "a neighbor";
  const quote = review.text.trim().replace(/\s+/g, " ");
  const shortQuote = quote.length > 400 ? `${quote.slice(0, 397).replace(/\s+\S*$/, "")}...` : quote;
  const stars = "⭐".repeat(Math.min(5, Math.max(1, Math.round(review.rating))));
  return finalize(
    {
      headline: `${stars} from ${firstName} in ${business.town}`,
      body: `"${shortQuote}"\n\nThank you, ${firstName}! Reviews like this are why we love doing ${primaryService(business)} for our ${business.town} neighbors.`,
      hashtags: ["#5StarReview", "#CustomerLove"],
      cta: "",
    },
    business,
  );
}
