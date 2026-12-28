#!/usr/bin/env python3
"""Write the static fallback snapshot assets/popular.json.

The live ranking comes from GET /api/popular (Netlify Function + Blobs).
This zero-click snapshot is the offline/CDN-safe fallback served to the hub when
Functions are unavailable or before the first click arrives. Pages also keep a
10-minute localStorage cache of the last snapshot they saw.

Run after changing the 17-game list or data-base seeds:
    python3 scripts/make_popular_json.py
"""
import json
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
OUT = SITE / "assets" / "popular.json"

SLUGS = [
    "neon-merge", "hoho-bungeoppang", "gate-rush", "neon-rooftop-run",
    "neon-survivor", "neon-breaker", "neon-stack", "neon-2048",
    "neon-dodge", "neon-snake", "neon-striker", "neon-slug", "neon-smash",
    "neon-pop", "neon-qix", "neon-trap", "neon-overdrive",
]
BASE = {
    "neon-merge": 80, "hoho-bungeoppang": 70, "gate-rush": 60,
    "neon-rooftop-run": 90, "neon-survivor": 100, "neon-breaker": 50,
    "neon-stack": 40, "neon-2048": 30, "neon-dodge": 20,
    "neon-snake": 85, "neon-striker": 75, "neon-slug": 72, "neon-smash": 65,
    "neon-pop": 78, "neon-qix": 68, "neon-trap": 82, "neon-overdrive": 76,
}


def build(now=None):
    now = now or datetime.now(timezone.utc)
    scores = {s: round(BASE[s] / 20, 2) for s in SLUGS}
    counts = {s: 0 for s in SLUGS}
    order = sorted(SLUGS, key=lambda s: (-scores[s], -(BASE[s] / 20), SLUGS.index(s)))
    return {
        "v": 1,
        "updatedAt": now.replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "scores": scores,
        "counts": counts,
        "order": order,
    }


if __name__ == "__main__":
    snap = build()
    OUT.write_text(json.dumps(snap, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(SITE)} — order top 3: {', '.join(snap['order'][:3])}")
