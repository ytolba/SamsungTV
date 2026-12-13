import { Platform } from "react-native";
import { ENV } from "./env";

/**
 * StrictMommy is a subscription app with a hard paywall and a free trial.
 *
 * App Store rules this setup follows (see docs/APP_STORE.md for the full list):
 *  - 3.1.1: every purchase is a real Apple In-App Purchase (RevenueCat wraps
 *    StoreKit; it never takes the payment itself).
 *  - 3.1.2: auto-renewing subscriptions with the price as the most prominent
 *    figure, the trial length and what's charged after it, how to cancel,
 *    Restore Purchases, and links to the Terms of Use (EULA) and Privacy Policy
 *    on the paywall itself.
 *  - The trial is only promised to people who are eligible for it (Apple only
 *    gives an introductory offer once per subscription group).
 *  - 5.1.1(v): no account is needed to subscribe.
 *  - Urgent warning signs and crisis numbers stay reachable from the paywall:
 *    safety information is never locked.
 */

/**
 * Entitlement id in RevenueCat → Entitlements. Must match exactly, and must
 * match PREMIUM_ENTITLEMENT in worker/src/config.ts (the webhook uses it to
 * decide who may call the AI endpoints).
 */
export const PREMIUM_ENTITLEMENT = "premium";

/** Package identifiers we look for, then RevenueCat's built-in ones, then package type. */
export const PACKAGE_IDS = { monthly: "monthly", yearly: "yearly" } as const;
export const RC_PACKAGE_IDS = { monthly: "$rc_monthly", yearly: "$rc_annual" } as const;

/** App Store Connect product ids (one subscription group, "StrictMommy Premium"). */
export const PRODUCT_IDS = {
  monthly: "strictmommy_premium_monthly",
  yearly: "strictmommy_premium_yearly",
} as const;

/** null = whichever offering is "current" in the RevenueCat dashboard. */
export const OFFERING_ID: string | null = null;

/**
 * Fallback copy used only before offerings load or in the web preview. The
 * real price, trial length and currency always come from StoreKit.
 */
export const FALLBACK_TRIAL_DAYS = 7;

export function resolveRevenueCatKey(): string | null {
  const key = Platform.OS === "ios" ? ENV.revenueCatIosKey : Platform.OS === "android" ? ENV.revenueCatAndroidKey : null;
  if (!key) return null;
  // Public SDK keys only. A secret key in the client is a serious leak.
  if (key.startsWith("sk_")) {
    console.warn("[StrictMommy] A RevenueCat SECRET key was configured in the app. Use the public SDK key (appl_ / goog_).");
    return null;
  }
  return key;
}

/** Apple's standard EULA. Used as the Terms of Use unless you host your own. */
export const APPLE_STANDARD_EULA = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

export const LEGAL_URLS = {
  terms: ENV.legalBaseUrl ? `${ENV.legalBaseUrl}/terms` : APPLE_STANDARD_EULA,
  privacy: ENV.legalBaseUrl ? `${ENV.legalBaseUrl}/privacy` : "strictmommy://privacy",
  manageSubscriptions: Platform.OS === "ios" ? "https://apps.apple.com/account/subscriptions" : "https://play.google.com/store/account/subscriptions",
};
