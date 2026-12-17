import football from "./football.json" with { type: "json" };
import worldCup from "./world-cup.json" with { type: "json" };
import anime from "./anime.json" with { type: "json" };
import logic from "./logic.json" with { type: "json" };

type Question = { id: string; options: string[]; answer: string };
type BoardAnswer = { questionId: string; answer: string };
type ScoreRow = { nickname: string; score: number; submitted_at: string };

const allowedOrigins = new Set([
  "https://playmind-ai2.pages.dev",
  "http://localhost:4321",
]);

const questionBank: Question[] = [
  ...football.questions,
  ...worldCup.questions,
  ...anime.questions,
  ...logic.questions,
];

function response(body: unknown, status: number, origin: string | null): Response {
  const allowedOrigin = origin && allowedOrigins.has(origin) ? origin : "null";
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Headers": "apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      Vary: "Origin",
    },
  });
}

function hashPlayerId(playerId: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(playerId));
}

function toHex(value: ArrayBuffer): string {
  return Array.from(new Uint8Array(value), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function seededShuffle<T>(items: T[], seedText: string): T[] {
  let state = 2_166_136_261;
  for (let index = 0; index < seedText.length; index += 1) {
    state = Math.imul(state ^ seedText.charCodeAt(index), 16_777_619);
  }

  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    const random = ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    const swapIndex = Math.floor(random * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function getSupabaseKeys(): { url: string; publishable: string; secret: string } {
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
  const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const publishable = publishableKeys.default ?? Deno.env.get("SUPABASE_ANON_KEY");
  const secret = secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishable || !secret) throw new Error("Supabase function keys are not configured.");
  return { url: url.replace(/\/$/, ""), publishable, secret };
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function validNickname(value: unknown): value is string {
  return typeof value === "string" && /^[\p{L}\p{N}_ -]{2,18}$/u.test(value.trim());
}

async function readBoard(url: string, secret: string, date: string): Promise<ScoreRow[]> {
  const query = new URLSearchParams({
    select: "nickname,score,submitted_at",
    challenge_date: `eq.${date}`,
    order: "score.desc,submitted_at.asc",
    limit: "10",
  });
  const result = await fetch(`${url}/rest/v1/daily_scores?${query}`, {
    headers: { apikey: secret },
  });
  if (!result.ok) throw new Error(`Leaderboard read failed (${result.status}).`);
  return await result.json() as ScoreRow[];
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") return response({ ok: true }, 200, origin);
  if (request.method !== "POST") return response({ error: "method_not_allowed" }, 405, origin);
  if (!origin || !allowedOrigins.has(origin)) return response({ error: "origin_not_allowed" }, 403, origin);
  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return response({ error: "json_required" }, 415, origin);
  }

  let body: {
    action?: unknown;
    challengeDate?: unknown;
    playerId?: unknown;
    nickname?: unknown;
    answers?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return response({ error: "invalid_json" }, 400, origin);
  }

  const date = todayUtc();
  if (body.challengeDate !== date) return response({ error: "daily_set_expired" }, 409, origin);
  if (!isUuid(body.playerId)) return response({ error: "invalid_player_id" }, 400, origin);

  let keys: ReturnType<typeof getSupabaseKeys>;
  try {
    keys = getSupabaseKeys();
  } catch {
    return response({ error: "leaderboard_not_configured" }, 503, origin);
  }
  if (request.headers.get("apikey") !== keys.publishable) {
    return response({ error: "invalid_client_key" }, 401, origin);
  }

  try {
    const playerHash = toHex(await hashPlayerId(body.playerId));
    if (body.action === "board") {
      return response({ rows: await readBoard(keys.url, keys.secret, date) }, 200, origin);
    }
    if (body.action !== "submit") return response({ error: "invalid_action" }, 400, origin);

    const nickname = typeof body.nickname === "string" ? body.nickname.trim().replace(/\s+/g, " ") : "";
    if (!validNickname(nickname)) return response({ error: "invalid_nickname" }, 400, origin);
    if (!Array.isArray(body.answers) || body.answers.length !== 10) {
      return response({ error: "invalid_answers" }, 400, origin);
    }

    const dailyQuestions = seededShuffle(questionBank, `playmind:${date}`).slice(0, 10);
    const expectedIds = new Set(dailyQuestions.map((question) => question.id));
    const submitted = body.answers as BoardAnswer[];
    if (!submitted.every((answer) =>
      answer && typeof answer.questionId === "string" && typeof answer.answer === "string" &&
      answer.answer.length <= 200 && expectedIds.has(answer.questionId)
    )) {
      return response({ error: "invalid_answers" }, 400, origin);
    }
    if (new Set(submitted.map((answer) => answer.questionId)).size !== dailyQuestions.length) {
      return response({ error: "duplicate_answers" }, 400, origin);
    }

    const answerMap = new Map(submitted.map(({ questionId, answer }) => [questionId, answer]));
    const score = dailyQuestions.reduce((total, question) =>
      total + Number(answerMap.get(question.id) === question.answer), 0);

    const insertUrl = `${keys.url}/rest/v1/daily_scores`;
    const saved = await fetch(insertUrl, {
      method: "POST",
      headers: {
        apikey: keys.secret,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        challenge_date: date,
        player_hash: playerHash,
        nickname,
        score,
      }),
    });

    if (saved.status === 409) {
      return response({ error: "already_submitted", rows: await readBoard(keys.url, keys.secret, date) }, 409, origin);
    }
    if (!saved.ok) throw new Error(`Leaderboard save failed (${saved.status}).`);

    return response({ score, rows: await readBoard(keys.url, keys.secret, date) }, 200, origin);
  } catch (error) {
    console.error("Daily leaderboard request failed:", error);
    return response({ error: "leaderboard_temporarily_unavailable" }, 503, origin);
  }
});
