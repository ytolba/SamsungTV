import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "../env";
import { HttpError } from "../http";
import { isPremium } from "../revenuecat";

/**
 * Shared plumbing for the AI features: configuration check, subscription
 * check, per-day limits, the Claude client, error mapping and metadata logs.
 */

export type Feature = "ask" | "scan";

export function aiClient(env: Env): Anthropic {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "ai_not_configured", "Ask and Scan aren't switched on yet. Everything else in the app works as usual.");
  // One retry on transient errors; the app waits up to ~90 s.
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 80_000 });
}

export function today(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function limitFor(env: Env, feature: Feature): number {
  const raw = feature === "ask" ? env.AI_DAILY_ASK_LIMIT : env.AI_DAILY_SCAN_LIMIT;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : feature === "ask" ? 40 : 20;
}

/** Premium check plus an atomic per-day counter. Returns how many are left. */
export async function reserve(env: Env, userId: string, feature: Feature): Promise<number> {
  if (!(await isPremium(env, userId))) throw new HttpError(402, "premium_required", "Ask and Scan are part of StrictMommy Premium.");
  const limit = limitFor(env, feature);
  const row = await env.DB.prepare(
    "INSERT INTO ai_usage (user_id, day, feature, count) VALUES (?, ?, ?, 1) ON CONFLICT(user_id, day, feature) DO UPDATE SET count = count + 1 RETURNING count"
  )
    .bind(userId, today(), feature)
    .first<{ count: number }>();
  const used = row?.count ?? 1;
  if (used > limit) {
    await release(env, userId, feature);
    throw new HttpError(429, "daily_limit", `You've reached today's limit of ${limit}. It resets at midnight UTC.`);
  }
  return limit - used;
}

/** Gives a reservation back when the request failed on our side. */
export async function release(env: Env, userId: string, feature: Feature): Promise<void> {
  await env.DB.prepare("UPDATE ai_usage SET count = MAX(count - 1, 0) WHERE user_id = ? AND day = ? AND feature = ?").bind(userId, today(), feature).run();
}

type UsageLike = { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null } | null | undefined;

/** Metadata only: never the question, answer or photo. */
export async function logCall(env: Env, userId: string, feature: Feature, status: string, model: string | null, usage: UsageLike): Promise<void> {
  try {
    await env.DB.prepare("INSERT INTO ai_log (user_id, feature, at, model, status, input_tokens, output_tokens, cache_read_tokens) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(userId, feature, Date.now(), model, status, usage?.input_tokens ?? null, usage?.output_tokens ?? null, usage?.cache_read_input_tokens ?? null)
      .run();
  } catch (e) {
    console.error("ai_log insert failed", e);
  }
}

/** Maps SDK errors to responses the app can show. */
export function mapAiError(e: unknown): HttpError {
  if (e instanceof HttpError) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    console.error("anthropic auth", e.status, e.message);
    return new HttpError(503, "ai_not_configured", "Ask and Scan aren't available right now. Please try again later.");
  }
  if (e instanceof Anthropic.RateLimitError) return new HttpError(503, "ai_busy", "Lots of moms are asking right now. Please try again in a minute.");
  if (e instanceof Anthropic.APIConnectionTimeoutError) return new HttpError(504, "ai_timeout", "That took too long. Please try again.");
  if (e instanceof Anthropic.BadRequestError) {
    console.error("anthropic bad request", e.message);
    return new HttpError(422, "ai_bad_request", "We couldn't process that one. Try rewording it or a clearer photo.");
  }
  if (e instanceof Anthropic.APIError) {
    console.error("anthropic", e.status, e.message);
    return new HttpError(503, "ai_unavailable", "Our helper is having a moment. Please try again shortly.");
  }
  console.error("ai unexpected", e);
  return new HttpError(500, "server_error", "Something went wrong on our side. Please try again.");
}

/** Line describing her for the user turn. Never her name or dates. */
export function describeContext(ctx: { week?: number; trimester?: number; diet?: string; twins?: boolean; teen?: boolean; today?: string }): string {
  const bits: string[] = [];
  if (ctx.week != null) bits.push(`week ${ctx.week}`);
  if (ctx.trimester != null) bits.push(`trimester ${ctx.trimester}`);
  if (ctx.diet) bits.push(`${ctx.diet} diet`);
  if (ctx.twins) bits.push("expecting twins");
  if (ctx.teen) bits.push("age 14–18");
  const head = bits.length ? `She is in ${bits.join(", ")}.` : "No pregnancy details shared.";
  return ctx.today ? `${head} Today's nutrient progress: ${ctx.today}.` : head;
}

export function clampText(s: string, max: number): string {
  const t = s.trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export const FALLBACK_BETA = "server-side-fallback-2026-07-01";
