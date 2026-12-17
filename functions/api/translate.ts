type TranslationCache = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
};

type TranslationContext = {
  request: Request;
  env: { GOOGLE_TRANSLATE_API_KEY?: string };
};

const supportedTargets = new Set([
  "ar",
  "de",
  "es",
  "fr",
  "hi",
  "id",
  "it",
  "ja",
  "kk",
  "ko",
  "pl",
  "pt",
  "ru",
  "tr",
  "uk",
  "uz",
  "vi",
  "zh-CN",
]);

const MAX_TEXTS = 80;
const MAX_TOTAL_CHARACTERS = 12_000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function getCacheKey(
  requestUrl: string,
  target: string,
  text: string,
): Promise<Request> {
  const payload = new TextEncoder().encode(`${target}\n${text}`);
  const digest = await crypto.subtle.digest("SHA-256", payload);
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  const cacheUrl = new URL(requestUrl);
  cacheUrl.pathname = `/__playmind_translation_cache/${target}/${hash}`;
  cacheUrl.search = "";
  return new Request(cacheUrl.toString());
}

export async function onRequestPost({ request, env }: TranslationContext): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return jsonResponse({ error: "Expected JSON" }, 415);
  }

  let body: { target?: unknown; texts?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const target = body.target;
  const texts = body.texts;
  if (
    typeof target !== "string" ||
    !supportedTargets.has(target) ||
    !Array.isArray(texts) ||
    texts.length === 0 ||
    texts.length > MAX_TEXTS ||
    !texts.every((text): text is string => typeof text === "string")
  ) {
    return jsonResponse({ error: "Invalid translation request" }, 400);
  }

  const totalCharacters = texts.reduce((total, text) => total + text.length, 0);
  if (
    totalCharacters > MAX_TOTAL_CHARACTERS ||
    texts.some((text) => text.length > 2_000)
  ) {
    return jsonResponse({ error: "Translation request is too large" }, 413);
  }

  const cache = (
    globalThis as typeof globalThis & { caches?: { default?: TranslationCache } }
  ).caches?.default;
  const cacheKeys = await Promise.all(
    texts.map((text) => getCacheKey(request.url, target, text)),
  );
  const translationsByText = new Map<string, string>();
  const missingTexts = new Set<string>();

  for (let index = 0; index < texts.length; index += 1) {
    const text = texts[index];
    const cacheKey = cacheKeys[index];
    if (text === undefined || cacheKey === undefined) continue;

    const cached = await cache?.match(cacheKey);
    if (cached) {
      const value = (await cached.json()) as { translation?: unknown };
      if (typeof value.translation === "string") {
        translationsByText.set(text, value.translation);
        continue;
      }
    }
    missingTexts.add(text);
  }

  if (missingTexts.size > 0) {
    const apiKey = env.GOOGLE_TRANSLATE_API_KEY;
    if (!apiKey) {
      return jsonResponse({ error: "Translation service is not configured" }, 503);
    }

    const textsToTranslate = Array.from(missingTexts);
    let upstream: Response;
    try {
      upstream = await fetch(
        `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: textsToTranslate, target, format: "text" }),
        },
      );
    } catch {
      return jsonResponse({ error: "Translation provider is unavailable" }, 502);
    }

    if (!upstream.ok) {
      return jsonResponse({ error: "Translation provider rejected the request" }, 502);
    }

    const result = (await upstream.json()) as {
      data?: { translations?: Array<{ translatedText?: string }> };
    };
    const translatedTexts = result.data?.translations?.map(
      (translation) => translation.translatedText,
    );

    if (
      !translatedTexts ||
      translatedTexts.length !== textsToTranslate.length ||
      !translatedTexts.every((text): text is string => typeof text === "string")
    ) {
      return jsonResponse({ error: "Invalid response from translation provider" }, 502);
    }

    for (let index = 0; index < textsToTranslate.length; index += 1) {
      const text = textsToTranslate[index];
      const translation = translatedTexts[index];
      if (text === undefined || translation === undefined) continue;
      translationsByText.set(text, translation);

      const cacheKey = await getCacheKey(request.url, target, text);
      if (cache) {
        const cacheResponse = new Response(JSON.stringify({ translation }), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=0, s-maxage=2592000",
          },
        });
        await cache.put(cacheKey, cacheResponse);
      }
    }
  }

  return jsonResponse({ translations: texts.map((text) => translationsByText.get(text) ?? text) });
}
