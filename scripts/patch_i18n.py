#!/usr/bin/env python3
"""JoyDrop KO/EN i18n — hub (index.html) + 17 game pages (#jd-about, jd-bar, footer).

Adds data-en / data-en-html / data-en-* attributes so assets/lang.js can switch
every JoyDrop-chrome string between Korean (default markup) and English.
Idempotent: skips files that already reference assets/lang.js.
"""
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def esc(s):
    return html.escape(s, quote=True)


def add_attr(m, attr):
    tag = m.group(0)
    assert tag.endswith(">"), tag
    return tag[:-1] + " " + attr + ">"


def rep(s, old, new, count=1):
    c = s.count(old)
    assert c == count, "expected %d occurrences, got %d for: %r" % (count, c, old[:100])
    return s.replace(old, new)


# --------------------------------------------------------------------------
# Hub cards — KO source stays in markup, English goes into data-en attributes
# --------------------------------------------------------------------------
CARDS = {
    "neon-merge": {
        "name_en": "NEON MERGE",
        "alt_en": "NEON MERGE gameplay — glowing orbs fusing together inside a jar",
        "genre_en": "🧩 Puzzle",
        "diff_title_en": "Medium difficulty",
        "sub_en": "Neon physics merge puzzle",
        "desc_en": "Drop glowing orbs, fuse matching ones and chase the high score with chain combos!",
        "meta1_en": "🖱 Drag / tap · ←→ / Space",
        "meta2_en": "🔥 Bigger orbs & a rising danger line",
    },
    "hoho-bungeoppang": {
        "name_en": "HOHO BUNGEOBBANG",
        "alt_en": "HOHO BUNGEOBBANG gameplay — baking fish-shaped pastries at a winter night street stall",
        "genre_en": "🐟 Tycoon",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Winter street-stall timing arcade",
        "desc_en": "Pour the batter, flip in the golden zone and serve your customers! Build combos and FEVER for the top stall.",
        "meta1_en": "👆 Tap · keys 1~6 · P pause",
        "meta2_en": "🔥 Faster baking & more customers from Day 2",
    },
    "gate-rush": {
        "name_en": "GATE RUSH",
        "alt_en": "GATE RUSH gameplay — a squad firing guns on a neon road",
        "genre_en": "🔫 Shooter",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Squad Shooter · Gate shooter",
        "desc_en": "Move left and right with auto-fire! Shoot and pass number gates to grow your squad and take down the boss.",
        "meta1_en": "🕹 Drag · ←→ / A·D",
        "meta2_en": "🔥 3-way barrages & minion rush from Stage 2",
    },
    "neon-rooftop-run": {
        "name_en": "NEON ROOFTOP RUN",
        "alt_en": "NEON ROOFTOP RUN gameplay — a neon cat runner sprinting across rooftops",
        "genre_en": "🏃 Runner",
        "diff_title_en": "Medium difficulty",
        "sub_en": "Neon rooftop dash · One-button runner",
        "desc_en": "Jump, double-jump and slide with one hand! Race across neon rooftops and collect coins and fever charge.",
        "meta1_en": "👆 Tap · Space/↑ jump · ↓ slide",
        "meta2_en": "🔥 Double obstacles · relentless acceleration",
    },
    "neon-survivor": {
        "name_en": "NEON SURVIVOR",
        "alt_en": "NEON SURVIVOR gameplay — weapons firing automatically as neon enemies swarm in",
        "genre_en": "💥 Survival",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Endless bullet-hell survival · Roguelike",
        "desc_en": "Just move — attacks fire on their own! Pick 1 of 3 level-up upgrades, survive 90-second wave bosses and endless swarms.",
        "meta1_en": "🕹 Drag · WASD / arrow keys",
        "meta2_en": "🔥 Elite enemies · powered-up boss barrages",
    },
    "neon-breaker": {
        "name_en": "NEON BREAKER",
        "alt_en": "NEON BREAKER gameplay — neon bricks shattering in a chain of TNT explosions",
        "genre_en": "🧩 Puzzle",
        "diff_title_en": "Medium difficulty",
        "sub_en": "Hyper brick breaker · Arcade",
        "desc_en": "Drag to move the paddle and tap to launch! Smash through 5 power-up capsules, chain TNT blasts and core boss blocks.",
        "meta1_en": "🖱 Drag · ←→/A·D · Space launch",
        "meta2_en": "🔥 Chain TNT blasts · core boss · 5 power-ups",
    },
    "neon-stack": {
        "name_en": "NEON TOWER STACK",
        "alt_en": "NEON TOWER STACK gameplay — stacking neon blocks to the beat",
        "genre_en": "🧩 Puzzle",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Neon tower stacking · Timing stack",
        "desc_en": "Stack swinging neon blocks with a single tap. Chain PERFECT combos and NEON SURGE to widen your tower into outer space!",
        "meta1_en": "👆 Tap · Space stack · P pause",
        "meta2_en": "🔥 Speed shift at 20F · fake-out at 30F · PERFECT ±4px",
    },
    "neon-2048": {
        "name_en": "NEON BLOCK 2048",
        "alt_en": "NEON BLOCK 2048 gameplay — merging number blocks while bombs and locked tiles appear",
        "genre_en": "🧩 Puzzle",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Endless neon 2048 · Time-attack puzzle",
        "desc_en": "Swipe to merge number blocks and chain combos in hardcore 2048! 75-second time attack with locked blocks and countdown bombs.",
        "meta1_en": "🖱 Swipe · ←→↑↓/WASD · P pause",
        "meta2_en": "🔥 5-turn bombs · locked blocks · 75-second time attack",
    },
    "neon-dodge": {
        "name_en": "NEON DODGE",
        "alt_en": "NEON DODGE gameplay — dodging neon bullets from all sides while building a GRAZE combo",
        "genre_en": "💥 Survival",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Neon bullet-hell dodge challenge",
        "desc_en": "Graze bullets, lasers and homing shots from every side! Trigger FEVER with GRAZE combos and chase the 30 · 60 · 100-second ranks.",
        "meta1_en": "🕹 Drag · WASD/arrows · P pause",
        "meta2_en": "🔥 6 bullet patterns · invincible FEVER storm",
    },
    "neon-snake": {
        "name_en": "NEON SNAKE DX",
        "alt_en": "NEON SNAKE DX gameplay — neon snakes colliding and bursting into orbs in an arena",
        "genre_en": "💥 Survival",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Neon arena snake · Battle royale",
        "desc_en": "Eat, cut and grow huge! Battle 14 AI snakes, boost across their path to burst them, and swallow energy orbs to top the TOP 5.",
        "meta1_en": "🖱 Drag / mouse steer · Click/Space boost",
        "meta2_en": "🔥 14 AI snakes · cut-off kill burst +250",
    },
    "neon-striker": {
        "name_en": "NEON STRIKER 1999",
        "alt_en": "NEON STRIKER 1999 gameplay — a retro fighter weaving through enemy formations and bullet barrages",
        "genre_en": "🔫 Shooter",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Retro fighter bullet-hell · Arcade feel",
        "desc_en": "Old-school vertical bullet-hell shooter! Auto-fire and 3 BOMBs, with power-ups, lasers and homing missiles against 3-phase bosses.",
        "meta1_en": "🕹 Drag · WASD move · auto-fire · Space bomb",
        "meta2_en": "🔥 3-phase boss barrages · arcade coin-guzzling difficulty",
    },
    "neon-slug": {
        "name_en": "NEON SLUG",
        "alt_en": "NEON SLUG gameplay — a cyber soldier firing while running through a neon city",
        "genre_en": "🔫 Shooter",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Cyber run-and-gun · Side-scroller",
        "desc_en": "Double jump, duck, grenades and weapon swaps! An arcade-hard run-and-gun through shield troopers, drones and tank & helicopter bosses.",
        "meta1_en": "🕹 Move A/D · Jump Space · Fire J · Grenade L",
        "meta2_en": "🔥 4 weapons · 5 enemy types · tank & helicopter bosses",
    },
    "neon-smash": {
        "name_en": "NEON SMASH",
        "alt_en": "NEON SMASH gameplay — a fire smash puck flying across a neon rink",
        "genre_en": "⚡ Action",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Hyper neon air hockey · Sports arcade",
        "desc_en": "Push the paddle forward for a FIRE SMASH, or brush it sideways for a CURVE SPIN! 3 lives, endless rounds, speed rings, bumpers and double pucks.",
        "meta1_en": "🖱 Drag · WASD/arrows · Space dash",
        "meta2_en": "🔥 3 lives, endless rounds · per-round field events",
    },
    "neon-pop": {
        "name_en": "NEON POP",
        "alt_en": "NEON POP gameplay — aiming neon bubbles that bounce off walls for a 3-match pop",
        "genre_en": "🧩 Puzzle",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Round bubble arcade · Bubble shooter",
        "desc_en": "Match 3 same-color bubbles along the bouncing aim line! The ceiling drops every 5 shots — escape trouble with rainbow and bomb bubbles.",
        "meta1_en": "🕹 Drag to aim · Tap/Space shoot · P pause",
        "meta2_en": "🔥 3-match pops · isolated drops · falling ceiling",
    },
    "neon-qix": {
        "name_en": "NEON QIX",
        "alt_en": "NEON QIX gameplay — drawing a line from the neon border to claim territory",
        "genre_en": "⚡ Action",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Cyber territory claim · Land grab",
        "desc_en": "Draw lines from the border to claim territory! Pass 80% to clear, and bigger cuts score MEGA CLAIM ×2~×5 while you dodge core bullets and sparks.",
        "meta1_en": "🕹 Arrows/WASD move · Shift/Space fast draw",
        "meta2_en": "🔥 80% clear · MEGA CLAIM ×5 · 3 lives",
    },
    "neon-trap": {
        "name_en": "NEON BUBBLE TRAP",
        "alt_en": "NEON BUBBLE TRAP gameplay — chaining bursts of enemy robots trapped in bubbles",
        "genre_en": "⚡ Action",
        "diff_title_en": "Very hard difficulty",
        "sub_en": "Cyber room-clear action · Bubble trap",
        "desc_en": "Trap robots in bubble shots, then pop them or roll them for chain kills! ×32 combos and a HURRY UP! phantom chase you in this arcade room-clear.",
        "meta1_en": "🕹 A·D/←→ move · Space jump · Z·X·J·K bubble shot",
        "meta2_en": "🔥 Trap → pop/roll chains ×32 · HURRY UP! phantom",
    },
    "neon-overdrive": {
        "name_en": "NEON OVERDRIVE",
        "alt_en": "NEON OVERDRIVE gameplay — overtaking traffic on a sunset highway",
        "genre_en": "🏎️ Racing",
        "diff_title_en": "Hard difficulty",
        "sub_en": "Highway turbo racer · Racing arcade",
        "desc_en": "Blast through checkpoints before time runs out and reach the goal! Trigger combos, multipliers and turbo with NEAR MISS close passes.",
        "meta1_en": "🕹 ←→/A·D steer · ↑/Space turbo · ↓ brake",
        "meta2_en": "🔥 NEAR MISS combo ×8 · night neon zone · 3 crashes",
    },
}


