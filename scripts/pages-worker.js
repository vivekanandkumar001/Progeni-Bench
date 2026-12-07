import crypto from "node:crypto";

const ALLOWED_TARGETS = new Set([
  "AR", "BG", "CS", "DA", "DE", "EL", "EN-GB", "EN-US", "ES", "ET", "FI",
  "FR", "HI", "HU", "ID", "IT", "JA", "KO", "LT", "LV", "NB", "NL", "PL",
  "PT-BR", "PT-PT", "RO", "RU", "SK", "SL", "SV", "TR", "UK", "ZH"
]);
const ALLOWED_SOURCES = new Set([
  "AR", "BG", "CS", "DA", "DE", "EL", "EN", "ES", "ET", "FI", "FR", "HI",
  "HU", "ID", "IT", "JA", "KO", "LT", "LV", "NB", "NL", "PL", "PT", "RO",
  "RU", "SK", "SL", "SV", "TR", "UK", "ZH"
]);
const FORMALITY_TARGETS = new Set([
  "DE", "ES", "FR", "IT", "NL", "PL", "PT-BR", "PT-PT", "RU"
]);

const rateBuckets = new Map();
const responseCache = new Map();
let quotaWarned = false;

const MAX_REQUESTS_PER_MINUTE = 30;
const MAX_BLOCKS = 50;
const MAX_BLOCK_CHARS = 5000;
const MAX_TOTAL_CHARS = 15000;
const MAX_DAILY_CHARS_PER_IP = 150000;
// Site-wide daily cap protects against a runaway DeepL bill even when many
// IPs are used. Override with the GLOBAL_DAILY_CHAR_CAP environment variable.
const DEFAULT_DAILY_CHARS_GLOBAL = 500000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const REGION_SUFFIX = /^([A-Z]{2})-[A-Z]{2}$/;
// SHA-256 of @ffmpeg/core@0.12.10 dist/umd/ffmpeg-core.wasm, computed from the
// pinned local npm package with node:crypto. Update only together with the
// unpkg URL in the /vendor/ffmpeg/ffmpeg-core.wasm proxy branch below.
const FFMPEG_CORE_SHA256 = "9f57947a5bd530d8f00c5b3f2cb2a3492faa7e5d823315342d6a8656d0a6b7b7";

function validateRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Expected a JSON object.";
  }
  if (!Array.isArray(body.blocks) || body.blocks.length < 1 || body.blocks.length > MAX_BLOCKS) {
    return `Send between 1 and ${MAX_BLOCKS} text blocks per request.`;
  }
  if (!ALLOWED_TARGETS.has(body.targetLang)) return "Choose a supported target language.";
  if (body.sourceLang && !ALLOWED_SOURCES.has(body.sourceLang)) return "Choose a supported source language.";
  if (!["faithful", "formal", "conversational"].includes(body.style)) return "Choose a supported translation style.";

  const ids = new Set();
  let totalChars = 0;
  for (const block of body.blocks) {
    if (!block || typeof block.id !== "string" || !/^[\w-]{1,80}$/.test(block.id) || ids.has(block.id)) {
      return "Text blocks must have unique, stable identifiers.";
    }
    if (typeof block.text !== "string" || !block.text.trim() || block.text.length > MAX_BLOCK_CHARS) {
      return "Text blocks must contain between 1 and 5,000 characters.";
    }
    ids.add(block.id);
    totalChars += block.text.length;
  }
  if (totalChars > MAX_TOTAL_CHARS) return `Keep each request under ${MAX_TOTAL_CHARS} characters.`;
  return null;
}

function isRateLimited(ip, now = Date.now()) {
  if (rateBuckets.size > 2048) {
    for (const [key, value] of rateBuckets) {
      if (now - value.startedAt >= 60000) rateBuckets.delete(key);
    }
  }
  const bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.startedAt >= 60000) {
    if (!bucket && rateBuckets.size >= 4096) return true;
    rateBuckets.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_REQUESTS_PER_MINUTE;
}

