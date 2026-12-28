#!/usr/bin/env python3
"""JoyDrop arcade-site smoke check in headless Chromium (Playwright).

Covers the 17-game hub, filters/search/sorts, personal bests, global click-based
popularity (live Function mocked / static popular.json / localStorage fallback),
the next-game recommendation banner on every game page, PLAY start, stage layout,
badge guard, JoyScoreCard challenge cards (PNG + built-in QR decode) / challenge
link copy / ?target= badge, the thin-content game guide + policy footer on all 17
pages, and API/seo hygiene.
"""
import base64
import functools
import http.server
import json
import os
import sys
import threading

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "test", "shots")
os.makedirs(SHOTS, exist_ok=True)

sys.path.insert(0, "/workspace/.local/lib/python3.12/site-packages")
from playwright.sync_api import sync_playwright  # noqa: E402

LAUNCH_ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]
PAGES = [
    "/", "/about/", "/privacy/", "/terms/",
    "/games/neon-merge/", "/games/hoho-bungeoppang/", "/games/gate-rush/",
    "/games/neon-rooftop-run/", "/games/neon-survivor/", "/games/neon-breaker/",
    "/games/neon-stack/", "/games/neon-2048/", "/games/neon-dodge/",
    "/games/neon-snake/", "/games/neon-striker/", "/games/neon-slug/", "/games/neon-smash/",
    "/games/neon-pop/", "/games/neon-qix/",
    "/games/neon-trap/", "/games/neon-overdrive/",
]
GAMES = {
    "neon-merge": "window.__NEON__ && (window.__NEON__.state !== undefined ? window.__NEON__.state : null)",
    "hoho-bungeoppang": "window.__HOHO__ && (window.__HOHO__.state !== undefined ? window.__HOHO__.state : null)",
    "gate-rush": "window.__GATE__ && window.__GATE__.state",
    "neon-rooftop-run": "window.__NEON__ && window.__NEON__.state",
    "neon-survivor": "window.__SURV__ && window.__SURV__.state",
    "neon-breaker": "window.__BRICK__ && window.__BRICK__.state",
    "neon-stack": "window.__NEONSTACK__ && window.__NEONSTACK__.getState()",
    "neon-2048": "window.__BLOCK2048__ && window.__BLOCK2048__.state",
    "neon-dodge": "window.__DODGE__ && window.__DODGE__.state",
    "neon-snake": "window.__SNAKE__ && window.__SNAKE__.state",
    "neon-striker": "window.__STRIKER__ && window.__STRIKER__.state",
    "neon-slug": "window.__SLUG__ && window.__SLUG__.state",
    "neon-smash": "window.__NEONSMASH__ && window.__NEONSMASH__.getState()",
    "neon-pop": "window.__NEONPOP__ && window.__NEONPOP__.state",
    "neon-qix": "window.__QIX__ && window.__QIX__.state",
    "neon-trap": "window.__TRAP__ && window.__TRAP__.state",
    "neon-overdrive": "window.__RACER__ && window.__RACER__.state",
}
STATIC_POP = json.loads(open(os.path.join(ROOT, "assets", "popular.json"), encoding="utf-8").read())


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
    }

    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


results = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""))


def install_popular_route(ctx, live=None, posts=None):
    """Mock /api/popular: POST 204 (capture payload), GET live JSON or 503 offline."""
    def handle(route, request):
        if request.method == "POST":
            if posts is not None:
                try:
                    posts.append(json.loads(request.post_data or "{}"))
                except Exception:
                    posts.append({"raw": request.post_data})
            route.fulfill(status=204, body="")
        else:
            if live is not None:
                route.fulfill(status=200, content_type="application/json", body=json.dumps(live))
            else:
                route.fulfill(status=503, content_type="application/json", body='{"error":"offline"}')
    ctx.route("**/api/popular", handle)


def is_expected_console_noise(err):
    e = err.lower()
    return any(x in e for x in ("adsbygoogle", "pagead2", "api/popular", "status of 503", "favicon"))