def patch_hub():
    path = os.path.join(ROOT, "index.html")
    s = open(path, encoding="utf-8").read()
    if 'src="assets/lang.js"' in s:
        print("hub already patched")
        return
    # --- head ---
    s = rep(s,
            "<title>JoyDrop — 1분 킬링타임 무료 미니게임 아케이드</title>",
            '<title data-en="JoyDrop — Free 1-Minute Mini-Game Arcade">JoyDrop — 1분 킬링타임 무료 미니게임 아케이드</title>')
    desc_ko = re.search(r'<meta name="description" content="([^"]+)">', s).group(1)
    desc_en = ("JoyDrop is a free mini-game arcade that plays right in your browser — no installs, no sign-up. "
               "17 original games, one minute a round: NEON MERGE, HOHO BUNGEOBBANG, GATE RUSH, NEON ROOFTOP RUN, "
               "NEON SURVIVOR, NEON BREAKER, NEON TOWER STACK, NEON BLOCK 2048, NEON DODGE, NEON SNAKE DX, "
               "NEON STRIKER 1999, NEON SLUG, NEON SMASH, NEON POP, NEON QIX, NEON BUBBLE TRAP and NEON OVERDRIVE. "
               "One-minute mini games on PC and mobile!")
    s = rep(s,
            '<meta name="description" content="%s">' % desc_ko,
            '<meta name="description" content="%s" data-en-content="%s">' % (desc_ko, esc(desc_en)))
    s = rep(s,
            '  <script src="badge-guard.js"></script>\n',
            '  <script src="badge-guard.js"></script>\n  <script src="assets/lang.js"></script>\n')

    # --- header ---
    s = rep(s,
            '<a class="skip" href="#games">게임 목록으로 건너뛰기</a>',
            '<a class="skip" href="#games" data-en="Skip to game list">게임 목록으로 건너뛰기</a>')
    s = rep(s,
            '<a class="brand" href="./" aria-label="JoyDrop 홈">',
            '<a class="brand" href="./" aria-label="JoyDrop 홈" data-en-aria-label="JoyDrop home">', count=2)
    s = rep(s,
            '      <nav class="site-nav" aria-label="주요 메뉴">\n'
            '        <a href="#games">🎮 게임 목록</a>\n'
            '        <a href="about/">소개</a>\n'
            '      </nav>\n',
            '      <nav class="site-nav" aria-label="주요 메뉴" data-en-aria-label="Main menu">\n'
            '        <a href="#games" data-en="🎮 Games">🎮 게임 목록</a>\n'
            '        <a href="about/" data-en="About">소개</a>\n'
            '      </nav>\n'
            '      <div class="lang-switch" role="group" aria-label="언어 / Language">\n'
            '        <button class="lang-btn" type="button" data-lang-set="ko" aria-pressed="true">KO</button>\n'
            '        <button class="lang-btn" type="button" data-lang-set="en" aria-pressed="false">EN</button>\n'
            '      </div>\n')

    # --- hero ---
    s = rep(s,
            '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>FREE MINI-GAME ARCADE · 1분 킬링타임</p>',
            '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span><span data-en="FREE MINI-GAME ARCADE · 1-MINUTE FUN">FREE MINI-GAME ARCADE · 1분 킬링타임</span></p>')
    s = rep(s,
            '<h1>한 판에 1분,<br><span class="grad">킬링타임</span>은 여기서.</h1>',
            '<h1 data-en-html="One minute a round,<br><span class=&quot;grad&quot;>quick fun</span> starts here.">한 판에 1분,<br><span class="grad">킬링타임</span>은 여기서.</h1>')
    s = rep(s,
            '<p class="lead">퍼즐 · 슈팅 · 서바이벌 · 타이쿤 · 러너 · 액션 · 레이싱까지 — 설치도 회원가입도 없이 브라우저에서 바로 즐기는 무료 미니게임 17종. 장르를 고르고, 한 판만 더!</p>',
            '<p class="lead" data-en="From puzzle and shooter to survival, tycoon, runner, action and racing — 17 free mini games you can play right in your browser, no install or sign-up. Pick a genre and go for one more round!">퍼즐 · 슈팅 · 서바이벌 · 타이쿤 · 러너 · 액션 · 레이싱까지 — 설치도 회원가입도 없이 브라우저에서 바로 즐기는 무료 미니게임 17종. 장르를 고르고, 한 판만 더!</p>')
    s = rep(s,
            '<a class="btn btn-primary" href="#games">🎮 지금 바로 놀기</a>',
            '<a class="btn btn-primary" href="#games" data-en="🎮 Play now">🎮 지금 바로 놀기</a>')
    s = rep(s,
            '<a class="btn btn-ghost" href="about/">JoyDrop은?</a>',
            '<a class="btn btn-ghost" href="about/" data-en="What is JoyDrop?">JoyDrop은?</a>')
    s = rep(s,
            '<ul class="hero-chips" aria-label="JoyDrop 특징">\n'
            '            <li>⏱ 한 판 1분</li>\n'
            '            <li>📱 모바일 · PC</li>\n'
            '            <li>🚫 설치·가입 없음</li>\n'
            '            <li>✨ 100% 오리지널</li>\n'
            '          </ul>',
            '<ul class="hero-chips" aria-label="JoyDrop 특징" data-en-aria-label="JoyDrop features">\n'
            '            <li data-en="⏱ 1-minute rounds">⏱ 한 판 1분</li>\n'
            '            <li data-en="📱 Mobile &amp; PC">📱 모바일 · PC</li>\n'
            '            <li data-en="🚫 No install or sign-up">🚫 설치·가입 없음</li>\n'
            '            <li data-en="✨ 100% original">✨ 100% 오리지널</li>\n'
            '          </ul>')

    # --- games section ---
    s = rep(s,
            '<h2>오늘 뭐 하고 놀지?</h2>',
            '<h2 data-en="What are we playing today?">오늘 뭐 하고 놀지?</h2>')
    s = rep(s,
            '<p>장르 탭으로 골라서 한 판 — 플레이 기록은 이 브라우저에만 저장돼요.</p>',
            '<p data-en="Pick a genre tab and play — your records are saved only in this browser.">장르 탭으로 골라서 한 판 — 플레이 기록은 이 브라우저에만 저장돼요.</p>')
    s = rep(s,
            '<div class="cat-dock" role="navigation" aria-label="카테고리 필터와 검색">',
            '<div class="cat-dock" role="navigation" aria-label="카테고리 필터와 검색" data-en-aria-label="Category filter and search">')
    s = rep(s,
            '<div class="filters" role="group" aria-label="장르 필터">',
            '<div class="filters" role="group" aria-label="장르 필터" data-en-aria-label="Genre filter">')
    filters = [("all", "전체", "All"), ("puzzle", "퍼즐", "Puzzle"), ("shooter", "슈팅", "Shooter"),
               ("survival", "서바이벌", "Survival"), ("cooking", "타이쿤", "Tycoon"), ("runner", "러너", "Runner"),
               ("racing", "레이싱", "Racing"), ("action", "액션", "Action")]
    for key, ko, en in filters:
        pat = r'(<button class="filter[^"]*" type="button" data-filter="%s" aria-pressed="[^"]*"><span class="f-ic" aria-hidden="true">[^<]*</span>)%s(<span class="f-count")' % (key, re.escape(ko))
        s2, n = re.subn(pat, r'\1<span class="f-label" data-en="%s">%s</span>\2' % (en, ko), s, count=1)
        assert n == 1, "filter %s not found" % key
        s = s2
    s = rep(s,
            '<input id="game-search" type="search" placeholder="게임 이름 · 장르 검색" aria-label="게임 검색" autocomplete="off" spellcheck="false">',
            '<input id="game-search" type="search" placeholder="게임 이름 · 장르 검색" aria-label="게임 검색" data-en-placeholder="Search games or genres" data-en-aria-label="Search games" autocomplete="off" spellcheck="false">')
    s = rep(s,
            '<div class="sort-group" role="group" aria-label="정렬">\n'
            '              <button class="sort is-on" type="button" data-sort="popular" aria-pressed="true">인기</button>\n'
            '              <button class="sort" type="button" data-sort="pick" aria-pressed="false">추천</button>\n'
            '              <button class="sort" type="button" data-sort="new" aria-pressed="false">신작</button>\n'
            '            </div>',
            '<div class="sort-group" role="group" aria-label="정렬" data-en-aria-label="Sort">\n'
            '              <button class="sort is-on" type="button" data-sort="popular" aria-pressed="true" data-en="Popular">인기</button>\n'
            '              <button class="sort" type="button" data-sort="pick" aria-pressed="false" data-en="Picks">추천</button>\n'
            '              <button class="sort" type="button" data-sort="new" aria-pressed="false" data-en="Newest">신작</button>\n'
            '            </div>')

    # --- cards ---
    for slug, c in CARDS.items():
        m = re.search(r'<article class="card[^"]*" data-slug="%s".*?</article>' % re.escape(slug), s, re.S)
        assert m, "card %s not found" % slug
        block = m.group(0)
        b = block
        b, n = re.subn(r'<a class="card-media" [^>]*>',
                       lambda mm: add_attr(mm, 'data-en-aria-label="%s"' % esc("Play " + c["name_en"])), b, count=1)
        assert n == 1, slug + " media"
        b, n = re.subn(r'<img src="assets/card-[^"]+" [^>]*>',
                       lambda mm: add_attr(mm, 'data-en-alt="%s"' % esc(c["alt_en"])), b, count=1)
        assert n == 1, slug + " img"
        b, n = re.subn(r'(<span class="tag tag-genre"[^>]*>)(.*?)(</span>)',
                       lambda mm: mm.group(1)[:-1] + ' data-en="%s">%s%s' % (esc(c["genre_en"]), mm.group(2), mm.group(3)), b, count=1)
        assert n == 1, slug + " genre"
        b, n = re.subn(r'(<span class="tag tag-time"[^>]*>)(.*?)(</span>)',
                       lambda mm: mm.group(1)[:-1] + ' data-en="⏱ ~1 min">%s%s' % (mm.group(2), mm.group(3)), b, count=1)
        assert n == 1, slug + " time"
        b, n = re.subn(r'<span class="tag tag-diff (diff-\d)" title="[^"]*">([^<]*)</span>',
                       lambda mm: '<span class="tag tag-diff %s" title="%s" data-en-title="%s" data-en="%s">%s</span>'
                       % (mm.group(1), re.search(r'title="([^"]*)"', mm.group(0)).group(1), esc(c["diff_title_en"]),
                          esc("Difficulty " + re.search(r'([★☆]+)', mm.group(2)).group(1)), mm.group(2)), b, count=1)
        assert n == 1, slug + " diff"
        b = rep(b, '<span class="best-label">내 최고 기록</span>',
                '<span class="best-label" data-en="My best">내 최고 기록</span>')
        b, n = re.subn(r'<p class="card-sub">', '<p class="card-sub" data-en="%s">' % esc(c["sub_en"]), b, count=1)
        assert n == 1, slug + " sub"
        b, n = re.subn(r'<p class="card-desc">', '<p class="card-desc" data-en="%s">' % esc(c["desc_en"]), b, count=1)
        assert n == 1, slug + " desc"
        mm = re.search(r'(<ul class="card-meta">)(.*?)(</ul>)', b, re.S)
        assert mm, slug + " meta"
        lis = re.findall(r'<li>(.*?)</li>', mm.group(2), re.S)
        assert len(lis) == 2, slug + " meta lis"
        new_inner = mm.group(2)
        for li, en in zip(lis, (c["meta1_en"], c["meta2_en"])):
            new_inner = new_inner.replace('<li>' + li + '</li>', '<li data-en="%s">%s</li>' % (esc(en), li), 1)
        b = b.replace(mm.group(0), mm.group(1) + new_inner + mm.group(3))
        btn_old = '<a class="btn btn-play" href="games/%s/">' % slug
        assert b.count(btn_old) == 1, slug + " btn-play"
        btn_new = '<a class="btn btn-play" href="games/%s/" data-en-html="%s">' % (
            slug, esc('Play now <span aria-hidden="true">→</span>'))
        b = b.replace(btn_old, btn_new)
        if slug == "hoho-bungeoppang":
            b = rep(b, '<h3><a href="games/hoho-bungeoppang/">호호 붕어빵</a></h3>',
                    '<h3><a href="games/hoho-bungeoppang/" data-en="HOHO BUNGEOBBANG">호호 붕어빵</a></h3>')
        s = s.replace(block, b)

    # --- coming soon / empty state ---
    s = rep(s, '<h3>다음 게임도 준비 중!</h3>',
            '<h3 data-en="More games coming soon!">다음 게임도 준비 중!</h3>')
    s = rep(s, '<p>새로운 장르의 미니게임이 차례로 합류해요.<br>조금만 기다려 주세요.</p>',
            '<p data-en-html="New mini-games in new genres are on their way.<br>Stay tuned!">새로운 장르의 미니게임이 차례로 합류해요.<br>조금만 기다려 주세요.</p>')
    s = rep(s, '<b>조건에 맞는 게임이 없어요.</b>',
            '<b data-en="No games match your filters.">조건에 맞는 게임이 없어요.</b>')
    s = rep(s, '<p>다른 카테고리를 고르거나 검색어를 지워 보세요.</p>',
            '<p data-en="Try another category or clear your search.">다른 카테고리를 고르거나 검색어를 지워 보세요.</p>')

    # --- why ---
    s = rep(s, '<h2>JoyDrop에서 이렇게 놀아요</h2>',
            '<h2 data-en="How JoyDrop works">JoyDrop에서 이렇게 놀아요</h2>')
    why = [
        ('<b>클릭 한 번, 바로 시작</b>\n            <p>설치·로그인 없이 게임 카드를 누르면 바로 플레이. 로딩도 짧아요.</p>',
         '<b data-en="One click, instant play">클릭 한 번, 바로 시작</b>\n            <p data-en="No installs or logins — tap a game card and play right away. Loads fast, too.">설치·로그인 없이 게임 카드를 누르면 바로 플레이. 로딩도 짧아요.</p>'),
        ('<b>한 판 1분 킬링타임</b>\n            <p>출퇴근길, 대기 시간, 잠깐의 틈에 딱 맞는 짧은 라운드.</p>',
         '<b data-en="A one-minute break">한 판 1분 킬링타임</b>\n            <p data-en="Short rounds that fit your commute, a queue or any spare moment.">출퇴근길, 대기 시간, 잠깐의 틈에 딱 맞는 짧은 라운드.</p>'),
        ('<b>기록은 내 브라우저에</b>\n            <p>최고 점수는 브라우저에만 저장 — 계정도, 개인정보도 필요 없어요.</p>',
         '<b data-en="Your records stay in your browser">기록은 내 브라우저에</b>\n            <p data-en="High scores are stored only in your browser — no account, no personal info.">최고 점수는 브라우저에만 저장 — 계정도, 개인정보도 필요 없어요.</p>'),
        ('<b>PC·모바일 모두 OK</b>\n            <p>터치·마우스·키보드 지원. 세로 화면에 딱 맞춘 아케이드.</p>',
         '<b data-en="Works on PC &amp; mobile">PC·모바일 모두 OK</b>\n            <p data-en="Touch, mouse and keyboard supported. Built for portrait screens too.">터치·마우스·키보드 지원. 세로 화면에 딱 맞춘 아케이드.</p>'),
    ]
    for old, new in why:
        s = rep(s, old, new)

    # --- footer ---
    s = rep(s,
            '<a class="brand" href="./" aria-label="JoyDrop 홈" data-en-aria-label="JoyDrop home">\n'
            '          <span class="brand-mark" aria-hidden="true">\n'
            '            <svg viewBox="0 0 64 64" width="24" height="24"><use href="#jd-logo"/></svg>\n'
            '          </span>\n'
            '          <span class="brand-word">Joy<span>Drop</span></span>\n'
            '        </a>\n'
            '        <p>1분 킬링타임 무료 미니게임 아케이드</p>',
            '<a class="brand" href="./" aria-label="JoyDrop 홈" data-en-aria-label="JoyDrop home">\n'
            '          <span class="brand-mark" aria-hidden="true">\n'
            '            <svg viewBox="0 0 64 64" width="24" height="24"><use href="#jd-logo"/></svg>\n'
            '          </span>\n'
            '          <span class="brand-word">Joy<span>Drop</span></span>\n'
            '        </a>\n'
            '        <p data-en="Free 1-minute mini-game arcade">1분 킬링타임 무료 미니게임 아케이드</p>')
    s = rep(s,
            '      <nav class="footer-nav" aria-label="바닥글 메뉴">\n'
            '        <a href="#games">게임 목록</a>\n'
            '        <a href="about/">소개</a>\n'
            '        <a href="privacy/">개인정보처리방침</a>\n'
            '        <a href="terms/">이용약관</a>\n'
            '        <a href="mailto:phj1212ky@gmail.com">문의</a>\n'
            '      </nav>\n'
            '      <p class="footer-copy">© 2026 JoyDrop · 모든 게임은 직접 만든 오리지널 작품입니다.</p>',
            '      <nav class="footer-nav" aria-label="바닥글 메뉴" data-en-aria-label="Footer menu">\n'
            '        <a href="#games" data-en="Games">게임 목록</a>\n'
            '        <a href="about/" data-en="About">소개</a>\n'
            '        <a href="privacy/" data-en="Privacy Policy">개인정보처리방침</a>\n'
            '        <a href="terms/" data-en="Terms of Service">이용약관</a>\n'
            '        <a href="mailto:phj1212ky@gmail.com" data-en="Contact">문의</a>\n'
            '      </nav>\n'
            '      <p class="footer-copy" data-en="© 2026 JoyDrop · All games are original works made by us.">© 2026 JoyDrop · 모든 게임은 직접 만든 오리지널 작품입니다.</p>')

    # sanity: leftover Korean in key chrome that should have been tagged
    open(path, "w", encoding="utf-8").write(s)
    print("hub patched:", path)


