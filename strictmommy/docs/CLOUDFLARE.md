# Backend on Cloudflare (Workers + D1)

StrictMommy's server is a single Cloudflare Worker in `worker/` with a D1 (SQLite) database. It replaces Firebase/Supabase. It is small, cheap (the free plan covers early launch), and every secret stays server-side.

What it does:

| Route | Purpose |
| --- | --- |
| `GET /privacy`, `/terms`, `/support`, `/` | Public pages for App Store Connect (same text as in the app) |
| `POST /v1/auth/device` | Anonymous sign-in: device id + 256-bit secret → 30-day session token |
| `POST /v1/auth/apple` | Link Sign in with Apple (restore on a new iPhone) |
| `GET /v1/me` | Premium, backup and AI-usage status |
| `GET/PUT/DELETE /v1/backup` | Encrypted backup (AES-256-GCM at rest, last write wins, 409 on a newer backup) |
| `DELETE /v1/account` | Deletes everything, revokes the Apple token, deletes the RevenueCat customer |
| `POST /v1/ai/ask`, `/v1/ai/scan`, `/v1/ai/feedback` | AI features (premium, rate-limited). See `docs/AI.md` |
| `POST /v1/webhooks/revenuecat` | Subscription events → `entitlements` table |
| Cron (daily) | Prunes AI logs after 30 days, usage counters after 7, feedback after 1 year, backups after 24 months idle |

## One-time setup (about 15 minutes)

You need a Cloudflare account and Node 20+.

```sh
cd worker
npm install
npx wrangler login

# 1. Database
npx wrangler d1 create strictmommy
#    Copy the printed database_id into wrangler.toml → [[d1_databases]] database_id
npm run db:migrate          # applies migrations/0001_init.sql to the remote database

# 2. Secrets (each command prompts for the value; nothing goes in git)
openssl rand -hex 32 | npx wrangler secret put JWT_SECRET
openssl rand -hex 32 | npx wrangler secret put DATA_ENCRYPTION_KEY
npx wrangler secret put REVENUECAT_WEBHOOK_SECRET   # any long random string; paste the same into RevenueCat
npx wrangler secret put REVENUECAT_SECRET_KEY       # optional: RevenueCat secret API key (sk_...)
npx wrangler secret put ANTHROPIC_API_KEY           # when you have it; see docs/AI.md

# 3. Deploy
npm run deploy
#    → https://strictmommy-api.<your-subdomain>.workers.dev
curl https://strictmommy-api.<your-subdomain>.workers.dev/health
```

**Back up `DATA_ENCRYPTION_KEY` in your password manager.** Without it, existing backups can't be decrypted. Changing `JWT_SECRET` only signs everyone out silently, and the app signs back in on its own.

### Sign in with Apple token revocation (5.1.1(v))

Apple wants the Sign in with Apple token revoked when an account is deleted. In the Apple Developer portal, go to Certificates, IDs & Profiles → Keys → **+**, enable *Sign in with Apple*, choose the App ID `com.strictmommy.app`, and download the `.p8` **once**.

```sh
npx wrangler secret put APPLE_TEAM_ID       # 10-character Team ID
npx wrangler secret put APPLE_KEY_ID        # Key ID of the .p8
npx wrangler secret put APPLE_PRIVATE_KEY   # paste the full .p8 contents, including BEGIN/END lines
```

Never commit the `.p8` (it's in `.gitignore`) and never paste it into chat or tickets. Without these three secrets, linking still works; deletion just can't revoke the Apple token.

### Custom domain (recommended before launch)

In Workers & Pages → strictmommy-api → Settings → Domains & Routes, add `api.strictmommy.com` (or `api.strictlyinc.com/...`). Then set it in the app (below) and in App Store Connect (Privacy, Terms and Support URLs).

## Point the app at it

In the app's `.env`, or in the EAS environment variables for production builds:

```
EXPO_PUBLIC_API_URL=https://api.strictmommy.com
```

Privacy, Terms and Support links then use `{API}/privacy` and so on. To host them elsewhere, set `EXPO_PUBLIC_LEGAL_BASE_URL`. With no API URL, the app runs fully offline: backup and AI show "not available", and everything else works.

## Local development

```sh
cd worker
cp .dev.vars.example .dev.vars   # fill in throwaway values
npm run db:migrate:local
npm run dev                      # http://localhost:8787
```

## Checks

```sh
npm run typecheck   # strict TypeScript against Workers types
npm test            # 15 tests: crypto, webhooks, AI request shape against a mock Claude API, limits, refusals, legal pages
npm run build:check # bundles exactly as deploy would (dry run)
```

## Configuration (`wrangler.toml` → `[vars]`, not secret)

| Var | Default | Meaning |
| --- | --- | --- |
| `APP_BUNDLE_ID` | `com.strictmommy.app` | Must match the iOS bundle id (Apple token audience) |
| `PREMIUM_ENTITLEMENT` | `premium` | RevenueCat entitlement identifier |
| `AI_MODEL` | `claude-opus-5-5` | Claude model for Ask and Scan |
| `AI_EFFORT_ASK` / `AI_EFFORT_SCAN` | `medium` / `low` | Reasoning effort per feature |
| `AI_DAILY_ASK_LIMIT` / `AI_DAILY_SCAN_LIMIT` | `40` / `20` | Per-user daily caps (abuse protection) |
| `SUPPORT_EMAIL` | `getstrictly@gmail.com` | Shown on `/support` |

## Data and privacy

- Backups are AES-256-GCM encrypted with `DATA_ENCRYPTION_KEY` before they reach D1. The Apple refresh token is encrypted the same way.
- AI requests are never stored. `ai_log` keeps only time, feature, model, status and token counts, for 30 days.
- `DELETE /v1/account` removes every row for the user across all tables.
- No analytics, no third-party scripts, no cookies.
