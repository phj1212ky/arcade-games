#!/usr/bin/env python3
"""Apply the JoyDrop arcade-site patches to the copied game pages.

Run after copying fresh game sources from ../html5-game, ../html5-korean-classic,
../html5-shooter into ./games/<slug>/. Idempotent: skips files already patched.

What it does for each game index.html:
  * rewrites canonical / og:url / og:image / JSON-LD to https://playjoydrop.netlify.app
  * adds the Google AdSense snippet (ca-pub-4272237842586103) to <head>
  * loads ../arcade-bar.css and inserts the JoyDrop top bar (home + other-game chips)
  * removes every MoaTool link; in-game "more games" rows point to the other JoyDrop games
"""
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
GAMES = SITE / "games"
BASE = "https://playjoydrop.netlify.app"
PUB = "ca-pub-4272237842586103"

ADSENSE = (
    '  <!-- Google AdSense 사이트 확인·자동 광고 스크립트 (게시자 ID: ca-pub-4272237842586103) -->\n'
    f'  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={PUB}" crossorigin="anonymous"></script>\n'
)

GAME_META = {
    "neon-merge": {
        "cls": "game-neon",
        "name": "NEON MERGE",
        "icon": "✦",
        "og": "og-neon-merge.png",
    },
    "hoho-bungeoppang": {
        "cls": "game-hoho",
        "name": "호호 붕어빵",
        "icon": "🐟",
        "og": "og-hoho-bungeoppang.png",
    },
    "gate-rush": {
        "cls": "game-gate",
        "name": "GATE RUSH",
        "icon": "🔫",
        "og": "og-gate-rush.png",
    },
    "neon-rooftop-run": {
        "cls": "game-runner",
        "name": "NEON ROOFTOP RUN",
        "icon": "🏃",
        "og": "og-neon-rooftop-run.png",
    },
    "neon-survivor": {
        "cls": "game-survivor",
        "name": "NEON SURVIVOR",
        "icon": "💥",
        "og": "og-neon-survivor.png",
    },
    "neon-breaker": {
        "cls": "game-breaker",
        "name": "NEON BREAKER",
        "icon": "🧱",
        "og": "og-neon-breaker.png",
    },
    "neon-stack": {
        "cls": "game-stack",
        "name": "NEON TOWER STACK",
        "icon": "🗼",
        "og": "og-neon-stack.png",
    },
    "neon-2048": {
        "cls": "game-2048",
        "name": "NEON BLOCK 2048",
        "icon": "🔢",
        "og": "og-neon-2048.png",
    },
    "neon-dodge": {
        "cls": "game-dodge",
        "name": "NEON DODGE",
        "icon": "🌀",
        "og": "og-neon-dodge.png",
    },
    "neon-snake": {
        "cls": "game-snake",
        "name": "NEON SNAKE DX",
        "icon": "🐍",
        "og": "og-neon-snake.png",
    },
    "neon-striker": {
        "cls": "game-striker",
        "name": "NEON STRIKER 1999",
        "icon": "✈️",
        "og": "og-neon-striker.png",
    },
    "neon-slug": {
        "cls": "game-slug",
        "name": "NEON SLUG",
        "icon": "🔫",
        "og": "og-neon-slug.png",
    },
    "neon-smash": {
        "cls": "game-smash",
        "name": "NEON SMASH",
        "icon": "⚡",
        "og": "og-neon-smash.png",
    },
    "neon-pop": {
        "cls": "game-pop",
        "name": "NEON POP",
        "icon": "🫧",
        "og": "og-neon-pop.png",
    },
    "neon-qix": {
        "cls": "game-qix",
        "name": "NEON QIX",
        "icon": "🗺️",
        "og": "og-neon-qix.png",
    },
    "neon-trap": {
        "cls": "game-trap",
        "name": "NEON BUBBLE TRAP",
        "icon": "🪤",
        "og": "og-neon-trap.png",
    },
    "neon-overdrive": {
        "cls": "game-overdrive",
        "name": "NEON OVERDRIVE",
        "icon": "🏎️",
        "og": "og-neon-overdrive.png",
    },
}
ORDER = ["neon-merge", "hoho-bungeoppang", "gate-rush", "neon-rooftop-run", "neon-survivor", "neon-breaker", "neon-stack", "neon-2048", "neon-dodge", "neon-snake", "neon-striker", "neon-slug", "neon-smash", "neon-pop", "neon-qix", "neon-trap", "neon-overdrive"]


