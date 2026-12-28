# JoyDrop — 1분 킬링타임 무료 미니게임 아케이드

모아툴(`phj1212ky.github.io`)과 완전히 분리된 **게임 전용 독립 아케이드 사이트**입니다.
게임 목록·플레이에만 집중한 미니게임 허브이며, 2026-12-28 기준 **17종**이 라이브입니다.

- **라이브 주소**: https://playjoydrop.netlify.app/ (Netlify 사이트 `playjoydrop`)
- **저장소**: `phj1212ky/arcade-games` (public) → Netlify GitHub 연동 (main 푸시 시 자동 배포)
- **게임 17종**
  - 🧩 **NEON MERGE** (퍼즐) — `/games/neon-merge/`
  - 🐟 **호호 붕어빵** (타이쿤) — `/games/hoho-bungeoppang/`
  - 🔫 **GATE RUSH: Squad Shooter** (슈팅) — `/games/gate-rush/`
  - 🏃 **NEON ROOFTOP RUN** (러너, 16:9) — `/games/neon-rooftop-run/`
  - 💥 **NEON SURVIVOR** (서바이벌) — `/games/neon-survivor/`
  - 🧱 **NEON BREAKER** (퍼즐 · 벽돌깨기) — `/games/neon-breaker/`
  - 🗼 **NEON TOWER STACK** (퍼즐 · 스택) — `/games/neon-stack/`
  - 🔢 **NEON BLOCK 2048** (퍼즐 · 2048) — `/games/neon-2048/`
  - 🌀 **NEON DODGE** (서바이벌 · 회피) — `/games/neon-dodge/`
  - 🐍 **NEON SNAKE DX** (서바이벌 · 배틀 로얄) — `/games/neon-snake/`
  - ✈️ **NEON STRIKER 1999** (슈팅 · 탄막 슈팅) — `/games/neon-striker/`
  - 🔫 **NEON SLUG** (슈팅 · 사이버 런앤건, 16:9) — `/games/neon-slug/`
  - ⚡ **NEON SMASH** (액션 · 하이퍼 네온 에어하키) — `/games/neon-smash/`
  - 🫧 **NEON POP** (퍼즐 · 동글 버블 아케이드) — `/games/neon-pop/`
  - 🗺️ **NEON QIX** (액션 · 사이버 영역 쟁탈전) — `/games/neon-qix/`
  - 🪤 **NEON BUBBLE TRAP** (액션 · 사이버 방 클리어, 16:9) — `/games/neon-trap/`
  - 🏎️ **NEON OVERDRIVE** (레이싱 · 하이웨이 터보 레이서, 16:9) — `/games/neon-overdrive/`
- **카테고리 집계**: 전체 17 · 퍼즐 5 · 슈팅 3 · 서바이벌 3 · 타이쿤 1 · 러너 1 · 레이싱 1 · 액션 3
- **광고**: Google AdSense 게시자 `ca-pub-4272237842586103` — 모든 페이지 `<head>` 스니펫 + 루트 `ads.txt`
- **버전**: 2026-12-28 (17종 최종 라인업 — 16호 `NEON BUBBLE TRAP` · 17호 `NEON OVERDRIVE` 편입 · 전 17종 게임 가이드 섹션+정책 푸터 · **KO/EN 글로벌 언어 전환**(허브·`#jd-about`·추천 바·도전장 카드·브라우저 언어 자동 감지 + KO/EN 토글) · 네이버 서치어드바이저 소유확인 메타)
- **이전 버전**: 2026-12-28 (15종 라인업 + 기록 도전장 카드·도전 링크·?target= 친구 기록 배지 / 전역 클릭 인기순 L1 · 게임오버/로비 다음 게임 추천 바 · 하드코어 밸런스 · 디자인 리뉴얼)

---

## 1. 폴더 구조

