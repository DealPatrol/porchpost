#!/usr/bin/env python3
"""gbp_pack.py - weekly Google Business Profile content pack DRAFTS for one local business.

Stdlib only. No API keys, no network, no database, $0. It never posts, sends, or publishes.

Local SEO Bot one-up: Local SEO Bot ($99-$199/mo) posts to a Google Business Profile
3 times a week and replies to 4-5 star reviews. This script prepares the same weekly
pack as drafts the business owner approves before anything is published through
PorchPost (dry-run by default).

Input: one business profile JSON file.
  {
    "name": "Example Lawn Care",
    "trade": "lawn care",
    "town": "Cullman",
    "state": "AL",
    "services": ["mowing", "edging", "leaf cleanup"],
    "service_area": ["Cullman", "Hanceville"],
    "week_start": "2026-12-28",
    "jobs": [{"service": "mowing", "town": "Cullman", "notes": "Edged the front walk"}],
    "reviews": [{"rating": 5, "text": "Showed up on time and the yard looked great."}],
    "questions": ["How often should a lawn be mowed?"]
  }
Only "name", "trade", "town" and "services" are required.
Do not put phone numbers, street addresses, emails, or customer names in the profile.

Output: Markdown (default) or JSON (--json) with
  * 3 Google Business Profile post drafts for the week (Mon, Wed, Fri from week_start)
  * reply drafts ONLY for supplied reviews rated 4 or 5
  * local answer (AEO) Q&A snippets built from the supplied services and towns

Rules built in:
  * Drafts only. Every item is marked "awaiting owner approval".
  * Never writes, buys, or filters reviews. It only drafts owner replies to reviews
    the owner already received and supplied. Reviews under 4 stars are listed for the
    owner to answer personally; no reply is drafted and nothing is hidden.
  * Reviewer names are dropped from the output.
  * No prices, no guarantees, no ranking or AI-citation claims, no case studies,
    no missed-call text-back claims.
  * Rejects profiles containing phone numbers, emails, or street addresses.

Usage:
  python3 tools/gbp_pack.py profile.json
  python3 tools/gbp_pack.py profile.json --json
  python3 tools/gbp_pack.py - < profile.json
"""
import datetime
import json
import re
import sys

APPROVAL = "awaiting owner approval"
POST_DAYS = (0, 2, 4)  # Monday, Wednesday, Friday offsets from week_start

PHONE_RE = re.compile(r"(?<!\d)(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)")
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
STREET_RE = re.compile(
    r"\b\d{1,6}\s+(?:[A-Za-z0-9.'-]+\s+){0,4}"
    r"(?:street|st|road|rd|avenue|ave|drive|dr|lane|ln|boulevard|blvd|court|ct|highway|hwy|parkway|pkwy|way|circle|cir)\b\.?",
    re.IGNORECASE,
)

BANNED_CLAIMS = (
    "guarantee",
    "chatgpt",
    "perplexity",
    "ai overview",
    "rank #",
    "#1",
    "text-back",
    "text back",
    "case study",
)


class ProfileError(ValueError):
    pass


def _clean(value):
    return re.sub(r"\s+", " ", str(value)).strip()


def _strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from _strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from _strings(v)


def find_private_data(profile):
    """Return labels of private-data patterns found anywhere in the profile."""
    found = []
    for s in _strings(profile):
        if PHONE_RE.search(s) and "phone number" not in found:
            found.append("phone number")
        if EMAIL_RE.search(s) and "email address" not in found:
            found.append("email address")
        if STREET_RE.search(s) and "street address" not in found:
            found.append("street address")
    return found


def load_profile(profile):
    if not isinstance(profile, dict):
        raise ProfileError("profile must be a JSON object")
    # Accept either a flat profile or {"business": {...}, ...rest}.
    if isinstance(profile.get("business"), dict):
        merged = dict(profile["business"])
        for k, v in profile.items():
            if k != "business":
                merged[k] = v
        profile = merged
    missing = [k for k in ("name", "trade", "town", "services") if not profile.get(k)]
    if missing:
        raise ProfileError("missing required field(s): " + ", ".join(missing))
    services = profile["services"]
    if isinstance(services, str):
        services = [s for s in (x.strip() for x in services.split(",")) if s]
    if not isinstance(services, list) or not services:
        raise ProfileError("services must be a non-empty list")
    private = find_private_data(profile)
    if private:
        raise ProfileError(
            "profile contains private data (" + ", ".join(private) + "); remove it before drafting"
        )
    out = dict(profile)
    out["name"] = _clean(profile["name"])
    out["trade"] = _clean(profile["trade"])
    out["town"] = _clean(profile["town"])
    out["state"] = _clean(profile.get("state") or "")
    out["services"] = [_clean(s) for s in services if _clean(s)]
    area = profile.get("service_area") or []
    if isinstance(area, str):
        area = [a.strip() for a in area.split(",") if a.strip()]
    out["service_area"] = [_clean(a) for a in area if _clean(a)] or [out["town"]]
    out["jobs"] = [j for j in (profile.get("jobs") or []) if isinstance(j, dict)]
    out["reviews"] = [r for r in (profile.get("reviews") or []) if isinstance(r, dict)]
    out["questions"] = [_clean(q) for q in (profile.get("questions") or []) if _clean(q)]
    out["week_start"] = _week_start(profile.get("week_start"))
    return out


