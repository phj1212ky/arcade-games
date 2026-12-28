# JoyDrop — 1분 킬링타임 무료 미니게임 아케이드

모아툴(`phj1212ky.github.io`)과 완전히 분리된 **게임 전용 독립 아케이드 사이트**입니다.
게임 목록·게임 플레이에만 집중한 순수 미니게임 허브로, 모아툴 링크나 계산기 홍보는 일절 넣지 않았습니다.

- **라이브 주소**: https://playjoydrop.netlify.app/ (Netlify 사이트 `playjoydrop`)
- **저장소**: `phj1212ky/arcade-games` (public) → Netlify GitHub 연동 (main 푸시 시 자동 배포)
- **게임 5종**
  - 🧩 **NEON MERGE** (퍼즐) — `/games/neon-merge/`
  - 🐟 **호호 붕어빵** (타이쿤) — `/games/hoho-bungeoppang/`
  - 🔫 **GATE RUSH: Squad Shooter** (슈팅) — `/games/gate-rush/`
  - 🏃 **NEON ROOFTOP RUN** (러너) — `/games/neon-rooftop-run/`
  - 💥 **NEON SURVIVOR** (서바이벌 · 무한 탄막 서바이벌) — `/games/neon-survivor/`
- **광고**: Google AdSense 게시자 `ca-pub-4272237842586103` — 모든 페이지 `<head>` 스니펫 + 루트 `ads.txt` 포함
- **버전**: 2026-12-28

---

## 1. 폴더 구조

```
arcade-site/
├─ index.html              랜딩 허브 — 히어로 + 장르 필터 + 게임 카드 5종 + "다음 게임 준비 중" + 특징 4종
├─ style.css               허브·소개·약관 공용 스타일 (다크 네온 테마, 반응형)
├─ 404.html                커스텀 404 (게임 목록으로 유도)
├─ favicon.svg             JoyDrop 로고(게임패드)
├─ ads.txt                 google.com, pub-4272237842586103, DIRECT, f08c47fec0942fa0
├─ robots.txt / sitemap.xml
├─ about/ privacy/ terms/  소개 · 개인정보처리방침 · 이용약관 (모두 AdSense 스니펫 포함)
├─ assets/
│   ├─ card-*.jpg          게임 카드 썸네일 5종 (800px)
│   ├─ og-joydrop.png      허브 OG 이미지 1200×630
│   └─ og-*.png            게임별 OG 이미지 1200×630
├─ games/
│   ├─ arcade-bar.css      ★ 전 게임 공용 — 상단 JoyDrop 바 + "다른 게임 바로 해보기" 링크 스타일,
│   │                        게임별 #stage 여백 계산 (body.game-neon / .game-hoho / .game-gate / .game-runner / .game-survivor)
│   ├─ neon-merge/         ← work/side-hustle/html5-game/ 복사 + 아케이드 패치
│   ├─ hoho-bungeoppang/   ← work/side-hustle/html5-korean-classic/ 복사 + 아케이드 패치
│   ├─ gate-rush/          ← work/side-hustle/html5-shooter/ 복사 + 아케이드 패치
│   ├─ neon-rooftop-run/   ← work/side-hustle/html5-runner/ 복사 + 아케이드 패치
│   └─ neon-survivor/      ← work/side-hustle/html5-survivor/ 복사 + 아케이드 패치
├─ scripts/
│   ├─ patch_games.py      게임 index.html 패치(캐노니컬·OG·AdSense·상단 바·게임 간 링크·모아툴 제거)
│   ├─ refresh_bars.py     기존 게임들의 상단 바·화면 내 "다른 게임" 링크를 현재 ORDER 기준으로 다시 채움
│   ├─ make_assets.py      카드·OG 이미지 재생성 (Pillow)
│   └─ verify.py           Playwright 헤드리스 검증 107체크 (허브·필터·기록·5게임·모바일·ads.txt)
└─ test/
    ├─ report.json         verify.py 결과
    └─ shots/              허브·게임 스크린샷 (데스크톱/모바일)
```

## 2. 사용자 경험 — "시간 때우기" 순환 구조

