# Offer and sales start: PorchPost + Google profile pack + local AEO

Prepared Dec 26, 2026. Drafts only. $0 spent. Nothing here has been sent.

## Decision

Sell the ladder that already has live checkout links. Do not launch a new product, price, repo, or bot.

The combined offer is **Front Porch Local Presence**:

1. Free on-site check (existing `site_check.py` in `DealPatrol/local-aeo-reddit-agency` and `DealPatrol/fpg-aeo-system`).
2. Entry cash: **Citation Sprint, $497 one-time**, credited toward month one. https://buy.stripe.com/00wfZj2Vg68l05Hbus0Ba0k
3. Monthly, pick the fit:
   - Google profile and reviews: **Reviews $79/mo**, **Local Profile $99/mo**, **Front Porch Complete $149/mo**. https://frontporchgrowth.com/buy/fpg/reviews · https://frontporchgrowth.com/buy/fpg/profile · https://frontporchgrowth.com/buy/fpg/complete
   - Social posting: **PorchPost $89/mo per platform**. https://buy.stripe.com/14A8wR3Zk68l05HeGE0Ba0N
   - Agencies: **PorchPost hosted for agencies $29/mo**. https://buy.stripe.com/fZueVf7bw7cp8Cd8ig0Ba0M
   - Done-for-you AI search work: **Found Local $1,997/mo**. https://buy.stripe.com/9B64gBanIfIVaKleGE0Ba0m

All four Stripe links returned a Stripe Checkout page on Dec 26, 2026. The three Front Porch Growth plan pages loaded and show $79, $99, and $149 per month.

## Why this combination

| Source | Verified Dec 26, 2026 | What to copy | What not to copy |
| --- | --- | --- | --- |
| Postiz | $579,039 MRR, 16,891 subscriptions, $628,863 last 30 days | Agent-callable posting: MCP, CLI, open source, directory listings | Its audience: founder about 30.7k X followers, about 44.5k GitHub stars, about $30k/month on creators |
| AEO Engine | $170,803 MRR, 65 subscriptions, founder 1,373 X followers | Few high-ticket retainers; on-site fixes, listings, answer content | Its 30% traffic-growth guarantee |
| Local SEO Bot | $8,453 MRR, 66 subscriptions, founder 19 X followers; $99 / $199 / $399 per location | 3 Google Business Profile posts a week, replies to 4-5 star reviews, weekly rank checks | Its "rank higher in 30 days or money back" guarantee |
| Deeplead.io | $44,231 MRR, 1,184 subscriptions, founder 10 X followers | Personalized outbound based on the prospect's own site | Automated sending |
| Reddit Agency | $34,188 MRR, 10 subscriptions | Helpful local answers get found | Outcome guarantee and undisclosed posting |

Positioning: Local SEO Bot automates the Google profile at $99-$199. PorchPost drafts social posts the owner approves. The one-up is one weekly pack the owner approves: 3 Google Business Profile post drafts, reply drafts for 4-5 star reviews the owner supplies, and local Q&A snippets, produced by `tools/gbp_pack.py`, plus the existing Citation Sprint for the on-site fixes.

## What the weekly pack includes

- 3 Google Business Profile post drafts (Monday, Wednesday, Friday), each marked awaiting owner approval.
- Reply drafts only for reviews rated 4 or 5 that the owner supplies. Reviews under 4 stars are left for the owner to answer personally. Nothing is written, bought, filtered, or hidden.
- Local Q&A snippets from the business's own services and towns. Owner-supplied questions are left for the owner to answer, so no prices, timing, or results are guessed.
- A PorchPost handoff with `publish: false`.

Run it:

```sh
python3 tools/gbp_pack.py profile.json
python3 tools/test_gbp_pack.py
```

Use a made-up or client-approved profile. Do not commit client profiles, phone numbers, emails, street addresses, or prospect lists to this public repo.

## Guarantee wording (process only)

"We guarantee the work and the schedule, not rankings, reviews, or what an AI tool says."

Never promise citations, being named by ChatGPT or Google, rankings, leads, calls, reviews, or revenue. Do not claim missed-call text-back works until the demo test call is confirmed. No invented case studies. Do not target dental, med spa, or law firms until attorney review.

## Who owns it

- **Front Porch Growth · Local services agency**: daily site checks, outreach drafts, Google profile and review-reply drafts, and sales follow-up drafts.
- **AEO Visibility Agency**: fulfills a paid Citation Sprint or Found Local after a shop pays.
- Repos: `DealPatrol/porchpost` (this pack and agent distribution) and `DealPatrol/local-aeo-reddit-agency` (site checker and gap drafts). No new repo or bot.

## 14-day sales start (drafts only)

Days 1-2 (Dec 26-27)
- Cole reviews and merges this PR if he wants it on main.
- Front Porch Growth runs the existing site checker on the next untouched local trade prospects, privately, and drafts gap-based texts and emails with the existing gap-draft tool. Keep prospect lists off this public repo.

Days 3-5 (Dec 28-30)
- Cole reviews and sends drafts himself. One cold text plus one follow-up per business. Every text ends with "Reply STOP and I won't text again."
- For any owner who replies, prepare a free one-page check and a sample weekly pack from `tools/gbp_pack.py` using only details the owner provides or that are public on the shop's own site.

Days 6-10 (Dec 31-Jan 4)
- Offer the $497 Citation Sprint after the free check.
- Offer Local Profile ($99/mo) or Front Porch Complete ($149/mo) to shops that want the weekly Google profile pack.
- Offer PorchPost ($89/mo per platform) to shops that want social posts from job photos.

Days 11-14 (Jan 5-8)
- Follow up once with shops that replied but did not buy.
- After a Citation Sprint is delivered, offer Found Local ($1,997/mo).

Path to first dollar: the $497 Citation Sprint is the fastest existing checkout. With no paid outside clients yet, timing is an estimate, not a forecast.

## Routines

No new routine was created. The existing daily scout continues. A daily draft routine for Front Porch Growth should be added only if Cole asks for it.

## Spend

$0. Optional, needs Cole's approval:
- mcp.so paid listing, $39, only if no free route is available.
- PorchPost SMS/A2P costs already pending from earlier, not part of this plan.