function pruneCache(now = Date.now()) {
  for (const [key, entry] of responseCache) {
    if (now - entry.createdAt > CACHE_TTL_MS) responseCache.delete(key);
  }
  while (responseCache.size > 128) responseCache.delete(responseCache.keys().next().value);
}

async function checkGlobalQuota(ip, charCount, env, now = Date.now()) {
  const redisUrl = (env && env.UPSTASH_REDIS_REST_URL) || (typeof process !== "undefined" && process.env && process.env.UPSTASH_REDIS_REST_URL);
  const redisToken = (env && env.UPSTASH_REDIS_REST_TOKEN) || (typeof process !== "undefined" && process.env && process.env.UPSTASH_REDIS_REST_TOKEN);
  const deeplKey = (env && env.DEEPL_AUTH_KEY) || (typeof process !== "undefined" && process.env && process.env.DEEPL_AUTH_KEY);

  if (!redisUrl || !redisToken) {
    if (!quotaWarned) {
      quotaWarned = true;
      console.warn("pdf-translation: UPSTASH_REDIS_REST_URL/TOKEN not set — using per-instance in-memory rate limiter.");
    }
    return { configured: true, allowed: !isRateLimited(ip, now), localOnly: true };
  }

  const minute = Math.floor(now / 60000);
  const day = new Date(now).toISOString().slice(0, 10);
  const ipHash = crypto.createHmac("sha256", deeplKey || "pdf-translator-local-fallback").update(ip).digest("hex").slice(0, 32);
  const minuteKey = `bench:pdf-translate:minute:${ipHash}:${minute}`;
  const dayKey = `bench:pdf-translate:chars:${ipHash}:${day}`;
  const globalDayKey = `bench:pdf-translate:global:${day}`;
  const globalCap = Number((env && env.GLOBAL_DAILY_CHAR_CAP) || (typeof process !== "undefined" && process.env && process.env.GLOBAL_DAILY_CHAR_CAP)) || DEFAULT_DAILY_CHARS_GLOBAL;

  let pipelineUrl;
  try {
    pipelineUrl = new URL("/pipeline", redisUrl);
    if (pipelineUrl.protocol !== "https:") throw new Error("Redis URL must use HTTPS.");
  } catch {
    if (!quotaWarned) {
      quotaWarned = true;
      console.warn("pdf-translation: UPSTASH_REDIS_REST_URL is invalid — falling back to per-instance rate limiter.");
    }
    return { configured: true, allowed: !isRateLimited(ip, now), localOnly: true };
  }

  const response = await fetch(pipelineUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([
      ["INCR", minuteKey],
      ["EXPIRE", minuteKey, 120],
      ["INCRBY", dayKey, charCount],
      ["EXPIRE", dayKey, 86400],
      ["INCRBY", globalDayKey, charCount],
      ["EXPIRE", globalDayKey, 86400]
    ]),
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error("Global quota store returned an error.");
  const commands = await response.json();
  const minuteCount = Number(commands && commands[0] && commands[0].result);
  const dailyChars = Number(commands && commands[2] && commands[2].result);
  const globalChars = Number(commands && commands[4] && commands[4].result);
  if (!Number.isFinite(minuteCount) || !Number.isFinite(dailyChars) || !Number.isFinite(globalChars)) {
    throw new Error("Global quota store returned an invalid result.");
  }
  const before = globalChars - charCount;
  if (globalChars > globalCap * 0.8 && before <= globalCap * 0.8) {
    console.warn("pdf-translation: site-wide daily cap crossed 80%.", { globalChars, globalCap });
  }
  const reason = globalChars > globalCap
    ? "global-daily-cap"
    : dailyChars > MAX_DAILY_CHARS_PER_IP
      ? "ip-daily-cap"
      : minuteCount > MAX_REQUESTS_PER_MINUTE
        ? "rate-limit"
        : null;
  return {
    configured: true,
    allowed: !reason,
    reason
  };
}

async function translateWithDeepL(body, authKey, env) {
  const apiUrl = (env && env.DEEPL_API_URL) || (typeof process !== "undefined" && process.env && process.env.DEEPL_API_URL) || "https://api.deepl.com/v2/translate";
  if (apiUrl !== "https://api.deepl.com/v2/translate" && apiUrl !== "https://api-free.deepl.com/v2/translate") {
    throw new Error("Invalid DEEPL_API_URL configuration.");
  }
  const payload = {
    text: body.blocks.map(block => block.text),
    target_lang: body.targetLang
  };
  if (body.sourceLang) payload.source_lang = body.sourceLang;
  if (FORMALITY_TARGETS.has(body.targetLang) && body.style !== "faithful") {
    payload.formality = body.style === "formal" ? "prefer_more" : "prefer_less";
  }
  const glossaryId = (env && env.DEEPL_GLOSSARY_ID) || (typeof process !== "undefined" && process.env && process.env.DEEPL_GLOSSARY_ID);
  const glossarySrc = (env && env.DEEPL_GLOSSARY_SOURCE_LANG) || (typeof process !== "undefined" && process.env && process.env.DEEPL_GLOSSARY_SOURCE_LANG);
  const glossaryTgt = (env && env.DEEPL_GLOSSARY_TARGET_LANG) || (typeof process !== "undefined" && process.env && process.env.DEEPL_GLOSSARY_TARGET_LANG);
  if (glossaryId && body.sourceLang === glossarySrc && body.targetLang === glossaryTgt) {
    payload.glossary_id = glossaryId;
  }
  let providerResponse;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    providerResponse = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `DeepL-Auth-Key ${authKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000)
    });
    if (![429, 500, 502, 503, 504].includes(providerResponse.status) || attempt === 2) break;
    await new Promise(resolve => setTimeout(resolve, 250 * (2 ** attempt)));
  }
  if (!providerResponse.ok) {
    const status = providerResponse.status === 429 ? 429 : 502;
    const err = new Error(status === 429
      ? "The translation provider is rate-limiting requests. Wait briefly and retry."
      : "The translation provider could not complete this batch. Retry the translation.");
    err.httpStatus = status;
    throw err;
  }
  const providerData = await providerResponse.json();
  if (!Array.isArray(providerData.translations) || providerData.translations.length !== body.blocks.length) {
    throw new Error("Provider returned an incomplete batch.");
  }
  return {
    translations: providerData.translations.map((translation, index) => ({
      id: body.blocks[index].id,
      text: translation.text,
      detectedSourceLang: translation.detected_source_language || null
    }))
  };
}

async function translateWithGoogle(body) {
  const baseTarget = REGION_SUFFIX.test(body.targetLang) ? body.targetLang.slice(0, 2).toLowerCase() : body.targetLang.toLowerCase();
  const source = body.sourceLang ? body.sourceLang.toLowerCase() : "auto";
  const translations = [];
  for (const block of body.blocks) {
    let translated = null;
    for (const candidate of [body.targetLang.toLowerCase(), baseTarget]) {
      try {
        const url = "https://translate.googleapis.com/translate_a/single"
          + "?client=gtx&sl=" + encodeURIComponent(source)
          + "&tl=" + encodeURIComponent(candidate)
          + "&dt=t&q=" + encodeURIComponent(block.text);
        const response = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept": "*/*"
          },
          signal: AbortSignal.timeout(15000)
        });
        if (response.ok) {
          const data = await response.json();
          if (!Array.isArray(data) || !Array.isArray(data[0])) {
            console.warn("pdf-translation: google fallback malformed payload", { candidate, blockIndex: body.blocks.indexOf(block) });
            continue;
          }
          translated = data[0].map(pair => pair && pair[0] ? pair[0] : "").join("");
          const detected = data[2] && typeof data[2] === "string" ? data[2].toUpperCase() : null;
          translations.push({ id: block.id, text: translated, detectedSourceLang: detected });
          translated = null;
          console.log("pdf-translation: google fallback succeeded", { candidate, chars: block.text.length });
          break;
        }
      } catch (fetchError) {
        console.warn("pdf-translation: google fallback fetch error", {
          candidate,
          message: fetchError && fetchError.message ? String(fetchError.message).slice(0, 200) : "unknown"
        });
      }
    }
    if (translated === null && !translations.some(t => t.id === block.id)) {
      const err = new Error("The translation fallback could not process this block. Retry, or configure DEEPL_AUTH_KEY for reliable service.");
      err.httpStatus = 502;
      throw err;
    }
  }
  return { translations };
}

async function translateWithProvider(body, authKey, env) {
  if (authKey) {
    try {
      return { result: await translateWithDeepL(body, authKey, env), provider: "deepl" };
    } catch (error) {
      if (error && error.httpStatus === 429) throw error;
      console.error("pdf-translation-deepl-failed", {
        name: error && error.name ? error.name : "Error",
        message: "DeepL failed; falling back to anonymous provider."
      });
      return { result: await translateWithGoogle(body), provider: "google-fallback" };
    }
  }
  return { result: await translateWithGoogle(body), provider: "google-fallback" };
}

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders
    }
  });
}

function toHex(bytes) {
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return hex;
}

// Constant-time-ish comparison so a mismatch does not leak the expected hash
// through timing. Lengths are equal for hex SHA-256 digests.
function constantTimeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function onRequestPost({ request, env }) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && host) {
    let originHost;
    try { originHost = new URL(origin).host; } catch {
      return jsonResponse(403, { error: "Request origin is not allowed." });
    }
    if (originHost !== host) {
      return jsonResponse(403, { error: "Request origin is not allowed." });
    }
  }

  const contentType = request.headers.get("content-type") || "";
  if (!/^application\/json\b/i.test(contentType)) {
    return jsonResponse(415, { error: "Send the request as application/json." });
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 65536) {
    return jsonResponse(413, { error: "Request body is too large." });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: "Expected a JSON object." });
  }

  const validationError = validateRequest(body);
  if (validationError) return jsonResponse(400, { error: validationError });

  const authKey = (env && env.DEEPL_AUTH_KEY) || (typeof process !== "undefined" && process.env && process.env.DEEPL_AUTH_KEY) || null;
  // Only the Cloudflare-set header is trusted; client-supplied forwarding
  // headers would let one client rotate its own rate-limit bucket.
  const ip = String(request.headers.get("cf-connecting-ip") || "unknown").trim();

  let quota;
  try {
    quota = await checkGlobalQuota(ip, body.blocks.reduce((sum, block) => sum + block.text.length, 0), env);
  } catch (error) {
    console.error("pdf-translation-quota-error", {
      name: error && error.name ? error.name : "Error",
      message: "Global quota service could not be reached."
    });
    return jsonResponse(503, { error: "Translation is temporarily unavailable because the quota service could not be reached." });
  }

  if (!quota.configured) {
    return jsonResponse(503, { error: "Translation is not configured for production. Configure the server-side quota service." });
  }
  if (!quota.allowed) {
    const message = quota.reason === "global-daily-cap"
      ? "The site-wide daily translation limit has been reached. Try again tomorrow."
      : "Translation quota exceeded. Try again later.";
    return jsonResponse(429, { error: message });
  }

  const providerKey = authKey || "google-fallback";
  const digest = crypto.createHash("sha256")
    .update(providerKey)
    .update((env && env.DEEPL_API_URL) || "")
    .update((env && env.DEEPL_GLOSSARY_ID) || "")
    .update((env && env.DEEPL_GLOSSARY_SOURCE_LANG) || "")
    .update((env && env.DEEPL_GLOSSARY_TARGET_LANG) || "")
    .update(JSON.stringify(body))
    .digest("hex");

  pruneCache();
  const cached = responseCache.get(digest);
  if (cached) {
    return jsonResponse(200, Object.assign({ provider: cached.provider || "unknown" }, cached.result), {
      "X-Translation-Provider": cached.provider || "unknown"
    });
  }

  try {
    const { result, provider } = await translateWithProvider(body, authKey, env);
    responseCache.set(digest, { createdAt: Date.now(), result, provider });
    return jsonResponse(200, Object.assign({ provider }, result), {
      "X-Translation-Provider": provider
    });
  } catch (error) {
    console.error("pdf-translation-provider-error", {
      name: error && error.name ? error.name : "Error",
      message: error && error.message ? error.message : "Unknown provider error"
    });
    const httpStatus = error && error.httpStatus ? error.httpStatus : 502;
    const message = error && error.message ? error.message : "Translation failed before a complete response was received. Retry the batch.";
    return jsonResponse(httpStatus, { error: message });
  }
}

async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Allow": "POST, OPTIONS",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    }
  });
}


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/translate" || url.pathname === "/api/translate/") {
      if (request.method === "POST") return onRequestPost({ request, env, params: {} });
      if (request.method === "OPTIONS") return onRequestOptions();
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "POST, OPTIONS" }
      });
    }
    // Pure liveness probe: no Redis, no DeepL, no env secrets, no external fetch.
    if (url.pathname === "/api/health" || url.pathname === "/api/health/") {
      if (request.method === "GET" || request.method === "HEAD") {
        const headers = {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        };
        const body = request.method === "HEAD"
          ? null
          : JSON.stringify({ ok: true, service: "progeni-bench", time: new Date().toISOString() });
        return new Response(body, { status: 200, headers });
      }
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Allow": "GET, HEAD, OPTIONS",
            "Cache-Control": "no-store"
          }
        });
      }
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD, OPTIONS", "Cache-Control": "no-store" }
      });
    }
    // FFmpeg core wasm is ~31 MB, above the 25 MiB Cloudflare Pages file limit,
    // so it is proxied on demand and cached at the edge instead of uploaded.
    // The upstream bytes are hashed before being served so a compromised unpkg
    // origin cannot inject different wasm under our origin.
    if (url.pathname === "/vendor/ffmpeg/ffmpeg-core.wasm") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { Allow: "GET, HEAD" }
        });
      }
      const upstreamUrl = "https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.wasm";
      try {
        if (request.method === "HEAD") {
          // HEAD only proxies metadata; skip hashing the ~31 MB body.
          const upstream = await fetch(upstreamUrl, { method: "HEAD" });
          const headers = new Headers();
          headers.set("Content-Type", "application/wasm");
          headers.set("Cache-Control", "public, max-age=31536000, stale-while-revalidate=86400");
          const length = upstream.headers.get("content-length");
          if (length) headers.set("Content-Length", length);
          headers.set("Access-Control-Allow-Origin", "*");
          return new Response(null, { status: upstream.status, headers });
        }
        const upstream = await fetch(upstreamUrl);
        if (!upstream.ok) throw new Error(`FFmpeg core upstream returned ${upstream.status}.`);
        const bytes = await upstream.arrayBuffer();
        // Optional follow-up: cache the verified bytes in the Cache API keyed by
        // upstreamUrl so warm requests skip re-hashing 31 MB. Not implemented;
        // the 1-year Cache-Control below already lets the edge serve repeats.
        // `crypto` is the node:crypto import at the top of this file, so use the
        // global Web Crypto for subtle.digest.
        const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
        const gotHash = toHex(new Uint8Array(digest));
        if (!constantTimeEqualHex(gotHash, FFMPEG_CORE_SHA256)) {
          console.error("FFmpeg core integrity check failed", {
            expected: FFMPEG_CORE_SHA256,
            got: gotHash
          });
          return new Response("FFmpeg core integrity check failed", { status: 502 });
        }
        const headers = new Headers();
        headers.set("Content-Type", "application/wasm");
        headers.set("Cache-Control", "public, max-age=31536000, stale-while-revalidate=86400");
        headers.set("Content-Length", String(bytes.byteLength));
        headers.set("Access-Control-Allow-Origin", "*");
        return new Response(bytes, { status: 200, headers });
      } catch (error) {
        return new Response("FFmpeg core unavailable", { status: 502 });
      }
    }
    return env.ASSETS.fetch(request);
  }
};
