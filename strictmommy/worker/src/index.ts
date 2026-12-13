import type { Env } from "./env";
import { errorResponse, html, HttpError, json, preflight, readJson } from "./http";
import { appleSignIn, deviceAuth, requireSession, revokeApple, type Session } from "./auth";
import { deleteSubscriber, handleWebhook, isPremium } from "./revenuecat";
import { decryptText, encryptText } from "./crypto";
import { handleAsk } from "./ai/ask";
import { handleScan } from "./ai/scan";
import { limitFor, today } from "./ai/client";
import { FeedbackInput } from "./ai/schemas";
import { landingHtml, PRIVACY_HTML, supportHtml, TERMS_HTML } from "./legal";

/**
 * StrictMommy API on Cloudflare Workers + D1.
 *
 *   GET  /  /privacy  /terms  /support  /health
 *   POST /v1/auth/device         anonymous device sign-in → session token
 *   POST /v1/auth/apple          link Sign in with Apple (restore on a new phone)
 *   GET  /v1/me                  account, premium, backup and AI status
 *   GET  /v1/backup              encrypted backup → JSON
 *   PUT  /v1/backup              save backup (last write wins)
 *   DELETE /v1/backup            delete backup only
 *   DELETE /v1/account           delete everything (App Store 5.1.1(v))
 *   POST /v1/ai/ask              Ask StrictMommy (premium)
 *   POST /v1/ai/scan             Scan a meal, label or product (premium)
 *   POST /v1/ai/feedback         report an AI answer
 *   POST /v1/webhooks/revenuecat subscription events
 */

const MAX_BACKUP_BYTES = 600_000;

function encKey(env: Env): string {
  if (!env.DATA_ENCRYPTION_KEY || !/^[0-9a-f]{64}$/i.test(env.DATA_ENCRYPTION_KEY)) throw new HttpError(503, "not_configured", "The server isn't fully set up yet.");
  return env.DATA_ENCRYPTION_KEY;
}

async function me(env: Env, s: Session) {
  const user = await env.DB.prepare("SELECT apple_sub, email FROM users WHERE id = ?").bind(s.userId).first<{ apple_sub: string | null; email: string | null }>();
  if (!user) throw new HttpError(401, "unauthorized", "Please reopen the app and try again.");
  const backup = await env.DB.prepare("SELECT client_updated_at, server_updated_at, size FROM backups WHERE user_id = ?").bind(s.userId).first<{ client_updated_at: number; server_updated_at: number; size: number }>();
  const usage = await env.DB.prepare("SELECT feature, count FROM ai_usage WHERE user_id = ? AND day = ?").bind(s.userId, today()).all<{ feature: string; count: number }>();
  const used = (f: string) => usage.results.find((r) => r.feature === f)?.count ?? 0;
  return {
    userId: s.userId,
    appleLinked: !!user.apple_sub,
    email: user.email,
    premium: await isPremium(env, s.userId),
    backup: backup ? { clientUpdatedAt: backup.client_updated_at, serverUpdatedAt: backup.server_updated_at, size: backup.size } : null,
    ai: {
      configured: !!env.ANTHROPIC_API_KEY,
      ask: { limit: limitFor(env, "ask"), used: used("ask") },
      scan: { limit: limitFor(env, "scan"), used: used("scan") },
    },
  };
}

async function getBackup(env: Env, s: Session) {
  const row = await env.DB.prepare("SELECT data, client_updated_at, server_updated_at FROM backups WHERE user_id = ?").bind(s.userId).first<{ data: string; client_updated_at: number; server_updated_at: number }>();
  if (!row) throw new HttpError(404, "no_backup", "There's no backup for this account yet.");
  return { data: JSON.parse(await decryptText(row.data, encKey(env))), clientUpdatedAt: row.client_updated_at, serverUpdatedAt: row.server_updated_at };
}

async function putBackup(env: Env, s: Session, req: Request) {
  const body = await readJson<{ data?: unknown; clientUpdatedAt?: number; force?: boolean }>(req, MAX_BACKUP_BYTES);
  if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) throw new HttpError(400, "bad_request", "Backup data is missing.");
  const clientUpdatedAt = Number(body.clientUpdatedAt);
  if (!Number.isFinite(clientUpdatedAt) || clientUpdatedAt <= 0) throw new HttpError(400, "bad_request", "Backup time is missing.");
  const existing = await env.DB.prepare("SELECT client_updated_at FROM backups WHERE user_id = ?").bind(s.userId).first<{ client_updated_at: number }>();
  // A newer backup from another phone wins unless this one is forced (e.g. "Back up now").
  if (existing && existing.client_updated_at > clientUpdatedAt && !body.force) {
    throw new HttpError(409, "newer_backup", "A newer backup exists from another device.");
  }
  const plain = JSON.stringify(body.data);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO backups (user_id, data, client_updated_at, server_updated_at, size) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, client_updated_at = excluded.client_updated_at, server_updated_at = excluded.server_updated_at, size = excluded.size"
  )
    .bind(s.userId, await encryptText(plain, encKey(env)), clientUpdatedAt, now, plain.length)
    .run();
  return { ok: true, serverUpdatedAt: now };
}

