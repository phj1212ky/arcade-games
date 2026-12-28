#!/usr/bin/env python3
"""JoyDrop arcade-site smoke check in headless Chromium (Playwright).

Serves ../arcade-site on a local port and checks:
  - every page returns 200, loads the AdSense snippet, has no MoaTool / phj1212ky leftovers
  - landing hub: 3 game cards, genre filter, personal-best read from localStorage
  - each game page: fixed JoyDrop bar + #stage fits below it (desktop & mobile), clicking
    PLAY actually starts the game, "다른 게임" links point to the other games
  - ads.txt served at /ads.txt with pub-4272237842586103
"""
import functools
import http.server
import json
import os
import sys
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "test", "shots")
os.makedirs(SHOTS, exist_ok=True)

sys.path.insert(0, "/workspace/.local/lib/python3.12/site-packages")
from playwright.sync_api import sync_playwright  # noqa: E402

LAUNCH_ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]
PAGES = ["/", "/about/", "/privacy/", "/terms/", "/games/neon-merge/", "/games/hoho-bungeoppang/", "/games/gate-rush/", "/games/neon-rooftop-run/", "/games/neon-survivor/", "/games/neon-breaker/", "/games/neon-stack/", "/games/neon-2048/", "/games/neon-dodge/"]
# state expression evaluated in the page after clicking PLAY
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
}


class Quiet(http.server.SimpleHTTPRequestHandler):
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


