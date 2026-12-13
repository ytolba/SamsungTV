/**
 * Bindings and configuration.
 *
 * Secrets (set with `npx wrangler secret put NAME`, never in wrangler.toml or git):
 *   JWT_SECRET                 64+ random hex chars; signs session tokens.
 *   DATA_ENCRYPTION_KEY        64 hex chars (32 bytes); AES-GCM key for backups and Apple tokens.
 *   ANTHROPIC_API_KEY          Claude API key. Without it, AI endpoints answer 503 "not configured".
 *   REVENUECAT_WEBHOOK_SECRET  The Authorization header value set on the RevenueCat webhook.
 *   REVENUECAT_SECRET_KEY      Optional. RevenueCat secret API key (sk_...): live entitlement
 *                              checks when the webhook hasn't arrived yet, and deleting the
 *                              customer record on account deletion.
 *   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY
 *                              Optional. Sign in with Apple key (.p8 contents) so we can revoke
 *                              tokens on account deletion (App Store 5.1.1(v)).
 */
export interface Env {
  DB: D1Database;

  APP_BUNDLE_ID: string;
  PREMIUM_ENTITLEMENT: string;
  AI_MODEL: string;
  AI_EFFORT_ASK: string;
  AI_EFFORT_SCAN: string;
  AI_DAILY_ASK_LIMIT: string;
  AI_DAILY_SCAN_LIMIT: string;
  SUPPORT_EMAIL: string;

  JWT_SECRET?: string;
  DATA_ENCRYPTION_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  REVENUECAT_WEBHOOK_SECRET?: string;
  REVENUECAT_SECRET_KEY?: string;
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
}

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export function effortOf(v: string | undefined, fallback: Effort): Effort {
  return v === "low" || v === "medium" || v === "high" || v === "xhigh" || v === "max" ? v : fallback;
}
