import type { Env } from "./env";
import { HttpError } from "./http";
import { decodeJwt, decryptText, encryptText, sha256Hex, signES256, signSession, verifyRS256, verifySession, type Jwk } from "./crypto";

/**
 * Accounts.
 *
 * Device auth: each install sends a random device id + 256-bit secret. The
 * first call creates a user whose id equals the device id (that id is also the
 * RevenueCat app user id). Later calls must present the same secret.
 *
 * Sign in with Apple links an Apple account to the user, so a new phone can
 * find the same account. We request no name or email scopes.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Session = { userId: string; deviceId: string };

function jwtSecret(env: Env): string {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw new HttpError(503, "not_configured", "The server isn't fully set up yet.");
  return env.JWT_SECRET;
}

export async function requireSession(req: Request, env: Env): Promise<Session> {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const claims = token ? await verifySession(token, jwtSecret(env)) : null;
  if (!claims) throw new HttpError(401, "unauthorized", "Please reopen the app and try again.");
  return { userId: claims.sub, deviceId: claims.did };
}

export async function deviceAuth(env: Env, body: { deviceId?: string; secret?: string; platform?: string }) {
  const deviceId = String(body.deviceId ?? "");
  const secret = String(body.secret ?? "");
  if (!UUID.test(deviceId) || !/^[0-9a-f]{64}$/i.test(secret)) throw new HttpError(400, "bad_request", "Invalid device credentials.");
  const hash = await sha256Hex(`${deviceId}:${secret}`);
  const now = Date.now();
  const device = await env.DB.prepare("SELECT user_id, secret_hash FROM devices WHERE id = ?").bind(deviceId).first<{ user_id: string; secret_hash: string }>();

  let userId: string;
  if (device) {
    if (device.secret_hash !== hash) throw new HttpError(401, "unauthorized", "Device credentials don't match.");
    userId = device.user_id;
    await env.DB.batch([
      env.DB.prepare("UPDATE devices SET last_seen_at = ? WHERE id = ?").bind(now, deviceId),
      env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").bind(now, userId),
    ]);
  } else {
    // New install: the user id is the device id. Refuse ids that already belong to someone.
    const taken = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(deviceId).first();
    if (taken) throw new HttpError(409, "conflict", "Please reinstall the app.");
    userId = deviceId;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, created_at, last_seen_at) VALUES (?, ?, ?)").bind(userId, now, now),
      env.DB.prepare("INSERT INTO devices (id, user_id, secret_hash, platform, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)").bind(
        deviceId, userId, hash, String(body.platform ?? "").slice(0, 16), now, now
      ),
    ]);
  }
  return { userId, token: await signSession({ sub: userId, did: deviceId }, jwtSecret(env)) };
}

// ---------------------------------------------------------------- Apple

const APPLE_ISS = "https://appleid.apple.com";
let jwksCache: { keys: Jwk[]; at: number } | null = null;

async function appleKeys(): Promise<Jwk[]> {
  if (jwksCache && Date.now() - jwksCache.at < 6 * 3600_000) return jwksCache.keys;
  const res = await fetch(`${APPLE_ISS}/auth/keys`);
  if (!res.ok) throw new HttpError(502, "apple_unavailable", "Apple sign-in is unavailable right now.");
  const { keys } = (await res.json()) as { keys: Jwk[] };
  jwksCache = { keys, at: Date.now() };
  return keys;
}

export async function verifyAppleIdentityToken(token: string, bundleId: string, now = Date.now(), keys?: Jwk[]): Promise<{ sub: string; email: string | null }> {
  const decoded = decodeJwt(token);
  if (!decoded || decoded.header.alg !== "RS256") throw new HttpError(401, "apple_invalid", "Apple sign-in couldn't be verified.");
  const jwk = (keys ?? (await appleKeys())).find((k) => k.kid === decoded.header.kid);
  if (!jwk || !(await verifyRS256(token, jwk))) throw new HttpError(401, "apple_invalid", "Apple sign-in couldn't be verified.");
  const p = decoded.payload as { iss?: string; aud?: string; exp?: number; sub?: string; email?: string };
  if (p.iss !== APPLE_ISS || p.aud !== bundleId || !p.sub || !p.exp || p.exp * 1000 < now) {
    throw new HttpError(401, "apple_invalid", "Apple sign-in couldn't be verified.");
  }
  return { sub: p.sub, email: p.email ?? null };
}

function appleConfigured(env: Env) {
  return !!(env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}

async function appleClientSecret(env: Env): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  return signES256(
    { kid: env.APPLE_KEY_ID },
    { iss: env.APPLE_TEAM_ID, iat, exp: iat + 300, aud: APPLE_ISS, sub: env.APP_BUNDLE_ID },
    env.APPLE_PRIVATE_KEY!
  );
}

/** Exchanges the one-time authorization code for a refresh token, kept only to revoke on deletion. */
async function exchangeAppleCode(env: Env, code: string): Promise<string | null> {
  if (!appleConfigured(env) || !code) return null;
  const res = await fetch(`${APPLE_ISS}/auth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.APP_BUNDLE_ID, client_secret: await appleClientSecret(env), code, grant_type: "authorization_code" }),
  });
  if (!res.ok) return null;
  const j = (await res.json()) as { refresh_token?: string };
  return j.refresh_token ?? null;
}

export async function revokeApple(env: Env, encryptedRefreshToken: string | null): Promise<boolean> {
  if (!encryptedRefreshToken || !appleConfigured(env) || !env.DATA_ENCRYPTION_KEY) return false;
  try {
    const token = await decryptText(encryptedRefreshToken, env.DATA_ENCRYPTION_KEY);
    const res = await fetch(`${APPLE_ISS}/auth/revoke`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.APP_BUNDLE_ID, client_secret: await appleClientSecret(env), token, token_type_hint: "refresh_token" }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function appleSignIn(env: Env, session: Session, body: { identityToken?: string; authorizationCode?: string }) {
  if (!body.identityToken) throw new HttpError(400, "bad_request", "Missing Apple identity token.");
  const apple = await verifyAppleIdentityToken(body.identityToken, env.APP_BUNDLE_ID);
  const now = Date.now();
  const existing = await env.DB.prepare("SELECT id FROM users WHERE apple_sub = ?").bind(apple.sub).first<{ id: string }>();

  let userId = session.userId;
  if (existing && existing.id !== session.userId) {
    // This Apple ID already has an account: move this device onto it.
    userId = existing.id;
    await env.DB.prepare("UPDATE devices SET user_id = ?, last_seen_at = ? WHERE id = ?").bind(userId, now, session.deviceId).run();
  } else if (!existing) {
    await env.DB.prepare("UPDATE users SET apple_sub = ?, email = COALESCE(?, email) WHERE id = ?").bind(apple.sub, apple.email, userId).run();
  }

  const refresh = await exchangeAppleCode(env, body.authorizationCode ?? "");
  if (refresh && env.DATA_ENCRYPTION_KEY) {
    await env.DB.prepare("UPDATE users SET apple_refresh_token = ? WHERE id = ?").bind(await encryptText(refresh, env.DATA_ENCRYPTION_KEY), userId).run();
  }
  const row = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first<{ email: string | null }>();
  return { userId, email: row?.email ?? null, token: await signSession({ sub: userId, did: session.deviceId }, jwtSecret(env)) };
}
