#!/usr/bin/env python3
"""Build JoyDrop arcade-site image assets (card thumbnails + OG images).

Sources live in sibling folders:
  ../html5-game/            (NEON MERGE)
  ../html5-korean-classic/  (호호 붕어빵)
  ../html5-shooter/         (GATE RUSH)
  ../html5-runner/          (NEON ROOFTOP RUN)
  ../html5-survivor/        (NEON SURVIVOR)
"""
from pathlib import Path
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
# source games live in work/side-hustle/ — override with JOYDROP_SH when SITE is not inside it
SH = Path(os.environ.get("JOYDROP_SH") or SITE.parent)  # work/side-hustle
ASSETS = SITE / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

FONT_KR = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"


def rgb(hexstr):
    hexstr = hexstr.lstrip("#")
    return tuple(int(hexstr[i:i + 2], 16) for i in (0, 2, 4))


def card(src, dst, width=800, quality=84):
    im = Image.open(src).convert("RGB")
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    im.save(dst, "JPEG", quality=quality, optimize=True, progressive=True)
    print("card ", dst.name, im.size)


def og_from_screen(src, dst):
    im = Image.open(src).convert("RGB")
    # center-crop to 1200:630 aspect, then resize
    target = 1200 / 630
    w, h = im.size
    if w / h > target:
        nw = round(h * target)
        x = (w - nw) // 2
        im = im.crop((x, 0, x + nw, h))
    else:
        nh = round(w / target)
        y = (h - nh) // 2
        im = im.crop((0, y, w, y + nh))
    im = im.resize((1200, 630), Image.LANCZOS)
    im.save(dst, "PNG", optimize=True)
    print("og   ", dst.name, im.size)


