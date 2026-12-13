import type { Env } from "./env";
import { HttpError } from "./http";
import { safeEqual } from "./crypto";

/**
 * Subscription truth on the server, so the AI endpoints never rely on the
 * client saying "I'm premium".
 *
 * 1. RevenueCat webhook → `entitlements` (one row per app user id).
 * 2. If there's no fresh row (webhook delayed or not set up) and a RevenueCat
 *    secret key is configured, ask the RevenueCat REST API and cache the answer.
 */

export type RcEvent = {
  id: string;
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  transferred_from?: string[];
  transferred_to?: string[];
  entitlement_ids?: string[] | null;
  entitlement_id?: string | null;
  expiration_at_ms?: number | null;
  period_type?: string;
  product_id?: string;
  store?: string;
  environment?: string;
};

/** Event types after which the entitlement is (or stays) active until expiration_at_ms. */
const GRANTS = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "PRODUCT_CHANGE",
  "UNCANCELLATION",
  "NON_RENEWING_PURCHASE",
  "SUBSCRIPTION_EXTENDED",
  "TEMPORARY_ENTITLEMENT_GRANT",
  "CANCELLATION", // still active until it expires
  "BILLING_ISSUE", // grace period: active until it expires
  "SUBSCRIPTION_PAUSED",
]);

/** `active: null` means "unknown, re-check with RevenueCat" (the row is cleared). */
export type EntitlementChange = { appUserId: string; active: boolean | null; expiresAt: number | null };

/** Pure: what an event means for each app user id it mentions. */
export function interpretEvent(ev: RcEvent, entitlement: string, now = Date.now()): EntitlementChange[] {
  const ents = ev.entitlement_ids ?? (ev.entitlement_id ? [ev.entitlement_id] : []);
  const ids = new Set([ev.app_user_id, ev.original_app_user_id, ...(ev.aliases ?? [])].filter((x): x is string => !!x && !x.startsWith("$RCAnonymousID")));

  if (ev.type === "TRANSFER") {
    const from = (ev.transferred_from ?? []).filter((x) => !x.startsWith("$RCAnonymousID"));
    const to = (ev.transferred_to ?? []).filter((x) => !x.startsWith("$RCAnonymousID"));
    // The old owner loses access now; the new owner is re-checked with RevenueCat on next use.
    return [...from.map((id) => ({ appUserId: id, active: false, expiresAt: null })), ...to.map((id) => ({ appUserId: id, active: null, expiresAt: null }))];
  }
  if (!ents.includes(entitlement)) return [];
  if (ev.type === "EXPIRATION") return [...ids].map((id) => ({ appUserId: id, active: false, expiresAt: ev.expiration_at_ms ?? now }));
  if (GRANTS.has(ev.type)) {
    const exp = ev.expiration_at_ms ?? null;
    const active = exp === null || exp > now;
    return [...ids].map((id) => ({ appUserId: id, active, expiresAt: exp }));
  }
  return [];
}

export async function handleWebhook(req: Request, env: Env): Promise<{ ok: true; changed: number }> {
  const secret = env.REVENUECAT_WEBHOOK_SECRET;
  if (!secret) throw new HttpError(503, "not_configured", "Webhook secret not set.");
  const auth = req.headers.get("authorization") ?? "";
  const presented = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
  if (!safeEqual(presented, secret)) throw new HttpError(401, "unauthorized", "Bad webhook authorization.");

  const body = (await req.json()) as { event?: RcEvent };
  const ev = body.event;
  if (!ev?.id || !ev.type) throw new HttpError(400, "bad_request", "No event.");

  const seen = await env.DB.prepare("SELECT id FROM webhook_events WHERE id = ?").bind(ev.id).first();
  if (seen) return { ok: true, changed: 0 };

  const now = Date.now();
  const changes = interpretEvent(ev, env.PREMIUM_ENTITLEMENT, now);
  const stmts = changes.map((c) =>
    c.active === null
      ? env.DB.prepare("DELETE FROM entitlements WHERE app_user_id = ?").bind(c.appUserId)
      : env.DB.prepare(
      `INSERT INTO entitlements (app_user_id, active, expires_at, product_id, period_type, store, environment, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(app_user_id) DO UPDATE SET active = excluded.active, expires_at = excluded.expires_at,
         product_id = COALESCE(excluded.product_id, entitlements.product_id), period_type = COALESCE(excluded.period_type, entitlements.period_type),
         store = COALESCE(excluded.store, entitlements.store), environment = COALESCE(excluded.environment, entitlements.environment),
         updated_at = excluded.updated_at`
    ).bind(c.appUserId, c.active ? 1 : 0, c.expiresAt, ev.product_id ?? null, ev.period_type ?? null, ev.store ?? null, ev.environment ?? null, now)
  );
  stmts.push(env.DB.prepare("INSERT INTO webhook_events (id, type, app_user_id, received_at) VALUES (?, ?, ?, ?)").bind(ev.id, ev.type, ev.app_user_id ?? null, now));
  await env.DB.batch(stmts);
  return { ok: true, changed: changes.length };
}

/** Is this user subscribed right now? */
export async function isPremium(env: Env, userId: string, now = Date.now()): Promise<boolean> {
  const row = await env.DB.prepare("SELECT active, expires_at, updated_at FROM entitlements WHERE app_user_id = ?").bind(userId).first<{ active: number; expires_at: number | null; updated_at: number }>();
  if (row && row.active && (row.expires_at === null || row.expires_at > now)) return true;
  // No row, expired, or inactive: ask RevenueCat directly (at most every 10 minutes per user).
  if (!env.REVENUECAT_SECRET_KEY) return false;
  if (row && now - row.updated_at < 10 * 60_000 && !row.active) return false;
  const live = await fetchSubscriber(env, userId, now);
  if (live === null) return !!row?.active;
  await env.DB.prepare(
    `INSERT INTO entitlements (app_user_id, active, expires_at, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(app_user_id) DO UPDATE SET active = excluded.active, expires_at = excluded.expires_at, updated_at = excluded.updated_at`
  ).bind(userId, live.active ? 1 : 0, live.expiresAt, now).run();
  return live.active;
}

async function fetchSubscriber(env: Env, userId: string, now: number): Promise<{ active: boolean; expiresAt: number | null } | null> {
  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      headers: { authorization: `Bearer ${env.REVENUECAT_SECRET_KEY}`, "content-type": "application/json" },
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { subscriber?: { entitlements?: Record<string, { expires_date: string | null }> } };
    const ent = j.subscriber?.entitlements?.[env.PREMIUM_ENTITLEMENT];
    if (!ent) return { active: false, expiresAt: null };
    const expiresAt = ent.expires_date ? Date.parse(ent.expires_date) : null;
    return { active: expiresAt === null || expiresAt > now, expiresAt };
  } catch {
    return null;
  }
}

/** Deletes the customer's record at RevenueCat (data deletion request). Doesn't cancel the Apple subscription. */
export async function deleteSubscriber(env: Env, userId: string): Promise<boolean> {
  if (!env.REVENUECAT_SECRET_KEY) return false;
  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${env.REVENUECAT_SECRET_KEY}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
