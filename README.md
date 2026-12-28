# JoyDrop — 1분 킬링타임 무료 미니게임 아케이드

모아툴(`phj1212ky.github.io`)과 완전히 분리된 **게임 전용 독립 아케이드 사이트**입니다.
게임 목록·게임 플레이에만 집중한 순수 미니게임 허브로, 모아툴 링크나 계산기 홍보는 일절 넣지 않았습니다.

- **라이브 주소**: https://playjoydrop.netlify.app/ (Netlify 사이트 `playjoydrop`)
- **저장소**: `phj1212ky/arcade-games` (public) → Netlify GitHub 연동 (main 푸시 시 자동 배포)
- **게임 11종**
  - 🧩 **NEON MERGE** (퍼즐) — `/games/neon-merge/`
  - 🐟 **호호 붕어빵** (타이쿤) — `/games/hoho-bungeoppang/`
  - 🔫 **GATE RUSH: Squad Shooter** (슈팅) — `/games/gate-rush/`
  - 🏃 **NEON ROOFTOP RUN** (러너) — `/games/neon-rooftop-run/`
  - 💥 **NEON SURVIVOR** (서바이벌 · 무한 탄막 서바이벌) — `/games/neon-survivor/`
  - 🧱 **NEON BREAKER** (퍼즐 · 하이퍼 벽돌깨기, v1.1.0 하드코어) — `/games/neon-breaker/`
  - 🗼 **NEON TOWER STACK** (퍼즐 · 하드코어 네온 타워 쌓기) — `/games/neon-stack/`
  - 🔢 **NEON BLOCK 2048** (퍼즐 · 무한 네온 2048, 75초 타임어택) — `/games/neon-2048/`
  - 🌀 **NEON DODGE** (서바이벌 · 네온 탄막 회피 챌린지) — `/games/neon-dodge/`
  - 🐍 **NEON SNAKE DX** (서바이벌 · 네온 아레나 배틀 로얄 스네이크) — `/games/neon-snake/`
  - ✈️ **NEON STRIKER 1999** (슈팅 · 레트로 전투기 탄막 슈팅) — `/games/neon-striker/`
- **카테고리 집계**: 전체 11 · 퍼즐 4 · 슈팅 2 · 서바이벌 3 · 타이쿤 1 · 러너 1
- **광고**: Google AdSense 게시자 `ca-pub-4272237842586103` — 모든 페이지 `<head>` 스니펫 + 루트 `ads.txt` 포함
- **버전**: 2026-12-28 (10·11호 NEON SNAKE DX · NEON STRIKER 1999 편입 — 11종 라인업 · 클릭 기반 인기순 기본 정렬)
- **이전 버전**: 2026-12-28 (7·8·9호 NEON TOWER STACK · NEON BLOCK 2048 · NEON DODGE 일괄 편입 — 9종 라인업 / 디자인 리뉴얼 · 카테고리 필터/검색/정렬 · 5종 난이도·퀄리티 업그레이드 · 6호 NEON BREAKER 편입 · 하드코어 2차 밸런스 · Netlify 배지 가드)

---

## 1. 폴더 구조