```
arcade-site/
├─ index.html              랜딩 허브 — 히어로 + 장르 필터(8개) + 게임 카드 17종 + 특징 4종 (기본 정렬 = 인기순)
├─ style.css               허브·소개·약관 공용 스타일 (다크 네온 테마, 반응형)
├─ badge-guard.js          Netlify 무료 플랜의 "Powered by Netlify" HUD 배지 제거 가드
├─ ads.txt · robots.txt · sitemap.xml
├─ about/ privacy/ terms/  소개 · 개인정보처리방침(익명 클릭 집계 고지 포함) · 이용약관
├─ package.json            Netlify Functions 의존성 (`@netlify/blobs` ^7.0.0)
├─ lib/
│   └─ popular-core.mjs    인기순 점수 순수 함수 (7일 반감기 · 14일 구간 · 소스 가중치 · 초기 시드)
├─ netlify/functions/
│   └─ popular.mjs         `/api/popular` (GET 스냅샷 / POST 클릭 집계, Netlify Blobs `joydrop-popular`)
├─ assets/
│   ├─ lang.js             KO/EN 언어 전환 엔진 — `localStorage['joydrop.lang']` 저장 · 브라우저 언어 자동 감지(ko* → KO, 그 외 → EN) · `data-en`/`data-en-html`/`data-en-*` 속성 스왑 · `[data-lang-set]` 토글 버튼 · `window.JoyDropLang` API
│   ├─ hub.js              허브 필터·검색·정렬·개인 최고기록·전역 인기순 로딩 (10분 localStorage 캐시) — KO/EN 문구 전환 포함
│   ├─ popular.json        전역 인기순 정적 폴백 스냅샷 (17종, 0클릭 초기값)
│   ├─ next-game.js        게임 로비/게임오버/클리어 화면의 "다음 도전 추천" 카드 2장 + 추천 클릭 계측 + 도전장 버튼 부착
│   ├─ next-game.css       추천 배너 · 도전장 버튼 · ?target= 배지 스타일 (게임별 CSS와 독립)
│   ├─ score-card.js       JoyScoreCard — 기록 도전장 카드 PNG(1080×1350, 내장 QR) + 도전 링크 복사 + ?target= 배지
│   ├─ count.js            게임 첫 입력 시 직접 플레이 1회 비콘 (세션 중복 방지)
│   ├─ card-*.jpg          게임 카드 썸네일 17종 (800px)
│   ├─ og-joydrop.png      허브 OG 이미지 1200×630 (17종 필)
│   └─ og-*.png            게임별 OG 이미지 1200×630 (17종)
├─ games/
│   ├─ arcade-bar.css      전 게임 공용 상단 JoyDrop 바 + 게임별 #stage 여백(540:840 · 16:9)
│   ├─ neon-merge/         ← work/side-hustle/html5-game/
│   ├─ hoho-bungeoppang/   ← work/side-hustle/html5-korean-classic/
│   ├─ gate-rush/          ← work/side-hustle/html5-shooter/
│   ├─ neon-rooftop-run/   ← work/side-hustle/html5-runner/
│   ├─ neon-survivor/      ← work/side-hustle/html5-survivor/
│   ├─ neon-breaker/       ← work/side-hustle/html5-brick/
│   ├─ neon-stack/         ← work/side-hustle/html5-stack/
│   ├─ neon-2048/          ← work/side-hustle/html5-2048/
│   ├─ neon-dodge/         ← work/side-hustle/html5-dodge/
│   ├─ neon-snake/         ← work/side-hustle/html5-snake/
│   ├─ neon-striker/       ← work/side-hustle/html5-striker/
│   ├─ neon-slug/          ← work/side-hustle/html5-slug/ (12호)
│   ├─ neon-smash/         ← work/side-hustle/html5-pong/ (13호)
│   ├─ neon-pop/           ← work/side-hustle/html5-pop/ (14호)
│   ├─ neon-qix/           ← work/side-hustle/html5-qix/ (15호)
│   ├─ neon-trap/          ← work/side-hustle/html5-trap/ (16호)
│   └─ neon-overdrive/     ← work/side-hustle/html5-racer/ (17호)
├─ scripts/
│   ├─ patch_games.py      게임 index.html 패치(캐노니컬·OG·AdSense·배지가드·상단 바·게임 간 링크)
│   ├─ refresh_bars.py     기존 게임의 상단 칩 17개 + 화면 내 "다른 게임" 링크(4종+홈) 갱신
│   ├─ patch_engagement.py 전 게임에 next-game CSS/JS · count.js · score-card.js 부착 (멱등)
│   ├─ patch_content.py    전 게임 하단에 게임 가이드 섹션(소개·조작법·고득점 팁) + 정책 푸터 주입 (멱등)
│   ├─ patch_i18n.py       허브·17종 게임에 KO/EN 영문 속성(data-en) + `assets/lang.js` + KO/EN 토글 부착 (멱등)
│   ├─ make_assets.py      카드·OG 이미지 재생성 (Pillow, work/side-hustle 원본 사용)
│   ├─ make_popular_json.py 정적 폴백 assets/popular.json 생성
│   └─ verify.py           Playwright 헤드리스 검증 **726/726 체크** (KO 642 + EN/KO 전환 84)
└─ test/
    ├─ report.json         verify.py 결과
    └─ shots/              허브·게임 스크린샷 (데스크톱/모바일)
```

