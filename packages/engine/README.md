# @porchpost/engine

Core logic for PorchPost: writes social posts for local service businesses (lawn care, HVAC, roofing, cleaning) with Grok, turns 5-star reviews into posts, builds a weekly seasonal filler calendar, and stores drafts until the owner approves them.

```ts
import { generatePost, reviewToPost, weeklyCalendar, reviseDraft, formatPost, MemoryDraftStore, autoPostDue } from "@porchpost/engine";

const business = { name: "Green Acres Lawn Co", trade: "lawn", town: "Round Rock", state: "TX", services: ["mowing", "mulching"], tone: "friendly" } as const;

const post = await generatePost({ business, photoUrl: "https://.../job.jpg", notes: "mulched 3 beds" });
// { headline, body, hashtags: ["#RoundRockLawnCare", "#RoundRock", ...], cta }
console.log(formatPost(post));
```

## API

| Function | What it does |
| --- | --- |
| `generatePost({ business, photoUrl?, notes? }, opts?)` | Calls xAI chat completions (OpenAI-compatible, JSON mode, with the photo as an image input). Returns `{ headline, body, hashtags[], cta }`. Town and service hashtags are always added. |
| `reviseDraft(draft, editText, opts?)` | Applies the owner's edit request ("shorter", "mention the gutters") with Grok and returns the draft with `revisions + 1`. |
| `reviewToPost(review, business)` | Deterministic thank-you post from a 5-star review. Throws for < 5 stars. No API call. |
| `weeklyCalendar(business, startDate)` | 7 days of seasonal filler posts from per-trade templates (winter/spring/summer/fall + evergreen). |
| `MemoryDraftStore`, `JsonFileDraftStore` | Draft store with statuses `pending`, `approved`, `posted`, `expired`. The `DraftStore` interface is async so a database can back it. |
| `dueDrafts(store, now?)`, `autoPostDue(store, publish, opts?)` | Drafts with no owner activity for 24h, and a helper that publishes them and marks them posted. Failed publishes stay pending and keep the error. |

`opts` accepts `apiKey`, `model`, `baseUrl`, `fetch` (inject a mock in tests) and `offlineFallback` (use a template post when no API key is set, which is useful for dry runs).

## Environment

| Variable | Default |
| --- | --- |
| `XAI_API_KEY` | required for Grok |
| `XAI_MODEL` | `grok-4` |
| `XAI_BASE_URL` | `https://api.x.ai/v1` |

## Tests

`npm test` builds and runs the `node:test` suite. `fetch` is mocked, so the tests make no network calls.
