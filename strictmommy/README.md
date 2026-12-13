# StrictMommy

StrictMommy is the pregnancy sister app to StrictlyFuel. It covers what's safe to eat, take, use and do while pregnant, the nutrients to eat for the baby's growth each week, and the markers to hit. Every verdict and number is cited.

Expo / React Native app (iOS first) + a Cloudflare Worker backend (D1) + RevenueCat subscriptions + Claude for Ask and Scan.

| Welcome | Today | Ask | Scan | Nutrients | Dark mode |
| --- | --- | --- | --- | --- | --- |
| ![](docs/screenshots/01-onboarding.png) | ![](docs/screenshots/03-today.png) | ![](docs/screenshots/04-ask.png) | ![](docs/screenshots/06-scan.png) | ![](docs/screenshots/05-nutrients.png) | ![](docs/screenshots/10-today-dark.png) |

Screenshots are from the web preview build driven against a mock API.

## Features

- **Animated onboarding** that gets her excited about the baby. It covers the baby growing week by week, the nutrient "building blocks", what's safe, and the markers. It then asks a few gentle questions and builds her plan, ending on how big the baby is this week ("Peanut is the size of a cucumber"), the focus nutrients and her healthy-gain range. Reduce Motion is respected.
- **Hard paywall with a free trial** (RevenueCat): eligibility-aware trial, a trial timeline, a reminder before it ends, and Restore, Terms and Privacy. Urgent warning signs stay free.
- **Today:** week, trimester and days to go; the baby's size and development; this week's 3 focus nutrients with progress; water; upcoming checkups; warning signs; an Ask bar and a Scan button.
- **Can I?:** 115+ cited entries across food, drinks, medicine, vaccines, beauty, activities and home, with verdicts (*Safe / Limit / Avoid / Ask your provider*), reasons and how-tos. Anything not listed goes to Ask or Scan.
- **Nutrients:** targets for 10 nutrients plus the caffeine limit, adjusted for teens, twins and vegetarian or vegan iron needs. It has a daily score, gap suggestions, upper-limit warnings (e.g. too much folic acid from supplements), and logging from 60+ foods, Scan, or a label.
- **Markers:** IOM 2009 weight-gain band, blood pressure (preeclampsia thresholds), glucose (ACOG targets and hypoglycemia), kick counter, and the screening checklist.
- **Ask (AI):** short answers grounded in the cited guide. Urgent symptoms are caught in code first, and there's a report button. **Scan (AI):** a meal to log, a label to log exactly, or a product to safety-check.
- **Account & data:** optional encrypted backup, Sign in with Apple to restore on a new phone, delete account, weekly baby-update notifications, and light or dark mode.
- **Science & sources:** every formula and its research, browsable in the app (`docs/ALGORITHMS.md`).

## Brand

- **Voice:** "Strict about what matters. Gentle on you." The app gives clear verdicts on safety, in a calm, encouraging tone. A shortfall shows in soft rose, never red; red is kept for genuine limits and urgent signs.
- **Logo:** one simple cream heart on a soft blush tile: calm and easy to look at. The wordmark is *Strict* upright plus *Mommy* in italic rose. Source: `src/components/Brand.tsx`. Icon, adaptive icon, splash and favicon are in `assets/`, regenerated with `node scripts/generate-icons.js assets`.
- **Type:** Fraunces SemiBold, a soft, warm serif, for headings, numbers and the wordmark; Nunito, a rounded and friendly sans, for UI and body text. Both come from `@expo-google-fonts` and load before the splash screen hides. `src/components/Text.tsx` applies them app-wide.
- **Colour:** warm cream paper, rose-peach accent (`#EFB3A6`), deep rose for accents on the page (`#A3405A`), sage secondary (`#9DB8A2`), and plum ink (`#3B2433`) instead of black. There's a matching aubergine dark mode. Every text pair meets WCAG AA (4.5:1) in both modes. Tokens are in `src/theme/theme.ts`.

## Docs

| Doc | What's in it |
| --- | --- |
| `docs/APP_STORE.md` | **Every App Store Connect answer**: age rating, privacy labels, review notes, subscriptions, export compliance, and the pregnancy-app rejection risks with how each is handled |
| `docs/CLOUDFLARE.md` | Backend setup and deploy (D1, secrets, Sign in with Apple revocation, custom domain) |
| `docs/REVENUECAT.md` | Products, entitlement, offering, webhook and sandbox testing |
| `docs/AI.md` | Turning on Ask and Scan with your Claude key, safety layers, cost, and switching models |
| `docs/ALGORITHMS.md` | Algorithm review: every formula, the fixes made, and citations |

## Layout

```
src/
  data/        safety, nutrients, foods, timeline, babySize, sources (48 citations), methods
  logic/       pregnancy, nutrition, markers, search (+ matchCatalog), redflags, units  ← pure, unit-tested
  onboarding/  OnboardingFlow (story + questions + plan reveal), Illustrations (animations)
  contexts/    Appearance, Pregnancy (local data), Account (device identity, Apple), Subscription (RevenueCat)
  screens/     Today, CanI, SafetyDetail, Nutrients, NutrientDetail, AddFood, Markers, KickCounter,
               Profile, Account, Ask, Scan, Paywall, Science, Legal
  components/  ui, Brand, Sources, ai/ (AiConsent, RedFlagCard, ReportSheet)
  lib/         api, ai, backup, notifications, BackgroundTasks, secureStorage, devicePrefs
  legal/       Privacy Policy + Terms (shown in the app and served by the Worker)
worker/        Cloudflare Worker: auth, backup, RevenueCat webhook, AI (Claude), legal pages, cron
tests/         app logic tests
```

## Run

```sh
npm install
cp .env.example .env      # optional: API URL and RevenueCat key
npm start                 # Expo; press i for iOS (dev client needed for purchases and Apple sign-in)
npm test                  # logic, data-integrity and citation tests
npm run typecheck
npm run check:links       # every cited source URL loads (run on your own machine)

cd worker && npm install && npm test && npm run typecheck
```

Without `EXPO_PUBLIC_API_URL`, the app runs fully offline (no backup or AI). Without RevenueCat keys, use `EXPO_PUBLIC_DEV_UNLOCK=1` in development to get past the paywall.

## Before you ship

1. **Clinical review** of `src/data/` by an OB or midwife (Apple 1.4.1).
2. Deploy the Worker and set its secrets (`docs/CLOUDFLARE.md`). Add the Claude key when ready (`docs/AI.md`).
3. Set up RevenueCat and App Store Connect products (`docs/REVENUECAT.md`).
4. Work through the checklist in `docs/APP_STORE.md` §14.