## 2. 허브 UX

- **장르 필터 8개**: `전체 17 · 🧩 퍼즐 5 · 🔫 슈팅 3 · 💥 서바이벌 3 · 🐟 타이쿤 1 · 🏃 러너 1 · 🏎️ 레이싱 1 · ⚡ 액션 3`
  - 데스크톱에서는 한 줄에 모두 표시(좁으면 줄바꿈), 모바일에서는 가로 스와이프.
- **검색 · 정렬**: 게임 이름/장르 실시간 검색 + `인기 / 추천 / 신작` 정렬 (기본 `인기`).
- **개인 최고 기록**: 각 게임 `localStorage` 키를 읽어 카드에 `내 최고 기록` 배지 표시 (17종 전부).
- **카드 클릭 카운터**: 카드의 `🔥 N`은 이 브라우저에서의 클릭 수. 툴팁에는 이번 주 전체 클릭 수도 함께 표시.

## 3. 전역 클릭 인기순 (L1)

사용자 지시 “많이 클릭하는 순으로 상위 노출”을 브라우저별 `localStorage`를 넘어 **전 방문자 집계**로 구현했습니다.

### 점수식 (`lib/popular-core.mjs`)

```
score(slug) = Σ(d=0..13) weightedClicks(slug, d) × 0.5^(d / 7) + seed(slug)
seed(slug)  = data-base / 20
가중치       = hub 1.0 · play 1.15 · recommend 1.25
```

- 최근 14일 구간, 7일 반감기 → “요즘 인기”를 반영합니다.
- 클릭이 없을 때는 `data-base` 기반 초기 시드 순서(서바이벌 → 러너 → 스네이크 → 머지 …)가 유지됩니다.
- 허브에서는 **전역 점수 + 내 브라우저 클릭 수 × 0.25**로 정렬해, 전역 인기 신호를 우선하면서 개인 취향도 약하게 반영합니다.
- 동점이면 `data-pop` → 원래 순서로 안정 정렬합니다.

### 수집 이벤트

| 이벤트 | 어디서 | `src` | 세션 중복 방지 |
|---|---|---|---|
| 허브 게임 카드 클릭 | `assets/hub.js` (`sendBeacon`) | `hub` | `sessionStorage['jd.cnt.<slug>']='hub'` |
| 게임 직접 유입 후 첫 입력 | `assets/count.js` | `play` | 허브/추천에서 왔으면 기존 키가 있어 스킵 |
| 게임오버/로비 추천 카드 클릭 | `assets/next-game.js` | `recommend` | `sessionStorage['jd.cnt.rec.<slug>']` |

### 서버 (`netlify/functions/popular.mjs`)

- `POST /api/popular` — `{slug, src}` JSON. 화이트리스트 17종 외 400, 본문 4KB 초과 413, 봇 UA는 204로 무시.
  - IP는 원본 저장하지 않고 **UTC 날짜 소금(`joydrop`) SHA-256 앞 12바이트**로 해시해 `seen/<날짜>/<해시>/<slug>`에 하루 1회 중복만 차단합니다.
  - `d/<날짜>/<slug>`에 `{n, w}` JSON으로 일별 클릭 수·가중치 합계를 저장합니다 (`joydrop-popular` store, strong consistency).
- `GET /api/popular` — 60초 캐시(`Cache-Control: public, max-age=60, stale-while-revalidate=300`). Blobs `snapshot` 키가 55초 이내면 그대로 반환하고, 아니면 최근 14일 `d/` 키를 읽어 점수를 다시 계산·저장합니다.
- Blobs 장애 시 503 → 프런트는 아래 순서로 자동 폴백합니다.

