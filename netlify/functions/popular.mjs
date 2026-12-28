import { getStore } from "@netlify/blobs";
import {
  SLUGS, weightForSrc, addToDay, buildSnapshot
} from "../../lib/popular-core.mjs";

const STORE_NAME = "joydrop-popular";
const SNAPSHOT_KEY = "snapshot";
const SNAPSHOT_TTL_MS = 55 * 1000;
const MAX_BODY_BYTES = 4000;
const SLUG_SET = new Set(SLUGS);

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}

const PUBLIC_HEADERS = {
  "cache-control": "public, max-age=60, stale-while-revalidate=300"
};

function ymd(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

function clientIp(req) {
  return (req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "")
    .split(",")[0].trim();
}

function openStore() {
  /* Blobs defaults to the site's region (us-east-2 for playjoydrop). */
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

async function handlePost(req, store) {
  if (!(req.headers.get("content-type") || "").toLowerCase().includes("application/json")) {
    return json({ error: "unsupported_media_type" }, 415, { "cache-control": "no-store" });
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ error: "payload_too_large" }, 413, { "cache-control": "no-store" });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400, { "cache-control": "no-store" }); }
  if (!body || typeof body !== "object") return json({ error: "bad_body" }, 400, { "cache-control": "no-store" });

  const slug = String(body.slug || "");
  if (!SLUG_SET.has(slug)) return json({ error: "unknown_slug" }, 400, { "cache-control": "no-store" });
  const src = ["hub", "play", "recommend"].includes(body.src) ? body.src : "hub";

  const ua = (req.headers.get("user-agent") || "").toLowerCase();
  if (/bot|crawl|spider|preview|slurp|bingpreview/.test(ua)) {
    return new Response(null, { status: 204 });
  }

  const today = ymd();
  /* Raw IP is never stored — only a short hash salted with the UTC day ("joydrop"). */
  const ipHash = await sha256hex((clientIp(req) || "unknown") + "|" + today + "|joydrop");
  const seenKey = `seen/${today}/${ipHash}/${slug}`;
  if (await store.get(seenKey)) return new Response(null, { status: 204 });
  await store.set(seenKey, "1");

  const dayKey = `d/${today}/${slug}`;
  const cur = await store.get(dayKey);
  const next = addToDay(cur, weightForSrc(src));
  await store.set(dayKey, next);

  /* keep the snapshot warm-up idempotent: it will refresh after TTL */
  return new Response(null, { status: 204 });
}

async function handleGet(store) {
  const now = new Date();
  try {
    const cachedRaw = await store.get(SNAPSHOT_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      const age = now.getTime() - Date.parse(cached.updatedAt || 0);
      if (Number.isFinite(age) && age >= 0 && age < SNAPSHOT_TTL_MS) {
        return json(cached, 200, PUBLIC_HEADERS);
      }
    }
  } catch { /* fall through and recompute */ }

  const { blobs } = await store.list({ prefix: "d/" });
  const days = {};
  const today = utcDayStart(now);
  const recent = [];
  for (const b of blobs) {
    const [, date, slug] = String(b.key).split("/");
    if (!date || !slug || !SLUG_SET.has(slug)) continue;
    const t = Date.parse(date + "T00:00:00Z");
    if (!Number.isFinite(t)) continue;
    const ageDays = Math.round((today - t) / 86400000);
    if (ageDays < 0 || ageDays >= 14) continue;
    recent.push({ key: b.key, date, slug });
  }
  const values = await Promise.all(recent.map((r) => store.get(r.key)));
  recent.forEach((r, i) => {
    if (!days[r.date]) days[r.date] = {};
    days[r.date][r.slug] = values[i];
  });

  const snapshot = buildSnapshot(days, now);
  try { await store.set(SNAPSHOT_KEY, JSON.stringify(snapshot)); } catch { /* still return freshly computed */ }
  return json(snapshot, 200, PUBLIC_HEADERS);
}

function utcDayStart(d) {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export default async (req) => {
  let store;
  try {
    store = openStore();
  } catch {
    return json({ error: "store_unavailable" }, 503, { "cache-control": "no-store" });
  }

  try {
    if (req.method === "POST") return await handlePost(req, store);
    if (req.method === "GET") return await handleGet(store);
    return new Response("method not allowed", { status: 405, headers: { allow: "GET, POST" } });
  } catch (err) {
    console.error("popular function failed", err);
    return json({ error: "store_unavailable" }, 503, { "cache-control": "no-store" });
  }
};

export const config = {
  path: "/api/popular"
};