def main():
    srv = start_server()
    url = f"http://127.0.0.1:{srv.server_address[1]}"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=LAUNCH_ARGS)

        # ---------- 1. pages: 200, adsense, no leftovers, no console errors ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        for path in PAGES:
            errors.clear()
            resp = page.goto(url + path, wait_until="domcontentloaded")
            page.wait_for_timeout(400)
            check(f"{path} → 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
            html = page.content()
            check(f"{path} AdSense snippet", "adsbygoogle.js?client=ca-pub-4272237842586103" in html)
            html_wo_email = html.replace("phj1212ky@gmail.com", "")
            check(f"{path} no phj1212ky / 모아툴 / MoaTool", all(x not in html_wo_email for x in ("phj1212ky", "모아툴", "MoaTool")))
            # external script requests other than AdSense should be zero
            real_err = [e for e in errors if "adsbygoogle" not in e.lower() and "pagead2" not in e.lower()]
            check(f"{path} no console/page errors", not real_err, real_err[:2])

        # ---------- 2. landing hub ----------
        page.goto(url + "/", wait_until="domcontentloaded")
        page.wait_for_timeout(300)
        check("home 9 game cards", page.locator(".card[data-genre]:not(.card-soon)").count() == 9)
        check("home AdSense slot script in head", page.locator("head script[src*='adsbygoogle']").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "home-desktop.png"), full_page=True)
        # filter
        page.click(".filter[data-filter='puzzle']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 퍼즐 → only puzzle cards", vis == ["puzzle", "puzzle", "puzzle", "puzzle"], vis)
        page.click(".filter[data-filter='shooter']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 슈팅 → only shooter card", vis == ["shooter"], vis)
        page.click(".filter[data-filter='runner']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 러너 → only runner card", vis == ["runner"], vis)
        page.click(".filter[data-filter='survival']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 서바이벌 → only survival cards", vis == ["survival", "survival"], vis)
        page.click(".filter[data-filter='all']")
        vis = page.eval_on_selector_all(".card[data-genre]", "els => els.filter(e => !e.hidden).map(e => e.dataset.genre)")
        check("filter 전체 → 10 cards (9 + coming soon)", len(vis) == 10, vis)

        # best records from localStorage
        page.evaluate("""() => {
          localStorage.setItem('neonmerge.best', JSON.stringify(1234));
          localStorage.setItem('hoho.best', JSON.stringify(5600));
          localStorage.setItem('gateRushSave_v1', JSON.stringify({coins: 10, bestStage: 3, upg:{dmg:0,squad:0,coin:0}, muted:false, plays:2}));
          localStorage.setItem('neonrunner.save.v1', JSON.stringify({v:1, best:2345, coins:5, earned:5, runs:1, meters:900, upgrades:{magnet:0,lucky:0,shield:0,fever:0}, muted:false, lang:'ko'}));
          localStorage.setItem('neonsurvivor.save.v1', JSON.stringify({v:1, bestTime:154, bestKills:210, coins:40, runs:3, totalKills:500, upgrades:{vit:1,pow:0,spd:0,mag:0,ins:0,rev:0}, muted:false, lang:'ko'}));
          localStorage.setItem('neonbreaker.save.v1', JSON.stringify({v:1, best:3456, bestStage:3, runs:1, totalBricks:0, muted:false, lang:'ko'}));
          localStorage.setItem('neonstack.save.v1', JSON.stringify({v:1, bestFloor:12, bestScore:2345, bestCombo:5, muted:false, lang:'ko'}));
          localStorage.setItem('neonblock2048.save.v1', JSON.stringify({v:1, bestTime:3456, bestClassic:0, bestTimeTile:512, bestClassicTile:0, plays:1, muted:false, lang:'ko'}));
          localStorage.setItem('neondodge.save.v1', JSON.stringify({v:1, bestTime:45.6, bestScore:1234, bestCombo:12, bestGraze:20, bestTier:1, plays:2, muted:false, lang:'ko'}));
        }""")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(300)
        bests = page.eval_on_selector_all("[data-best]", "els => els.map(e => e.textContent)")
        check("home shows personal bests", bests == ["최고 1,234점", "최고 판매액 5,600원", "최고 스테이지 3", "최고 2,345점", "최고 생존 02:34", "최고 3,456점", "최고 2,345점", "최고 3,456점", "최고 생존 45.6초"], bests)
        # Netlify free-plan badge guard: simulate the injected HUD iframe + tag and confirm removal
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

        # mobile hub
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        mp = mctx.new_page()
        mp.goto(url + "/", wait_until="domcontentloaded")
        mp.wait_for_timeout(300)
        overflow = mp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("home mobile: no horizontal overflow", overflow <= 1, overflow)
        mp.screenshot(path=os.path.join(SHOTS, "home-mobile.png"), full_page=True)
        mctx.close()

        # ---------- 3. game pages: bar + stage fit + play ----------
        for slug, api in GAMES.items():
            for label, vp in (("desktop", {"width": 1280, "height": 800}), ("mobile", {"width": 390, "height": 844})):
                c = browser.new_context(viewport=vp, device_scale_factor=2 if label == "mobile" else 1)
                pg = c.new_page()
                errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                pg.goto(f"{url}/games/{slug}/", wait_until="load")
                pg.wait_for_timeout(500)

                bar = pg.locator(".jd-bar").bounding_box()
                st = pg.locator("#stage").bounding_box()
                vh = vp["height"]
                check(f"{slug} [{label}] jd-bar visible at top", bar is not None and bar["y"] == 0 and 40 <= bar["height"] <= 52, bar)
                check(f"{slug} [{label}] #stage below bar & inside viewport",
                      st is not None and st["y"] >= 44 and st["y"] + st["height"] <= vh + 0.5 and st["width"] > 200,
                      {"y": round(st["y"], 1) if st else None, "h": round(st["height"], 1) if st else None, "w": round(st["width"], 1) if st else None, "vh": vh})
                # horizontal overflow?
                ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                check(f"{slug} [{label}] no horizontal overflow", ov <= 1, ov)
                # other-game links
                links = pg.eval_on_selector_all(".jd-bar a.jd-chip, .jd-more a, .game-links a, .site-links a", "els => els.map(e => e.getAttribute('href'))")
                expect_ok = all(h and ("phj1212ky" not in h) and (h.startswith("../") or h.startswith("../../")) for h in links)
                check(f"{slug} [{label}] other-game links present & internal", len(links) >= 2 and expect_ok, links)

                if label == "desktop":
                    pg.evaluate("""() => {
                      const f = document.createElement('iframe');
                      f.id = 'nl-badge-frame'; f.title = 'Powered by Netlify';
                      document.body.appendChild(f);
                    }""")
                    pg.wait_for_timeout(120)
                    left = pg.evaluate("document.querySelectorAll('#nl-badge-frame, iframe[title*=\"Netlify\" i]').length")
                    check(f"{slug} [desktop] Netlify badge guard removes injected frame", left == 0, left)

                # start the game with a real click on PLAY
                pg.click("#btn-play")
                pg.wait_for_timeout(500)
                state = pg.evaluate(f"() => {{ const v = {api}; return v && typeof v === 'object' ? v : v; }}")
                check(f"{slug} [{label}] PLAY starts the game", state in ("playing", "play", 1, True) or str(state) == "playing", state)
                pg.screenshot(path=os.path.join(SHOTS, f"{slug}-{label}.png"))
                real_err = [e for e in errs if "adsbygoogle" not in e.lower() and "pagead2" not in e.lower() and "favicon" not in e.lower()]
                check(f"{slug} [{label}] no console errors", not real_err, real_err[:2])
                c.close()

        # ---------- 4. ads.txt ----------
        resp = page.request.get(url + "/ads.txt")
        txt = resp.text()
        check("ads.txt 200 + publisher line", resp.status == 200 and "google.com, pub-4272237842586103, DIRECT, f08c47fec0942fa0" in txt, txt.strip().splitlines()[-1])
        resp = page.request.get(url + "/robots.txt")
        check("robots.txt 200 + sitemap", resp.status == 200 and "https://playjoydrop.netlify.app/sitemap.xml" in resp.text())
        resp = page.request.get(url + "/badge-guard.js")
        check("badge-guard.js 200", resp.status == 200 and "nl-badge-frame" in resp.text())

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