def bar_html(current: str) -> str:
    chips = []
    for slug in ORDER:
        m = GAME_META[slug]
        label = f'{m["icon"]} {m["name"]}'
        if slug == current:
            chips.append(f'      <span class="jd-chip is-current" aria-current="page">{label}</span>')
        else:
            chips.append(f'      <a class="jd-chip is-next" href="../{slug}/">{label}</a>')
    nav = "\n".join(chips)
    return (
        '  <!-- JoyDrop arcade bar -->\n'
        '  <header class="jd-bar" aria-label="JoyDrop 아케이드 메뉴">\n'
        '    <a class="jd-brand" href="../../" title="JoyDrop 홈으로" aria-label="JoyDrop 홈">\n'
        '      <span class="jd-brand-ic" aria-hidden="true">🎮</span><span>JoyDrop</span><small>ARCADE</small>\n'
        '    </a>\n'
        '    <nav class="jd-nav" aria-label="다른 게임 바로 해보기">\n'
        f'{nav}\n'
        '    </nav>\n'
        '  </header>\n'
    )


def once(text: str, old: str, new: str, count: int = 1, label: str = "") -> str:
    n = text.count(old)
    if n != count:
        raise SystemExit(f"patch failed ({label}): expected {count} occurrence(s), found {n}\n---\n{old[:160]}")
    return text.replace(old, new)


def must_absent(text: str, needle: str, slug: str):
    if needle in text:
        raise SystemExit(f"[{slug}] leftover forbidden string found: {needle!r}")


