/* JoyDrop popular ranking — pure scoring helpers shared by the Netlify Function and tests. */

export const SLUGS = [
  "neon-merge", "hoho-bungeoppang", "gate-rush", "neon-rooftop-run",
  "neon-survivor", "neon-breaker", "neon-stack", "neon-2048",
  "neon-dodge", "neon-snake", "neon-striker", "neon-slug", "neon-smash",
  "neon-pop", "neon-qix", "neon-trap", "neon-overdrive"
];

/* data-base / 20 — keeps the hand-picked launch order as a soft prior when there are no clicks yet. */
export const BASE = {
  "neon-merge": 80,
  "hoho-bungeoppang": 70,
  "gate-rush": 60,
  "neon-rooftop-run": 90,
  "neon-survivor": 100,
  "neon-breaker": 50,
  "neon-stack": 40,
  "neon-2048": 30,
  "neon-dodge": 20,
  "neon-snake": 85,
  "neon-striker": 75,
  "neon-slug": 72,
  "neon-smash": 65,
  "neon-pop": 78,
  "neon-qix": 68,
  "neon-trap": 82,
  "neon-overdrive": 76
};

export const SEED = Object.fromEntries(SLUGS.map((s) => [s, +(BASE[s] / 20).toFixed(2)]));
export const HALF_LIFE_DAYS = 7;
export const MAX_AGE_DAYS = 14;

/* A recommendation click is a stronger intent signal than a card click. */
export const SRC_WEIGHTS = { hub: 1.0, play: 1.15, recommend: 1.25 };

export function weightForSrc(src) {
  return SRC_WEIGHTS[src] || SRC_WEIGHTS.hub;
}

export function normalizeDayValue(raw) {
  if (raw == null) return { n: 0, w: 0 };
  if (typeof raw === "object") {
    const n = Number(raw.n);
    const w = Number(raw.w);
    return {
      n: Number.isFinite(n) && n > 0 ? n : 0,
      w: Number.isFinite(w) && w > 0 ? w : (Number.isFinite(n) && n > 0 ? n : 0)
    };
  }
  const text = String(raw).trim();
  if (text.startsWith("{")) {
    try { return normalizeDayValue(JSON.parse(text)); } catch { return { n: 0, w: 0 }; }
  }
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? { n, w: n } : { n: 0, w: 0 };
}

export function addToDay(raw, weight) {
  const cur = normalizeDayValue(raw);
  const n = Math.min(cur.n + 1, 10000);
  const w = Math.min(cur.w + (Number.isFinite(weight) ? weight : 1), 10000 * 1.25);
  return JSON.stringify({ n, w: +w.toFixed(3) });
}

function utcDayStart(d) {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * days: { "YYYY-MM-DD": { "<slug>": { n, w } | "<raw>" } }
 * score = Σ daily weighted clicks × 0.5^(ageDays / 7) + seed
 */
export function buildSnapshot(days, now = new Date()) {
  const scores = {};
  const counts = {};
  for (const slug of SLUGS) {
    scores[slug] = SEED[slug] || 0;
    counts[slug] = 0;
  }
  const today = utcDayStart(now);

  for (const [date, perSlug] of Object.entries(days || {})) {
    const t = Date.parse(date + "T00:00:00Z");
    if (!Number.isFinite(t) || !perSlug || typeof perSlug !== "object") continue;
    const ageDays = Math.round((today - t) / 86400000);
    if (ageDays < 0 || ageDays >= MAX_AGE_DAYS) continue;
    const factor = Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    for (const [slug, raw] of Object.entries(perSlug)) {
      if (!(slug in scores)) continue;
      const v = normalizeDayValue(raw);
      scores[slug] += v.w * factor;
      counts[slug] += v.n;
    }
  }

  for (const slug of SLUGS) {
    scores[slug] = +scores[slug].toFixed(2);
    counts[slug] = Math.round(counts[slug]);
  }
  const order = [...SLUGS].sort((a, b) =>
    scores[b] - scores[a] ||
    (SEED[b] || 0) - (SEED[a] || 0) ||
    SLUGS.indexOf(a) - SLUGS.indexOf(b)
  );
  return { v: 1, updatedAt: now.toISOString(), scores, counts, order };
}
