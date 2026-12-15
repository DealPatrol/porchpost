/** Trades PorchPost ships seasonal templates for. */
export const TRADES = ["lawn", "hvac", "roofing", "cleaning"] as const;
export type Trade = (typeof TRADES)[number];

export function isTrade(value: unknown): value is Trade {
  return typeof value === "string" && (TRADES as readonly string[]).includes(value);
}

/** A local service business that PorchPost posts for. */
export interface Business {
  /** Optional stable id (used by multi-tenant stores). */
  id?: string;
  name: string;
  trade: Trade;
  town: string;
  /** Two-letter state, e.g. "TX". */
  state: string;
  /** Services offered, used as local-SEO keywords. */
  services: string[];
  /** Voice of the posts, e.g. "friendly", "professional", "no-nonsense". */
  tone?: string;
  /** Optional phone or URL used in calls to action. */
  phone?: string;
  website?: string;
}

/** The structured social post produced by the engine. */
export interface PostContent {
  headline: string;
  body: string;
  hashtags: string[];
  cta: string;
}

export type DraftStatus = "pending" | "approved" | "posted" | "expired";
export type DraftSource = "photo" | "review" | "calendar" | "manual";

/** A post awaiting owner approval (or already handled). */
export interface Draft {
  id: string;
  status: DraftStatus;
  source: DraftSource;
  content: PostContent;
  businessId?: string;
  /** Phone number of the owner who approves this draft (E.164). */
  ownerPhone?: string;
  photoUrl?: string;
  /** ISO timestamps. */
  createdAt: string;
  updatedAt: string;
  /** When the post is scheduled to go out (ISO), if scheduled rather than posted now. */
  scheduledAt?: string;
  postedAt?: string;
  /** Number of times the owner has asked for edits. */
  revisions: number;
  /** Id returned by the posting connector after publishing. */
  externalId?: string;
  /** Last publishing error, if any. */
  error?: string;
}

/** A customer review, e.g. from Google. */
export interface Review {
  author: string;
  /** 1-5 stars. */
  rating: number;
  text: string;
  date?: string;
  source?: string;
}

/** One day of the seasonal filler calendar. */
export interface CalendarItem {
  /** YYYY-MM-DD */
  date: string;
  theme: string;
  content: PostContent;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