def og_brand(dst):
    W, H = 1200, 630
    base = Image.new("RGB", (W, H), rgb("#070917"))
    # soft colour glows
    glow = Image.new("RGB", (W, H), "#070917")
    d = ImageDraw.Draw(glow)
    d.ellipse((-160, -220, 520, 300), fill=rgb("#ff4fd2"))
    d.ellipse((760, 360, 1420, 900), fill=rgb("#3fe6ff"))
    d.ellipse((360, 240, 900, 760), fill=rgb("#7b52ff"))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    base = Image.blend(base, glow, 0.55)
    d = ImageDraw.Draw(base)

    # thin rounded frame
    d.rounded_rectangle((26, 26, W - 26, H - 26), radius=34, outline=(255, 255, 255, 40), width=2)

    f_brand = ImageFont.truetype(FONT_KR, 168)
    f_sub = ImageFont.truetype(FONT_KR, 42)
    f_pill = ImageFont.truetype(FONT_KR, 27)
    f_small = ImageFont.truetype(FONT_KR, 25)

    # brand wordmark with gradient fill
    text = "JoyDrop"
    bbox = d.textbbox((0, 0), text, font=f_brand, stroke_width=3)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (W - tw) // 2 - bbox[0]
    ty = 84 - bbox[1]
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).text((tx, ty), text, font=f_brand, fill=255, stroke_width=3, stroke_fill=255)
    grad = Image.new("RGB", (W, H), "#ffffff")
    gd = ImageDraw.Draw(grad)
    for x in range(W):
        t = x / W
        if t < 0.5:
            c = [round(a + (b - a) * (t / 0.5)) for a, b in zip(rgb("#ff7ae0"), rgb("#a58bff"))]
        else:
            c = [round(a + (b - a) * ((t - 0.5) / 0.5)) for a, b in zip(rgb("#a58bff"), rgb("#62ecff"))]
        gd.line([(x, 0), (x, H)], fill=tuple(c))
    base.paste(grad, (0, 0), mask)

    sub = "1분 킬링타임 무료 미니게임 아케이드"
    sb = d.textbbox((0, 0), sub, font=f_sub)
    d.text(((W - (sb[2] - sb[0])) // 2 - sb[0], 262), sub, font=f_sub, fill=rgb("#e9eeff"))

    # 17 genre pills, four rows (5 / 5 / 5 / 2) — font auto-shrinks to fit the frame
    rows = [
        [("퍼즐 · NEON MERGE", "#3fe6ff"), ("타이쿤 · 호호 붕어빵", "#ffb547"), ("슈팅 · GATE RUSH", "#7dffb0"), ("러너 · ROOFTOP RUN", "#ff7ae0"), ("서바이벌 · SURVIVOR", "#b39bff")],
        [("벽돌깨기 · BREAKER", "#5ff3ff"), ("퍼즐 · TOWER STACK", "#ffd24a"), ("퍼즐 · BLOCK 2048", "#7dffb0"), ("서바이벌 · DODGE", "#ff8adf"), ("서바이벌 · SNAKE DX", "#ff7ae0")],
        [("슈팅 · STRIKER 1999", "#5ff3ff"), ("슈팅 · NEON SLUG", "#ff7a6b"), ("액션 · NEON SMASH", "#ffcc4d"), ("퍼즐 · NEON POP", "#5ff3ff"), ("액션 · NEON QIX", "#b08cff")],
        [("액션 · BUBBLE TRAP", "#5ff3ff"), ("레이싱 · OVERDRIVE", "#ff8a4d")],
    ]
    gap = 12
    row_h = 46
    for fs in (25, 24, 23, 22, 21, 20):
        f_test = ImageFont.truetype(FONT_KR, fs)
        widest = 0
        for row in rows:
            widths = []
            for label, _ in row:
                b = d.textbbox((0, 0), label, font=f_test)
                widths.append(b[2] - b[0] + 32)
            widest = max(widest, sum(widths) + gap * (len(row) - 1))
        if widest <= 1130:
            break
    f_pill = f_test
    y = 330
    for row in rows:
        widths = []
        for label, _ in row:
            b = d.textbbox((0, 0), label, font=f_pill)
            widths.append(b[2] - b[0] + 32)
        total = sum(widths) + gap * (len(row) - 1)
        x = (W - total) // 2
        for (label, col), pw in zip(row, widths):
            d.rounded_rectangle((x, y, x + pw, y + row_h), radius=23, fill=rgb("#11152c"), outline=rgb(col), width=3)
            b = d.textbbox((0, 0), label, font=f_pill)
            d.text((x + (pw - (b[2] - b[0])) // 2 - b[0], y + (row_h - (b[3] - b[1])) // 2 - b[1]), label, font=f_pill, fill=rgb("#ffffff"))
            x += pw + gap
        y += row_h + 10

    foot = "playjoydrop.netlify.app  ·  설치·회원가입 없이 브라우저에서 바로"
    fb = d.textbbox((0, 0), foot, font=f_small)
    d.text(((W - (fb[2] - fb[0])) // 2 - fb[0], 566), foot, font=f_small, fill=rgb("#9fb0d8"))

    base.save(dst, "PNG", optimize=True)
    print("og    dst", dst.name, base.size)


if __name__ == "__main__":
    card(SH / "html5-game/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-merge.jpg")
    card(SH / "html5-korean-classic/screenshots/02-gameplay-desktop.png", ASSETS / "card-hoho-bungeoppang.jpg")
    card(SH / "html5-shooter/screenshots/02-gameplay-desktop.png", ASSETS / "card-gate-rush.jpg")
    card(SH / "html5-runner/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-rooftop-run.jpg")
    og_brand(ASSETS / "og-joydrop.png")
    og_from_screen(SH / "html5-game/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-merge.png")
    # 호호 붕어빵 OG: 포털 제출 키트의 playjoydrop.netlify.app 주소가 들어간 1200×630 커버를 씁니다.
    # (html5-korean-classic/cover.png에는 은퇴한 phj1212ky.github.io 주소가 남아 있어 쓸지 않습니다.)
    hoho_cover = SH / "portal-submission-kit/assets/hoho-bungeoppang/cover-source-1200x630.png"
    if not hoho_cover.exists():
        raise SystemExit(f"missing hoho cover source: {hoho_cover}")
    Image.open(hoho_cover).convert("RGB").save(ASSETS / "og-hoho-bungeoppang.png", "PNG", optimize=True)
    print("og     og-hoho-bungeoppang.png copied")
    og_from_screen(SH / "html5-shooter/screenshots/02-gameplay-desktop.png", ASSETS / "og-gate-rush.png")
    og_from_screen(SH / "html5-runner/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-rooftop-run.png")
    card(SH / "html5-survivor/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-survivor.jpg")
    og_from_screen(SH / "html5-survivor/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-survivor.png")
    card(SH / "html5-brick/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-breaker.jpg")
    og_from_screen(SH / "html5-brick/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-breaker.png")
    card(SH / "html5-stack/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-stack.jpg")
    og_from_screen(SH / "html5-stack/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-stack.png")
    card(SH / "html5-2048/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-2048.jpg")
    og_from_screen(SH / "html5-2048/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-2048.png")
    card(SH / "html5-dodge/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-dodge.jpg")
    og_from_screen(SH / "html5-dodge/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-dodge.png")
    card(SH / "html5-snake/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-snake.jpg")
    og_from_screen(SH / "html5-snake/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-snake.png")
    card(SH / "html5-striker/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-striker.jpg")
    og_from_screen(SH / "html5-striker/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-striker.png")
    card(SH / "html5-pop/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-pop.jpg")
    og_from_screen(SH / "html5-pop/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-pop.png")
    card(SH / "html5-qix/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-qix.jpg")
    og_from_screen(SH / "html5-qix/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-qix.png")
    card(SH / "html5-trap/screenshots/02-gameplay-desktop.png", ASSETS / "card-neon-trap.jpg")
    og_from_screen(SH / "html5-trap/screenshots/02-gameplay-desktop.png", ASSETS / "og-neon-trap.png")
    card(SH / "html5-racer/screenshots/02-gameplay-dusk-desktop.png", ASSETS / "card-neon-overdrive.jpg")
    og_from_screen(SH / "html5-racer/screenshots/02-gameplay-dusk-desktop.png", ASSETS / "og-neon-overdrive.png")