### 프런트 로딩 · 폴백 (`assets/hub.js`)

1. `localStorage['joydrop.popular.v1']`의 10분 이내 캐시를 즉시 적용 (마지막으로 본 스냅샷)
2. `assets/popular.json` 정적 스냅샷 적용 (CDN, 함수 없이도 동작)
3. `/api/popular` 라이브 GET이 성공하면 최신 전역 점수로 교체 (같은 날짜·같은 IP는 1회만 집계)

함수·정적 JSON이 모두 실패해도 `data-base` + 로컬 클릭으로 인기순이 계속 동작합니다.

## 4. 게임오버/로비 다음 게임 추천 바

- 모든 게임의 **시작(로비) · 게임오버 · 스테이지 클리어** 화면 하단에 `이 게임이 재밌었다면? 다음 도전 추천!` 카드 2장을 자동 주입합니다 (`assets/next-game.js`, `defer`).
- 매핑 규칙: **1순위 = 기분 전환(다른 장르)**, **2순위 = 같은 장르 한 판 더** (자기 자신 제외). 17종 매핑:
  - 머지 → 타워 스택 / 2048 · 호호 → 닷지 / 머지 · 게이트 → 서바이버 / 스트라이커
  - 러너 → 닷지 / 스네이크 · 서바이버 → 브레이커 / 닷지 · 브레이커 → 게이트 / 2048
  - 스택 → 머지 / 2048 · 2048 → 머지 / 스택 · 닷지 → 러너 / 서바이버 · 스네이크 → 서바이버 / 닷지
  - 스트라이커 → 게이트 / 슬러그 · 슬러그 → 스매시 / 스트라이커 · 스매시 → QIX / 슬러그
  - 팝 → 닷지 / 머지 · QIX → 슬러그 / 스매시 · 트랩 → 닷지 / 스매시 · 오버드라이브 → 닷지 / 루프탑 런
- 결과별 헤드라인: 신기록이면 `🏆 신기록! 이 기세로 다음 게임 도전 →`, 일반 게임오버는 `⚡ 방금 졌다면, 이 게임 도전!`, 로비는 `⚡ 이 게임이 재밌었다면? 다음 도전 추천!`.
- 카드에는 아이콘·게임명·장르·난이도·`⏱ 약 1분`·추천 훅이 들어가고, 링크는 `../<slug>/?from=<현재>&pos=<start|over|clear>`로 내부 이동합니다.
- 추천 클릭은 `recommend` 비콘으로 집계되며, 대상 게임의 첫 입력(`count.js`)과 이중 집계되지 않습니다.
- 일시정지 화면에는 배너를 넣지 않습니다.

### 기록 도전장 카드 · 도전 링크 (`assets/score-card.js` + `next-game.js`)

- 모든 게임의 **게임오버 화면**(17종)과 **스테이지 클리어 화면**(gate-rush · neon-breaker · neon-slug · neon-qix · neon-trap · neon-overdrive)에 `🏆 기록 도전장 카드` / `🔗 도전 링크 복사` 버튼 2개가 자동으로 붙습니다 (`[data-score-card]`).
- **도전장 카드 PNG**: 1080×1350(옵션 `layout:'square'` → 1080×1080) JoyDrop 네온 다크 테마 — 게임 아이콘·이름·장르·난이도, 내 기록(또는 `🏆 NEW RECORD!` 배지), "이 점수 깰 수 있어?", 내장 QR(ECC M, 버전 1~10) + `playjoydrop.netlify.app` URL/도전 경로 워터마크. 파일명 `joydrop-challenge-<slug>-<점수>.png`.
- **도전 링크**: `https://playjoydrop.netlify.app/games/<slug>/?target=<점수>` — 친구가 이 링크로 들어오면 상단에 `🔥 친구 기록 N점 도전 중!` 배지(`#jd-target-badge`, 12초 뒤 자동 사라짐·×로 닫기)가 뜹니다.
- **게임별 기록 단위**: 기본 `점` · 호호 붕어빵 `원` · GATE RUSH `스테이지`(도달 스테이지) · NEON SURVIVOR `mm:ss`(생존 시간, 링크 `target`은 초).
- 신기록 배지는 `#new-best`(또는 GATE RUSH `#over-badge`)가 보일 때 카드에 자동 반영됩니다.
- 검증: 17종 카드 PNG 생성 + QR 디코드가 도전 링크와 일치 · 다운로드 파일명/크기 · 클립보드 복사 · `?target=` 배지 6종(점/시간/스테이지/원/트랩/오버드라이브) · 모바일 390px 배지 fit · 무효 target 무시.