def _week_start(value):
    if value:
        try:
            d = datetime.date.fromisoformat(str(value))
        except ValueError:
            raise ProfileError("week_start must be YYYY-MM-DD")
    else:
        today = datetime.date.today()
        d = today + datetime.timedelta(days=(7 - today.weekday()) % 7 or 7)
    # Move to the Monday of that week so the three posts land Mon/Wed/Fri.
    return d - datetime.timedelta(days=d.weekday())


def _place(p):
    return p["town"] + (", " + p["state"] if p["state"] else "")


def _service_list(services, limit=3):
    s = services[:limit]
    if len(s) == 1:
        return s[0]
    if len(s) == 2:
        return s[0] + " and " + s[1]
    return ", ".join(s[:-1]) + ", and " + s[-1]


def _area_list(p):
    return _service_list(p["service_area"], limit=4)


def build_posts(p):
    services = p["services"]
    jobs = p["jobs"]
    posts = []

    # Post 1: recent job, only if the owner supplied one. Otherwise a service spotlight.
    if jobs:
        job = jobs[0]
        svc = _clean(job.get("service") or services[0])
        town = _clean(job.get("town") or p["town"])
        notes = _clean(job.get("notes") or "")
        body = "Recent %s job in %s." % (svc, town)
        if notes:
            body += " " + notes.rstrip(".") + "."
        body += " Need %s in %s? Message %s to ask about scheduling." % (svc, town, p["name"])
        kind = "recent job"
    else:
        svc = services[0]
        body = (
            "%s in %s: %s offers %s. Message us to ask about scheduling."
            % (p["trade"].capitalize(), _place(p), p["name"], svc)
        )
        kind = "service spotlight"

    # Post 2: services and service area.
    body2 = "%s helps homes and businesses around %s with %s. Tell us what you need and we will follow up." % (
        p["name"],
        _area_list(p),
        _service_list(services),
    )

    # Post 3: common question, answered plainly.
    q_service = services[1] if len(services) > 1 else services[0]
    body3 = "Question we hear around %s: do you offer %s? Yes. %s offers %s. Send a message with your question and we will answer it." % (
        p["town"],
        q_service,
        p["name"],
        _service_list(services),
    )

    for i, (kind_i, text) in enumerate(
        ((kind, body), ("services and area", body2), ("common question", body3))
    ):
        day = p["week_start"] + datetime.timedelta(days=POST_DAYS[i])
        posts.append(
            {
                "date": day.isoformat(),
                "weekday": day.strftime("%A"),
                "type": kind_i,
                "text": text,
                "status": APPROVAL,
            }
        )
    return posts


def build_review_replies(p):
    replies = []
    owner_handles = []
    skipped = []
    for idx, r in enumerate(p["reviews"], start=1):
        try:
            rating = int(r.get("rating"))
        except (TypeError, ValueError):
            skipped.append({"review": idx, "reason": "no numeric rating"})
            continue
        text = _clean(r.get("text") or "")
        if rating >= 4:
            if rating == 5:
                opener = "Thank you for the 5-star review."
            else:
                opener = "Thank you for the review and the 4 stars."
            reply = opener + " We appreciate you choosing %s" % p["name"]
            if text:
                reply += ", and we are glad the work went well"
            reply += ". We look forward to helping you again around %s." % p["town"]
            replies.append(
                {
                    "review": idx,
                    "rating": rating,
                    "review_excerpt": text[:240],
                    "reply_draft": reply,
                    "status": APPROVAL,
                }
            )
        else:
            owner_handles.append(
                {
                    "review": idx,
                    "rating": rating,
                    "note": "Under 4 stars: the owner answers personally. No reply drafted. The review stays as the customer left it.",
                }
            )
    return replies, owner_handles, skipped


DEFAULT_QUESTIONS = (
    "What {trade} services does {name} offer?",
    "What areas around {town} does {name} serve?",
    "How do I ask {name} about scheduling {service}?",
)