def main():
    srv = start_server()
    url = f"http://127.0.0.1:{srv.server_address[1]}"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=LAUNCH_ARGS)

        # ---------- 1. pages: 200, adsense, no leftovers, no console errors ----------
        ctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        install_popular_route(ctx)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        for path in PAGES:
            errors.clear()
            resp = page.goto(url + path, wait_until="domcontentloaded")
            page.wait_for_timeout(550)
            check(f"{path} → 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
            html = page.content()
            check(f"{path} AdSense snippet", "adsbygoogle.js?client=ca-pub-4272237842586103" in html)
            html_wo_email = html.replace("phj1212ky@gmail.com", "")
            check(f"{path} no phj1212ky / 모아툴 / MoaTool", all(x not in html_wo_email for x in ("phj1212ky", "모아툴", "MoaTool")))
            real_err = [e for e in errors if not is_expected_console_noise(e)]
            check(f"{path} no console/page errors", not real_err, real_err[:2])
        ctx.close()

        # ---------- 2. landing hub — static popular.json fallback + local clicks ----------
        ctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        posts = []
        install_popular_route(ctx, live=None, posts=posts)
        page = ctx.new_page()
        hub_errors = []
        page.on("pageerror", lambda e: hub_errors.append(str(e)))
        page.on("console", lambda m: hub_errors.append(m.text) if m.type == "error" else None)
        page.goto(url + "/", wait_until="domcontentloaded")
        page.wait_for_timeout(800)
        check("home 17 game cards", page.locator(".card[data-genre]:not(.card-soon)").count() == 17)
        check("home AdSense slot script in head", page.locator("head script[src*='adsbygoogle']").count() == 1)
        check("home hub.js loaded", page.locator("script[src='assets/hub.js']").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "home-desktop.png"), full_page=True)

        # filters and dynamic counts
        counts_ui = page.eval_on_selector_all(".f-count", "els => Object.fromEntries(els.map(e => [e.dataset.count, e.textContent]))")
        expected_counts = {"all": "17", "puzzle": "5", "shooter": "3", "survival": "3", "cooking": "1", "runner": "1", "racing": "1", "action": "3"}
        check("filter counts reflect 17 games (incl. racing 1, action 3, puzzle 5)", counts_ui == expected_counts, counts_ui)
        page.click(".filter[data-filter='puzzle']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 퍼즐 → only puzzle cards (5 incl. NEON POP)", vis == ["puzzle"] * 5, vis)
        page.click(".filter[data-filter='shooter']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 슈팅 → 3 shooter cards incl. NEON SLUG", vis == ["shooter", "shooter", "shooter"], vis)
        page.click(".filter[data-filter='action']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.slug)")
        check("filter 액션 → NEON SMASH + NEON QIX + NEON BUBBLE TRAP", sorted(vis) == ["neon-qix", "neon-smash", "neon-trap"], vis)
        page.click(".filter[data-filter='racing']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.slug)")
        check("filter 레이싱 → NEON OVERDRIVE only", vis == ["neon-overdrive"], vis)
        page.click(".filter[data-filter='runner']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 러너 → only runner card", vis == ["runner"], vis)
        page.click(".filter[data-filter='survival']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 서바이벌 → only survival cards", vis == ["survival", "survival", "survival"], vis)
        page.click(".filter[data-filter='all']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 전체 → 18 cards (17 + coming soon)", len(vis) == 18, len(vis))

        # best records from localStorage
        page.evaluate("""() => {
          localStorage.removeItem('joydrop.clicks.v1');
          localStorage.removeItem('joydrop.popular.v1');
          localStorage.setItem('neonmerge.best', JSON.stringify(1234));
          localStorage.setItem('hoho.best', JSON.stringify(5600));
          localStorage.setItem('gateRushSave_v1', JSON.stringify({coins: 10, bestStage: 3, upg:{dmg:0,squad:0,coin:0}, muted:false, plays:2}));
          localStorage.setItem('neonrunner.save.v1', JSON.stringify({v:1, best:2345, coins:5, earned:5, runs:1, meters:900, upgrades:{magnet:0,lucky:0,shield:0,fever:0}, muted:false, lang:'ko'}));
          localStorage.setItem('neonsurvivor.save.v1', JSON.stringify({v:1, bestTime:154, bestKills:210, coins:40, runs:3, totalKills:500, upgrades:{vit:1,pow:0,spd:0,mag:0,ins:0,rev:0}, muted:false, lang:'ko'}));
          localStorage.setItem('neonbreaker.save.v1', JSON.stringify({v:1, best:3456, bestStage:3, runs:1, totalBricks:0, muted:false, lang:'ko'}));
          localStorage.setItem('neonstack.save.v1', JSON.stringify({v:1, bestFloor:12, bestScore:2345, bestCombo:5, muted:false, lang:'ko'}));
          localStorage.setItem('neonblock2048.save.v1', JSON.stringify({v:1, bestTime:3456, bestClassic:0, bestTimeTile:512, bestClassicTile:0, plays:1, muted:false, lang:'ko'}));
          localStorage.setItem('neondodge.save.v1', JSON.stringify({v:1, bestTime:45.6, bestScore:1234, bestCombo:12, bestGraze:20, bestTier:1, plays:2, muted:false, lang:'ko'}));
          localStorage.setItem('neonsnake.save.v1', JSON.stringify({v:1, bestScore:3210, bestLength:120, bestRank:2, totalKills:4, runs:1, muted:false, lang:'ko'}));
          localStorage.setItem('neonstriker.save.v1', JSON.stringify({v:1, best:4567, bestStage:2, plays:1, muted:false, lang:'ko'}));
          localStorage.setItem('neonslug.save.v1', JSON.stringify({v:1, bestScore:5678, bestStage:2, totalKills:10, runs:2, continues:0, muted:false, lang:'ko'}));
          localStorage.setItem('neonsmash.save.v1', JSON.stringify({v:1, bestRound:4, bestStreak:3, bestScore:6789, muted:false, lang:'ko'}));
          localStorage.setItem('neonpop.save.v1', JSON.stringify({v:1, best:7890, bestStage:2, plays:1, pops:20, muted:false, lang:'ko'}));
          localStorage.setItem('neonqix.save.v1', JSON.stringify({v:1, bestScore:8901, bestStage:2, bestClaim:82.5, totalClaims:5, runs:1, muted:false, lang:'ko'}));
          localStorage.setItem('neontrap.save.v1', JSON.stringify({v:1, best:3210, bestStage:3, bestChain:5, plays:2, clears:1, muted:false, lang:'ko'}));
          localStorage.setItem('neonoverdrive.save.v1', JSON.stringify({v:1, bestScore:4321, bestStage:2, bestDist:2900, totalNearMiss:12, runs:2, muted:false, lang:'ko'}));
        }""")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(700)
        bests = page.eval_on_selector_all("[data-best]", "els => Object.fromEntries(els.map(e => [e.dataset.best, e.textContent]))")
        expected_bests = {
            "neon": "최고 1,234점", "hoho": "최고 판매액 5,600원", "gate": "최고 스테이지 3", "runner": "최고 2,345점",
            "survivor": "최고 생존 02:34", "breaker": "최고 3,456점", "stack": "최고 2,345점", "block2048": "최고 3,456점",
            "dodge": "최고 생존 45.6초", "snake": "최고 3,210점", "striker": "최고 4,567점",
            "slug": "최고 5,678점", "smash": "최고 6,789점",
            "pop": "최고 7,890점", "qix": "최고 8,901점",
            "trap": "최고 3,210점", "overdrive": "최고 4,321점",
        }
        check("home shows personal bests (17 games)", bests == expected_bests, bests)

        # ---- default sort + static popular.json fallback order ----
        on_sort = page.eval_on_selector(".sort.is-on", "el => [el.dataset.sort, el.getAttribute('aria-pressed')]")
        check("default sort = 인기순 (popular, pressed)", on_sort == ["popular", "true"], on_sort)
        order0 = page.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        check("static popular.json fallback order applied", order0 == STATIC_POP["order"], order0[:5])
        check("static popular.json covers 17 slugs", len(STATIC_POP["scores"]) == 17 and len(STATIC_POP["order"]) == 17)
        hint0 = page.locator("#popular-hint").text_content() or ""
        check("popular hint explains global count fallback", "전체 방문자 클릭" in hint0, hint0)

        # local clicks still personalize the order (weight 0.25 each)
        page.evaluate("localStorage.setItem('joydrop.clicks.v1', JSON.stringify({ 'neon-stack': 20 }))")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(700)
        order1 = page.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        lbl = page.eval_on_selector("[data-clicks='neon-stack']", "el => el.textContent")
        check("local clicks lift a game in popular sort (neon-stack ×20 → #1)", order1[0] == "neon-stack", order1[:4])
        check("click counter label reflects stored clicks", lbl == "20", lbl)

        # real click increments local count + sends one hub beacon
        page.evaluate("localStorage.removeItem('joydrop.clicks.v1')")
        posts.clear()
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(700)
        page.click(".card[data-slug='neon-dodge'] .btn-play")
        page.wait_for_url("**/games/neon-dodge/**", timeout=5000)
        page.wait_for_timeout(250)
        stored = page.evaluate("localStorage.getItem('joydrop.clicks.v1')")
        check("clicking a game card increments joydrop.clicks.v1", stored is not None and json.loads(stored).get("neon-dodge") == 1, stored)
        check("hub click sends sendBeacon POST /api/popular (src hub)",
              any(x.get("slug") == "neon-dodge" and x.get("src") == "hub" for x in posts), posts)
        ses = page.evaluate("sessionStorage.getItem('jd.cnt.neon-dodge')")
        check("hub click marks session so game page does not double count", ses == "hub", ses)
        page.goto(url + "/", wait_until="domcontentloaded")
        page.wait_for_timeout(700)
        lbl2 = page.eval_on_selector("[data-clicks='neon-dodge']", "el => el.textContent")
        check("hub shows the recorded click count after returning", lbl2 == "1", lbl2)

        # existing 추천 / 신작 sort buttons still work
        page.click(".sort[data-sort='pick']")
        order_pick = page.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        check("추천 sort still works (source order)", order_pick[0] == "neon-merge" and len(order_pick) == 17, order_pick[:4])
        page.click(".sort[data-sort='new']")
        order_new = page.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        check("신작 sort still works (newest first: OVERDRIVE, TRAP, QIX)",
              order_new[0] == "neon-overdrive" and order_new[1] == "neon-trap" and order_new[2] == "neon-qix", order_new[:4])
        page.click(".sort[data-sort='popular']")

        # Netlify free-plan badge guard
        page.evaluate("""() => {
          const f = document.createElement('iframe');
          f.id = 'nl-badge-frame'; f.title = 'Powered by Netlify';
          document.body.appendChild(f);
          const sc = document.createElement('script');
          sc.setAttribute('data-nf-variant', 'public');
          document.body.appendChild(sc);
        }""")
        page.wait_for_timeout(150)
        left = page.evaluate("document.querySelectorAll('#nl-badge-frame, iframe[title*=\"Netlify\" i], script[data-nf-variant]').length")
        check("home: Netlify badge guard removes injected frame/tag", left == 0, left)
        hub_real = [e for e in hub_errors if not is_expected_console_noise(e)]
        check("static fallback hub: no console/page errors", not hub_real, hub_real[:2])

        # mobile hub
        mctx = browser.new_context(locale="ko-KR", viewport={"width": 390, "height": 844}, device_scale_factor=2)
        install_popular_route(mctx)
        mp = mctx.new_page()
        mp.goto(url + "/", wait_until="domcontentloaded")
        mp.wait_for_timeout(700)
        overflow = mp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("home mobile: no horizontal overflow", overflow <= 1, overflow)
        mp.screenshot(path=os.path.join(SHOTS, "home-mobile.png"), full_page=True)
        mctx.close()
        ctx.close()

        # ---------- 2b. live /api/popular ordering + localStorage cache fallback ----------
        live = json.loads(json.dumps(STATIC_POP))
        live["updatedAt"] = "2026-12-28T06:10:00Z"
        live["scores"]["neon-dodge"] = 12.0
        live["scores"]["hoho-bungeoppang"] = 4.4
        live["counts"] = {s: 0 for s in STATIC_POP["order"]}
        live["counts"]["neon-dodge"] = 42
        live["counts"]["neon-slug"] = 7
        live["order"] = ["neon-dodge", "hoho-bungeoppang"] + [s for s in STATIC_POP["order"] if s not in ("neon-dodge", "hoho-bungeoppang")]
        lctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        install_popular_route(lctx, live=live)
        lp = lctx.new_page()
        lp.goto(url + "/", wait_until="domcontentloaded")
        lp.wait_for_timeout(900)
        lorder = lp.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        check("live /api/popular global scores reorder the hub (dodge → #1)", lorder[0] == "neon-dodge", lorder[:4])
        lhint = lp.locator("#popular-hint").text_content() or ""
        check("live hint shows global click total + weekly #1", "49회" in lhint and "NEON DODGE" in lhint, lhint)
        cache = lp.evaluate("localStorage.getItem('joydrop.popular.v1')")
        check("live snapshot cached in localStorage (10-min TTL)", cache is not None and json.loads(cache).get("data", {}).get("scores", {}).get("neon-dodge") == 12, cache[:80] if cache else None)

        # both live + static unavailable → local cache keeps serving the live order
        lctx.unroute("**/api/popular")
        install_popular_route(lctx, live=None)
        lctx.route("**/assets/popular.json", lambda route, request: route.fulfill(status=503, content_type="application/json", body='{"error":"offline"}'))
        lp.reload(wait_until="domcontentloaded")
        lp.wait_for_timeout(800)
        corder = lp.eval_on_selector_all(".card[data-genre]:not(.card-soon)", "els => els.map(e => e.dataset.slug)")
        check("localStorage cache fallback keeps last live order when fetch fails", corder[0] == "neon-dodge", corder[:4])
        lctx.close()

        # ---------- 2c. recommendation banner click tracking ----------
        rctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        rposts = []
        install_popular_route(rctx, posts=rposts)
        rp = rctx.new_page()
        rp.goto(url + "/games/neon-merge/", wait_until="load")
        rp.wait_for_timeout(500)
        first_card = rp.locator("#screen-start [data-next-game] .ng-card").first
        target_href = first_card.get_attribute("href") or ""
        target_slug = target_href.split("/")[1] if target_href.startswith("../") else ""
        first_card.click()
        rp.wait_for_url(f"**/games/{target_slug}/**", timeout=5000)
        rp.wait_for_timeout(300)
        check("recommendation click sends beacon (src recommend)",
              any(x.get("slug") == target_slug and x.get("src") == "recommend" and x.get("from") == "neon-merge" for x in rposts), rposts)
        rs = rp.evaluate(f"sessionStorage.getItem('jd.cnt.{target_slug}')")
        check("recommendation click marks target session as recommend", rs == "recommend", rs)
        rposts.clear()
        rp.click("#btn-play")
        rp.wait_for_timeout(400)
        check("direct play count.js does not double count after recommendation",
              not any(x.get("slug") == target_slug and x.get("src") == "play" for x in rposts), rposts)
        rctx.close()

        # ---------- 3. game pages: bar + stage + next-game banner + play ----------
        for slug, api in GAMES.items():
            for label, vp in (("desktop", {"width": 1280, "height": 800}), ("mobile", {"width": 390, "height": 844})):
                c = browser.new_context(locale="ko-KR", viewport=vp, device_scale_factor=2 if label == "mobile" else 1)
                play_posts = []
                install_popular_route(c, posts=play_posts)
                pg = c.new_page()
                errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                pg.goto(f"{url}/games/{slug}/", wait_until="load")
                pg.wait_for_timeout(600)

                bar = pg.locator(".jd-bar").bounding_box()
                st = pg.locator("#stage").bounding_box()
                vh = vp["height"]
                check(f"{slug} [{label}] jd-bar visible at top", bar is not None and bar["y"] == 0 and 40 <= bar["height"] <= 52, bar)
                check(f"{slug} [{label}] #stage below bar & inside viewport",
                      st is not None and st["y"] >= 44 and st["y"] + st["height"] <= vh + 0.5 and st["width"] > 200,
                      {"y": round(st["y"], 1) if st else None, "h": round(st["height"], 1) if st else None, "w": round(st["width"], 1) if st else None, "vh": vh})
                ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                check(f"{slug} [{label}] no horizontal overflow", ov <= 1, ov)
                links = pg.eval_on_selector_all(".jd-bar a.jd-chip, .jd-more a, .game-links a, .site-links a", "els => els.map(e => e.getAttribute('href'))")
                expect_ok = all(h and ("phj1212ky" not in h) and (h.startswith("../") or h.startswith("../../")) for h in links)
                check(f"{slug} [{label}] other-game links present & internal", len(links) >= 2 and expect_ok, len(links))

                # next-game recommendation banner in lobby and game-over screens
                start_cards = pg.eval_on_selector_all("#screen-start [data-next-game] .ng-card", "els => els.map(e => ({href:e.getAttribute('href'), slug:e.dataset.slug}))")
                over_cards = pg.eval_on_selector_all("#screen-over [data-next-game] .ng-card", "els => els.map(e => ({href:e.getAttribute('href'), slug:e.dataset.slug}))")
                ok_start = (len(start_cards) == 2 and len({x["slug"] for x in start_cards}) == 2
                            and all(x["href"].startswith("../") and x["slug"] != slug for x in start_cards))
                ok_over = (len(over_cards) == 2 and all(x["href"].startswith("../") and x["slug"] != slug for x in over_cards))
                if slug in ("neon-slug", "neon-qix", "neon-trap", "neon-overdrive"):
                    ok_over = ok_over and len(pg.eval_on_selector_all("#screen-clear [data-next-game] .ng-card", "els => els.map(e => e.dataset.slug)")) == 2
                check(f"{slug} [{label}] next-game banner: 2 cross links (lobby + game over)", ok_start and ok_over,
                      {"start": start_cards, "over": over_cards})
                check(f"{slug} [{label}] engagement assets loaded",
                      pg.locator("script[src*='assets/next-game.js']").count() == 1
                      and pg.locator("script[src*='assets/count.js']").count() == 1
                      and pg.locator("script[src*='assets/score-card.js']").count() == 1)

                if label == "desktop":
                    sc_over = pg.eval_on_selector_all("#screen-over [data-score-card] button[data-sc-action]",
                                                      "els => els.map(e => e.dataset.scAction)")
                    ok_sc = sc_over == ["card", "link"]
                    if pg.locator("#screen-clear").count() > 0:
                        sc_clear = pg.eval_on_selector_all("#screen-clear [data-score-card] button[data-sc-action]",
                                                           "els => els.map(e => e.dataset.scAction)")
                        ok_sc = ok_sc and sc_clear == ["card", "link"]
                    check(f"{slug} [desktop] score-card buttons (over/clear): card + link", ok_sc, sc_over)

                if label == "desktop":
                    pg.evaluate("""() => {
                      const f = document.createElement('iframe');
                      f.id = 'nl-badge-frame'; f.title = 'Powered by Netlify';
                      document.body.appendChild(f);
                    }""")
                    pg.wait_for_timeout(120)
                    left = pg.evaluate("document.querySelectorAll('#nl-badge-frame, iframe[title*=\"Netlify\" i]').length")
                    check(f"{slug} [desktop] Netlify badge guard removes injected frame", left == 0, left)

                pg.click("#btn-play")
                pg.wait_for_timeout(500)
                state = pg.evaluate(f"() => {{ const v = {api}; return v && typeof v === 'object' ? v : v; }}")
                check(f"{slug} [{label}] PLAY starts the game", state in ("playing", "play", 1, True) or str(state) == "playing", state)
                if label == "desktop":
                    check(f"{slug} [desktop] first input counts a play beacon",
                          any(x.get("slug") == slug and x.get("src") == "play" for x in play_posts), play_posts[:2])
                pg.screenshot(path=os.path.join(SHOTS, f"{slug}-{label}.png"))
                real_err = [e for e in errs if not is_expected_console_noise(e)]
                check(f"{slug} [{label}] no console errors", not real_err, real_err[:2])
                c.close()

        # ---------- 3a-2. thin-content defense: guide section + policy footer (all 17 pages) ----------
        gctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        install_popular_route(gctx)
        gp = gctx.new_page()
        gerrs = []
        gp.on("pageerror", lambda e: gerrs.append(str(e)))
        gp.on("console", lambda m: gerrs.append(m.text) if m.type == "error" else None)
        for slug in GAMES:
            gp.goto(f"{url}/games/{slug}/", wait_until="load")
            gp.wait_for_timeout(450)
            about = gp.locator("#jd-about.jd-about")
            check(f"{slug} guide section present (#jd-about)", about.count() == 1)
            h1 = gp.locator("#jd-about h1")
            h1txt = (h1.text_content() or "").strip() if h1.count() else ""
            check(f"{slug} guide has <h1> heading", h1.count() == 1 and len(h1txt) >= 8, h1txt)
            heads = gp.eval_on_selector_all("#jd-about h2", "els => els.map(e => e.textContent.trim())")
            check(f"{slug} guide <h2> sections (게임 소개·조작법·고득점 팁)",
                  heads == ["게임 소개", "조작법", "고득점 팁"], heads)
            intro = gp.eval_on_selector("#jd-about .jd-intro", "el => el.textContent.replace(/\\s+/g, ' ').trim()")
            hangul = sum(1 for ch in intro if "가" <= ch <= "힣")
            check(f"{slug} guide intro is 350~500 Korean chars",
                  350 <= len(intro) <= 500 and hangul >= 250, {"chars": len(intro), "hangul": hangul})
            nctrl = gp.locator("#jd-about .jd-controls li").count()
            ntips = gp.locator("#jd-about .jd-tips li").count()
            check(f"{slug} guide controls + tips lists", nctrl >= 2 and ntips >= 3, {"controls": nctrl, "tips": ntips})
            boxes = gp.evaluate("""() => {
              const s = document.getElementById('stage').getBoundingClientRect();
              const a = document.getElementById('jd-about').getBoundingClientRect();
              const f = document.querySelector('.jd-footer').getBoundingClientRect();
              return { stageBottom: Math.round(s.bottom + window.scrollY), aboutTop: Math.round(a.top + window.scrollY),
                       aboutH: Math.round(a.height), footerH: Math.round(f.height) };
            }""")
            check(f"{slug} guide + footer sit below the game canvas (document flow)",
                  boxes["aboutTop"] >= boxes["stageBottom"] and boxes["aboutH"] >= 250 and boxes["footerH"] >= 40, boxes)
            fnav = gp.eval_on_selector_all(".jd-footer a", "els => els.map(e => [e.textContent.trim(), e.getAttribute('href')])")
            ok_policy = any(h.rstrip('/').endswith("/about") for _, h in fnav) \
                and any(h.rstrip('/').endswith("/privacy") for _, h in fnav) \
                and any(h.rstrip('/').endswith("/terms") for _, h in fnav)
            check(f"{slug} footer policy links (소개·개인정보처리방침·이용약관)", ok_policy, fnav)
        real_gerr = [e for e in gerrs if not is_expected_console_noise(e)]
        check("guide suite (desktop): no console/page errors", not real_gerr, real_gerr[:2])
        gctx.close()

        # reachability on a phone-sized viewport — scrolling to the guide / footer must not be blocked by overlays
        gctx2 = browser.new_context(locale="ko-KR", viewport={"width": 390, "height": 844}, device_scale_factor=2)
        install_popular_route(gctx2)
        gp2 = gctx2.new_page()
        for slug in GAMES:
            gp2.goto(f"{url}/games/{slug}/", wait_until="load")
            gp2.wait_for_timeout(400)
            res = gp2.evaluate("""() => {
              const about = document.getElementById('jd-about');
              about.scrollIntoView({ block: 'center' });
              const r = about.getBoundingClientRect();
              const x = window.innerWidth / 2;
              const y = Math.min(window.innerHeight - 8, Math.max(56, r.top + r.height / 2));
              const hit = document.elementFromPoint(x, y);
              const aboutOk = !!(hit && about.contains(hit));
              const link = document.querySelector('.jd-footer a[href$="privacy/"]');
              link.scrollIntoView({ block: 'center' });
              const lr = link.getBoundingClientRect();
              const lhit = document.elementFromPoint(lr.left + lr.width / 2, lr.top + lr.height / 2);
              const linkOk = !!(lhit && (lhit === link || link.contains(lhit)));
              const ov = document.documentElement.scrollWidth - window.innerWidth;
              return { aboutOk, linkOk, overflow: ov, scrollY: Math.round(window.scrollY) };
            }""")
            check(f"{slug} [mobile 390] guide reachable by scroll (not covered)",
                  res["aboutOk"] and res["scrollY"] > 0, res)
            check(f"{slug} [mobile 390] footer privacy link reachable & page fits width",
                  res["linkOk"] and res["overflow"] <= 1, res)
        gctx2.close()

        # ---------- 3b. JoyScoreCard: challenge card PNG + QR + link copy + ?target badge ----------
        qctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        qctx.grant_permissions(["clipboard-read", "clipboard-write"])
        install_popular_route(qctx)
        qp = qctx.new_page()
        qerrs = []
        qp.on("pageerror", lambda e: qerrs.append(str(e)))
        qp.on("console", lambda m: qerrs.append(m.text) if m.type == "error" else None)
        qp.goto(url + "/games/neon-merge/", wait_until="load")
        qp.wait_for_timeout(500)

        CARD_SCORES = {
            "neon-merge": 12340, "hoho-bungeoppang": 98765, "gate-rush": 7, "neon-rooftop-run": 987654,
            "neon-survivor": 143, "neon-breaker": 4321, "neon-stack": 55, "neon-2048": 2048,
            "neon-dodge": 999, "neon-snake": 321, "neon-striker": 7777, "neon-slug": 8888,
            "neon-smash": 11, "neon-pop": 2468, "neon-qix": 54321,
            "neon-trap": 4242, "neon-overdrive": 24680,
        }
        for cslug, cscore in CARD_SCORES.items():
            card = qp.evaluate("""([slug, score]) => {
              const SC = window.JoyScoreCard;
              const fv = SC.formatValue(slug, score);
              const c = SC.createCanvas({ slug, name: slug.toUpperCase(), genre: '퍼즐', diff: '★★★☆☆',
                score, scoreText: fv.text, unit: fv.unit, unitPrefix: fv.prefix, isRecord: score % 2 === 0 });
              return { w: c.width, h: c.height, png: c.toDataURL('image/png').split(',')[1], url: SC.challengeUrl(slug, score) };
            }""", [cslug, cscore])
            raw = np.frombuffer(base64.b64decode(card["png"]), np.uint8)
            img = cv2.imdecode(raw, cv2.IMREAD_COLOR)
            val, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
            check(f"score-card {cslug}: 1080×1350 PNG + QR decodes to challenge URL",
                  card["w"] == 1080 and card["h"] == 1350 and val == card["url"],
                  {"w": card["w"], "h": card["h"], "qr": val})
            if cslug in ("neon-merge", "neon-qix", "neon-trap"):
                with open(os.path.join(SHOTS, f"scorecard-{cslug}.png"), "wb") as f:
                    f.write(base64.b64decode(card["png"]))

        sq = qp.evaluate("""() => {
          const c = window.JoyScoreCard.createCanvas({slug:'neon-merge', name:'NEON MERGE', score:12340, isRecord:true}, {layout:'square'});
          return {w:c.width, h:c.height};
        }""")
        check("score-card square option 1080×1080", sq["w"] == 1080 and sq["h"] == 1080, sq)

        # click: card PNG download on game-over screen (score read from DOM + new-best badge)
        qp.evaluate("""() => {
          document.getElementById('screen-start').classList.add('hidden');
          document.getElementById('screen-over').classList.remove('hidden');
          document.getElementById('final-score').textContent = '12,340';
          document.getElementById('new-best').classList.remove('hidden');
        }""")
        qp.wait_for_timeout(150)
        with qp.expect_download() as dl_info:
            qp.click("#screen-over [data-sc-action='card']")
        dl = dl_info.value
        dpath = os.path.join(SHOTS, "scorecard-download-neon-merge.png")
        dl.save_as(dpath)
        qp.wait_for_timeout(150)
        dimg = cv2.imread(dpath)
        dval, _, _ = cv2.QRCodeDetector().detectAndDecode(dimg)
        check("score-card download filename joydrop-challenge-neon-merge-12340.png",
              dl.suggested_filename == "joydrop-challenge-neon-merge-12340.png", dl.suggested_filename)
        check("score-card downloaded PNG 1080×1350 + QR → /games/neon-merge/?target=12340",
              dimg is not None and dimg.shape[1] == 1080 and dimg.shape[0] == 1350
              and dval == "https://playjoydrop.netlify.app/games/neon-merge/?target=12340", dval)
        check("score-card button shows saved state",
              "카드 저장됨" in (qp.locator("#screen-over [data-sc-action='card']").text_content() or ""),
              qp.locator("#screen-over [data-sc-action='card']").text_content())

        # click: challenge link copy
        qp.click("#screen-over [data-sc-action='link']")
        qp.wait_for_timeout(250)
        clip = qp.evaluate("navigator.clipboard.readText()")
        check("score-card link copy → https://playjoydrop.netlify.app/games/neon-merge/?target=12340",
              clip == "https://playjoydrop.netlify.app/games/neon-merge/?target=12340", clip)
        links = qp.evaluate("""async () => {
          const SC = window.JoyScoreCard;
          return {
            surv: (await SC.copyLink('neon-survivor', 143)).url,
            gate: (await SC.copyLink('gate-rush', 7)).url,
            hoho: (await SC.copyLink('hoho-bungeoppang', 98765)).url
          };
        }""")
        check("challenge links keep per-game metrics (time/stage/sales)",
              links["surv"].endswith("/games/neon-survivor/?target=143")
              and links["gate"].endswith("/games/gate-rush/?target=7")
              and links["hoho"].endswith("/games/hoho-bungeoppang/?target=98765"), links)
        units = qp.evaluate("""() => {
          const SC = window.JoyScoreCard;
          return {
            hoho: SC.parseScoreText('98,765원', 'hoho-bungeoppang'),
            surv: SC.parseScoreText('02:23', 'neon-survivor'),
            gate: SC.parseScoreText('7', 'gate-rush'),
            merge: SC.parseScoreText('12,340', 'neon-merge'),
            badge: SC.targetBadgeMessage('neon-merge', 12340)
          };
        }""")
        check("score parsing per game (원 / mm:ss / stage / 점)",
              units["hoho"]["value"] == 98765 and units["surv"]["value"] == 143
              and units["surv"]["text"] == "02:23" and units["gate"]["value"] == 7
              and units["merge"]["value"] == 12340
              and units["badge"] == "🔥 친구 기록 12,340점 도전 중!", units)

        # ?target= badge on friend's visit
        for tpath, expect in (
            ("/games/neon-merge/?target=12340", "🔥 친구 기록 12,340점 도전 중!"),
            ("/games/neon-survivor/?target=143", "🔥 친구 기록 02:23 도전 중!"),
            ("/games/gate-rush/?target=7", "🔥 친구 기록 스테이지 7 도전 중!"),
            ("/games/hoho-bungeoppang/?target=98765", "🔥 친구 기록 98,765원 도전 중!"),
            ("/games/neon-trap/?target=4242", "🔥 친구 기록 4,242점 도전 중!"),
            ("/games/neon-overdrive/?target=24680", "🔥 친구 기록 24,680점 도전 중!"),
        ):
            qp.goto(url + tpath, wait_until="load")
            qp.wait_for_timeout(600)
            badge = qp.locator("#jd-target-badge .jd-tb-txt")
            btxt = badge.text_content() if badge.count() else ""
            check(f"target badge {tpath}", btxt == expect, btxt)
        qp.goto(url + "/games/neon-merge/?target=abc", wait_until="load")
        qp.wait_for_timeout(500)
        check("invalid ?target=abc shows no badge", qp.locator("#jd-target-badge").count() == 0)
        qp.goto(url + "/games/neon-merge/?target=12340", wait_until="load")
        qp.wait_for_timeout(500)
        qp.click("#jd-target-badge .jd-tb-x")
        qp.wait_for_timeout(100)
        check("target badge close button dismisses it", qp.locator("#jd-target-badge").count() == 0)
        real_qerr = [e for e in qerrs if not is_expected_console_noise(e)]
        check("score-card suite: no console/page errors", not real_qerr, real_qerr[:2])
        qctx.close()

        # mobile ?target badge fits viewport without horizontal overflow
        mctx = browser.new_context(locale="ko-KR", viewport={"width": 390, "height": 844})
        install_popular_route(mctx)
        mp = mctx.new_page()
        mp.goto(url + "/games/neon-merge/?target=12340", wait_until="load")
        mp.wait_for_timeout(600)
        mbox = mp.locator("#jd-target-badge").bounding_box()
        mover = mp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("target badge fits mobile 390px viewport",
              mbox is not None and mbox["x"] >= 0 and mbox["x"] + mbox["width"] <= 390 and mover <= 1,
              {"box": mbox, "overflow": mover})
        mctx.close()

        # ---------- 4. files, ranking core, ads.txt, robots, sitemap ----------
        sctx = browser.new_context(locale="ko-KR", viewport={"width": 1280, "height": 900})
        sp = sctx.new_page()
        resp = sp.request.get(url + "/ads.txt")
        txt = resp.text()
        check("ads.txt 200 + publisher line", resp.status == 200 and "google.com, pub-4272237842586103, DIRECT, f08c47fec0942fa0" in txt, txt.strip().splitlines()[-1])
        resp = sp.request.get(url + "/robots.txt")
        check("robots.txt 200 + sitemap", resp.status == 200 and "https://playjoydrop.netlify.app/sitemap.xml" in resp.text())
        resp = sp.request.get(url + "/badge-guard.js")
        check("badge-guard.js 200", resp.status == 200 and "nl-badge-frame" in resp.text())
        resp = sp.request.get(url + "/assets/popular.json")
        pj = resp.json() if resp.status == 200 else {}
        check("assets/popular.json 200 + 17 slugs", resp.status == 200 and len(pj.get("scores", {})) == 17 and len(pj.get("order", [])) == 17)
        resp = sp.request.get(url + "/sitemap.xml")
        sm = resp.text()
        check("sitemap includes NEON SLUG, SMASH, POP, QIX, TRAP, OVERDRIVE", all(f"/games/{g}/" in sm for g in ("neon-slug", "neon-smash", "neon-pop", "neon-qix", "neon-trap", "neon-overdrive")))
        resp = sp.request.get(url + "/netlify/functions/popular.mjs")
        fn_txt = resp.text()
        check("Netlify Function popular.mjs present (path /api/popular + Blobs)",
              resp.status == 200 and 'path: "/api/popular"' in fn_txt and "@netlify/blobs" in fn_txt and "getStore" in fn_txt)
        resp = sp.request.get(url + "/package.json")
        pkg_txt = resp.text()
        check("package.json declares @netlify/blobs", resp.status == 200 and '"@netlify/blobs"' in pkg_txt)
        resp = sp.request.get(url + "/lib/popular-core.mjs")
        core_txt = resp.text()
        check("popular-core.mjs present with 7-day half-life + 17 slugs", resp.status == 200 and "HALF_LIFE_DAYS = 7" in core_txt and all(f'"{g}"' in core_txt for g in ("neon-smash", "neon-pop", "neon-qix", "neon-trap", "neon-overdrive")))

        # ranking core module runs in a real JS engine (Chromium) — navigate to same-origin first
        sp.goto(url + "/about/", wait_until="domcontentloaded")
        core = sp.evaluate("""async (moduleUrl) => {
          const m = await import(moduleUrl);
          const snap = m.buildSnapshot({
            '2026-12-28': { 'neon-dodge': { n: 10, w: 12.5 }, 'neon-merge': { n: 2, w: 2.3 } },
            '2026-12-21': { 'neon-dodge': { n: 30, w: 30 } }
          }, new Date('2026-12-28T12:00:00Z'));
          return { snap, next: m.addToDay('{"n":2,"w":2.3}', 1.25), old: m.normalizeDayValue('7') };
        }""", url + "/lib/popular-core.mjs")
        snap = core["snap"]
        check("core: 7-day half-life weights previous week ×0.5",
              snap["scores"]["neon-dodge"] == 28.5 and snap["counts"]["neon-dodge"] == 40, snap["scores"]["neon-dodge"])
        check("core: order puts clicked game first", snap["order"][0] == "neon-dodge", snap["order"][:3])
        check("core: addToDay keeps count + weighted total", json.loads(core["next"]) == {"n": 3, "w": 3.55}, core["next"])
        check("core: legacy numeric day value normalizes", core["old"] == {"n": 7, "w": 7}, core["old"])
        sp.goto(url + "/privacy/", wait_until="domcontentloaded")
        priv = sp.content()
        check("privacy policy discloses anonymous play-click aggregation",
              "익명 플레이 집계" in priv and "Netlify" in priv and "游戏" not in priv)
        sctx.close()

        # ---------- 5. KO / EN language switch (hub, #jd-about, next-game, score-card) ----------
        def has_hangul(txt):
            return any("가" <= ch <= "힣" for ch in (txt or ""))

        # 5a. EN auto-detection (en-US browser, nothing stored) — hub
        en_ctx = browser.new_context(locale="en-US", viewport={"width": 1280, "height": 900})
        install_popular_route(en_ctx)
        ep = en_ctx.new_page()
        en_errs = []
        ep.on("pageerror", lambda e: en_errs.append(str(e)))
        ep.on("console", lambda m: en_errs.append(m.text) if m.type == "error" else None)
        ep.goto(url + "/", wait_until="domcontentloaded")
        ep.wait_for_timeout(900)
        check("EN auto: en-US browser → html[data-jd-lang=en] & lang=en",
              ep.evaluate("document.documentElement.getAttribute('data-jd-lang')") == "en"
              and ep.evaluate("document.documentElement.lang") == "en"
              and ep.evaluate("localStorage.getItem('joydrop.lang')") is None,
              ep.evaluate("document.documentElement.getAttribute('data-jd-lang')"))
        check("EN auto: title + hero + lead in English",
              "Free 1-Minute Mini-Game Arcade" in ep.title()
              and "One minute a round" in (ep.locator("h1").text_content() or "")
              and "17 free mini games" in (ep.locator(".lead").text_content() or ""), ep.title())
        fl = ep.eval_on_selector_all(".filter .f-label", "els => els.map(e => e.textContent)")
        check("EN hub: category tabs All/Puzzle/Shooter/Survival/Tycoon/Runner/Racing/Action",
              fl == ["All", "Puzzle", "Shooter", "Survival", "Tycoon", "Runner", "Racing", "Action"], fl)
        sl = ep.eval_on_selector_all(".sort", "els => els.map(e => e.textContent)")
        check("EN hub: sort Popular / Picks / Newest", sl == ["Popular", "Picks", "Newest"], sl)
        check("EN hub: search placeholder + aria-label",
              ep.get_attribute("#game-search", "placeholder") == "Search games or genres"
              and ep.get_attribute("#game-search", "aria-label") == "Search games",
              ep.get_attribute("#game-search", "placeholder"))
        cards_en = ep.eval_on_selector_all(".card[data-slug]", """els => Object.fromEntries(els.map(c => {
            const q = s => { const e = c.querySelector(s); return e ? e.textContent.trim() : ''; };
            return [c.dataset.slug, { sub: q('.card-sub'), desc: q('.card-desc'), best: q('.best-label'),
              meta: [...c.querySelectorAll('.card-meta li')].map(e => e.textContent.trim()),
              tags: [...c.querySelectorAll('.tag')].map(e => e.textContent.trim()),
              btn: q('.btn-play'), name: q('h3') }];
        }))""")
        ok_cards = (len(cards_en) == 17
                    and all(not has_hangul(v["sub"]) and not has_hangul(v["desc"]) and not has_hangul(v["btn"])
                            and not has_hangul(v["name"]) and len(v["desc"]) >= 30 for v in cards_en.values())
                    and all(v["best"] == "My best" for v in cards_en.values())
                    and all(len(v["meta"]) == 2 and all(not has_hangul(m) for m in v["meta"]) for v in cards_en.values())
                    and all(len(v["tags"]) == 3 and v["tags"][0] != "" and not has_hangul(v["tags"][0])
                            and v["tags"][1] == "⏱ ~1 min" and v["tags"][2].startswith("Difficulty ")
                            for v in cards_en.values()))
        check("EN hub: 17 cards — English sub/desc/meta/tags/difficulty/button", ok_cards,
              {k: cards_en[k] for k in list(cards_en)[:2]})
        check("EN hub: hoho card name → HOHO BUNGEOBBANG",
              cards_en["hoho-bungeoppang"]["name"] == "HOHO BUNGEOBBANG", cards_en["hoho-bungeoppang"]["name"])
        best_en = ep.eval_on_selector_all("[data-best]", "els => els.map(e => e.textContent)")
        check("EN hub: 17 best badges show 'No record yet'",
              len(best_en) == 17 and all(x == "No record yet" for x in best_en), best_en[:3])
        foot_en = ep.eval_on_selector_all(".footer-nav a", "els => els.map(e => e.textContent)")
        check("EN hub: policy footer Games/About/Privacy Policy/Terms of Service",
              foot_en[:4] == ["Games", "About", "Privacy Policy", "Terms of Service"], foot_en)
        rc_en = ep.locator("#result-count").text_content() or ""
        check("EN hub: result count in English", "games · Popular" in rc_en, rc_en)
        why_en = ep.eval_on_selector_all(".why-grid b", "els => els.map(e => e.textContent)")
        check("EN hub: how-it-works cards in English", len(why_en) == 4 and all(not has_hangul(x) for x in why_en), why_en)
        ep.screenshot(path=os.path.join(SHOTS, "home-en-desktop.png"), full_page=True)

        # 5b. manual toggle + localStorage persistence (KO ↔ EN)
        ep.click(".lang-btn[data-lang-set='ko']")
        ep.wait_for_timeout(200)
        check("toggle EN→KO switches hub text + stores joydrop.lang=ko",
              ep.evaluate("localStorage.getItem('joydrop.lang')") == "ko"
              and (ep.locator("h1").text_content() or "").strip().startswith("한 판에 1분")
              and ep.eval_on_selector_all(".filter .f-label", "els => els.map(e => e.textContent)")[0] == "전체",
              ep.locator("h1").text_content())
        ep.reload(wait_until="domcontentloaded")
        ep.wait_for_timeout(700)
        check("stored KO wins over en-US browser after reload",
              ep.evaluate("document.documentElement.getAttribute('data-jd-lang')") == "ko"
              and "킬링타임" in ep.title(), ep.title())
        ep.click(".lang-btn[data-lang-set='en']")
        ep.wait_for_timeout(200)
        check("toggle KO→EN stores joydrop.lang=en and shows English again",
              ep.evaluate("localStorage.getItem('joydrop.lang')") == "en"
              and "Free 1-Minute" in ep.title(), ep.title())
        ep.evaluate("""() => {
          localStorage.setItem('neonmerge.best', '1234');
          localStorage.setItem('hoho.best', '5600');
          localStorage.setItem('gateRushSave_v1', JSON.stringify({coins: 10, bestStage: 3}));
          localStorage.setItem('neonsurvivor.save.v1', JSON.stringify({v:1, bestTime:154}));
          localStorage.setItem('neondodge.save.v1', JSON.stringify({v:1, bestTime:45.6}));
          localStorage.setItem('neonoverdrive.save.v1', JSON.stringify({v:1, bestScore:4321}));
        }""")
        ep.reload(wait_until="domcontentloaded")
        ep.wait_for_timeout(700)
        en_bests = ep.eval_on_selector_all("[data-best]", "els => Object.fromEntries(els.map(e => [e.dataset.best, e.textContent]))")
        ok_eb = (en_bests.get("neon") == "Best 1,234 pts" and en_bests.get("hoho") == "Best sales ₩5,600"
                 and en_bests.get("gate") == "Best stage 3" and en_bests.get("survivor") == "Best survival 02:34"
                 and en_bests.get("dodge") == "Best survival 45.6s" and en_bests.get("overdrive") == "Best 4,321 pts"
                 and en_bests.get("runner") == "No record yet")
        check("EN hub: personal best badges localize (pts / ₩ / stage / time)", ok_eb, en_bests)
        ep.fill("#game-search", "puzzle")
        ep.wait_for_timeout(250)
        vis_en = ep.eval_on_selector_all(".card[data-genre]:not(.card-soon)",
                                         "els => els.filter(e => !e.hidden).map(e => e.dataset.slug)")
        check("EN hub: search 'puzzle' finds the 5 puzzle cards",
              len(vis_en) == 5 and all(x in ("neon-merge", "neon-breaker", "neon-stack", "neon-2048", "neon-pop") for x in vis_en), vis_en)
        ep.fill("#game-search", "")
        ep.click(".filter[data-filter='racing']")
        ep.wait_for_timeout(150)
        rc_race = ep.locator("#result-count").text_content() or ""
        check("EN hub: filter + result line (Racing · 1 game · Popular)",
              "Racing" in rc_race and "1 game" in rc_race, rc_race)
        ep.click(".filter[data-filter='all']")
        ep.click(".sort[data-sort='new']")
        ep.wait_for_timeout(150)
        rc_new = ep.locator("#result-count").text_content() or ""
        check("EN hub: sort label switches to Newest", "Newest" in rc_new, rc_new)
        en_real = [e for e in en_errs if not is_expected_console_noise(e)]
        check("EN hub: no console/page errors", not en_real, en_real[:2])

        # 5c. KO auto (ko-KR browser) and EN toggle on a phone-sized viewport
        ko_ctx = browser.new_context(locale="ko-KR", viewport={"width": 390, "height": 844}, device_scale_factor=2)
        install_popular_route(ko_ctx)
        kp = ko_ctx.new_page()
        kerrs = []
        kp.on("pageerror", lambda e: kerrs.append(str(e)))
        kp.on("console", lambda m: kerrs.append(m.text) if m.type == "error" else None)
        kp.goto(url + "/", wait_until="domcontentloaded")
        kp.wait_for_timeout(800)
        check("KO auto: ko-KR browser shows Korean UI",
              kp.evaluate("document.documentElement.getAttribute('data-jd-lang')") == "ko"
              and kp.evaluate("document.documentElement.lang") == "ko"
              and (kp.locator("h1").text_content() or "").strip().startswith("한 판에 1분"),
              kp.locator("h1").text_content())
        ov_ko = kp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("KO hub mobile: no horizontal overflow", ov_ko <= 1, ov_ko)
        kp.click(".lang-btn[data-lang-set='en']")
        kp.wait_for_timeout(250)
        ov_en = kp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        hd_ov = kp.evaluate("document.querySelector('.header-inner').scrollWidth - document.querySelector('.header-inner').clientWidth")
        check("EN hub mobile 390: no horizontal overflow + header fits", ov_en <= 1 and hd_ov <= 1, {"page": ov_en, "header": hd_ov})
        kp.screenshot(path=os.path.join(SHOTS, "home-en-mobile.png"), full_page=True)
        kp.goto(url + "/games/neon-merge/", wait_until="load")
        kp.wait_for_timeout(500)
        check("EN choice carries to game page (#jd-about English)",
              kp.evaluate("document.documentElement.getAttribute('data-jd-lang')") == "en"
              and "Neon Physics Merge Puzzle" in (kp.locator("#jd-about h1").text_content() or ""),
              kp.locator("#jd-about h1").text_content())
        kp.click(".jd-lang-btn[data-lang-set='ko']")
        kp.wait_for_timeout(200)
        check("game page KO toggle switches #jd-about back to Korean",
              "네온 물리 머지 퍼즐" in (kp.locator("#jd-about h1").text_content() or "")
              and kp.evaluate("localStorage.getItem('joydrop.lang')") == "ko", kp.locator("#jd-about h1").text_content())
        ko_real = [e for e in kerrs if not is_expected_console_noise(e)]
        check("KO/EN toggle mobile: no console/page errors", not ko_real, ko_real[:2])
        ko_ctx.close()

        # 5d. non-Korean browser (ja-JP) → auto EN
        jctx = browser.new_context(locale="ja-JP", viewport={"width": 800, "height": 600})
        install_popular_route(jctx)
        jp = jctx.new_page()
        jp.goto(url + "/", wait_until="domcontentloaded")
        jp.wait_for_timeout(500)
        check("auto-detect: non-Korean browser (ja-JP) → EN",
              jp.evaluate("document.documentElement.getAttribute('data-jd-lang')") == "en")
        jctx.close()

        # 5e. all 17 game pages in EN mode — #jd-about + bar + footer + next-game + play
        g2ctx = browser.new_context(locale="en-US", viewport={"width": 1280, "height": 900})
        install_popular_route(g2ctx)
        g2 = g2ctx.new_page()
        g2errs = []
        g2.on("pageerror", lambda e: g2errs.append(str(e)))
        g2.on("console", lambda m: g2errs.append(m.text) if m.type == "error" else None)
        for slug, api in GAMES.items():
            g2errs.clear()
            g2.goto(f"{url}/games/{slug}/", wait_until="load")
            g2.wait_for_timeout(450)
            gi = g2.evaluate("""() => {
              const q = s => document.querySelector(s);
              const h1 = q('#jd-about h1').textContent;
              const lead = q('#jd-about .jd-lead').textContent;
              const intro = q('#jd-about .jd-intro').textContent;
              const heads = [...document.querySelectorAll('#jd-about h2')].map(e => e.textContent);
              const ctrl = [...document.querySelectorAll('#jd-about .jd-controls li')].map(e => e.textContent);
              const tips = [...document.querySelectorAll('#jd-about .jd-tips li')].map(e => e.textContent);
              const fnav = [...document.querySelectorAll('.jd-footer a')].map(e => e.textContent);
              const more = [...document.querySelectorAll('.jd-about-more a')].map(e => e.textContent);
              const ng = document.querySelector('#screen-start [data-next-game]');
              const chips = [...document.querySelectorAll('.jd-bar .jd-chip')].map(e => e.textContent);
              const langOn = document.querySelector('.jd-lang-btn.is-on') ? document.querySelector('.jd-lang-btn.is-on').textContent : '';
              return { h1, lead, intro, heads, ctrl, tips, fnav, more, chips, langOn,
                       ngHead: ng ? ng.querySelector('.ng-head').textContent : '',
                       ngTxt: ng ? ng.innerText : '',
                       ngAria: ng ? ng.getAttribute('aria-label') : '',
                       jdLang: document.documentElement.getAttribute('data-jd-lang') };
            }""")
            ok_en = (gi["jdLang"] == "en" and gi["langOn"] == "EN" and len(gi["h1"]) >= 8 and not has_hangul(gi["h1"])
                     and not has_hangul(gi["lead"])
                     and len(gi["intro"]) >= 350 and not has_hangul(gi["intro"])
                     and gi["heads"] == ["About the game", "Controls", "Pro tips"]
                     and all(not has_hangul(x) for x in gi["ctrl"]) and len(gi["ctrl"]) >= 2
                     and all(not has_hangul(x) for x in gi["tips"]) and len(gi["tips"]) >= 3
                     and gi["fnav"] == ["JoyDrop home", "About", "Privacy Policy", "Terms of Service"]
                     and gi["more"] == ["← See all 17 free mini games on JoyDrop", "About JoyDrop"]
                     and all(not has_hangul(x) for x in gi["chips"])
                     and any("HOHO BUNGEOBBANG" in x for x in gi["chips"])
                     and gi["ngHead"] != "" and not has_hangul(gi["ngHead"])
                     and "~1 min" in gi["ngTxt"] and not has_hangul(gi["ngTxt"])
                     and gi["ngAria"] == "Next game recommendations")
            check(f"EN {slug}: #jd-about / bar / footer / next-game all English", ok_en,
                  {k: gi[k] for k in ("heads", "fnav", "ngHead", "langOn")} if not ok_en else "")
            g2.click("#btn-play")
            g2.wait_for_timeout(450)
            state_en = g2.evaluate(f"() => {{ const v = {api}; return v && typeof v === 'object' ? v : v; }}")
            check(f"EN {slug}: PLAY starts the game",
                  state_en in ("playing", "play", 1, True) or str(state_en) == "playing", state_en)
            real_g2 = [e for e in g2errs if not is_expected_console_noise(e)]
            check(f"EN {slug}: no console/page errors", not real_g2, real_g2[:2])

        # 5f. score-card + ?target badge in EN mode (on neon-merge)
        g2.goto(url + "/games/neon-merge/", wait_until="load")
        g2.wait_for_timeout(500)
        sc_en = g2.evaluate("""() => {
          const SC = window.JoyScoreCard;
          const fvM = SC.formatValue('neon-merge', 12340);
          const fvH = SC.formatValue('hoho-bungeoppang', 98765);
          const fvG = SC.formatValue('gate-rush', 7);
          const fvS = SC.formatValue('neon-survivor', 143);
          const c = SC.createCanvas({ slug: 'neon-merge', name: 'NEON MERGE', genre: 'Puzzle', diff: '★★★☆☆',
            score: 12340, scoreText: fvM.text, unit: fvM.unit, unitPrefix: fvM.prefix, isRecord: true,
            headline: 'Think you can beat this?' });
          return { badge: SC.targetBadgeMessage('neon-merge', 12340),
                   badgeGate: SC.targetBadgeMessage('gate-rush', 7),
                   badgeHoho: SC.targetBadgeMessage('hoho-bungeoppang', 98765),
                   fvH: fvH.display, fvG: fvG.display, fvS: fvS.label, fvMlabel: fvM.label,
                   share: SC.shareText({ slug: 'neon-merge', name: 'NEON MERGE', score: 12340 }),
                   png: c.toDataURL('image/png').split(',')[1], w: c.width, h: c.height,
                   aria: c.getAttribute('aria-label'),
                   btnCard: (document.querySelector('#screen-over [data-sc-action=card]') || {}).textContent,
                   btnLink: (document.querySelector('#screen-over [data-sc-action=link]') || {}).textContent };
        }""")
        raw_en = np.frombuffer(base64.b64decode(sc_en["png"]), np.uint8)
        img_en = cv2.imdecode(raw_en, cv2.IMREAD_COLOR)
        val_en, _, _ = cv2.QRCodeDetector().detectAndDecode(img_en)
        check("EN score-card: formats pts / ₩ / Stage / Survival time",
              sc_en["fvH"] == "₩98,765" and sc_en["fvG"] == "Stage 7"
              and sc_en["fvS"] == "Survival time" and sc_en["fvMlabel"] == "My best",
              {k: sc_en[k] for k in ("fvH", "fvG", "fvS", "fvMlabel")})
        check("EN score-card: target badge + share text in English",
              sc_en["badge"] == "🔥 Friend's record: 12,340 pts — beat it!"
              and sc_en["badgeGate"] == "🔥 Friend's record: Stage 7 — beat it!"
              and sc_en["badgeHoho"] == "🔥 Friend's record: ₩98,765 — beat it!"
              and sc_en["share"] == "[JoyDrop] NEON MERGE 12,340 pts — Think you can beat this? → https://playjoydrop.netlify.app/games/neon-merge/?target=12340",
              sc_en["badge"])
        check("EN score-card: canvas 1080×1350 + QR still decodes + English aria-label",
              sc_en["w"] == 1080 and sc_en["h"] == 1350
              and val_en == "https://playjoydrop.netlify.app/games/neon-merge/?target=12340"
              and sc_en["aria"] == "NEON MERGE challenge card: 12,340 pts",
              {"qr": val_en, "aria": sc_en["aria"]})
        check("EN score-card: challenge buttons in English",
              sc_en["btnCard"] == "🏆 Challenge card" and sc_en["btnLink"] == "🔗 Copy challenge link",
              (sc_en["btnCard"], sc_en["btnLink"]))
        with open(os.path.join(SHOTS, "scorecard-en-neon-merge.png"), "wb") as f:
            f.write(base64.b64decode(sc_en["png"]))
        # ?target= badge in EN + live switch to KO updates badge and buttons
        g2.goto(url + "/games/neon-merge/?target=12340", wait_until="load")
        g2.wait_for_timeout(600)
        tb_en = g2.locator("#jd-target-badge .jd-tb-txt").text_content() if g2.locator("#jd-target-badge").count() else ""
        check("EN ?target= badge", tb_en == "🔥 Friend's record: 12,340 pts — beat it!", tb_en)
        g2.click(".jd-lang-btn[data-lang-set='ko']")
        g2.wait_for_timeout(250)
        tb_ko = g2.locator("#jd-target-badge .jd-tb-txt").text_content() if g2.locator("#jd-target-badge").count() else ""
        sc_btn_ko = g2.locator("#screen-over [data-sc-action=card]").text_content()
        check("toggle EN→KO updates ?target badge + score-card buttons live",
              tb_ko == "🔥 친구 기록 12,340점 도전 중!" and sc_btn_ko == "🏆 기록 도전장 카드",
              (tb_ko, sc_btn_ko))
        g2.click(".jd-lang-btn[data-lang-set='en']")
        g2.wait_for_timeout(200)
        tb_en2 = g2.locator("#jd-target-badge .jd-tb-txt").text_content() if g2.locator("#jd-target-badge").count() else ""
        check("toggle KO→EN updates ?target badge back to English",
              tb_en2 == "🔥 Friend's record: 12,340 pts — beat it!", tb_en2)
        g2ctx.close()

        browser.close()
    srv.shutdown()

    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    out = {"passed": passed, "failed": len(failed), "total": len(results)}
    with open(os.path.join(ROOT, "test", "report.json"), "w", encoding="utf-8") as f:
        json.dump({"summary": out, "results": results}, f, ensure_ascii=False, indent=2)
    print(f"\n== {passed}/{len(results)} checks passed, {len(failed)} failed")
    if failed:
        for r in failed:
            print("FAILED:", r["name"], "—", r["detail"])
        sys.exit(1)


if __name__ == "__main__":
    main()