### 게임 가이드 섹션 · 정책 푸터 (Thin Content 방어)

- 모든 17종 게임 페이지의 **캔버스(#stage) 아래 문서 흐름**에 `#jd-about` 가이드 섹션을 주입합니다 (`scripts/patch_content.py`).
  - `<h1>` 게임 제목 + 한 줄 리드 + `<h2>` 3개: **게임 소개**(게임별 350~500자 한국어 설명) · **조작법** · **고득점 팁**.
  - 가이드는 첫 화면/플레이 화면을 가리지 않고, 스크롤로 도달합니다(16:9 5종은 풀스크린 메뉴 오버레이를 문서 상단에 고정하고 가이드를 첫 뷰포트 아래로 배치).
- 페이지 최하단 `<footer class="jd-footer">`에 `소개(../../about/)` · `개인정보처리방침(../../privacy/)` · `이용약관(../../terms/)` 링크를 넣습니다.
- 검증: 17종 각각 `#jd-about` 존재 · `<h1>` · `<h2>` 3종 · 소개 글자수 350~500자 · 조작법/팁 목록 · 스테이지 아래 배치 · 푸터 정책 링크 · 모바일 390px에서 스크롤로 도달 가능(오버레이에 가려지지 않음).

### KO/EN 글로벌 언어 전환 (`assets/lang.js` + `scripts/patch_i18n.py`)

- **자동 감지**: `localStorage['joydrop.lang']`에 저장된 수동 선택(`ko`/`en`)이 없으면 `navigator.languages[0]`이 `ko`로 시작할 때만 한국어, 그 외(영어·일본어 등)는 자동으로 **EN**.
- **수동 토글**: 허브 상단 헤더의 `KO / EN`, 17종 게임 상단 바 오른쪽의 `KO / EN` 버튼(`[data-lang-set]`). 선택은 `localStorage['joydrop.lang']`에 저장되어 허브↔게임 페이지를 오가도 유지됩니다.
- **전환 범위**: 허브(타이틀·메타 description·히어로·특징 칩·카테고리 8탭·검색 placeholder·정렬·17종 카드의 부제/설명/조작·난이도·`바로 플레이`·최고기록 배지·Coming soon·이용 안내 4종·정책 푸터), 게임 페이지 `#jd-about`(h1·리드·게임 소개·조작법·고득점 팁·더 보기 링크)와 정책 푸터·상단 바 칩(`HOHO BUNGEOBBANG`), `assets/next-game.js` 추천 바, `assets/score-card.js` 도전장 카드 PNG 문구·버튼·`?target=` 배지·공유 문구(EN: `pts` / `₩` / `Stage` / `Survival time`).
- **기본 마크업은 한국어**이고 영문은 `data-en` / `data-en-html` / `data-en-aria-label`·`title`·`placeholder`·`alt`·`content` 속성에 둡니다. `scripts/patch_i18n.py`는 멱등(이미 `assets/lang.js`가 있으면 건너뜀).
- **게임 화면 내부 UI**는 각 게임의 기존 한국어/영어 토글(`#btn-lang`)과 저장 키를 그대로 쓰며, 이 작업에서는 건드리지 않았습니다.
- 검증: EN 자동 감지(en-US·ja-JP) · KO 자동 감지(ko-KR) · 토글 + 새로고침 유지 · 허브 17종 카드 영문 · EN 개인 최고기록 · EN 검색/필터/정렬 · 17종 게임 `#jd-about`·상단 바·푸터·추천 바 영문 · EN 도전장 PNG+QR·`?target=` 배지·버튼 문구 · EN에서 PLAY 시작·콘솔 에러 0 · 모바일 390px 가로 넘침 0.

## 5. 게임 추가하는 법 (다음 게임)

1. 새 게임 폴더를 `work/side-hustle/<새-게임>/`에서 `arcade-site/games/<slug>/`로 복사 (`index.html`, `style.css`, `js/`, `CREDITS.txt`).
2. `scripts/patch_games.py`의 `GAME_META` / `ORDER` / head 분기에 추가 → `python3 scripts/patch_games.py <slug>`.
3. `games/arcade-bar.css`에 `#stage` 크기 규칙 추가, `scripts/refresh_bars.py` 실행(17종 상단 칩).
4. `python3 scripts/patch_engagement.py` · `python3 scripts/patch_content.py` 실행(추천 배너·플레이 비콘 부착, 가이드 섹션+정책 푸터 주입).
5. `index.html` 카드·필터·JSON-LD, `style.css` 색상, `assets/` 이미지(`make_assets.py`), `sitemap.xml`, `about/`, `privacy/` 갱신.
6. `lib/popular-core.mjs` · `scripts/make_popular_json.py`의 `SLUGS`/`BASE`와 `assets/next-game.js`의 `GAME`·`NEXT` 매핑, `assets/score-card.js`의 카드 문구(17 GAMES), `scripts/patch_content.py`의 가이드 글에 새 슬러그 추가.
7. `python3 scripts/verify.py` 통과 후 커밋·푸시.

## 6. 검증 · 재빌드

```bash
cd work/side-hustle/arcade-site

# 이미지 재생성 (work/side-hustle 원본 필요)
python3 scripts/make_assets.py
python3 scripts/make_popular_json.py

# 게임 페이지 패치 (멱등)
python3 scripts/patch_games.py
python3 scripts/refresh_bars.py
python3 scripts/patch_engagement.py
python3 scripts/patch_content.py

# Playwright 검증 (726/726 체크 → test/report.json, test/shots/*.png)
LD_LIBRARY_PATH=/workspace/tmp/aptx/root/usr/lib/x86_64-linux-gnu python3 scripts/verify.py
```

검증 항목 요약: 전 페이지 200 · AdSense · `phj1212ky`/`모아툴` 잔존 0 · 허브 17종·필터 8개(17/5/3/3/1/1/1/3)·개인 최고기록 17종 · 정적 `popular.json` 폴백 순서 · 라이브 `/api/popular` 모의 응답 재정렬 · localStorage 10분 캐시 폴백 · 허브 클릭 `sendBeacon`(hub) · 직접 플레이 비콘(play) · 추천 클릭(recommend) 및 이중 집계 방지 · 17게임 × 데스크톱/모바일 상단 바·스테이지 배치·추천 카드 2장·PLAY 시작·콘솔 에러 0 · **도전장 버튼(over/clear) · 17종 카드 PNG+내장 QR 디코드 · 다운로드/클립보드 · `?target=` 배지** · **17종 게임 가이드 섹션(350~500자·h1·h2 3종·스테이지 아래)·정책 푸터 링크·모바일 스크롤 도달** · `popular-core.mjs` 7일 반감기 계산 · Netlify Function/package/정적 파일 · privacy 고지.

## 7. 배포

- GitHub `phj1212ky/arcade-games` (public) → Netlify 프로젝트 **`playjoydrop`** → https://playjoydrop.netlify.app
  - Netlify 사이트 설정: **Build command 없음, Publish directory `.`**, Functions directory `netlify/functions`(기본 자동 감지), `package.json`으로 `@netlify/blobs` 자동 설치.
  - main 푸시 시 자동 배포. 배포 후 `/`, `/games/neon-trap/`, `/games/neon-overdrive/`, `/api/popular`, `/assets/popular.json`, `/assets/next-game.js`, `/assets/score-card.js`, `/assets/count.js` HTTP 200 확인.
- AdSense: 게시자 계정에서 `playjoydrop.netlify.app` 사이트 검토 요청 상태(2026-12-28 기준 “준비 중”).
- 네이버 서치어드바이저 소유확인: 루트 `index.html` `<head>`에 `<meta name="naver-site-verification" content="22638c3c2f3822eefd97bb551364bdcc16a71732" />` 포함.
- Blobs store `joydrop-popular`는 첫 POST/GET 시 Functions 런타임이 자동 생성합니다. 별도 키·계정은 필요 없습니다.
