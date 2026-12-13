# Subscriptions: RevenueCat + App Store (hard paywall, free trial)

StrictMommy uses a **hard paywall**. After onboarding, she starts a free trial or subscribes before reaching the app. Urgent warning signs stay free on the paywall, and nothing about safety is locked behind it.

## 1. App Store Connect

Create one subscription group, **StrictMommy Premium**, with two auto-renewable products:

| Product ID | Duration | Suggested price | Intro offer |
| --- | --- | --- | --- |
| `strictmommy_premium_yearly` | 1 year | $39.99 | **Free trial, 1 week** (new subscribers) |
| `strictmommy_premium_monthly` | 1 month | $9.99 | Optional |

Prices are your call. The paywall shows whatever StoreKit returns and works out "per month" and "save %" itself. Both products must be submitted with the first app version (`docs/APP_STORE.md` §8).

## 2. RevenueCat

1. Create a project, then add an **App Store** app with bundle id `com.strictmommy.app`. Upload an In-App Purchase key (.p8, App Store Connect → Users and Access → Integrations) **through RevenueCat's dashboard only**. Never commit it.
2. **Products:** import both product ids.
3. **Entitlement:** identifier **`premium`**. Attach both products.
4. **Offering:** mark one as **Current**, with packages `$rc_annual` (yearly) and `$rc_monthly` (monthly). To show a different offering, set `OFFERING_ID` in `src/config/monetization.ts`.
5. **API keys:** copy the **public** iOS SDK key (`appl_...`) into the app's environment:
   ```
   EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_xxx
   ```
   The app refuses to start Purchases with a secret key (`sk_...`), so one can never be bundled by mistake.
6. **Webhook:** Integrations → Webhooks →
   - URL: `https://<your-api>/v1/webhooks/revenuecat`
   - Authorization header: the exact value you set as `REVENUECAT_WEBHOOK_SECRET` in the Worker
   - Events: all, Production and Sandbox.
7. Optional: a **secret API key** (`sk_...`, v1) as the Worker secret `REVENUECAT_SECRET_KEY`. The server can then double-check premium status before the first webhook arrives, and delete the RevenueCat customer when she deletes her account.
8. App Store Server Notifications: in App Store Connect → App → App Information, paste the URL RevenueCat shows (Project settings → Apps → App Store).

## 3. How the app uses it

- **App user id** = the anonymous device account id (`AccountContext`). No sign-in is needed to buy (5.1.1(v)). If she later links Sign in with Apple on a new phone, the app calls `Purchases.logIn` with the existing account id.
- `SubscriptionContext` loads offerings, checks **trial eligibility** (iOS `checkTrialOrIntroductoryPriceEligibility`), and exposes `purchase`, `restore`, `refresh`.
- The paywall offers a trial **only when eligible**, and labels it with the real duration from StoreKit. It also shows: the billed price as the most prominent number, the auto-renew terms, **Restore Purchases**, **Terms of Use** and **Privacy Policy**. The optional "Remind me 2 days before my trial ends" schedules a local notification.
- The navigator gates on the `premium` entitlement: onboarding, then the paywall, then the app.
- The Worker gates AI on the same entitlement (webhook rows, with the REST API as a fallback).

## 4. Testing

- **Sandbox:** create a Sandbox tester (App Store Connect → Users and Access → Sandbox) and sign in under Settings → App Store → Sandbox Account on the device. A one-week trial lasts about 3 minutes in sandbox, so expiry is easy to test.
- **Web preview / Expo Go:** RevenueCat isn't available there. In development only, `EXPO_PUBLIC_DEV_UNLOCK=1` shows "Continue in preview mode (development only)" on the paywall. Production builds ignore it.
- Check: trial start → app unlocks; kill and reopen → stays unlocked; Restore after reinstall; let the sandbox subscription expire → paywall returns.
