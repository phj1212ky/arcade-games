#!/usr/bin/env python3
"""Attach the JoyDrop engagement assets to every game page (idempotent).

Adds:
  * assets/next-game.css  — compact next-game recommendation cards inside lobby/game-over screens
  * assets/count.js       — direct-play click beacon (one per session)
  * assets/next-game.js   — renders the recommendation cards + recommendation click beacon
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from patch_games import ORDER, GAMES  # noqa: E402

CSS_LINK = '  <link rel="stylesheet" href="../../assets/next-game.css">\n'
SCRIPTS = (
    '  <script src="../../assets/count.js" defer></script>\n'
    '  <script src="../../assets/next-game.js" defer></script>\n'
)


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
    if "assets/next-game.js" not in s:
        if "</body>" not in s:
            raise SystemExit(f"[{slug}] missing </body>")
        s = s.replace("</body>", SCRIPTS + "</body>", 1)
        changed.append("js")
    if changed:
        p.write_text(s, encoding="utf-8")
        print(f"[ok]  {slug} engagement patched: {', '.join(changed)}")
    else:
        print(f"[skip] {slug} already has engagement assets")


if __name__ == "__main__":
    for slug in ORDER:
        patch(slug)
