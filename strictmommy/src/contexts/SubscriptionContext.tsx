import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  LOG_LEVEL,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesError,
  type PurchasesOffering,
  type PurchasesPackage,
} from "react-native-purchases";
import { OFFERING_ID, PACKAGE_IDS, PREMIUM_ENTITLEMENT, RC_PACKAGE_IDS, resolveRevenueCatKey } from "../config/monetization";
import { ENV } from "../config/env";
import { useAccount } from "./AccountContext";

/**
 * Subscription state from RevenueCat (a wrapper over Apple StoreKit: every
 * purchase is a real In-App Purchase). The app is fully gated on the
 * "premium" entitlement. The server re-checks the entitlement itself (from the
 * RevenueCat webhook) before any AI call, so the client is never the only gate.
 */

export type Plan = "yearly" | "monthly";

export type PlanInfo = {
  plan: Plan;
  pkg: PurchasesPackage;
  /** e.g. "$59.99" */
  price: string;
  /** e.g. "$5.00" per month for yearly plans */
  perMonth: string | null;
  /** Free trial length, only when the store says she's eligible. */
  trial: { days: number; label: string } | null;
  /** Savings vs paying monthly for a year, as a whole percent. */
  savePercent: number | null;
};

type Status = "loading" | "ready" | "unavailable";

export type PurchaseOutcome = { ok: boolean; cancelled?: boolean; error?: string };

type Ctx = {
  status: Status;
  isPremium: boolean;
  /** Why we unlocked without a purchase (development and web preview only). */
  previewUnlocked: boolean;
  plans: PlanInfo[];
  managementURL: string | null;
  expiresAt: string | null;
  willRenew: boolean;
  periodType: string | null;
  purchase: (plan: PlanInfo) => Promise<PurchaseOutcome>;
  restore: () => Promise<PurchaseOutcome & { found?: boolean }>;
  refresh: () => Promise<void>;
  unlockPreview: () => void;
};

const SubscriptionContext = createContext<Ctx | undefined>(undefined);

/** Web previews can be unlocked with EXPO_PUBLIC_WEB_PREVIEW=1. Web is never shipped to customers. */
const WEB_PREVIEW = Platform.OS === "web" && process.env.EXPO_PUBLIC_WEB_PREVIEW === "1";

function findPackage(offering: PurchasesOffering | null, plan: Plan): PurchasesPackage | undefined {
  if (!offering) return undefined;
  const all = offering.availablePackages;
  const type = plan === "monthly" ? PACKAGE_TYPE.MONTHLY : PACKAGE_TYPE.ANNUAL;
  return (
    all.find((p) => p.identifier === PACKAGE_IDS[plan]) ??
    all.find((p) => p.identifier === RC_PACKAGE_IDS[plan]) ??
    (plan === "monthly" ? offering.monthly : offering.annual) ??
    all.find((p) => p.packageType === type) ??
    undefined
  );
}

