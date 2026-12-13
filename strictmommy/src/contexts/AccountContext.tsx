import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as AppleAuthentication from "expo-apple-authentication";
import { secureGet, secureSet } from "../lib/secureStorage";
import { ApiError, apiConfigured, apiFetch } from "../lib/api";

/**
 * Accounts are optional and invisible by default.
 *
 * Each install gets a random device id and secret (Keychain). The user id
 * starts equal to the device id, and it is also the RevenueCat app user id, so
 * purchases, the subscription webhook and AI access all line up without the
 * user ever making an account (App Store 5.1.1(v): no sign-in to subscribe).
 *
 * If she turns on backup she can also Sign in with Apple, which lets a new
 * phone find the same account. Delete account (5.1.1(v)) removes everything on
 * the server and revokes the Apple token.
 */

const K = { deviceId: "sm.deviceId", secret: "sm.deviceSecret", userId: "sm.userId", token: "sm.token" };
const PREFS_KEY = "strictmommy:account:v1";

export type AccountPrefs = {
  backupEnabled: boolean;
  appleLinked: boolean;
  email: string | null;
  lastBackupAt: number | null;
  /** The server holds a newer backup from another phone; auto-backup pauses until she chooses. */
  backupConflict: boolean;
};
type Prefs = AccountPrefs;
const DEFAULT_PREFS: Prefs = { backupEnabled: false, appleLinked: false, email: null, lastBackupAt: null, backupConflict: false };

type Ctx = {
  ready: boolean;
  /** RevenueCat app user id and server user id. */
  userId: string | null;
  serverAvailable: boolean;
  prefs: Prefs;
  appleAvailable: boolean;
  /** A valid session token, creating the server account on first use. Null when offline. */
  getToken: () => Promise<string | null>;
  signInWithApple: () => Promise<{ ok: boolean; switchedUser?: boolean; error?: string }>;
  setBackupEnabled: (on: boolean) => void;
  markBackedUp: (at: number) => void;
  markBackupConflict: (on: boolean) => void;
  /** Deletes the server account. The caller also clears local data. */
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  /** Called when the server says the account now lives under another user id. */
  onUserChanged: React.MutableRefObject<((userId: string) => void) | null>;
};

const AccountContext = createContext<Ctx | undefined>(undefined);

function tokenExpiresAt(token: string): number {
  try {
    const payload = token.split(".")[1];
    const json = JSON.parse(decodeBase64Url(payload)) as { exp?: number };
    return (json.exp ?? 0) * 1000;
  } catch {
    return 0;
  }
}

function decodeBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  // Hermes (React Native 0.74+) and browsers both provide atob.
  return atob(b64);
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const secret = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const onUserChanged = useRef<((userId: string) => void) | null>(null);
  const inflight = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    (async () => {
      let id = await secureGet(K.deviceId);
      let sec = await secureGet(K.secret);
      if (!id || !sec) {
        id = Crypto.randomUUID();
        const bytes = await Crypto.getRandomBytesAsync(32);
        sec = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        await secureSet(K.deviceId, id);
        await secureSet(K.secret, sec);
      }
      secret.current = sec;
      token.current = await secureGet(K.token);
      const uid = (await secureGet(K.userId)) ?? id;
      setDeviceId(id);
      setUserId(uid);
      try {
        const raw = await AsyncStorage.getItem(PREFS_KEY);
        if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) });
      } catch {
        // defaults
      }
      if (Platform.OS === "ios") setAppleAvailable(await AppleAuthentication.isAvailableAsync().catch(() => false));
      setReady(true);
    })();
  }, []);

  const savePrefs = useCallback((next: Prefs) => {
    setPrefs(next);
    AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const adoptSession = useCallback(async (res: { token: string; userId: string }) => {
    token.current = res.token;
    await secureSet(K.token, res.token);
    if (res.userId && res.userId !== userId) {
      await secureSet(K.userId, res.userId);
      setUserId(res.userId);
      onUserChanged.current?.(res.userId);
    }
  }, [userId]);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!apiConfigured() || !deviceId || !secret.current) return null;
    if (token.current && tokenExpiresAt(token.current) - Date.now() > 5 * 60_000) return token.current;
    if (inflight.current) return inflight.current;
    inflight.current = (async () => {
      try {
        const res = await apiFetch<{ token: string; userId: string }>("/v1/auth/device", {
          body: { deviceId, secret: secret.current, platform: Platform.OS },
        });
        await adoptSession(res);
        return res.token;
      } catch {
        return null;
      } finally {
        inflight.current = null;
      }
    })();
    return inflight.current;
  }, [adoptSession, deviceId]);

  const signInWithApple = useCallback(async () => {
    try {
      const t = await getToken();
      if (!t) return { ok: false, error: "Backup isn't available right now. Check your connection." };
      // No name or email requested: we don't need them (data minimisation).
      const cred = await AppleAuthentication.signInAsync({ requestedScopes: [] });
      if (!cred.identityToken) return { ok: false, error: "Apple didn't return a sign-in token. Please try again." };
      const before = userId;
      const res = await apiFetch<{ token: string; userId: string; email: string | null }>("/v1/auth/apple", {
        token: t,
        body: { identityToken: cred.identityToken, authorizationCode: cred.authorizationCode },
      });
      await adoptSession(res);
      savePrefs({ ...prefs, appleLinked: true, backupEnabled: true, email: res.email });
      return { ok: true, switchedUser: !!before && res.userId !== before };
    } catch (e) {
      if ((e as { code?: string })?.code === "ERR_REQUEST_CANCELED") return { ok: false };
      return { ok: false, error: e instanceof ApiError ? e.message : "Sign in with Apple didn't finish. Please try again." };
    }
  }, [adoptSession, getToken, prefs, savePrefs, userId]);

  const deleteAccount = useCallback(async () => {
    try {
      if (apiConfigured()) {
        const t = await getToken();
        if (t) await apiFetch("/v1/account", { method: "DELETE", token: t });
      }
      // Start fresh: new device identity, no token, default prefs.
      const id = Crypto.randomUUID();
      const bytes = await Crypto.getRandomBytesAsync(32);
      const sec = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      await secureSet(K.deviceId, id);
      await secureSet(K.secret, sec);
      await secureSet(K.userId, null);
      await secureSet(K.token, null);
      secret.current = sec;
      token.current = null;
      setDeviceId(id);
      setUserId(id);
      onUserChanged.current?.(id);
      savePrefs(DEFAULT_PREFS);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof ApiError ? e.message : "We couldn't reach the server. Try again when you're online." };
    }
  }, [getToken, savePrefs]);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      userId,
      serverAvailable: apiConfigured(),
      prefs,
      appleAvailable,
      getToken,
      signInWithApple,
      setBackupEnabled: (on) => savePrefs({ ...prefs, backupEnabled: on }),
      markBackedUp: (at) => savePrefs({ ...prefs, lastBackupAt: at, backupConflict: false }),
      markBackupConflict: (on) => savePrefs({ ...prefs, backupConflict: on }),
      deleteAccount,
      onUserChanged,
    }),
    [appleAvailable, deleteAccount, getToken, prefs, ready, savePrefs, signInWithApple, userId]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const v = useContext(AccountContext);
  if (!v) throw new Error("useAccount must be used inside AccountProvider");
  return v;
}
