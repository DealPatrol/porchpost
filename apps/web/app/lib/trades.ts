// Content for the trade landing pages (/lawn-care, /hvac, /roofing, /cleaning).
// Pure data and helpers, so onboarding.test-style unit tests can import it.
import type { Submission } from "../schema.ts";

export type TradeLabel = Submission["trade"];

export interface TradePage {
  slug: "lawn-care" | "hvac" | "roofing" | "cleaning";
  /** Matches the onboarding form's trade option. */
  label: TradeLabel;
  /** Engine trade code used by the CLI and SMS agent. */
  code: "lawn" | "hvac" | "roofing" | "cleaning";
  /** Plural noun for headlines: "lawn care companies". */
  who: string;
  title: string;
  description: string;
  headline: string;
  accent: string;
  intro: string;
  example: { photo: string; draft: string };
  seasons: {
    season: "Spring" | "Summer" | "Fall" | "Winter";
    ideas: string[];
  }[];
  faq: [string, string][];
}

// Seasonal ideas mirror the weekly calendar in packages/engine/src/calendar.ts.
export const tradePages: TradePage[] = [
  {
    slug: "lawn-care",
    label: "Lawn care",
    code: "lawn",
    who: "lawn care companies",
    title: "Social media posts for lawn care companies",
    description:
      "Text a photo of a fresh-cut yard and get a local Facebook post back to approve. PorchPost writes lawn care posts for your town: $89/month per platform.",
    headline: "Every striped yard you mow is a post",
    accent: "you never have to write.",
    intro:
      "Snap the yard before you load the mower. PorchPost turns it into a local caption with your town and services, texts it back, and posts it when you reply Y.",
    example: {
      photo: "Freshly edged front yard, mulched beds",
      draft:
        "From overgrown edges to crisp stripes 🌱 Fresh mowing, edging and new mulch in Cullman, AL. Want your yard on our weekly route? Message us for a quote. #CullmanAL #LawnCare",
    },
    seasons: [
      {
        season: "Spring",
        ideas: [
          "Spring cleanup season in your town",
          "Beat crabgrass before it starts",
          "Fresh mulch, fresh start",
        ],
      },
      {
        season: "Summer",
        ideas: [
          "Watering tip for summer lawns",
          "Brown patches? It might be heat stress",
          "Summer schedule openings on your routes",
        ],
      },
      {
        season: "Fall",
        ideas: [
          "Fall is aeration season",
          "Leaves piling up?",
          "The most important feeding of the year",
        ],
      },
      {
        season: "Winter",
        ideas: [
          "Planning next season's lawn",
          "Go easy on the ice melt",
          "Spring spots are filling up",
        ],
      },
    ],
    faq: [
      [
        "Do I have to write anything?",
        "No. Text a job photo, and PorchPost drafts the caption using your business name, town and services. Text back any edits in plain words.",
      ],
      [
        "What do I post when it rains all week?",
        "PorchPost keeps a weekly calendar of seasonal lawn tips, like pre-emergent timing in spring and aeration in fall, and can turn your five-star reviews into posts.",
      ],
      [
        "Will it post something I didn't approve?",
        "Reply Y to post, text edits, or reply N to discard. If you don't answer a draft, it publishes automatically after 24 hours.",
      ],
    ],
  },
  {
    slug: "hvac",
    label: "HVAC",
    code: "hvac",
    who: "HVAC companies",
    title: "Social media posts for HVAC companies",
    description:
      "Text a photo of a new install or tune-up and get a local Facebook post back to approve. PorchPost writes HVAC posts for your town: $89/month per platform.",
    headline: "Every install and tune-up is a post",
    accent: "written before you leave the driveway.",
    intro:
      "Snap the new condenser or the clean coil. PorchPost writes a local caption about the job, texts it to you, and posts it when you reply Y.",
    example: {
      photo: "New condenser on a fresh pad",
      draft:
        "Out with the old, in with the cool ❄️ New AC system installed today in Cullman, AL. Ready for next summer before it gets here. Need a quote or a tune-up? Send us a message. #CullmanAL #HVAC",
    },
    seasons: [
      {
        season: "Spring",
        ideas: [
          "AC tune-up season in your town",
          "When did you last change your filter?",
          "Give your outdoor unit some room",
        ],
      },
      {
        season: "Summer",
        ideas: ["AC blowing warm air?", "The 78° rule", "Heat wave prep"],
      },
      {
        season: "Fall",
        ideas: [
          "Furnace tune-up time",
          "Test your carbon monoxide detectors",
          "Two tune-ups, one maintenance plan",
        ],
      },
      {
        season: "Winter",
        ideas: [
          "No heat? Check these first",
          "Keep the heat on when you travel",
          "Is your heat pump in defrost mode?",
        ],
      },
    ],
    faq: [
      [
        "Can I add details about the job?",
        "Yes. Text a short note with the photo, like “new heat pump, swapped the thermostat”, and the caption uses it. Drafts come back to the mobile number on your account.",
      ],
      [
        "What gets posted between installs?",
        "A weekly calendar of seasonal HVAC tips, like spring AC tune-ups and fall furnace checks, plus posts made from your five-star reviews.",
      ],
      [
        "Will it post something I didn't approve?",
        "Reply Y to post, text edits, or reply N to discard. If you don't answer a draft, it publishes automatically after 24 hours.",
      ],
    ],
  },
  {
    slug: "roofing",
    label: "Roofing",
    code: "roofing",
    who: "roofing companies",
    title: "Social media posts for roofing companies",
    description:
      "Text a photo of a finished roof and get a local Facebook post back to approve. PorchPost writes roofing posts for your town: $89/month per platform.",
    headline: "Every finished roof is a post",
    accent: "your whole town can see.",
    intro:
      "Snap the tear-off and the finished roof. PorchPost writes a local before-and-after caption, texts it to you, and posts it when you reply Y.",
    example: {
      photo: "New architectural shingles, clean yard",
      draft:
        "Before: curled shingles and a worn ridge. After: a brand-new architectural shingle roof in Cullman, AL, with the yard cleaned up the same day 🏠 Thinking about a new roof? Message us for an estimate. #CullmanAL #Roofing",
    },
    seasons: [
      {
        season: "Spring",
        ideas: [
          "Spring storm season in your town",
          "Check for winter damage",
          "Clean gutters protect your roof",
        ],
      },
      {
        season: "Summer",
        ideas: [
          "Is your attic an oven?",
          "Roof replacement season",
          "Black streaks on your roof?",
        ],
      },
      {
        season: "Fall",
        ideas: [
          "Get your roof winter-ready",
          "Leaves + gutters = trouble",
          "Trim those branches",
        ],
      },
      {
        season: "Winter",
        ideas: [
          "Ice dams?",
          "Roof leak in the middle of winter?",
          "Plan your spring roof project now",
        ],
      },
    ],
    faq: [
      [
        "Can it do before-and-after posts?",
        "Yes. Text the photo with a short note like “full tear-off, new ridge vent” and the caption is written as a before-and-after for your town.",
      ],
      [
        "What gets posted between jobs?",
        "A weekly calendar of seasonal roofing topics, like spring storm checks and fall gutter cleanouts, plus posts made from your five-star reviews.",
      ],
      [
        "Will it post something I didn't approve?",
        "Reply Y to post, text edits, or reply N to discard. If you don't answer a draft, it publishes automatically after 24 hours.",
      ],
    ],
  },
  {
    slug: "cleaning",
    label: "Cleaning",
    code: "cleaning",
    who: "cleaning companies",
    title: "Social media posts for cleaning companies",
    description:
      "Text a photo of a sparkling kitchen and get a local Facebook post back to approve. PorchPost writes cleaning posts for your town: $89/month per platform.",
    headline: "Every spotless kitchen is a post",
    accent: "ready before the next house.",
    intro:
      "Snap the room when you're done. PorchPost writes a local caption about the clean, texts it to you, and posts it when you reply Y.",
    example: {
      photo: "Kitchen after a deep clean",
      draft:
        "Range hood degreased, counters cleared, floors shining ✨ A full kitchen deep clean in Cullman, AL today. Want your weekends back? Ask us about recurring cleans. #CullmanAL #HouseCleaning",
    },
    seasons: [
      {
        season: "Spring",
        ideas: [
          "Spring cleaning, done for you",
          "Let the sunshine in: window cleaning",
          "Allergy-friendly cleaning",
        ],
      },
      {
        season: "Summer",
        ideas: [
          "Moving this summer?",
          "Come home to a clean house",
          "Recurring cleans = summer weekends back",
        ],
      },
      {
        season: "Fall",
        ideas: [
          "Hosting the holidays?",
          "Back-to-school reset",
          "Give the gift of a clean home",
        ],
      },
      {
        season: "Winter",
        ideas: [
          "Post-holiday cleanup",
          "Cold and flu season cleaning",
          "New year, clean home",
        ],
      },
    ],
    faq: [
      [
        "Will it show my clients' homes or addresses?",
        "Captions use your town, not the client's address. You choose the photo you send, and you approve or edit every draft before it posts.",
      ],
      [
        "What gets posted on slow weeks?",
        "A weekly calendar of seasonal cleaning topics, like spring deep cleans and holiday prep, plus posts made from your five-star reviews.",
      ],
      [
        "Will it post something I didn't approve?",
        "Reply Y to post, text edits, or reply N to discard. If you don't answer a draft, it publishes automatically after 24 hours.",
      ],
    ],
  },
];

export function tradePage(slug: TradePage["slug"]): TradePage {
  const page = tradePages.find((t) => t.slug === slug);
  if (!page) throw Error(`Unknown trade page: ${slug}`);
  return page;
}

/**
 * Maps a ?trade= query value to the onboarding form's trade option. Accepts the
 * page slug (lawn-care), the engine code (lawn) or the label (Lawn care).
 */
export function tradeFromQuery(
  value: string | undefined,
): TradeLabel | undefined {
  const v =
    value
      ?.trim()
      .toLowerCase()
      .replace(/[\s_]+/g, "-") ?? "";
  if (!v) return undefined;
  return tradePages.find(
    (t) =>
      t.slug === v ||
      t.code === v ||
      t.label.toLowerCase().replace(/\s+/g, "-") === v,
  )?.label;
}