function trialDays(unit: string, n: number): number {
  switch (unit) {
    case "DAY":
      return n;
    case "WEEK":
      return n * 7;
    case "MONTH":
      return n * 30;
    case "YEAR":
      return n * 365;
    default:
      return 0;
  }
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function describePurchaseError(error: unknown): PurchaseOutcome {
  const e = error as Partial<PurchasesError> & { userCancelled?: boolean };
  if (e?.userCancelled) return { ok: false, cancelled: true };
  switch (e?.code) {
    case PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR:
      return { ok: false, cancelled: true };
    case PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR:
      return { ok: false, error: "Your payment is waiting for approval (for example, Ask to Buy). StrictMommy unlocks as soon as it's approved." };
    case PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR:
      return { ok: false, error: "You're already subscribed. Tap Restore Purchases." };
    case PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR:
      return { ok: false, error: "Purchases aren't allowed on this device. Check Screen Time restrictions." };
    case PURCHASES_ERROR_CODE.NETWORK_ERROR:
    case PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR:
      return { ok: false, error: "You appear to be offline. Reconnect and try again." };
    case PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR:
      return { ok: false, error: "The App Store is having trouble right now. Please try again in a moment." };
    case PURCHASES_ERROR_CODE.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR:
      return { ok: false, error: "That plan isn't available in your App Store region." };
    default:
      return { ok: false, error: "Something went wrong with the purchase. You haven't been charged. Please try again." };
  }
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  const [status, setStatus] = useState<Status>("loading");
  const [info, setInfo] = useState<CustomerInfo | null>(null);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [eligible, setEligible] = useState<Record<string, boolean>>({});
  const [previewUnlocked, setPreviewUnlocked] = useState(ENV.devUnlock);
  const configured = useRef(false);

  const loadOfferings = useCallback(async () => {
    try {
      const all = await Purchases.getOfferings();
      const off = (OFFERING_ID ? all.all[OFFERING_ID] : all.current) ?? null;
      setOffering(off);
      const ids = (off?.availablePackages ?? []).map((p) => p.product.identifier);
      if (ids.length && Platform.OS === "ios") {
        const res = await Purchases.checkTrialOrIntroductoryPriceEligibility(ids);
        setEligible(Object.fromEntries(Object.entries(res).map(([id, v]) => [id, v.status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE])));
      } else if (ids.length) {
        // Google Play only offers the free trial to eligible users, so a listed intro offer means eligible.
        setEligible(Object.fromEntries((off?.availablePackages ?? []).map((p) => [p.product.identifier, !!p.product.introPrice])));
      }
    } catch {
      // Offerings unavailable (no products approved yet, or offline). The paywall explains.
    }
  }, []);

  // Configure once we know the user id.
  useEffect(() => {
    if (!account.ready || !account.userId || configured.current) return;
    const key = resolveRevenueCatKey();
    if (!key) {
      setStatus("unavailable");
      return;
    }
    configured.current = true;
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN).catch(() => undefined);
    Purchases.configure({ apiKey: key, appUserID: account.userId });
    const listener = (ci: CustomerInfo) => setInfo(ci);
    Purchases.addCustomerInfoUpdateListener(listener);
    (async () => {
      try {
        setInfo(await Purchases.getCustomerInfo());
      } catch {
        // offline: entitlement cache in the SDK covers most cases
      }
      await loadOfferings();
      setStatus("ready");
    })();
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [account.ready, account.userId, loadOfferings]);

  // When Sign in with Apple finds an existing account, move RevenueCat to it.
  useEffect(() => {
    account.onUserChanged.current = (uid) => {
      if (!configured.current) return;
      Purchases.logIn(uid)
        .then((r) => setInfo(r.customerInfo))
        .catch(() => undefined);
    };
  }, [account.onUserChanged]);

  const ent = info?.entitlements.active[PREMIUM_ENTITLEMENT];
  const isPremium = !!ent || previewUnlocked || WEB_PREVIEW_UNLOCKED.current;

  const plans = useMemo<PlanInfo[]>(() => {
    const out: PlanInfo[] = [];
    const monthly = findPackage(offering, "monthly");
    for (const plan of ["yearly", "monthly"] as Plan[]) {
      const pkg = findPackage(offering, plan);
      if (!pkg) continue;
      const prod = pkg.product;
      const intro = prod.introPrice;
      const isFreeTrial = !!intro && intro.price === 0;
      const days = intro ? trialDays(intro.periodUnit, intro.periodNumberOfUnits) : 0;
      const trial =
        isFreeTrial && eligible[prod.identifier] && days > 0
          ? { days, label: days % 7 === 0 && days >= 7 ? `${days / 7}-week` : `${days}-day` }
          : null;
      const perMonth = plan === "yearly" ? prod.pricePerMonthString ?? money(prod.price / 12, prod.currencyCode) : null;
      const savePercent = plan === "yearly" && monthly ? Math.round((1 - prod.price / (monthly.product.price * 12)) * 100) : null;
      out.push({ plan, pkg, price: prod.priceString, perMonth, trial, savePercent: savePercent && savePercent > 0 ? savePercent : null });
    }
    return out;
  }, [eligible, offering]);

  const purchase = useCallback(async (p: PlanInfo): Promise<PurchaseOutcome> => {
    try {
      const res = await Purchases.purchasePackage(p.pkg);
      setInfo(res.customerInfo);
      return res.customerInfo.entitlements.active[PREMIUM_ENTITLEMENT] ? { ok: true } : { ok: false, error: "The purchase went through but isn't active yet. Tap Restore Purchases in a moment." };
    } catch (e) {
      return describePurchaseError(e);
    }
  }, []);

  const restore = useCallback(async () => {
    if (!configured.current) return { ok: false, error: "Purchases aren't available on this device." };
    try {
      const ci = await Purchases.restorePurchases();
      setInfo(ci);
      const found = !!ci.entitlements.active[PREMIUM_ENTITLEMENT];
      return { ok: found, found, error: found ? undefined : "We couldn't find an active StrictMommy subscription for this Apple ID." };
    } catch (e) {
      return describePurchaseError(e);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!configured.current) return;
    try {
      setInfo(await Purchases.getCustomerInfo());
      await loadOfferings();
    } catch {
      // ignore
    }
  }, [loadOfferings]);

  const value = useMemo<Ctx>(
    () => ({
      status,
      isPremium,
      previewUnlocked: previewUnlocked || WEB_PREVIEW_UNLOCKED.current,
      plans,
      managementURL: info?.managementURL ?? null,
      expiresAt: ent?.expirationDate ?? null,
      willRenew: !!ent?.willRenew,
      periodType: ent?.periodType ?? null,
      purchase,
      restore,
      refresh,
      unlockPreview: () => {
        if (ENV.devUnlock || WEB_PREVIEW) {
          WEB_PREVIEW_UNLOCKED.current = true;
          setPreviewUnlocked(true);
        }
      },
    }),
    [ent, info, isPremium, plans, previewUnlocked, purchase, refresh, restore, status]
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

/** Holds the web-preview unlock across re-renders without persisting it. */
const WEB_PREVIEW_UNLOCKED = { current: false };

export const canPreviewUnlock = () => ENV.devUnlock || WEB_PREVIEW;

export function useSubscription() {
  const v = useContext(SubscriptionContext);
  if (!v) throw new Error("useSubscription must be used inside SubscriptionProvider");
  return v;
}