def build_qa(p):
    snippets = []
    services = _service_list(p["services"], limit=6)
    answers = [
        "%s offers %s in %s and nearby areas." % (p["name"], services, _place(p)),
        "%s serves %s." % (p["name"], _area_list(p)),
        "Send %s a message through its Google Business Profile or website with the service, the town, and a good time to talk." % p["name"],
    ]
    for q, a in zip(DEFAULT_QUESTIONS, answers):
        snippets.append(
            {
                "question": q.format(
                    trade=p["trade"], name=p["name"], town=p["town"], service=p["services"][0]
                ),
                "answer": a,
                "status": APPROVAL,
            }
        )
    for q in p["questions"][:3]:
        snippets.append(
            {
                "question": q,
                "answer": "OWNER TO ANSWER: write the real answer from how %s actually works. Do not guess prices, timing, or results." % p["name"],
                "status": APPROVAL,
            }
        )
    return snippets


def build_pack(profile):
    p = load_profile(profile)
    posts = build_posts(p)
    replies, owner_handles, skipped = build_review_replies(p)
    qa = build_qa(p)
    pack = {
        "business": p["name"],
        "week_start": p["week_start"].isoformat(),
        "gbp_posts": posts,
        "review_reply_drafts": replies,
        "reviews_for_owner": owner_handles,
        "reviews_skipped": skipped,
        "local_qa_snippets": qa,
        "porchpost_handoff": {
            "note": "After the owner approves, paste approved post text into PorchPost as a draft. Keep PorchPost in dry-run (PORCHPOST_LIVE unset) until the owner approves publishing.",
            "drafts": [
                {"business": p["name"], "trade": p["trade"], "town": p["town"], "notes": post["text"], "publish": False}
                for post in posts
            ],
        },
    }
    _assert_no_claims(pack)
    return pack


def _assert_no_claims(pack):
    blob = json.dumps(pack).lower()
    for phrase in BANNED_CLAIMS:
        if phrase in blob:
            raise ProfileError("output would contain a disallowed claim: " + phrase)
    if PHONE_RE.search(blob) or EMAIL_RE.search(blob):
        raise ProfileError("output would contain private contact data")


def render_markdown(pack):
    out = [
        "# Weekly Google Business Profile pack: %s" % pack["business"],
        "",
        "DRAFTS ONLY. Nothing here is posted or sent. Every item is %s." % APPROVAL,
        "Week of %s." % pack["week_start"],
        "",
        "## Google Business Profile posts (3 this week)",
        "",
    ]
    for post in pack["gbp_posts"]:
        out.append("### %s %s (%s)" % (post["weekday"], post["date"], post["type"]))
        out.append("")
        out.append(post["text"])
        out.append("")
        out.append("Status: %s" % post["status"])
        out.append("")
    out.append("## Review reply drafts (supplied 4 and 5 star reviews only)")
    out.append("")
    if pack["review_reply_drafts"]:
        for r in pack["review_reply_drafts"]:
            out.append("- Review %d (%d stars): %s" % (r["review"], r["rating"], r["review_excerpt"] or "(no text)"))
            out.append("  - Reply draft: %s" % r["reply_draft"])
            out.append("  - Status: %s" % r["status"])
    else:
        out.append("- No supplied 4 or 5 star reviews.")
    out.append("")
    if pack["reviews_for_owner"]:
        out.append("## Reviews for the owner to answer personally")
        out.append("")
        for r in pack["reviews_for_owner"]:
            out.append("- Review %d (%d stars): %s" % (r["review"], r["rating"], r["note"]))
        out.append("")
    if pack["reviews_skipped"]:
        out.append("## Reviews skipped")
        out.append("")
        for r in pack["reviews_skipped"]:
            out.append("- Review %d: %s" % (r["review"], r["reason"]))
        out.append("")
    out.append("## Local answer (Q&A) snippets")
    out.append("")
    for q in pack["local_qa_snippets"]:
        out.append("- Q: %s" % q["question"])
        out.append("  - A: %s" % q["answer"])
    out.append("")
    out.append("## PorchPost handoff")
    out.append("")
    out.append(pack["porchpost_handoff"]["note"])
    out.append("")
    out.append("Review rules: never write, buy, or filter reviews, and never ask only happy customers for reviews.")
    out.append("")
    return "\n".join(out)


def main(argv):
    args = [a for a in argv[1:] if a != "--json"]
    as_json = "--json" in argv[1:]
    if len(args) != 1:
        sys.exit(__doc__)
    raw = sys.stdin.read() if args[0] == "-" else open(args[0], encoding="utf-8").read()
    try:
        pack = build_pack(json.loads(raw))
    except (ProfileError, json.JSONDecodeError) as e:
        sys.exit("gbp_pack: %s" % e)
    if as_json:
        sys.stdout.write(json.dumps(pack, indent=2) + "\n")
    else:
        sys.stdout.write(render_markdown(pack))


if __name__ == "__main__":
    main(sys.argv)