```
arcade-site/
├─ index.html              랜딩 허브 — 히어로 + 장르 필터 + 게임 카드 11종 + "다음 게임 준비 중" + 특징 4종 (기본 정렬 = 인기순)
├─ badge-guard.js          ★ Netlify 무료 플랜이 자동 주입하는 "Powered by Netlify" HUD 배지 제거 가드 (전 페이지 <head> 로드)
├─ style.css               허브·소개·약관 공용 스타일 (다크 네온 테마, 반응형)
├─ 404.html                커스텀 404 (게임 목록으로 유도)
├─ favicon.svg             JoyDrop 로고(게임패드)
├─ ads.txt                 google.com, pub-4272237842586103, DIRECT, f08c47fec0942fa0
├─ robots.txt / sitemap.xml
├─ about/ privacy/ terms/  소개 · 개인정보처리방침 · 이용약관 (모두 AdSense 스니펫 포함)
├─ assets/
│   ├─ card-*.jpg          게임 카드 썸네일 11종 (800px)
│   ├─ og-joydrop.png      허브 OG 이미지 1200×630
│   └─ og-*.png            게임별 OG 이미지 1200×630 (og-neon-stack / og-neon-2048 / og-neon-dodge 포함)
├─ games/
│   ├─ arcade-bar.css      ★ 전 게임 공용 — 상단 JoyDrop 바 + "다른 게임 바로 해보기" 링크 스타일,
│   │                        게임별 #stage 여백 계산 (body.game-neon / .game-hoho / .game-gate / .game-runner / .game-survivor)
│   ├─ neon-merge/         ← work/side-hustle/html5-game/ 복사 + 아케이드 패치
│   ├─ hoho-bungeoppang/   ← work/side-hustle/html5-korean-classic/ 복사 + 아케이드 패치
│   ├─ gate-rush/          ← work/side-hustle/html5-shooter/ 복사 + 아케이드 패치
│   ├─ neon-rooftop-run/   ← work/side-hustle/html5-runner/ 복사 + 아케이드 패치
│   ├─ neon-survivor/      ← work/side-hustle/html5-survivor/ 복사 + 아케이드 패치
│   └─ neon-breaker/       ← work/side-hustle/html5-brick/ 복사 + 아케이드 패치 (v1.1.0 하드코어)
│   ├─ neon-stack/         ← work/side-hustle/html5-stack/ 복사 + 아케이드 패치 (7호)
│   ├─ neon-2048/          ← work/side-hustle/html5-2048/ 복사 + 아케이드 패치 (8호)
│   ├─ neon-dodge/         ← work/side-hustle/html5-dodge/ 복사 + 아케이드 패치 (9호)
│   ├─ neon-snake/         ← work/side-hustle/html5-snake/ 복사 + 아케이드 패치 (11호)
│   └─ neon-striker/       ← work/side-hustle/html5-striker/ 복사 + 아케이드 패치 (12호)
├─ scripts/
│   ├─ patch_games.py      게임 index.html 패치(캐노니컬·OG·AdSense·상단 바·게임 간 링크·모아툴 제거)
│   ├─ refresh_bars.py     기존 게임들의 상단 바·화면 내 "다른 게임" 링크를 현재 ORDER 기준으로 다시 채움
│   ├─ make_assets.py      카드·OG 이미지 재생성 (Pillow)
│   └─ verify.py           Playwright 헤드리스 검증 225체크 (허브·필터·기록·11게임·인기순 정렬·모바일·ads.txt·배지 가드)
└─ test/
    ├─ report.json         verify.py 결과
    └─ shots/              허브·게임 스크린샷 (데스크톱/모바일)
```

## 2. 사용자 경험 — "시간 때우기" 순환 구조

- **허브 (2026-12-28 리뉴얼)**: 글래스모피즘·오로라 글로우 히어로, 실제 플레이 스크린샷 카드(3열 그리드), 호버 리프트·네온 그라데이션 보더,
  장르 태그 + `⏱ 약 1분` + 난이도 별점 배지(★★★☆☆ ~ ★★★★★), `내 최고 기록` 골드 배지(기록이 있으면 자동 강조).
  - **카테고리 필터 바(히어로 바로 아래, 스크롤 시 상단 고정)**: `전체 · 🧩 퍼즐 · 🔫 슈팅 · 💥 서바이벌 · 🐟 타이쿤 · 🏃 러너` — 각 카테고리별 게임 수 배지 + 네온 액티브 상태.
  - **검색 · 정렬**: 게임 이름/장르 실시간 검색, **`인기 / 추천 / 신작` 정렬 — 기본은 `인기순`**, 결과 수 표시, 결과 없음 빈 상태.
  - **클릭 기반 인기순 상위 노출(기본)**: 게임 카드(썸네일·제목·바로 플레이 버튼 중 아무 곳)를 클릭해 플레이할 때마다 `localStorage['joydrop.clicks.v1']`의 게임별 클릭 수가 +1 누적됩니다. 각 카드의 `data-base`(기본 인기 점수) + `data-weight`(클릭 가중치 10) × 클릭 수 = 인기 점수로 줄을 세워, 클릭이 많이 쌓인 게임일수록 자동으로 상단으로 올라옵니다. 카드마다 `🔥 N` 클릭 카운터가 표시되며, 뒤로 가기(`pageshow`)·다른 탭(`storage`)·탭 복귀(`visibilitychange`) 때도 최신 클릭 수로 다시 정렬됩니다. 정적 사이트라 클릭 수는 방문자 브라우저별로 저장됩니다.
  - 모바일에서는 카테고리 탭이 가로 스와이프(스냅)로 정렬되고, 검색·정렬은 아래 줄에 깔끔하게 배치.
  - 각 카드에는 `localStorage`에서 읽어 온 **내 최고 기록**(최고 점수 / 최고 판매액 / 최고 스테이지 / 최고 점수 / 최고 생존 시간)이 표시됩니다.