/** Deletes the account and everything tied to it. The App Store subscription itself is managed in iOS Settings. */
async function deleteAccount(env: Env, s: Session) {
  const user = await env.DB.prepare("SELECT apple_refresh_token FROM users WHERE id = ?").bind(s.userId).first<{ apple_refresh_token: string | null }>();
  const appleRevoked = await revokeApple(env, user?.apple_refresh_token ?? null);
  const subscriberDeleted = await deleteSubscriber(env, s.userId);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM backups WHERE user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM ai_usage WHERE user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM ai_log WHERE user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM ai_feedback WHERE user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM entitlements WHERE app_user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM devices WHERE user_id = ?").bind(s.userId),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(s.userId),
  ]);
  return { ok: true, appleRevoked, subscriberDeleted };
}

async function feedback(env: Env, s: Session, req: Request) {
  const parsed = FeedbackInput.safeParse(await readJson(req, 8_000));
  if (!parsed.success) throw new HttpError(400, "bad_request", "Please choose a reason.");
  const { feature, reason, excerpt } = parsed.data;
  await env.DB.prepare("INSERT INTO ai_feedback (user_id, feature, reason, excerpt, at) VALUES (?, ?, ?, ?, ?)").bind(s.userId, feature, reason, excerpt, Date.now()).run();
  return { ok: true };
}

export async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;
  if (m === "OPTIONS") return preflight();

  if (m === "GET") {
    if (path === "/") return html(landingHtml());
    if (path === "/privacy") return html(PRIVACY_HTML);
    if (path === "/terms") return html(TERMS_HTML);
    if (path === "/support") return html(supportHtml(env.SUPPORT_EMAIL || undefined));
    if (path === "/health") return json({ ok: true, ai: !!env.ANTHROPIC_API_KEY, time: Date.now() });
  }

  if (path === "/v1/auth/device" && m === "POST") return json(await deviceAuth(env, await readJson(req, 2_000)));
  if (path === "/v1/webhooks/revenuecat" && m === "POST") return json(await handleWebhook(req, env));

  if (path.startsWith("/v1/")) {
    const s = await requireSession(req, env);
    if (path === "/v1/auth/apple" && m === "POST") return json(await appleSignIn(env, s, await readJson(req, 8_000)));
    if (path === "/v1/me" && m === "GET") return json(await me(env, s));
    if (path === "/v1/backup" && m === "GET") return json(await getBackup(env, s));
    if (path === "/v1/backup" && m === "PUT") return json(await putBackup(env, s, req));
    if (path === "/v1/backup" && m === "DELETE") {
      await env.DB.prepare("DELETE FROM backups WHERE user_id = ?").bind(s.userId).run();
      return json({ ok: true });
    }
    if (path === "/v1/account" && m === "DELETE") return json(await deleteAccount(env, s));
    if (path === "/v1/ai/ask" && m === "POST") return json(await handleAsk(env, s, await readJson(req, 20_000)));
    if (path === "/v1/ai/scan" && m === "POST") return json(await handleScan(env, s, await readJson(req, 3_200_000)));
    if (path === "/v1/ai/feedback" && m === "POST") return json(await feedback(env, s, req));
  }
  throw new HttpError(404, "not_found", "Not found.");
}

/** Daily clean-up, matching the retention promises in the Privacy Policy. */
export async function prune(env: Env, now = Date.now()) {
  const day = 86_400_000;
  const cutoffDay = new Date(now - 7 * day).toISOString().slice(0, 10);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM ai_log WHERE at < ?").bind(now - 30 * day),
    env.DB.prepare("DELETE FROM ai_usage WHERE day < ?").bind(cutoffDay),
    env.DB.prepare("DELETE FROM ai_feedback WHERE at < ?").bind(now - 365 * day),
    env.DB.prepare("DELETE FROM webhook_events WHERE received_at < ?").bind(now - 90 * day),
    // Backups after 24 months without a sign-in.
    env.DB.prepare("DELETE FROM backups WHERE user_id IN (SELECT id FROM users WHERE COALESCE(last_seen_at, created_at) < ?)").bind(now - 730 * day),
  ]);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await route(req, env);
    } catch (e) {
      return errorResponse(e);
    }
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(prune(env));
  },
} satisfies ExportedHandler<Env>;