# --------------------------------------------------------------------------
# 17 game pages — #jd-about (intro / controls / tips) + jd-bar + footer
# --------------------------------------------------------------------------
GAMES = {
    "gate-rush": {
        "h1_en": "GATE RUSH — Gate Shooter Arcade",
        "lead_en": "Auto-fire from left to right: shoot number gates, pass through them and grow your squad.",
        "intro_en": "GATE RUSH is a gate shooter arcade where you slide left and right while auto-fire mows down enemies. Shoot the number gates that appear ahead to change their multiplier; pass through one and your squad grows by that number. Avoid red debuff gates and pick green boost gates to build a bigger squad. As stages climb, enemy counts and bullet patterns get thicker, and a boss waits at the end of each stage. Even if you can't break a gate, every hit nudges its number up a little, and you can flip a negative gate to positive as you pass it. Your squad can grow up to 30 soldiers, and each one fires on its own, so firepower scales with squad size. Grow the squad as large as you can and focus fire on the boss's weak point. A round lasts about one to two minutes, and your best stage is saved in your browser. Play instantly on PC and mobile with no install.",
        "controls_en": [
            "🕹 Drag or ←→ / A·D to move left and right",
            "Auto-fire · P pause · M sound · Enter start",
            "On mobile, drag across the screen to move",
        ],
        "tips_en": [
            "Pass through a gate after raising its number and your squad snowballs",
            "Avoid or shoot red debuff gates to dodge the hit",
            "In boss fights, circle wide between bullets and weave side to side while firing",
        ],
    },
    "hoho-bungeoppang": {
        "h1_en": "HOHO BUNGEOBBANG — Winter Night Street-Stall Timing Arcade",
        "lead_en": "Pour batter at a winter night street stall, flip in the golden zone and serve customers in this timing game.",
        "intro_en": "HOHO BUNGEOBBANG is a timing arcade set at a winter night street stall. Pour batter into an empty fish-pastry mold, flip it right in the golden zone, then serve it to the waiting customer. The more perfect your timing, the higher your score and combo — and filling the combo meter triggers FEVER, which multiplies your sales. From Day 2, baking speeds up and more customers arrive, so you need steady hands to keep serving without a break if you want to become the top stall in the country. The longer a pastry bakes the more it burns and the faster customers lose patience, so don't hold one mold too long — rotate and manage several molds at once. Keep the combo going to fill the FEVER gauge and never miss an order. A round lasts around two minutes, perfect for a short break, and your best sales are saved in your browser. Play instantly on PC and mobile with no install or sign-up.",
        "controls_en": [
            "👆 Tap a mold to pour batter · flip · serve a customer",
            "Number keys 1~6 control each mold directly · P pause · M sound",
            "Enter to start · on mobile, tap the screen",
        ],
        "tips_en": [
            "Flip as the golden zone begins to get a PERFECT rating",
            "Priority one is flipping before a pastry burns and breaks your combo",
            "During FEVER, move fast and serve as many customers as you can",
        ],
    },
    "neon-2048": {
        "h1_en": "NEON BLOCK 2048 — Endless Neon 2048 Time Attack",
        "lead_en": "Hardcore 2048 with a 75-second time attack, locked blocks and countdown bombs.",
        "intro_en": "NEON BLOCK 2048 is a hardcore 2048 puzzle where you merge number blocks and chain combos by swiping or using the arrow keys. The default mode is a 75-second time attack: every merge adds time, but every 5~6 turns locked obstacle blocks and countdown bomb tiles pressure the board. Defuse bombs by merging them with a neighbor and smash locked blocks by merging next to them — chaining combos adds bonus points and time. In time attack each merge adds 0.3 seconds, and creating a 256, 512, 1024 or 2048 grants a big time bonus. Classic mode removes the timer if you'd rather chase 2048 at your own pace. The classic habit of keeping big numbers in one corner still works, but if obstacles slow your decisions the board jams in an instant. Your best score and records are saved in your browser, and you can play instantly on PC and mobile with no install.",
        "controls_en": [
            "🖱 Swipe or ←→↑↓ / WASD to move blocks · P pause · M sound · Enter start",
            "On mobile, push across the screen to set the direction",
        ],
        "tips_en": [
            "Lock your biggest block in one corner and limit yourself to two main directions",
            "Defuse a bomb by merging it with a neighbor before its count hits 1",
            "When time runs low, merge even small blocks quickly to buy back seconds",
        ],
    },
    "neon-breaker": {
        "h1_en": "NEON BREAKER — Hyper Neon Brick Breaker",
        "lead_en": "Brick breaker with 5 power-up capsules, chain TNT blasts and core boss blocks.",
        "intro_en": "NEON BREAKER is a hardcore brick breaker: drag to move the paddle and tap to launch the ball. Use five power-up capsules — multi-ball, wide, laser, fireball and slow — to smash 2~4 HP blocks and moving blocks as you clear each stage. TNT explodes in chains when touched and wipes out surrounding bricks, while stages 3 and 6 feature core boss blocks. Even Stage 1 mixes 2~3 HP blocks, TNT and moving obstacle rows, and clearing a stage adds a bonus to your score. Miss the ball and you lose a life — you only have two, so catching the ball with the center of the paddle and controlling the bounce angle really matters. Bounce angles and capsule choices are the key to stage strategy, and your best score is saved in your browser. Play instantly on PC and mobile with no install or sign-up.",
        "controls_en": [
            "🖱 Drag or ←→ / A·D to move the paddle · Space or tap to launch",
            "P pause · M sound · Enter start",
        ],
        "tips_en": [
            "Hit the ball with the edge of the paddle to sharpen the angle and aim for gaps between bricks",
            "In TNT-heavy zones, deliberately lure the ball to set off chain explosions",
            "Grab laser and multi-ball capsules early to make core boss blocks much easier",
        ],
    },
    "neon-dodge": {
        "h1_en": "NEON DODGE — Neon Bullet-Hell Dodge Challenge",
        "lead_en": "A dodge arcade where you graze bullets, lasers and homing shots to build GRAZE combos.",
        "intro_en": "NEON DODGE is a bullet-hell survival game where you weave past barrages, lasers and homing shots flying in from every direction. Graze a bullet by a hair to raise your GRAZE combo and charge the fever gauge. When the gauge is full, an invincible FEVER storm turns every bullet on screen into points. Six barrage patterns appear in turn and thicken over time, with 30-second, 60-second and 100-second ranks to chase. Your white core is only 4.5px in radius, so you can survive by grazing the edge of a bullet instead of its center. Survival time alone adds points every second, so staying alive longer is itself a high score. Greed gets you hit in an instant — keep the middle clear and keep circling. Your best survival time and score are saved in your browser, and you can play instantly on PC and mobile.",
        "controls_en": [
            "🕹 Drag or WASD / arrow keys to move · P pause · M sound · Enter start",
            "Mobile: touch-drag relative movement · PC also supports mouse movement",
        ],
        "tips_en": [
            "Slip into gaps between bullets and graze them to charge FEVER faster",
            "Don't stay in the center — draw big circles and pull bullets around",
            "The moment FEVER triggers, dive boldly into the middle of the bullets to cash in",
        ],
    },
    "neon-merge": {
        "h1_en": "NEON MERGE — Neon Physics Merge Puzzle",
        "lead_en": "A 60-second neon physics puzzle: drop glowing orbs and fuse matching ones.",
        "intro_en": "NEON MERGE is a neon physics merge puzzle where you drop glowing orbs into a jar and fuse matching ones to stack up points. The orbs roll and collide with their own physics engine; the bigger they get, the heavier they are and the lower they settle. When two matching orbs touch they merge into the next tier, and triggering a chain reaction with a single drop adds a combo bonus. Over time the danger line descends, and if the big orbs overflow it's game over. Fuse two small orbs to make one bigger orb — the higher the tier, the bigger the score. Plan where and in what order you drop the orbs, and a chain merge can clear the board in one go. A round lasts just over a minute, but every split-second decision about merge order and drop position decides your high score. Play instantly in your PC or mobile browser with no install or sign-up — your best score is saved only in your browser.",
        "controls_en": [
            "🖱 Drag or tap to move the drop position, and ←→ / Space to drop an orb",
            "P pause · M mute · Enter start",
            "On mobile, drag across the screen and release to drop",
        ],
        "tips_en": [
            "Drop small orbs into the gaps beside your biggest orb to set up chain merges",
            "Don't pile all orbs of the same tier on one side — balance them evenly on both sides",
            "When the danger line is close, play it safe and push big orbs out to clear space",
        ],
    },
    "neon-overdrive": {
        "h1_en": "NEON OVERDRIVE — Highway Turbo Racer",
        "lead_en": "A highway racer: clear checkpoints and blast multipliers and turbo with NEAR MISSes.",
        "intro_en": "NEON OVERDRIVE is an original cyber highway arcade with 1990s arcade racing flavor. Steer an auto-accelerating car left and right to shave past cars, trucks and barricades, and pass checkpoints on your way to the goal before the timer runs out. A NEAR MISS — skimming the side of a car — raises your combo and score multiplier (up to ×8) and charges the turbo gauge. Acceleration is automatic, but curves push the car outward with centrifugal force, so steer to the inside in advance to hold your line. Drifting off the road kills your speed, so staying in your lane is the basics. A crash costs 40 shield and 3 seconds; when shield hits 0 or time runs out, it's game over. Later sections get curvier, add night neon zones, and send wrong-way and lane-changing cars your way. Your best score and distance are saved in your browser, and you can race instantly on PC and mobile.",
        "controls_en": [
            "🕹 ←→ / A·D steer · ↑ / W / Space hold turbo · ↓ / S brake",
            "P pause · M sound · Enter start",
            "Mobile: ◀▶ steer · ▲ turbo · ▼ brake buttons",
        ],
        "tips_en": [
            "Deliberately skim past the side of cars to charge the turbo gauge fast",
            "Don't slow down right before a checkpoint — bank time with turbo",
            "When a wrong-way car enters view, move to the opposite lane immediately",
        ],
    },
    "neon-pop": {
        "h1_en": "NEON POP — Round Bubble Arcade",
        "lead_en": "A round bubble shooter: follow the aim line and pop 3 same-color bubbles.",
        "intro_en": "NEON POP is a bubble shooter where you fire chubby neon bubbles to pop them. Drag the launcher at the bottom to set your angle, then use the bouncing aim line to connect and pop 3 or more bubbles of the same color. The ceiling drops one row every 5 shots in this tough arcade-style challenge, so clear bubbles quickly. Rainbow and bomb bubbles can save you in a pinch, and popping a bubble that was supporting bubbles above drops them for a big combo bonus. Each shot previews the next bubble's color, so look one move ahead and decide where to gather matching colors. Clearing upper bubbles before the ceiling drops reduces the chance of the board jamming. Your best score and stage are saved in your browser, and you can play instantly on PC and mobile.",
        "controls_en": [
            "🕹 Drag to aim · Tap / Space to shoot · ←→ fine-tune angle",
            "P pause · M sound",
        ],
        "tips_en": [
            "Use the wall-bounce aim line to knock out bubbles stuck in corners first",
            "Target support bubbles holding up the ceiling to clear a wide area at once",
            "When no matching color is open, save rainbow bubbles and use them for a chain",
        ],
    },
    "neon-qix": {
        "h1_en": "NEON QIX — Cyber Territory Claim",
        "lead_en": "An arcade land-grab action game: draw lines from the border and claim 80% of the field.",
        "intro_en": "NEON QIX reimagines classic arcade land-grab games as an original neon action territory battle. Start from the safe border zone and draw a line inward to fill the enclosed area with your color — claim 80% or more to clear the stage. The bigger the cut in one go, the higher your MEGA CLAIM multiplier climbs, from ×2 to ×5, and that's the key to high scores. But touch the splitting shots from the boss core or the electric sparks that run along the border and you lose a life. On the border you're safe just moving around; the instant you start drawing a line is both the most dangerous and the most rewarding moment. Get hit while drawing and you lose a life; at zero lives it's game over. Hard action with 3 lives — your best score and claim rate are saved in your browser, and you can challenge it instantly on PC and mobile with no install.",
        "controls_en": [
            "🕹 Arrow keys / WASD move · move inward to draw · Shift / Space fast draw",
            "P pause · M sound · Enter start",
        ],
        "tips_en": [
            "Rather than claiming tiny areas over and over, cut a big area in one go when bullets thin out",
            "Hug the border to dodge electric sparks while aiming your angle",
            "Go for a long line right as the core's barrage scatters — that's the safe window",
        ],
    },
    "neon-rooftop-run": {
        "h1_en": "NEON ROOFTOP RUN — Neon Rooftop Sprint Runner",
        "lead_en": "A one-button runner: jump, double jump and slide across neon rooftops with one hand.",
        "intro_en": "NEON ROOFTOP RUN is a one-button runner sprinting across rooftops washed in neon night light. Tap the screen or press Space to jump, press again in mid-air for a double jump and glide, and swipe down to slide under laser obstacles. Collect coins, magnets and invincibility boosters to fill the fever gauge and open a light-speed fever run. Double obstacles and relentless acceleration mean one mistake is game over. Collected coins buy upgrades like magnets, invincibility boosters and longer fever time, so you can run farther each round. Learn the patterns of rooftop gaps, barriers and laser curtains to cut mistakes. A round lasts just over a minute, and your best score and upgrades are saved in your browser. Race instantly on PC and mobile with no install or sign-up.",
        "controls_en": [
            "👆 Tap · Space / ↑ to jump · press again in mid-air for double jump and glide",
            "↓ or swipe down to slide · P pause · M sound",
            "Enter to start",
        ],
        "tips_en": [
            "Press again at the top of your jump to clear tall obstacles with a double jump",
            "Follow the lines of coins to collect magnets and fever charge together",
            "When obstacles overlap, slide early to duck through",
        ],
    },
    "neon-slug": {
        "h1_en": "NEON SLUG — Cyber Run-and-Gun",
        "lead_en": "A side-scrolling run-and-gun: double jump, grenades and weapon swaps against tank and helicopter bosses.",
        "intro_en": "NEON SLUG is an original cyber side-scrolling shooter with arcade run-and-gun spirit. Move left and right, double jump, duck, fire forward, upward and diagonally, and use area grenades to break through enemies. Shoot weapon capsule crates to pop out an H heavy machine gun, S shotgun or L laser — pick it up to switch instantly, and when ammo runs out you drop back to the default weapon. Use the double jump to reach hovering platforms and rain fire from above. Blow up drums to wipe out groups of enemies at once. Infantry, rushers, shield troopers, bazooka troops and flying drones keep pouring in, and ARC-TANK and VIPER-X bosses wait at the end of each stage. It's arcade-hard with 3 lives — the key is reading bullet patterns and dodging shot by shot. Your best score is saved in your browser, and you can play instantly on PC and mobile.",
        "controls_en": [
            "🕹 Move A/D·←→ · Jump K/X·Space · Fire J/Z · Grenade L/C · Duck S/↓",
            "P pause · M sound · Enter start",
        ],
        "tips_en": [
            "Shotgun shines up close and lasers shine in boss fights — swap to fit the moment",
            "When enemies crowd near a drum, one blast can clear several at once",
            "For shield troopers, jump over to flank them or take them out with a grenade",
        ],
    },
    "neon-smash": {
        "h1_en": "NEON SMASH — Hyper Neon Air Hockey",
        "lead_en": "Neon air hockey with FIRE SMASH, CURVE SPIN and 3 lives of endless rounds.",
        "intro_en": "NEON SMASH is one-player-vs-AI neon air hockey where you strike by pushing the paddle forward. Dash into the puck and push hard to fire a FIRE SMASH through the opponent's goal, or brush it at an angle for a CURVE SPIN that bends in flight. You get 3 lives across endless rounds, and each round brings a field event such as speed rings, bumpers or double pucks to change the flow. The AI keeps getting faster, so instead of blindly pushing, create angles and return to a defensive position right after the puck leaves. The paddle's push or brush direction and speed change the puck's trajectory, so read the angle and set up your next shot. Catching on to each round's field event quickly makes it easy to control the pace. A round lasts about a minute, and your best round and score are saved in your browser. Play instantly on PC and mobile with no install or sign-up.",
        "controls_en": [
            "🖱 Drag or WASD / arrow keys to move the paddle · Space dash",
            "P pause · M sound · Enter start",
        ],
        "tips_en": [
            "Mix a dash right before hitting the puck for a powerful FIRE SMASH shot",
            "When a speed ring opens, strike diagonally the moment the puck sticks to it",
            "After attacking, return to the front of your goal right away and close the angle",
        ],
    },
    "neon-snake": {
        "h1_en": "NEON SNAKE DX — Neon Arena Battle Royale Snake",
        "lead_en": "A battle royale snake game: take on 14 AI snakes, cut them off and grow huge.",
        "intro_en": "NEON SNAKE DX is a battle royale snake game where you survive against 14 AI snakes in a wide neon arena. Eat orbs to grow, and boost across an opponent's path to cut them off — they burst and shower high-energy orbs around the spot. Swallow those orbs and your length jumps, giving you a shot at the TOP 5 and first place. On the other hand, if your body hits an opponent you'll split too, so circling wide in the center is safer than hugging tight corners. Touching the electric wall at the arena edge is instant death, and the bigger you get the slower you turn, so plan your direction early. Eating a golden orb boosts length and score massively and can flip the rankings in one bite. It's a sweaty battle royale even in one short round — your best score and length are saved in your browser. Play instantly on PC and mobile with no install or sign-up.",
        "controls_en": [
            "🖱 Steer with mouse or drag · Click / Space to boost · P pause · M sound",
            "Mobile: touch-drag virtual joystick · BOOST button (or hold a second finger)",
        ],
        "tips_en": [
            "Use boost only to cut right in front of an opponent's head to save your body",
            "Prioritize the high-energy orbs scattered where a snake burst",
            "Sharp turns are hard near walls — hunt in circles in the center",
        ],
    },
    "neon-stack": {
        "h1_en": "NEON TOWER STACK — Neon Tower Stacking",
        "lead_en": "A timing stack game: stack swinging neon blocks with a single tap.",
        "intro_en": "NEON TOWER STACK is a timing stack game where you build a tower by stacking swinging neon blocks with a single tap. Land a block precisely for a PERFECT rating and combo; reach a 5-combo and your tower widens, making the stack more stable. Blocks speed up with height, with a speed shift at floor 20 and a fake-out at floor 30 to throw off your timing. Even if you don't land perfectly, only the overhang is physically sliced off, and the narrower the remaining width, the harsher the judgment. One mistake topples the tower, so rhythm and focus matter. The 2.5D neon tower and backdrop move from a cyber-neon city through orbit to deep space, with a different speed on each floor. A round lasts just over a minute, and your best floor and score are saved in your browser. Play instantly on PC and mobile with no install.",
        "controls_en": [
            "👆 Tap · click · Space to stack a block · P pause · M sound",
            "Enter to start",
        ],
        "tips_en": [
            "Align the center rather than the edge for a PERFECT that barely loses width",
            "Width grows every 5-combo, so prioritize consecutive PERFECTs",
            "Right before the speed shifts at floor 20 and floor 30, ease the rhythm slightly",
        ],
    },
    "neon-striker": {
        "h1_en": "NEON STRIKER 1999 — Retro Fighter Bullet-Hell Shooter",
        "lead_en": "A vertical-scrolling shooter with auto-fire, BOMB specials and power-ups against 3-phase bosses.",
        "intro_en": "NEON STRIKER 1999 is a vertical-scrolling bullet-hell shooter with the feel of an old stationery-store arcade cabinet. Your fighter auto-fires; move by dragging or with WASD to break through enemy formations, aimed barrages and mini-bosses. When the screen fills with danger, trigger one of your 3 BOMBs to clear the bullets and strike back. Power-up items split into attack power, laser, homing missiles and more — which you grab first makes a big difference in firepower. Each stage ends with a huge 3-phase boss that shows a completely different bullet pattern in each phase. In dense barrages, don't force straight through — loop around the screen edge instead. The difficulty is hard enough to eat arcade coins in seconds, and your best score is saved in your browser. Play instantly on PC and mobile with no install.",
        "controls_en": [
            "🕹 Drag or WASD to move · auto-fire · Space bomb",
            "P pause · M sound · Enter start",
        ],
        "tips_en": [
            "Save your BOMB until the boss's barrage fills the whole screen",
            "Chain power-up P pickups to push your weapon level to the max",
            "In boss fights, use the lower part of the screen widely and weave between bullets",
        ],
    },
    "neon-survivor": {
        "h1_en": "NEON SURVIVOR — Endless Bullet-Hell Survival",
        "lead_en": "Just move and attacks fire on their own! Level-up upgrades keep you alive in this bullet-hell survival.",
        "intro_en": "NEON SURVIVOR is an endless bullet-hell survival game where your weapon fires at enemies on its own while you just move. Dodge neon enemies swarming the screen, collect experience, and pick one of three upgrades each level-up to grow your weapons and abilities. Combine 7 weapons and 6 passives into your own build, and break through the barrage of the wave boss that arrives every 90 seconds. Weapons automatically aim at the nearest enemy, so all you manage is your movement path while reading where enemies cluster and where experience gems lie. Even when you fall, coins you collected raise permanent upgrades so you last longer next run, and survival time itself is your score across 6 rank tiers. A run lasts a few minutes, and your best survival time and records are saved in your browser. Play instantly on PC and mobile with no install.",
        "controls_en": [
            "🕹 Drag or WASD / arrow keys to move · P pause · M sound · Enter start",
            "Attacks are automatic · pick level-up cards by clicking or with keys 1~3",
        ],
        "tips_en": [
            "Don't run into the thickest pack — circle and pull enemies into one spot",
            "Weapon evolutions pair well with attack-speed passives",
            "Before the boss appears, top up your upgrades and health",
        ],
    },
    "neon-trap": {
        "h1_en": "NEON BUBBLE TRAP — Cyber Room-Clear Action",
        "lead_en": "A room-clear action game: trap robots in bubble shots, then pop or roll them for chain kills.",
        "intro_en": "NEON BUBBLE TRAP is an original neon action game with the spirit of the arcade room-clear action classics. On stages with multi-level platforms, fire energy bubble shots to wrap and trap enemy robots into glowing orbs. Stand still next to an orb to pop it, or touch it while moving to roll it in that direction, sweeping through enemies it hits. If another orb falls within the blast radius a chain explosion kicks off, pushing the multiplier up to ×32 and raining bonus items. When the time limit ends, an invincible chaser — the HURRY UP! phantom — appears to pressure you. Four enemy robot types (hopper, gunner, brute and drone) need different numbers of bubble shots to capture, so each has its own approach. Stage layouts change — three-tier stairs, split left/right, zigzag six floors. It's arcade-hard with 3 lives, and your best score, stage and chain are saved in your browser. Play instantly on PC and mobile with no install.",
        "controls_en": [
            "🕹 A·D / ←→ move · Space·↑·W jump · Z·X·J·K bubble shot",
            "P pause · M sound · Enter start",
            "Mobile: bottom-left ◀▶ move · jump · shoot buttons",
        ],
        "tips_en": [
            "Gunners and brutes take several shots to trap — focus on one at a time",
            "Roll an orb while moving to sweep enemies up on the platforms too",
            "Clear the remaining robots before the timer runs short to delay the phantom's arrival",
        ],
    },
}