- **게임 페이지 상단 바**: 모든 게임 위에 고정된 슬림 글래스 **JoyDrop 바** — `JoyDrop` 로고(허브로 이동) + **다른 게임 바로 해보기 칩 4개**(현재 게임은 네온 그라데이션 강조, 좁은 폰에서는 현재 칩만 숨기고 나머지는 가로 스크롤).
- **게임 안 순환 링크**: 각 게임의 시작 / 게임오버(·클리어) 화면 하단에 **다른 게임 + JoyDrop 홈** 링크.
  (기존 "모아툴 홈" 링크는 전부 제거됨)

## 2-1. 5종 난이도 · 퀄리티 업그레이드 (2026-12-28)

공통 원칙: 초반 10~15초는 누구나 적응하되, 그 이후 난이도 곡선을 가파르게 올리고 타격 이펙트(충격파 링·파티클·화면 쉐이크·콤보 텍스트)를 강화.

| 게임 | 난이도 변경 | 퀄리티/이펙트 |
|---|---|---|
| NEON MERGE | 12초 이후 램프: 큰 오브(3~4티어) 비중 15%→34%, 드롭 쿨다운 0.42→0.31초, 위험선 240→212px 하강, 위험 유예 2.0→1.3초, 반발력 소폭 감소 | 머지 시 이중 네온 충격파 링, 콤보 골든 링·`CHAIN ×N` 텍스트, 파티클 증가, 7티어 이상 플래시 |
| 호호 붕어빵 | DAY 2부터 굽기 시간 3.45→1.22초, 황금 구간 0.30→0.10, 인내심 감소율 +9%/일, 동시 손님 2→3(DAY 2)→4(DAY 5), 주문 수 상향 | 뒤집기 성공 시 바삭 스파크·연기·이중 링·콤보 텍스트, 화면 쉐이크 |
| GATE RUSH | 스테이지 2부터 적 체력(×1.78/스테이지)·이동속도(+7%/스테이지)·러너 비중·스폰 밀도 상향, 보스 HP/속도/연사 강화, 3방향(기본)→5방향(3스테이지)→7방향(5스테이지) 부채꼴 탄막 + 미니언(2스테이지~, 3스테이지~ 4기) | 게이트 뒤집기 폭발 링·버스트, 드럼통 폭발 강화(반경·쉐이크·플래시·히트스톱), 킬 체인 텍스트, 적중 스파크/사망 링 |
| NEON ROOFTOP RUN | 220m 이후 가속(최고 684px/s)·난이도 램프, 지붕 간격 변화폭 확대(최대 292px), 레이저·승강기 빈도 증가, 장애물 간격 축소, 후반 이중 장애물 | 네온 글로우 잔상 트레일(20프레임), 점프·2단 점프 링/스파크, 피버 44파티클+이중 링+플래시, 착지·스매시 강화 |
| NEON SURVIVOR | 15초 이후 스폰 간격 0.82→0.11초·배치 1→9, 적 체력 곡선 거듭제곱(1.18), 이동속도·데미지 상향, 45초 이후 엘리트 적(HP×2.6), 보스 HP/속도/데미지 상향 | 레벨업 플래시+충격파, 데미지 숫자 외곽선·팝 스케일, 엘리트 골드 링·HP바, 처치 링·파티클·보스 폭발 강화 |


## 2-2. 하드코어 2차 밸런스 + Netlify 배지 가드 (2026-12-28)

사용자 피드백 "게임 어렵게 만들어. 지금 것들은 너무 쉬워." + "우측 하단 Powered by Netlify 배지가 방해된다"에 따른 패치.

