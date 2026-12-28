#!/usr/bin/env python3
"""Attach the JoyDrop engagement assets to every game page (idempotent).

Adds:
  * assets/next-game.css  — next-game recommendation cards + score-card buttons + ?target badge
  * assets/count.js       — direct-play click beacon (one per session)
  * assets/score-card.js  — challenge card (PNG) + challenge link + target badge
  * assets/next-game.js   — renders the recommendation cards, challenge buttons + beacons
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from patch_games import ORDER, GAMES  # noqa: E402

CSS_LINK = '  <link rel="stylesheet" href="../../assets/next-game.css">\n'
COUNT_JS = '  <script src="../../assets/count.js" defer></script>\n'
SCORE_JS = '  <script src="../../assets/score-card.js" defer></script>\n'
NEXT_JS = '  <script src="../../assets/next-game.js" defer></script>\n'


def patch(slug: str):
    p = GAMES / slug / "index.html"
    s = p.read_text(encoding="utf-8")
    changed = []
    if "assets/next-game.css" not in s:
        marker = '  <link rel="stylesheet" href="../arcade-bar.css">\n'
        if marker not in s:
            raise SystemExit(f"[{slug}] missing arcade-bar.css link")
        s = s.replace(marker, marker + CSS_LINK, 1)
        changed.append("css")
    if "assets/count.js" not in s or "assets/next-game.js" not in s:
        if "</body>" not in s:
            raise SystemExit(f"[{slug}] missing </body>")
        add = ""
        if "assets/count.js" not in s:
            add += COUNT_JS
        if "assets/score-card.js" not in s:
            add += SCORE_JS
        if "assets/next-game.js" not in s:
            add += NEXT_JS
        s = s.replace("</body>", add + "</body>", 1)
        changed.append("js")
    if "assets/score-card.js" not in s:
        if NEXT_JS in s:
            s = s.replace(NEXT_JS, SCORE_JS + NEXT_JS, 1)
        elif "</body>" in s:
            s = s.replace("</body>", SCORE_JS + "</body>", 1)
        else:
            raise SystemExit(f"[{slug}] cannot place score-card.js")
        changed.append("score-card")
    if changed:
        p.write_text(s, encoding="utf-8")
        print(f"[ok]  {slug} engagement patched: {', '.join(changed)}")
    else:
        print(f"[skip] {slug} already has engagement assets")


if __name__ == "__main__":
    for slug in ORDER:
        patch(slug)