JD_LANG_TOGGLE = (
    '    <div class="jd-lang" role="group" aria-label="Language / 언어">\n'
    '      <button type="button" class="jd-lang-btn" data-lang-set="ko" aria-pressed="true">KO</button>\n'
    '      <button type="button" class="jd-lang-btn" data-lang-set="en" aria-pressed="false">EN</button>\n'
    '    </div>\n'
)

FOOTER_EN = "© 2026 JoyDrop — Free mini-game arcade you can play right in your browser, no installs or sign-up"


def patch_game(slug):
    cfg = GAMES[slug]
    path = os.path.join(ROOT, "games", slug, "index.html")
    s = open(path, encoding="utf-8").read()
    if "assets/lang.js" in s:
        print("game already patched:", slug)
        return

    # script in head (right after badge-guard.js)
    s = rep(s,
            '  <script src="../../badge-guard.js"></script>\n</head>',
            '  <script src="../../badge-guard.js"></script>\n  <script src="../../assets/lang.js"></script>\n</head>')

    # language toggle at the end of the arcade bar
    s = rep(s, '    </nav>\n  </header>\n', '    </nav>\n' + JD_LANG_TOGGLE + '  </header>\n')

    # arcade bar labels
    s = rep(s,
            '<header class="jd-bar" aria-label="JoyDrop 아케이드 메뉴">',
            '<header class="jd-bar" aria-label="JoyDrop 아케이드 메뉴" data-en-aria-label="JoyDrop arcade menu">')
    s = rep(s,
            '<a class="jd-brand" href="../../" title="JoyDrop 홈으로" aria-label="JoyDrop 홈">',
            '<a class="jd-brand" href="../../" title="JoyDrop 홈으로" aria-label="JoyDrop 홈" data-en-title="Go to JoyDrop home" data-en-aria-label="JoyDrop home">')
    # "other games" row aria labels + Korean link labels across the page
    s = s.replace('aria-label="다른 게임 바로 해보기"',
                  'aria-label="다른 게임 바로 해보기" data-en-aria-label="Play another game"')
    s = s.replace('<a class="jd-chip is-next" href="../hoho-bungeoppang/">🐟 호호 붕어빵</a>',
                  '<a class="jd-chip is-next" href="../hoho-bungeoppang/" data-en="🐟 HOHO BUNGEOBBANG">🐟 호호 붕어빵</a>')
    s = s.replace('<span class="jd-chip is-current" aria-current="page">🐟 호호 붕어빵</span>',
                  '<span class="jd-chip is-current" aria-current="page" data-en="🐟 HOHO BUNGEOBBANG">🐟 호호 붕어빵</span>')
    s = s.replace('<a href="../hoho-bungeoppang/">호호 붕어빵</a>',
                  '<a href="../hoho-bungeoppang/" data-en="HOHO BUNGEOBBANG">호호 붕어빵</a>')
    s = s.replace('<a href="../../">아케이드 홈</a>',
                  '<a href="../../" data-en="Arcade home">아케이드 홈</a>')
    s = s.replace('<a href="../../">JoyDrop 홈</a>',
                  '<a href="../../" data-en="JoyDrop home">JoyDrop 홈</a>')

    # ---- #jd-about block ----
    m = re.search(r'<!-- jd-content:start.*?<!-- jd-content:end -->', s, re.S)
    assert m, slug + " jd-content block missing"
    block = m.group(0)
    b = block
    # h1 + lead
    b, n = re.subn(r'<h1 id="jd-about-title">([^<]+)</h1>',
                   lambda mm: '<h1 id="jd-about-title" data-en="%s">%s</h1>' % (esc(cfg["h1_en"]), mm.group(1)), b, count=1)
    assert n == 1, slug + " h1"
    b, n = re.subn(r'<p class="jd-lead">([^<]+)</p>',
                   lambda mm: '<p class="jd-lead" data-en="%s">%s</p>' % (esc(cfg["lead_en"]), mm.group(1)), b, count=1)
    assert n == 1, slug + " lead"
    # section headings
    b = rep(b, '<h2>게임 소개</h2>', '<h2 data-en="About the game">게임 소개</h2>')
    b = rep(b, '<h2>조작법</h2>', '<h2 data-en="Controls">조작법</h2>')
    b = rep(b, '<h2>고득점 팁</h2>', '<h2 data-en="Pro tips">고득점 팁</h2>')
    # intro
    b, n = re.subn(r'<p class="jd-intro">', '<p class="jd-intro" data-en="%s">' % esc(cfg["intro_en"]), b, count=1)
    assert n == 1, slug + " intro"
    # controls / tips lists
    for cls, key in (("jd-controls", "controls_en"), ("jd-tips", "tips_en")):
        mm = re.search(r'(<article class="%s">)(.*?)(</article>)' % cls, b, re.S)
        assert mm, slug + " " + cls
        art = mm.group(0)
        lis = re.findall(r'<li>(.*?)</li>', art, re.S)
        assert len(lis) == len(cfg[key]), "%s %s lis: %d vs %d" % (slug, cls, len(lis), len(cfg[key]))
        new_art = art
        for li, en in zip(lis, cfg[key]):
            new_art = new_art.replace('<li>' + li + '</li>', '<li data-en="%s">%s</li>' % (esc(en), li), 1)
        b = b.replace(art, new_art)
    # more links
    b = rep(b, '<a href="../../#games">← JoyDrop의 무료 미니게임 17종 모두 보기</a>',
            '<a href="../../#games" data-en="← See all 17 free mini games on JoyDrop">← JoyDrop의 무료 미니게임 17종 모두 보기</a>')
    b = rep(b, '<a href="../../about/">JoyDrop 소개</a>',
            '<a href="../../about/" data-en="About JoyDrop">JoyDrop 소개</a>')
    # footer
    b = rep(b, '<nav aria-label="JoyDrop 정책 및 안내 링크">',
            '<nav aria-label="JoyDrop 정책 및 안내 링크" data-en-aria-label="JoyDrop policy and info links">')
    b = rep(b, '<a href="../../about/">소개</a>', '<a href="../../about/" data-en="About">소개</a>')
    b = rep(b, '<a href="../../privacy/">개인정보처리방침</a>',
            '<a href="../../privacy/" data-en="Privacy Policy">개인정보처리방침</a>')
    b = rep(b, '<a href="../../terms/">이용약관</a>', '<a href="../../terms/" data-en="Terms of Service">이용약관</a>')
    b = rep(b, '<p>© 2026 JoyDrop — 설치·회원가입 없이 브라우저에서 바로 즐기는 무료 미니게임 아케이드</p>',
            '<p data-en="%s">© 2026 JoyDrop — 설치·회원가입 없이 브라우저에서 바로 즐기는 무료 미니게임 아케이드</p>' % esc(FOOTER_EN))
    s = s.replace(block, b)
    open(path, "w", encoding="utf-8").write(s)
    print("game patched:", slug)


def main():
    patch_hub()
    for slug in GAMES:
        if not os.path.exists(os.path.join(ROOT, "games", slug, "index.html")):
            print("MISSING game:", slug)
            sys.exit(1)
        patch_game(slug)


if __name__ == "__main__":
    main()