def patch(slug: str):
    p = GAMES / slug / "index.html"
    s = p.read_text(encoding="utf-8")
    if "jd-bar" in s:
        print(f"[skip] {slug} already patched")
        return
    meta = GAME_META[slug]

    # 1) body class
    if slug == "neon-rooftop-run":
        s = once(s, '<body data-state="start">', '<body class="game-runner" data-state="start">', 1, f"{slug} body")
    elif slug == "neon-survivor":
        s = once(s, '<body data-state="start">', '<body class="game-survivor" data-state="start">', 1, f"{slug} body")
    elif slug in ("neon-breaker", "neon-stack", "neon-2048", "neon-dodge", "neon-snake", "neon-striker", "neon-slug", "neon-smash", "neon-pop", "neon-qix", "neon-trap", "neon-overdrive"):
        s = once(s, '<body data-state="start">', f'<body class="{meta["cls"]}" data-state="start">', 1, f"{slug} body")
    else:
        s = once(s, "<body>", f'<body class="{meta["cls"]}">', 1, f"{slug} body")

    # 2) arcade-bar.css after style.css
    s = once(
        s,
        '  <link rel="stylesheet" href="style.css">\n',
        '  <link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="../arcade-bar.css">\n',
        1,
        f"{slug} css",
    )
    # 2b) Netlify badge guard (removes the free-plan "Powered by Netlify" HUD iframe)
    if "badge-guard.js" not in s:
        s = once(
            s,
            "</head>",
            '  <script src="../../badge-guard.js"></script>\n</head>',
            1,
            f"{slug} badge guard",
        )

    # 3) AdSense snippet in <head> (hoho & gate already have it)
    if "adsbygoogle.js" not in s:
        s = once(s, "</head>", ADSENSE + "</head>", 1, f"{slug} adsense")

    # 4) top bar after #bg
    bg = '  <div id="bg" aria-hidden="true"></div>\n'
    s = once(s, bg, bg + "\n" + bar_html(slug), 1, f"{slug} bar")

    # ---- per game head + link rewrites ----
    if slug == "neon-merge":
        old_head = (
            '  <meta name="theme-color" content="#05060f">\n'
            '  <meta property="og:title" content="NEON MERGE — Physics Merge Puzzle">\n'
            '  <meta property="og:description" content="Drop the orbs. Fuse the light. A 60-second neon physics merge arcade game.">\n'
            '  <meta property="og:type" content="website">\n'
        )
        new_head = (
            '  <meta name="theme-color" content="#05060f">\n'
            f'  <link rel="canonical" href="{BASE}/games/neon-merge/">\n'
            '  <meta property="og:title" content="NEON MERGE — Physics Merge Puzzle">\n'
            '  <meta property="og:description" content="Drop the orbs. Fuse the light. A 60-second neon physics merge arcade game.">\n'
            '  <meta property="og:type" content="website">\n'
            f'  <meta property="og:url" content="{BASE}/games/neon-merge/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/og-neon-merge.png">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n'
            '  <meta name="twitter:card" content="summary_large_image">\n'
            '  <meta name="twitter:title" content="NEON MERGE — Physics Merge Puzzle">\n'
            '  <meta name="twitter:description" content="Drop the orbs. Fuse the light. A 60-second neon physics merge arcade game.">\n'
            f'  <meta name="twitter:image" content="{BASE}/assets/og-neon-merge.png">\n'
        )
        s = once(s, old_head, new_head, 1, "neon head")
        ld = (
            '  <script type="application/ld+json">\n'
            '  {"@context":"https://schema.org","@type":"VideoGame","name":"NEON MERGE",'
            f'"url":"{BASE}/games/neon-merge/",'
            '"description":"Fast neon physics merge puzzle: drop glowing orbs, fuse matching ones, chain combos and beat your best score.",'
            '"genre":["Arcade","Puzzle"],"gamePlatform":["Web Browser"],"applicationCategory":"Game","operatingSystem":"Any",'
            '"inLanguage":["en","ko"],"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},'
            f'"publisher":{{"@type":"Organization","name":"JoyDrop","url":"{BASE}/"}}}}\n'
            '  </script>\n'
        )
        s = once(s, "</head>", ld + "</head>", 1, "neon ld")
        more = (
            '\n        <nav class="jd-more" aria-label="다른 게임 바로 해보기">'
            '<a href="../hoho-bungeoppang/">호호 붕어빵</a><span aria-hidden="true">·</span>'
            '<a href="../gate-rush/">GATE RUSH</a><span aria-hidden="true">·</span>'
            '<a href="../../">아케이드 홈</a></nav>'
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="keysHint">Enter / Space start · P pause · M mute</p>\n',
            '        <p class="keys-hint" data-i18n="keysHint">Enter / Space start · P pause · M mute</p>' + more + "\n",
            1,
            "neon start more",
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space to retry</p>\n',
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space to retry</p>' + more + "\n",
            1,
            "neon over more",
        )

    elif slug == "hoho-bungeoppang":
        s = once(
            s,
            '<link rel="canonical" href="https://phj1212ky.github.io/games/hoho-bungeoppang/">',
            f'<link rel="canonical" href="{BASE}/games/hoho-bungeoppang/">',
            1, "hoho canonical",
        )
        s = once(
            s,
            '<meta property="og:url" content="https://phj1212ky.github.io/games/hoho-bungeoppang/">',
            f'<meta property="og:url" content="{BASE}/games/hoho-bungeoppang/">',
            1, "hoho og:url",
        )
        s = once(
            s,
            '<meta property="og:image" content="https://phj1212ky.github.io/games/hoho-bungeoppang/cover.png">',
            f'<meta property="og:image" content="{BASE}/assets/og-hoho-bungeoppang.png">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">',
            1, "hoho og:image",
        )
        s = once(
            s,
            '<meta name="twitter:image" content="https://phj1212ky.github.io/games/hoho-bungeoppang/cover.png">',
            f'<meta name="twitter:image" content="{BASE}/assets/og-hoho-bungeoppang.png">',
            1, "hoho tw:image",
        )
        s = once(
            s,
            '"url": "https://phj1212ky.github.io/games/hoho-bungeoppang/",',
            f'"url": "{BASE}/games/hoho-bungeoppang/",',
            1, "hoho ld url",
        )
        s = once(
            s,
            '"publisher": { "@type": "Organization", "name": "모아툴 (MoaTool)" }',
            f'"publisher": {{ "@type": "Organization", "name": "JoyDrop", "url": "{BASE}/" }}',
            1, "hoho ld publisher",
        )
        old_nav = (
            '        <nav class="game-links" aria-label="더 보기">\n'
            '          <a href="https://phj1212ky.github.io/" target="_blank" rel="noopener" data-i18n="linkHome">모아툴 홈</a>\n'
            '          <span aria-hidden="true">·</span>\n'
            '          <a href="https://phj1212ky.github.io/games/neon-merge/" target="_blank" rel="noopener">NEON MERGE</a>\n'
            '        </nav>'
        )
        new_nav = (
            '        <nav class="game-links" aria-label="다른 게임 바로 해보기">\n'
            '          <a href="../neon-merge/">NEON MERGE</a>\n'
            '          <span aria-hidden="true">·</span>\n'
            '          <a href="../gate-rush/">GATE RUSH</a>\n'
            '          <span aria-hidden="true">·</span>\n'
            '          <a href="../../">JoyDrop 홈</a>\n'
            '        </nav>'
        )
        s = once(s, old_nav, new_nav, 2, "hoho navs")

    elif slug == "gate-rush":
        if 'rel="canonical"' in s:
            s = once(
                s,
                '<link rel="canonical" href="https://phj1212ky.github.io/games/gate-rush/">',
                f'<link rel="canonical" href="{BASE}/games/gate-rush/">',
                1, "gate canonical",
            )
        else:
            s = once(
                s,
                '  <meta name="theme-color" content="#05060f">\n',
                '  <meta name="theme-color" content="#05060f">\n'
                f'  <link rel="canonical" href="{BASE}/games/gate-rush/">\n',
                1, "gate canonical (insert)",
            )
        s = once(
            s,
            '<meta property="og:type" content="website">\n',
            '<meta property="og:type" content="website">\n'
            f'  <meta property="og:url" content="{BASE}/games/gate-rush/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/og-gate-rush.png">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n',
            1, "gate og",
        )
        s = once(
            s,
            '<meta name="twitter:description" content="Shoot the gates, grow your squad, shred the boss.">\n',
            '<meta name="twitter:description" content="Shoot the gates, grow your squad, shred the boss.">\n'
            f'  <meta name="twitter:image" content="{BASE}/assets/og-gate-rush.png">\n',
            1, "gate tw:image",
        )
        s = once(
            s,
            '"name":"GATE RUSH: Squad Shooter","description":',
            f'"name":"GATE RUSH: Squad Shooter","url":"{BASE}/games/gate-rush/","description":',
            1, "gate ld url",
        )
        s = once(
            s,
            '"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}',
            '"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},'
            f'"publisher":{{"@type":"Organization","name":"JoyDrop","url":"{BASE}/"}}}}',
            1, "gate ld publisher",
        )
        old_nav = (
            '      <nav class="site-links" aria-label="More from MoaTool">\n'
            '        <a href="https://phj1212ky.github.io/" target="_blank" rel="noopener">모아툴 홈</a>\n'
            '        <a href="https://phj1212ky.github.io/games/neon-merge/" target="_blank" rel="noopener">NEON MERGE</a>\n'
            '      </nav>'
        )
        new_nav = (
            '      <nav class="site-links" aria-label="More games on JoyDrop">\n'
            '        <a href="../neon-merge/">NEON MERGE</a>\n'
            '        <a href="../hoho-bungeoppang/">호호 붕어빵</a>\n'
            '        <a href="../../">JoyDrop 홈</a>\n'
            '      </nav>'
        )
        s = once(s, old_nav, new_nav, 3, "gate navs")

    elif slug == "neon-rooftop-run":
        s = once(
            s,
            '  <!-- 배포 도메인이 정해지면 <link rel="canonical"> 과 og:url / og:image 절대 주소를 이 페이지로 맞춰 넣는다. -->\n',
            '', 1, "runner comment",
        )
        s = once(
            s,
            '  <meta name="theme-color" content="#0a0620">\n',
            '  <meta name="theme-color" content="#0a0620">\n'
            f'  <link rel="canonical" href="{BASE}/games/neon-rooftop-run/">\n'
            f'  <meta property="og:url" content="{BASE}/games/neon-rooftop-run/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/og-neon-rooftop-run.png">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n',
            1, "runner og",
        )
        s = once(
            s,
            '<meta name="twitter:description" content="원버튼 2단 점프·슬라이드·피버 질주! 설치 없는 무료 HTML5 웹게임.">\n',
            '<meta name="twitter:description" content="원버튼 2단 점프·슬라이드·피버 질주! 설치 없는 무료 HTML5 웹게임.">\n'
            f'  <meta name="twitter:image" content="{BASE}/assets/og-neon-rooftop-run.png">\n',
            1, "runner tw:image",
        )
        s = once(
            s,
            '"alternateName": "네온 루프탑 질주",',
            f'"alternateName": "네온 루프탑 질주",\n    "url": "{BASE}/games/neon-rooftop-run/",',
            1, "runner ld url",
        )
        s = once(
            s,
            '"publisher": { "@type": "Organization", "name": "성하송" }',
            f'"publisher": {{ "@type": "Organization", "name": "JoyDrop", "url": "{BASE}/" }}',
            1, "runner ld publisher",
        )
        more = (
            '\n      <nav class="jd-more" aria-label="다른 게임 바로 해보기">'
            '<a href="../neon-merge/">NEON MERGE</a><span aria-hidden="true">·</span>'
            '<a href="../hoho-bungeoppang/">호호 붕어빵</a><span aria-hidden="true">·</span>'
            '<a href="../gate-rush/">GATE RUSH</a><span aria-hidden="true">·</span>'
            '<a href="../../">아케이드 홈</a></nav>'
        )
        s = once(
            s,
            '      <p class="keys-hint" data-i18n="keysHint">Space/↑ 점프 · ↓ 슬라이드 · P 일시정지 · M 소리 · Enter 시작</p>\n',
            '      <p class="keys-hint" data-i18n="keysHint">Space/↑ 점프 · ↓ 슬라이드 · P 일시정지 · M 소리 · Enter 시작</p>' + more + "\n",
            1, "runner start more",
        )
        s = once(
            s,
            '      <p class="keys-hint" data-i18n="retryHint">Space / Enter로 다시 시작</p>\n',
            '      <p class="keys-hint" data-i18n="retryHint">Space / Enter로 다시 시작</p>' + more + "\n",
            1, "runner over more",
        )

    elif slug == "neon-survivor":
        s = once(
            s,
            '  <!-- 배포 도메인이 정해지면 <link rel="canonical"> 과 og:url / og:image 절대 주소를 이 페이지로 맞춰 넣는다. -->\n',
            '', 1, "survivor comment",
        )
        s = once(
            s,
            '  <meta name="theme-color" content="#070318">\n',
            '  <meta name="theme-color" content="#070318">\n'
            f'  <link rel="canonical" href="{BASE}/games/neon-survivor/">\n'
            f'  <meta property="og:url" content="{BASE}/games/neon-survivor/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/og-neon-survivor.png">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n',
            1, "survivor og",
        )
        s = once(
            s,
            '  <meta name="twitter:description" content="이동만 하세요, 공격은 알아서! 레벨업 3지선다 강화·웨이브 보스·무한 서바이벌. 설치 없는 무료 HTML5 웹게임.">\n',
            '  <meta name="twitter:description" content="이동만 하세요, 공격은 알아서! 레벨업 3지선다 강화·웨이브 보스·무한 서바이벌. 설치 없는 무료 HTML5 웹게임.">\n'
            f'  <meta name="twitter:image" content="{BASE}/assets/og-neon-survivor.png">\n',
            1, "survivor tw:image",
        )
        s = once(
            s,
            '"alternateName": "네온 서바이버",',
            f'"alternateName": "네온 서바이버",\n    "url": "{BASE}/games/neon-survivor/",',
            1, "survivor ld url",
        )
        s = once(
            s,
            '"publisher": { "@type": "Organization", "name": "성하송" }',
            f'"publisher": {{ "@type": "Organization", "name": "JoyDrop", "url": "{BASE}/" }}',
            1, "survivor ld publisher",
        )
        more = (
            '\n        <nav class="jd-more" aria-label="다른 게임 바로 해보기">'
            '<a href="../neon-merge/">NEON MERGE</a><span aria-hidden="true">·</span>'
            '<a href="../hoho-bungeoppang/">호호 붕어빵</a><span aria-hidden="true">·</span>'
            '<a href="../gate-rush/">GATE RUSH</a><span aria-hidden="true">·</span>'
            '<a href="../neon-rooftop-run/">NEON ROOFTOP RUN</a><span aria-hidden="true">·</span>'
            '<a href="../../">아케이드 홈</a></nav>'
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="keysHint">WASD/방향키 이동 · P 일시정지 · M 소리 · Enter 시작</p>\n',
            '        <p class="keys-hint" data-i18n="keysHint">WASD/방향키 이동 · P 일시정지 · M 소리 · Enter 시작</p>' + more + "\n",
            1, "survivor start more",
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space로 다시 시작</p>\n',
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space로 다시 시작</p>' + more + "\n",
            1, "survivor over more",
        )

    elif slug == "neon-breaker":
        s = once(
            s,
            '  <!-- 배포 도메인이 정해지면 <link rel="canonical"> 과 og:url / og:image 절대 주소를 이 페이지로 맞춰 넣는다. -->\n',
            '', 1, "breaker comment",
        )
        s = once(
            s,
            '  <meta name="theme-color" content="#06031a">\n',
            '  <meta name="theme-color" content="#06031a">\n'
            f'  <link rel="canonical" href="{BASE}/games/neon-breaker/">\n'
            f'  <meta property="og:url" content="{BASE}/games/neon-breaker/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/og-neon-breaker.png">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n',
            1, "breaker og",
        )
        s = once(
            s,
            '  <meta name="twitter:description" content="파워업 캡슐 5종·TNT 연쇄 폭발·코어 보스 블록이 있는 무료 HTML5 벽돌깨기.">\n',
            '  <meta name="twitter:description" content="파워업 캡슐 5종·TNT 연쇄 폭발·코어 보스 블록이 있는 무료 HTML5 벽돌깨기.">\n'
            f'  <meta name="twitter:image" content="{BASE}/assets/og-neon-breaker.png">\n',
            1, "breaker tw:image",
        )
        s = once(
            s,
            '    "alternateName": "네온 브레이커: 하이퍼 벽돌깨기",',
            f'    "alternateName": "네온 브레이커: 하이퍼 벽돌깨기",\n    "url": "{BASE}/games/neon-breaker/",',
            1, "breaker ld url",
        )
        s = once(
            s,
            '"publisher": { "@type": "Organization", "name": "성하송" }',
            f'"publisher": {{ "@type": "Organization", "name": "JoyDrop", "url": "{BASE}/" }}',
            1, "breaker ld publisher",
        )
        more = (
            '\n        <nav class="jd-more" aria-label="다른 게임 바로 해보기">'
            '<a href="../neon-merge/">NEON MERGE</a><span aria-hidden="true">·</span>'
            '<a href="../hoho-bungeoppang/">호호 붕어빵</a><span aria-hidden="true">·</span>'
            '<a href="../gate-rush/">GATE RUSH</a><span aria-hidden="true">·</span>'
            '<a href="../../">아케이드 홈</a></nav>'
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="keysHint">←→/A·D 이동 · Space 발사 · P 일시정지 · M 소리</p>\n',
            '        <p class="keys-hint" data-i18n="keysHint">←→/A·D 이동 · Space 발사 · P 일시정지 · M 소리</p>' + more + "\n",
            1, "breaker start more",
        )
        s = once(
            s,
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space 로 다시 시작</p>\n',
            '        <p class="keys-hint" data-i18n="retryHint">Enter / Space 로 다시 시작</p>' + more + "\n",
            1, "breaker over more",
        )

    elif slug in ("neon-stack", "neon-2048", "neon-dodge", "neon-snake", "neon-striker", "neon-slug", "neon-smash", "neon-pop", "neon-qix", "neon-trap", "neon-overdrive"):
        # all three share the same head skeleton as neon-breaker: a deploy-domain
        # comment, a theme-color meta, an alternateName JSON-LD line and the
        # coherence "성하송" publisher; only the strings differ per game.
        SPEC = {
            "neon-stack": {
                "theme": '#06031a',
                "alt": '"alternateName": "네온 타워 쌓기",',
                "tw": '  <meta name="twitter:description" content="한 번의 탭, 완벽한 타이밍. 네온 블록을 쌓아 우주 끝까지! PERFECT 콤보·5콤보 폭 확장 무료 HTML5 게임.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">클릭 / 터치 / Space 쌓기 · P 일시정지 · M 소리</p>\n',
            },
            "neon-2048": {
                "theme": '#05041a',
                "alt": '"alternateName": "네온 블록 2048: 무한 네온 퍼즐",',
                "tw": '  <meta name="twitter:description" content="75초 타임어택 · 콤보 · 잠긴 장애물 · 카운트다운 폭탄 타일이 있는 하드코어 네온 2048 퍼즐.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">←→↑↓/WASD 또는 스와이프 이동 · P 일시정지 · M 소리 · Enter 시작</p>\n',
            },
            "neon-dodge": {
                "theme": '#05031a',
                "alt": '"alternateName": "네온 닷지: 네온 탄막 회피 챌린지",',
                "tw": '  <meta name="twitter:description" content="스치듯 피하고, 피버로 쓸어라! 무료 HTML5 탄막 회피 아케이드 게임.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">드래그/마우스/WASD 이동 · P 일시정지 · M 소리</p>\n',
            },
            "neon-snake": {
                "theme": '#05031a',
                "alt": '"alternateName": "네온 아레나 스네이크",',
                "tw": '  <meta name="twitter:description" content="먹고, 끊고, 거대해져라! 무료 HTML5 배틀 로얄 스네이크.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">마우스·방향키 조종 · 클릭/Space 부스트 · P 일시정지 · M 소리</p>\n',
            },
            "neon-striker": {
                "theme": '#0a0420',
                "alt": '"alternateName": "네온 스트라이커 1999: 레트로 전투기 탄막 슈팅",',
                "tw": '  <meta name="twitter:description" content="옛날 문방구 오락기 감성의 종스크롤 탄막 슈팅. 자동 연사·필살기 BOMB·파워업·3페이즈 보스!">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">드래그/WASD 이동 · 자동 연사 · Space 폭탄 · P 일시정지 · M 소리</p>\n',
            },
            "neon-slug": {
                "theme": '#05031a',
                "alt": '"alternateName": "NEON SLUG: 사이버 런앤건",',
                "tw": '  <meta name="twitter:description" content="오리지널 사이버 횡스크롤 런앤건 아케이드 — 무료 HTML5 웹게임.">\n',
                "keys": '      <p class="keys-hint" data-i18n="keysHint">이동 A/D·←/→ · 점프 K/X·Space · 사격 J/Z · 수류탄 L/C · 앉기 S/↓ · P 일시정지 · M 소리 · Enter 시작</p>\n',
                "over_keys": '      <p class="keys-hint" data-i18n="retryHint">Enter 로 이어서 계속 · 동전 한 닢 넣는 기분으로</p>\n',
            },
            "neon-smash": {
                "theme": '#06031a',
                "alt": '"alternateName": "NEON SMASH: 하이퍼 네온 에어하키",',
                "tw": '  <meta name="twitter:description" content="밀치며 치면 파이어 스매시, 스치면 커브 스핀! 3목숨 무한 라운드 네온 에어하키.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">드래그/마우스 · WASD/방향키 · Space 대시 · P 일시정지 · M 소리</p>\n',
            },
            "neon-pop": {
                "theme": '#060320',
                "alt": '"alternateName": "NEON POP: 동글 버블 아케이드",',
                "tw": '  <meta name="twitter:description" content="동글동글 네온 버블 슈터! 벽을 튕기는 예고선을 따라 같은 색 구슬 3개를 터뜨려라. 무료 HTML5 아케이드 게임.">\n',
                "keys": '        <p class="keys-hint" data-i18n="keysHint">드래그/클릭 조준 · 탭/Space 발사 · ←→ 각도 · P 일시정지 · M 소리</p>\n',
            },
            "neon-qix": {
                "theme": '#05031a',
                "alt": '"alternateName": "NEON QIX: 사이버 영역 쟁탈전",',
                "tw": '  <meta name="twitter:description" content="오리지널 오락실 땅따먹기 아케이드 — 무료 HTML5 웹게임.">\n',
                "keys": '      <p class="keys-hint" data-i18n="keysHint">테두리 이동 ←/→/↑/↓·WASD · 안쪽 키로 선 긋기 · Shift/Space 고속 드로잉 · P 일시정지 · M 소리 · Enter 시작</p>\n',
                "over_keys": '      <p class="keys-hint" data-i18n="retryHint">Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로</p>\n',
            },
            "neon-trap": {
                "theme": '#05031a',
                "alt": '"alternateName": "NEON BUBBLE TRAP: 사이버 방 클리어 액션",',
                "tw": '  <meta name="twitter:description" content="오리지널 오락실 방 클리어 액션 — 무료 HTML5 웹게임.">\n',
                "keys": '      <p class="keys-hint" data-i18n="keysHint">A·D / ←→ 이동 · Space·↑·W 점프 · Z·X·J·K 발사 · P 일시정지 · M 소리 · Enter 시작</p>\n',
                "over_keys": '      <p class="keys-hint" data-i18n="retryHint">Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로</p>\n',
            },
            "neon-overdrive": {
                "theme": '#05031a',
                "alt": '"alternateName": "NEON OVERDRIVE: 하이웨이 터보 레이서",',
                "tw": '  <meta name="twitter:description" content="오리지널 오락실 레이싱 아케이드 — 무료 HTML5 웹게임.">\n',
                "keys": '      <p class="keys-hint" data-i18n="keysHint">←→ / A·D 조향 · ↑ / W / Space 터보 · ↓ / S 브레이크 · P 일시정지 · M 소리 · Enter 시작</p>\n',
                "over_keys": '      <p class="keys-hint" data-i18n="retryHint">Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로</p>\n',
            },
        }[slug]
        s = once(
            s,
            '  <!-- 배포 도메인이 정해지면 <link rel="canonical"> 과 og:url / og:image 절대 주소를 이 페이지로 맞춰 넣는다. -->\n',
            '', 1, f"{slug} comment",
        )
        s = once(
            s,
            f'  <meta name="theme-color" content="{SPEC["theme"]}">\n',
            f'  <meta name="theme-color" content="{SPEC["theme"]}">\n'
            f'  <link rel="canonical" href="{BASE}/games/{slug}/">\n'
            f'  <meta property="og:url" content="{BASE}/games/{slug}/">\n'
            f'  <meta property="og:image" content="{BASE}/assets/{meta["og"]}">\n'
            '  <meta property="og:image:width" content="1200">\n'
            '  <meta property="og:image:height" content="630">\n',
            1, f"{slug} og",
        )
        s = once(
            s,
            SPEC["tw"],
            SPEC["tw"] + f'  <meta name="twitter:image" content="{BASE}/assets/{meta["og"]}">\n',
            1, f"{slug} tw:image",
        )
        s = once(
            s,
            SPEC["alt"] + '\n',
            SPEC["alt"] + f'\n    "url": "{BASE}/games/{slug}/",\n',
            1, f"{slug} ld url",
        )
        s = once(
            s,
            '"publisher": { "@type": "Organization", "name": "성하송" }',
            f'"publisher": {{ "@type": "Organization", "name": "JoyDrop", "url": "{BASE}/" }}',
            1, f"{slug} ld publisher",
        )
        more = (
            '\n        <nav class="jd-more" aria-label="다른 게임 바로 해보기">'
            '<a href="../neon-merge/">NEON MERGE</a><span aria-hidden="true">·</span>'
            '<a href="../hoho-bungeoppang/">호호 붕어빵</a><span aria-hidden="true">·</span>'
            '<a href="../gate-rush/">GATE RUSH</a><span aria-hidden="true">·</span>'
            '<a href="../../">아케이드 홈</a></nav>'
        )
        s = once(
            s,
            SPEC["keys"],
            SPEC["keys"] + more + "\n",
            1, f"{slug} start more",
        )
        over_keys = SPEC.get("over_keys", '        <p class="keys-hint" data-i18n="retryHint">Enter / Space 로 다시 시작</p>\n')
        over_more = more.replace('        <nav', '      <nav') if slug == "neon-slug" else more
        s = once(
            s,
            over_keys,
            over_keys + over_more + "\n",
            1, f"{slug} over more",
        )

    # 5) forbidden leftovers
    must_absent(s, "phj1212ky", slug)
    must_absent(s, "모아툴", slug)
    must_absent(s, "MoaTool", slug)

    p.write_text(s, encoding="utf-8")
    print(f"[ok]  {slug} patched ({len(s):,} chars)")


if __name__ == "__main__":
    for slug in (sys.argv[1:] or ORDER):
        patch(slug)
