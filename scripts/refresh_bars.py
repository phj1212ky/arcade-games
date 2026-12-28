#!/usr/bin/env python3
"""Refresh the JoyDrop top bar and the in-screen "other games" link rows of every
already-patched game page so they include all games in ORDER (e.g. after adding
NEON SURVIVOR). Idempotent: run any time after adding a game to patch_games.GAME_META.

Usage:  python3 scripts/refresh_bars.py            (all games except unpatched ones)
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from patch_games import GAME_META, ORDER, GAMES  # noqa: E402

BODY_CLASS_TO_SLUG = {m["cls"]: slug for slug, m in GAME_META.items()}


def nav_html(current: str) -> str:
    chips = []
    for slug in ORDER:
        m = GAME_META[slug]
        label = f'{m["icon"]} {m["name"]}'
        if slug == current:
            chips.append(f'      <span class="jd-chip is-current" aria-current="page">{label}</span>')
        else:
            chips.append(f'      <a class="jd-chip is-next" href="../{slug}/">{label}</a>')
    return '<nav class="jd-nav" aria-label="다른 게임 바로 해보기">\n' + "\n".join(chips) + "\n    </nav>"


def links_html(current: str, home_label: str = "아케이드 홈") -> str:
    # The top bar already exposes every game as a chip; keep the in-screen row
    # compact (4 picks + home) so lobby/game-over content and the next-game
    # recommendation cards stay visible without scrolling.
    parts = []
    for slug in [s for s in ORDER if s != current][:4]:
        m = GAME_META[slug]
        parts.append(f'<a href="../{slug}/">{m["name"]}</a>')
    parts.append(f'<a href="../../">{home_label}</a>')
    sep = '\n          <span aria-hidden="true">·</span>\n          '
    return sep.join(parts)


def refresh(slug: str):
    p = GAMES / slug / "index.html"
    s = p.read_text(encoding="utf-8")
    if "jd-bar" not in s:
        print(f"[skip] {slug}: not patched yet")
        return
    m = re.search(r'<nav class="jd-nav"[^>]*>.*?</nav>', s, re.S)
    if not m:
        print(f"[skip] {slug}: no jd-nav")
        return
    s = s[:m.start()] + nav_html(slug) + s[m.end():]

    def repl_nav(nav_match):
        open_tag, attrs, inner, close = nav_match.group(1), nav_match.group(2), nav_match.group(3), nav_match.group(4)
        home = "JoyDrop 홈" if "game-links" in open_tag else "아케이드 홈"
        return open_tag + attrs + inner + links_html(slug, home) + close

    # <nav class="jd-more|game-links|site-links" ...> inner </nav>
    pat = re.compile(r'(<nav class="(?:jd-more|game-links|site-links)")?')
    # simpler: handle each class separately
    for cls in ("jd-more", "game-links", "site-links"):
        rx = re.compile(r'(<nav class="' + cls + r'")([^>]*>)(.*?)(</nav>)', re.S)
        home = "JoyDrop 홈" if cls == "game-links" else "아케이드 홈"

        def f(mm, home=home):
            return mm.group(1) + mm.group(2) + "\n          " + links_html(slug, home) + "\n        " + mm.group(4)

        s, n = rx.subn(f, s)
    p.write_text(s, encoding="utf-8")
    print(f"[ok]  {slug} bars refreshed")


if __name__ == "__main__":
    for slug in ORDER:
        refresh(slug)
