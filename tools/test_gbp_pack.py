#!/usr/bin/env python3
"""Offline tests for tools/gbp_pack.py. Stdlib only, no network.

Run:  python3 -m unittest tools/test_gbp_pack.py -v
  or: python3 tools/test_gbp_pack.py
"""
import json
import os
import subprocess
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import gbp_pack  # noqa: E402

SCRIPT = os.path.join(HERE, "gbp_pack.py")


def profile(**overrides):
    p = {
        "name": "Example Lawn Care",
        "trade": "lawn care",
        "town": "Cullman",
        "state": "AL",
        "services": ["mowing", "edging", "leaf cleanup"],
        "service_area": ["Cullman", "Hanceville"],
        "week_start": "2026-12-30",
        "jobs": [{"service": "mowing", "town": "Cullman", "notes": "Edged the front walk"}],
        "reviews": [
            {"rating": 5, "text": "Showed up on time.", "author": "Sample Reviewer"},
            {"rating": 4, "text": "Good work"},
            {"rating": 2, "text": "Arrived late"},
        ],
        "questions": ["How often should a lawn be mowed?"],
    }
    p.update(overrides)
    return p


class GbpPackTests(unittest.TestCase):
    def test_three_posts_monday_wednesday_friday(self):
        pack = gbp_pack.build_pack(profile())
        posts = pack["gbp_posts"]
        self.assertEqual(len(posts), 3)
        self.assertEqual([p["weekday"] for p in posts], ["Monday", "Wednesday", "Friday"])
        # week_start on a Wednesday snaps back to that week's Monday
        self.assertEqual([p["date"] for p in posts], ["2026-12-28", "2026-12-30", "2027-01-01"])
        self.assertTrue(all(p["status"] == "awaiting owner approval" for p in posts))

    def test_recent_job_used_when_supplied(self):
        pack = gbp_pack.build_pack(profile())
        self.assertIn("Recent mowing job in Cullman", pack["gbp_posts"][0]["text"])
        self.assertIn("Edged the front walk", pack["gbp_posts"][0]["text"])

    def test_no_job_falls_back_to_service_spotlight(self):
        pack = gbp_pack.build_pack(profile(jobs=[]))
        self.assertEqual(pack["gbp_posts"][0]["type"], "service spotlight")
        self.assertNotIn("Recent", pack["gbp_posts"][0]["text"])

    def test_replies_only_for_four_and_five_star_reviews(self):
        pack = gbp_pack.build_pack(profile())
        ratings = [r["rating"] for r in pack["review_reply_drafts"]]
        self.assertEqual(ratings, [5, 4])
        self.assertEqual(len(pack["reviews_for_owner"]), 1)
        self.assertEqual(pack["reviews_for_owner"][0]["rating"], 2)
        self.assertNotIn("reply_draft", pack["reviews_for_owner"][0])

    def test_reviewer_names_are_dropped(self):
        blob = json.dumps(gbp_pack.build_pack(profile()))
        self.assertNotIn("Sample Reviewer", blob)

    def test_low_star_review_text_is_not_reused(self):
        blob = json.dumps(gbp_pack.build_pack(profile()))
        self.assertNotIn("Arrived late", blob)

    def test_qa_snippets_include_owner_question(self):
        pack = gbp_pack.build_pack(profile())
        qs = [q["question"] for q in pack["local_qa_snippets"]]
        self.assertGreaterEqual(len(qs), 4)
        self.assertIn("How often should a lawn be mowed?", qs)
        owner_q = [q for q in pack["local_qa_snippets"] if q["question"] == "How often should a lawn be mowed?"][0]
        self.assertTrue(owner_q["answer"].startswith("OWNER TO ANSWER"))

    def test_no_banned_claims(self):
        blob = json.dumps(gbp_pack.build_pack(profile())).lower()
        for phrase in gbp_pack.BANNED_CLAIMS:
            self.assertNotIn(phrase, blob)
        self.assertNotIn("$", blob)

    def test_handoff_is_unpublished(self):
        pack = gbp_pack.build_pack(profile())
        drafts = pack["porchpost_handoff"]["drafts"]
        self.assertEqual(len(drafts), 3)
        self.assertTrue(all(d["publish"] is False for d in drafts))

    def test_nested_business_shape_accepted(self):
        nested = {"business": {"name": "Example HVAC", "trade": "HVAC", "town": "Cullman", "services": ["AC repair"]},
                  "week_start": "2026-12-28"}
        pack = gbp_pack.build_pack(nested)
        self.assertEqual(pack["business"], "Example HVAC")
        self.assertEqual(len(pack["gbp_posts"]), 3)

    def test_missing_required_field_rejected(self):
        p = profile()
        del p["services"]
        with self.assertRaises(gbp_pack.ProfileError):
            gbp_pack.build_pack(p)

    def test_private_data_rejected(self):
        samples = [
            {"notes": "call 555" + "-123-" + "4567"},
            {"notes": "owner" + "@" + "example.com"},
            {"notes": "shop at 123 Main " + "Street"},
        ]
        for job in samples:
            with self.assertRaises(gbp_pack.ProfileError):
                gbp_pack.build_pack(profile(jobs=[job]))

    def test_bad_week_start_rejected(self):
        with self.assertRaises(gbp_pack.ProfileError):
            gbp_pack.build_pack(profile(week_start="next monday"))

    def test_deterministic(self):
        a = gbp_pack.build_pack(profile())
        b = gbp_pack.build_pack(profile())
        self.assertEqual(a, b)

    def test_cli_markdown_and_json(self):
        raw = json.dumps(profile())
        md = subprocess.run([sys.executable, SCRIPT, "-"], input=raw, capture_output=True, text=True)
        self.assertEqual(md.returncode, 0, md.stderr)
        self.assertIn("DRAFTS ONLY", md.stdout)
        self.assertIn("## Google Business Profile posts (3 this week)", md.stdout)
        js = subprocess.run([sys.executable, SCRIPT, "-", "--json"], input=raw, capture_output=True, text=True)
        self.assertEqual(js.returncode, 0, js.stderr)
        self.assertEqual(len(json.loads(js.stdout)["gbp_posts"]), 3)

    def test_cli_rejects_private_data(self):
        raw = json.dumps(profile(jobs=[{"notes": "reach us at 555" + ".123." + "4567"}]))
        res = subprocess.run([sys.executable, SCRIPT, "-"], input=raw, capture_output=True, text=True)
        self.assertNotEqual(res.returncode, 0)
        self.assertIn("private data", res.stderr)


if __name__ == "__main__":
    unittest.main(verbosity=2)