- **6호 NEON BREAKER v1.1.0**: 공 기본 속도 318→**398 px/s (+25%)**(단계 +48, 상한 640), 패들 98→**74 px**, 목숨 3→**2**, 스테이지 1부터 hp2~3 블록 38개·TNT 2·이동 장애물 행(총 HP 52→**93**), 2부터 hp4, 3부터 코어(147 HP), 4~12는 총 HP 200→320(단계당 +15, 단조 증가).
- **기존 5종 2차 상향(초반 유예 제거, 시작 직후부터 빠르고 어렵게)**
  - NEON MERGE: `RAMP_DELAY` 12→**0**초, `RAMP_SPAN` 62→34, 낙하 쿨다운 0.42→**0.34**초(램프 0.27), 위험선 240→**224**px, 위험 유예 2.0→**1.5**초, 시작 오브 가중치 [22,28,24,17,9](큰 오브 26%→램프 44%).
  - 호호 붕어빵: DAY 1부터 굽기 2.55→0.95초, 황금 구간 0.21→0.09, 손님 인내심 15.5→3.6초·감소 1.08배부터, 손님 3슬롯(DAY 4부터 4), 등장 간격 3.7→0.85초, 주문 1~3개부터.
  - GATE RUSH: 스테이지 1부터 체력 ×1.45(이후 ×1.62/단계)·이동 ×1.08(+7%/단계), 시작 게이트 3쌍→2쌍·첫 적 웨이브 1000→800, 페이스 0.88부터, 러너 비중 0.54부터, 브루트 호위 2기 상시, 보스 HP 950부터·첫 보스 2350·연사 0.95초·소환 3.6초.
  - NEON ROOFTOP RUN: 220m 유예 삭제 → 0m부터 램프(1500m), 기본 속도 340→**420 px/s**(최고 840), 첫 지붕 1400→950, 구덩이 140~260px, 장애물 간격 ×0.86, 이중 장애물 시작부터.
  - NEON SURVIVOR: 15초 유예 삭제 → 스폰 간격 0.58→0.09초, 배치 2기부터(최대 11), 적 체력 1.35+곡선(now/34)^1.2, 엘리트 25초부터, 첫 보스 90→**60초**·이후 60초마다, 보스 HP 340부터.
- **Netlify "Powered by Netlify" 배지 제거**: Netlify 무료 플랜이 발행 HTML에 `/.netlify/scripts/hud?variant=public` 스크립트를 서버 측에서 덧붙이고, 그 스크립트가 `iframe#nl-badge-frame`(고정, 우하단, z-index 2147483645)을 주입합니다(무료 플랜은 닫기 불가). `badge-guard.js`가 주입 스크립트 태그와 배지 iframe을 나타나는 즉시 제거하고, `style.css`·`games/arcade-bar.css`의 CSS(`#nl-badge-frame { display:none !important }`)가 2차 안전망으로 숨깁니다. 전 페이지 `<head>`에 `<script src=".../badge-guard.js"></script>` 포함.

## 2-3. 7·8·9호 일괄 편입 (2026-12-28)

| 슬러그 | 게임 | 장르 | 원본 | 최고 기록 키 · 허브 표시 |
|---|---|---|---|---|
| `neon-stack` | 🗼 **NEON TOWER STACK** (네온 타워 쌓기) | 퍼즐 | `work/side-hustle/html5-stack/` | `neonstack.save.v1` → `bestScore` → `최고 N점` |
| `neon-2048` | 🔢 **NEON BLOCK 2048** (무한 네온 2048 · 75초 타임어택) | 퍼즐 | `work/side-hustle/html5-2048/` | `neonblock2048.save.v1` → `bestTime` → `최고 N점` |
| `neon-dodge` | 🌀 **NEON DODGE** (네온 탄막 회피 챌린지) | 서바이벌 | `work/side-hustle/html5-dodge/` | `neondodge.save.v1` → `bestTime` → `최고 생존 N.N초` |

- 전 게임 `badge-guard.js`·`arcade-bar.css`(540:840 `#stage` 규칙 공유)`·refresh_bars.py`로 9종 상단 바·게임 간 링크 반영(카테고리 자동 집계: 전체 9 · 퍼즐 4 · 슈팅 1 · 서바이벌 2 · 타이쿤 1 · 러너 1).
- `sitemap.xml` · `assets/card-*.jpg` · `assets/og-*.png` · 허브 카드 3장(07·08·09) · `about/` 목록 · `og-joydrop.png`(9종 필) 갱신.
- 검증 API: `__NEONSTACK__.getState()`(NEON TOWER STACK), `__BLOCK2048__.state`(NEON BLOCK 2048), `__DODGE__.state`(NEON DODGE).

