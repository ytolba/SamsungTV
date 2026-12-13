import { CONTACT_EMAIL } from "../legal/documents";

/**
 * Build-time configuration. Expo inlines EXPO_PUBLIC_* variables at build time
 * (set them in .env locally, or as EAS environment variables). Only public
 * values belong here: never a secret key. Secrets (the AI key, RevenueCat
 * webhook secret, Apple keys) live in Cloudflare Worker secrets only.
 */

function clean(v: string | undefined): string | null {
  const t = (v ?? "").trim();
  return t ? t.replace(/\/+$/, "") : null;
}

export const ENV = {
  /** StrictMommy Cloudflare Worker, e.g. https://api.strictmommy.com. Null runs the app fully offline. */
  apiUrl: clean(process.env.EXPO_PUBLIC_API_URL),
  /** Where /privacy and /terms are hosted. Defaults to the API (the Worker serves both). */
  legalBaseUrl: clean(process.env.EXPO_PUBLIC_LEGAL_BASE_URL) ?? clean(process.env.EXPO_PUBLIC_API_URL),
  revenueCatIosKey: clean(process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY),
  revenueCatAndroidKey: clean(process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY),
  supportEmail: clean(process.env.EXPO_PUBLIC_SUPPORT_EMAIL) ?? CONTACT_EMAIL,
  /**
   * Development only: unlock the app without a subscription when RevenueCat
   * isn't configured (web previews, Expo Go). Ignored in production builds.
   */
  devUnlock: __DEV__ && process.env.EXPO_PUBLIC_DEV_UNLOCK === "1",
};