- **허브**: 게임마다 장르 태그(🧩 퍼즐 · 🐟 타이쿤 · 🔫 슈팅 · 🏃 러너 · 💥 서바이벌) + `⏱ 약 1분` 배지가 붙은 직관적인 카드.
  장르 필터(전체/퍼즐/타이쿤/슈팅/러너/서바이벌)로 골라 바로 플레이.
  각 카드에는 `localStorage`에서 읽어 온 **내 최고 기록**(최고 점수 / 최고 판매액 / 최고 스테이지 / 최고 점수 / 최고 생존 시간)이 표시됩니다.
- **게임 페이지 상단 바**: 모든 게임 위에 고정된 **JoyDrop 바** — `JoyDrop` 로고(허브로 이동) + **다른 게임 바로 해보기 칩 4개**(현재 게임은 강조 표시, 좁은 폰에서는 현재 칩만 숨기고 나머지는 가로 스크롤).
- **게임 안 순환 링크**: 각 게임의 시작 / 게임오버(·클리어) 화면 하단에 **다른 게임 + JoyDrop 홈** 링크.
  (기존 "모아툴 홈" 링크는 전부 제거됨)

## 3. 게임 추가하는 법 (다음 게임)

1. 새 게임 폴더를 `work/side-hustle/<새-게임>/`에서 `arcade-site/games/<slug>/`로 복사
   (`index.html`, `style.css`, `js/`, `CREDITS.txt`).
2. `scripts/patch_games.py`의 `GAME_META` / `ORDER`에 항목 추가 후 실행:
   ```bash
   python3 scripts/patch_games.py <slug>
   ```
   → 캐논니컬·OG·AdSense·상단 바·body 클래스(`game-<slug>`)·게임 간 링크 자동 적용 (`<body>` 형태가 다른 게임은 전용 분기 추가).
   새 게임의 `#stage` 크기 규칙만 `games/arcade-bar.css`에 한 블록 추가하면 됩니다.
   기존 게임들의 상단 바·화면 내 링크에도 새 게임을 넣으려면 `python3 scripts/refresh_bars.py`를 실행하세요.
3. `index.html`의 `.cards`에 카드 1장 추가 + `.filters`에 장르 버튼 추가 + `style.css`에 `.card-<slug>` 색상,
   `assets/`에 카드 썸네일·OG 이미지 추가, `sitemap.xml`·`about/`에 URL 추가.
4. `python3 scripts/verify.py` 통과 후 커밋 → 푸시 (Netlify가 자동 배포).

## 4. 검증 · 재빌드

```bash
cd work/side-hustle/arcade-site

# 이미지 재생성 (선택)
python3 scripts/make_assets.py

# 게임 페이지 패치 (이미 패치된 페이지는 건너뜀)
python3 scripts/patch_games.py

# Playwright 검증 (107 체크 → test/report.json, test/shots/*.png)
LD_LIBRARY_PATH=/workspace/tmp/aptx/root/usr/lib/x86_64-linux-gnu python3 scripts/verify.py
```

검증 항목 요약: 전 페이지 200 · AdSense 스니펫 · `phj1212ky`/`모아툴`/`MoaTool` 잔존 0 · 허브 카드 5종·필터·
localStorage 최고 기록 · 5게임 × 데스크톱/모바일 상단 바·스테이지 배치·가로 넘침 0·PLAY 시작·콘솔 에러 0 ·
게임 간 링크 내부 링크 · `ads.txt`/`robots.txt`.

## 5. 배포

- GitHub `phj1212ky/arcade-games` (public) → Netlify 프로젝트 **`playjoydrop`** → https://playjoydrop.netlify.app
  (Netlify GitHub 연동, main 푸시마다 자동 배포)
- 배포 후 확인: `/` · `/games/neon-merge/` · `/games/hoho-bungeoppang/` · `/games/gate-rush/` · `/games/neon-rooftop-run/` · `/games/neon-survivor/` · `/ads.txt`
- AdSense: 같은 게시자 계정에서 사이트 `playjoydrop.netlify.app` 추가 + 검토 요청 (`ads.txt` 포함 확인)