## 2-4. 10·11호 일괄 편입 + 클릭 기반 인기순 (2026-12-28)

| 슬러그 | 게임 | 장르 | 원본 | 최고 기록 키 · 허브 표시 |
|---|---|---|---|---|
| `neon-snake` | 🐍 **NEON SNAKE DX** (네온 아레나 스네이크 · 배틀 로얄) | 서바이벌 | `work/side-hustle/html5-snake/` | `neonsnake.save.v1` → `bestScore` → `최고 N점` |
| `neon-striker` | ✈️ **NEON STRIKER 1999** (레트로 전투기 탄막 슈팅) | 슈팅 | `work/side-hustle/html5-striker/` | `neonstriker.save.v1` → `best` → `최고 N점` |

- 전 게임 `badge-guard.js`·`arcade-bar.css`(540:840 `#stage` 규칙 공유)·`refresh_bars.py`로 11종 상단 바·게임 간 링크 반영(카테고리 자동 집계: 전체 11 · 퍼즐 4 · 슈팅 2 · 서바이벌 3 · 타이쿤 1 · 러너 1).
- `sitemap.xml` · `assets/card-*.jpg` · `assets/og-*.png` · 허브 카드 2장(10·11) · `about/` 목록 · `og-joydrop.png`(11종 필) 갱신.
- 허브 기본 정렬을 **인기순**으로 변경 — `data-base` + `data-weight × localStorage['joydrop.clicks.v1'][slug]` 점수 내림차순, 카드 클릭 시 실시간 누적·재정렬, `추천/신작` 버튼 유지.
- 검증 API: `__SNAKE__.state`(NEON SNAKE DX), `__STRIKER__.state`(NEON STRIKER 1999).
- `scripts/verify.py` **225/225 PASS**.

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

# Playwright 검증 (225 체크 → test/report.json, test/shots/*.png)
LD_LIBRARY_PATH=/workspace/tmp/aptx/root/usr/lib/x86_64-linux-gnu python3 scripts/verify.py
```

검증 항목 요약: 전 페이지 200 · AdSense 스니펫 · `phj1212ky`/`모아툴`/`MoaTool` 잔존 0 · 허브 카드 11종·필터(퍼즐 4·슈팅 2·서바이벌 3·타이쿤 1·러너 1)·
인기순 기본 정렬·클릭 누적 재정렬(225체크) · localStorage 최고 기록(11게임) · 11게임 × 데스크톱/모바일 상단 바·스테이지 배치·가로 넘침 0·PLAY 시작·콘솔 에러 0 ·
게임 간 링크 내부 링크 · `ads.txt`/`robots.txt` · Netlify 배지 가드(주입 시뮬레이션 제거 확인).

난이도·업그레이드 동작 확인용 API: `__NEON__.ramp/dangerY/dangerLimit/dropCooldown`(NEON MERGE), `__NEON__.ramp/baseSpeed`(RUNNER),
`__HOHO__.bakeTime/golden/activeSlots/patienceDrain`, `__GATE__.snapshot().projs`(보스 탄막 수), `__SURV__.spawnInterval/spawnBatch`, `__BRICK__.state/stageSpeed/paddleW`(NEON BREAKER).

## 5. 배포

- GitHub `phj1212ky/arcade-games` (public) → Netlify 프로젝트 **`playjoydrop`** → https://playjoydrop.netlify.app
  (Netlify GitHub 연동, main 푸시마다 자동 배포)
- 배포 후 확인: `/` · `/games/neon-merge/` · `/games/hoho-bungeoppang/` · `/games/gate-rush/` · `/games/neon-rooftop-run/` · `/games/neon-survivor/` · `/games/neon-breaker/` · `/games/neon-stack/` · `/games/neon-2048/` · `/games/neon-dodge/` · `/games/neon-snake/` · `/games/neon-striker/` · `/badge-guard.js` · `/ads.txt`
- AdSense: 같은 게시자 계정에서 사이트 `playjoydrop.netlify.app` 추가 + 검토 요청 (`ads.txt` 포함 확인)
