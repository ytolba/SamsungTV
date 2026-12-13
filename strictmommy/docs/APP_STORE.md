# StrictMommy: App Store Connect Submission Answers

Prepared for StrictMommy iOS **1.0.0**, build **1**, bundle ID **`com.strictmommy.app`**. It follows the same structure as the StrictlyFuel answer sheet.

Values marked **OWNER INPUT** are private legal, contact or pricing decisions. They have to come from the account holder; don't invent them. Keep this file in step with `src/legal/documents.ts` (Privacy Policy and Terms) and `app.json` (privacy manifest).

---

## 0. Pregnancy-app review risks and how the build handles them

Apple looks harder at health apps, and harder still at pregnancy apps. Each known rejection reason is covered in the build:

| Guideline | What Apple checks | Where it's handled |
| --- | --- | --- |
| **1.4.1** Physical harm: medical info | Medical claims need sources; no dosing calculators; tell users to see a doctor | Every safety verdict, nutrient target and marker cites ACOG, CDC, FDA, NIH and others (`src/data/sources.ts`, Science screen). No medicine dosing beyond the standard label maximum. Disclaimers on Today, Nutrients and Profile, in AI answers and in onboarding ("promise" step). |
| **1.4.1** Emergencies | An app shouldn't delay urgent care | Warning signs are free, never behind the paywall (there's a "Worried about a symptom right now?" link on the paywall). Ask checks for urgent symptoms in code before any AI call and shows call-911/988 buttons. |
| **2.1** App completeness | The reviewer must reach every feature | No login. Sandbox purchase unlocks everything. AI works once the key is set (see §7 notes). |
| **3.1.1 / 3.1.2** Subscriptions | Price most prominent; trial terms; auto-renew text; Restore; Terms and Privacy links | `PaywallScreen.tsx`: the billed price is the largest text, "then $X/year" follows the trial, the trial shows only if StoreKit says she's eligible, plus a full auto-renew disclosure, Restore Purchases, Terms of Use and Privacy Policy. |
| **3.1.2(a)** Ongoing value | Subscriptions must give ongoing value | Weekly content, logging, markers, AI Q&A and Scan. |
| **4.8** Login services | Third-party login needs Sign in with Apple | There's no other login; Sign in with Apple is the only one, and it's optional. |
| **5.1.1(i)** Privacy policy | In ASC and in the app | Profile → Legal, paywall, onboarding; web at `/privacy`. |
| **5.1.1(ii)** Permission strings | Must say specifically why | Camera and Photos strings name Scan and its purpose (`app.json`). No Face ID or microphone strings (removed). |
| **5.1.1(v)** Account deletion | In-app deletion if accounts exist | Profile → Account & data → Delete account. It deletes server data, revokes the Sign in with Apple token, clears the phone, and explains how to cancel the subscription. |
| **5.1.1(v)** No forced account | Can't require an account to buy | Purchases use an anonymous id. No account is ever required. |
| **5.1.2(i)** Third-party AI | Disclose and get permission before sending personal data to AI | `AiConsent` names Anthropic (Claude), lists exactly what's sent and what isn't, and needs a tap to agree. It can be switched off any time (Account & data). |
| **5.1.3** Health data | No ads or marketing use; not in iCloud | No ads, no analytics, no tracking. Backups go to our Cloudflare server, encrypted (AES-256-GCM), not iCloud. No HealthKit in 1.0. |
| **5.1.1(ix)** Regulated fields | Health apps should be submitted by a legal entity | Submit under the **STRICTLYBASED LLC** organization account, not an individual account. |
| **1.2 / 1.1** Generated content | Users can flag objectionable AI output | Every Ask answer and Scan result has **Report**, which is stored in `ai_feedback` for review. |
| Privacy manifest | Required-reason APIs and collected data declared | `app.json` → `ios.privacyManifests`. |

---

## 1. New App Record

- Platforms: **iOS**
- Name: **StrictMommy** (if taken, try **StrictMommy: Pregnancy Guide**)
- Primary language: **English (U.S.)**
- Bundle ID: **com.strictmommy.app**
- SKU: **strictmommy-ios-001**
- User access: **Full Access**

## 2. App Information

- Subtitle (30 characters max): **Safe foods, nutrients & weeks** (29)
- Primary category: **Health & Fitness**
- Secondary category: **Medical**. Choose **Food & Drink** instead if you'd rather avoid Medical-category scrutiny.
- Content rights: **No third-party content requiring rights.** Food values are USDA FoodData Central (public domain). Guidance is summarised and cited, not reproduced.
- Made for Kids: **No**
- License agreement: **Apple Standard EULA**. The Terms of Use add to it; the paywall links both.
- Regulated medical device: **No.** StrictMommy is general education. It doesn't diagnose, treat or monitor a condition, and it gives no individualised medical dosing.

## 3. Age Rating Questionnaire

### In-App Controls
- Parental controls: **No**
- Age assurance: **No**

### Capabilities
- Unrestricted web access: **No.** Source links open specific pages in an in-app Safari sheet.
- User-generated content: **No.** Nothing she writes is shown to other users.
- Messaging and chat: **No.** Ask is a private Q&A with an AI assistant, not messaging between people. If the questionnaire asks specifically about AI chat or generated content, answer **Yes** and describe it as "AI answers to pregnancy questions, grounded in the app's cited guide; users can report answers."
- Advertising: **No**

### Medical or Wellness
- Medical or treatment information: **Frequent.** The app covers medicines, vaccines, screenings and warning signs.
- Health or wellness topics: **Frequent**

### Mature Themes
- Profanity or crude humor: **None**
- Horror or fear themes: **None**
- Alcohol, tobacco or drug use or references: **Infrequent.** These are safety entries that advise avoiding alcohol, nicotine and cannabis.

### Sexuality or Nudity
- **None** (no sexual content; pregnancy is discussed medically)

### Violence, Gambling, Chance-based activities
- **None**

Expect **13+** or similar. Accept whatever App Store Connect calculates.

## 4. App Privacy ("nutrition label")

### Privacy URLs
- Privacy Policy URL: **`{API}/privacy`** (served by the Worker, e.g. `https://api.strictmommy.com/privacy`), or your own site if you set `EXPO_PUBLIC_LEGAL_BASE_URL`. **Check that it loads publicly before you submit.**
- User Privacy Choices URL: optional. You can leave it blank; deletion is in the app.

### Data collection overview
- Do you or your third-party partners collect data from this app? **Yes**
- Tracking: **No** for every type. There's no ATT prompt and no ad SDKs.

Choose exactly these types. All are **Linked to the user: as marked**, **Used for tracking: No**, **Purpose: App Functionality** only.

| Category | Type | Linked | Why |
| --- | --- | --- | --- |
| Health & Fitness | **Health** | Yes | Due date, weight, blood pressure, glucose, kicks and food logs. On the phone by default; collected only if she turns on Backup (linked to the anonymous account id). AI requests include week, trimester and diet. |
| Contact Info | **Name** | Yes | The optional name and baby nickname, in Backup only. |
| User Content | **Photos or Videos** | No | Scan photos are sent to the AI provider to read, then discarded. They aren't stored. |
| User Content | **Other User Content** | Yes | Ask questions (processed, not stored) and backups of logs. Report excerpts she chooses to send. |
| Identifiers | **User ID** | Yes | An anonymous account id (also the RevenueCat app user id). If she links Sign in with Apple, a private Apple user id. |
| Purchases | **Purchase History** | Yes | RevenueCat subscription status. |

**Don't** select: Email Address (Sign in with Apple requests no scopes), Phone, Location, Contacts, Browsing/Search History, Device ID, Product Interaction, Advertising Data, Crash Data or Performance Data. There's no analytics or crash SDK. Before submitting, run Xcode's **Privacy Report** on the archive and reconcile it with RevenueCat's SDK manifest.

## 5. Version Information

### Promotional Text (170 max)
> Know what's safe, feed your baby what they need this week, and track the numbers that matter, with every answer backed by ACOG, CDC, FDA and NIH sources.

### Description
> Pregnancy comes with a thousand questions. StrictMommy answers them calmly, clearly and with sources you can check.
>
> CAN I…?
> Sushi, brie, Tylenol, retinol, hair dye, hot tubs, coffee… Search 115+ foods, medicines, products and activities. Each gets a simple verdict (Safe, Limit, Avoid or Ask your provider), why, and how to do it safely.
>
> FEED YOUR BABY, WEEK BY WEEK
> See what your baby is building this week and the nutrients that matter most: folate, iron, choline, DHA, iodine, calcium, vitamin D and more. Log meals in a tap, see your daily score, and get suggestions that fit your diet, including vegetarian and vegan.
>
> ASK & SCAN
> Ask anything and get a short, clear answer grounded in our cited guide. Snap a meal to log it, a label to log it exactly, or a product to check its ingredients.
>
> MARKERS THAT MATTER
> Weight gain against the IOM range for your starting BMI, blood pressure and glucose logs with clear thresholds, a kick counter, and every checkup and screening on one list.
>
> CALM BY DESIGN
> No ads. No tracking. Your data stays on your phone unless you turn on encrypted backup. Urgent warning signs are always one tap away, free.
>
> StrictMommy is general education based on published guidance from ACOG, CDC, FDA, NIH and the National Academies. It isn't medical advice and doesn't replace your OB, midwife or pharmacist.
>
> Subscription: StrictMommy Premium is an auto-renewing subscription. Payment is charged to your Apple ID when you confirm (or when a free trial ends). It renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in Settings → Apple ID → Subscriptions.
>
> Terms of Use: {API}/terms · Privacy Policy: {API}/privacy

### Keywords (100 max)
`pregnancy,pregnant,safe foods,prenatal,nutrition,baby,trimester,folate,due date,bump,week by week` (97)

### URLs
- Support URL: **`{API}/support`** (has the email and common answers)
- Marketing URL: optional, `{API}/`

### What's New
> First release.

### Copyright
> © 2026 STRICTLYBASED LLC

## 6. Screenshots

6.9" iPhone (1320 × 2868), 3–10 images. Suggested order:

1. Onboarding "Your baby this week" (growing-baby animation frame)
2. Today: "{Baby} is about the size of a mango" and this week's nutrients
3. Can I? search with verdict badges
4. Safety detail (e.g. Soft cheese) with Sources
5. Nutrients: daily score and gaps
6. Ask: an answer with verdict and "From the StrictMommy guide"
7. Scan: meal results
8. Markers: weight-gain band chart

**Rule:** screenshots must show the real app. Don't show the paywall price in marketing screenshots, because prices vary by storefront.

## 7. App Review Information

### Contact information
- First and last name, phone, email: **OWNER INPUT**

### Sign-in information
- Sign-in required: **No.** The app has no login. The reviewer subscribes with their sandbox Apple ID.

### Review notes (paste this)

> StrictMommy is an educational pregnancy app (food, medicine and product safety, nutrient guidance and pregnancy markers). It is not a medical device and does not diagnose or treat any condition. Every verdict and target links to its published source (ACOG, CDC, FDA/EPA, NIH ODS, National Academies). See Profile → How we calculate & sources.
>
> NO LOGIN: Complete the short onboarding (any due date works), accept the health disclaimer, and you reach the subscription screen.
>
> SUBSCRIPTION (hard paywall with free trial): StrictMommy Premium unlocks the app. Use your sandbox account to start the free trial or subscribe. Prices come from StoreKit. The paywall shows Restore Purchases, Terms of Use and Privacy Policy. Urgent pregnancy warning signs are available free from the paywall ("Worried about a symptom right now?").
>
> AI FEATURES: Ask (Today → "Ask anything…", or Can I? → "Ask a question") and Scan (camera icon on Today, Log food or Nutrients) use Anthropic's Claude through our server. Before first use, the app asks permission and lists exactly what is sent; nothing is sent without consent, and it can be turned off in Profile → Account & data. Urgent symptoms (e.g. "I'm bleeding") are detected in code before any AI call and show call-911 guidance; thoughts of self-harm show 988 and are never sent to the AI. Each answer can be reported.
>
> CAMERA / PHOTOS: Used only when the user taps Scan, to read a meal, label or product. Photos are not stored.
>
> ACCOUNT DELETION: Profile → Account & data → Delete account. This deletes server data and the optional backup, revokes Sign in with Apple, and clears the device, and it explains how to cancel the App Store subscription.
>
> SIGN IN WITH APPLE: Optional, only to restore a backup on a new iPhone (Profile → Account & data → turn on Backup → Continue with Apple). No name or email is requested.

### Attachment
Optional: a 60-second screen recording covering onboarding, the paywall (trial, Restore, Terms, Privacy), Ask with the consent screen, Scan, Report, and Delete account.

## 8. Subscriptions

Subscription group: **StrictMommy Premium** (one group, so she can only hold one plan).

| | Yearly | Monthly |
| --- | --- | --- |
| Reference name | StrictMommy Premium Yearly | StrictMommy Premium Monthly |
| Product ID | **`strictmommy_premium_yearly`** | **`strictmommy_premium_monthly`** |
| Duration | 1 Year | 1 Month |
| Display name | Premium · Yearly | Premium · Monthly |
| Description | Full access: safety guide, weekly nutrients, markers, Ask & Scan. | Full access: safety guide, weekly nutrients, markers, Ask & Scan. |
| Price | **OWNER INPUT** (suggested $39.99) | **OWNER INPUT** (suggested $9.99) |
| Introductory offer | **Free trial, 1 week**, new subscribers | Optional: none, or the same 1-week trial |
| Family Sharing | Your choice (an easy win for partners) | Same |

The product ids must match `src/config/monetization.ts` → `PRODUCT_IDS`, and the RevenueCat packages (`$rc_annual`, `$rc_monthly`). The paywall shows a trial **only** when StoreKit says the user is eligible, and uses the real trial length from the product.

- App Store Server Notifications: use the URL RevenueCat gives you (Project → Apps → App Store → Server notifications).
- Review screenshot: the real paywall showing both plans, Restore, Terms and Privacy.
- Subscription review notes: "Auto-renewable subscription that unlocks the full app: safety guide, weekly nutrient plan, pregnancy markers, and AI Ask & Scan. Purchases and restore use StoreKit via RevenueCat."
- **Submit both subscriptions with version 1.0.0.**

## 9. Export Compliance

- Uses encryption: **Yes, only standard encryption (HTTPS/TLS and OS-provided APIs).** Backup encryption happens on our server, not in the app.
- Proprietary or non-standard encryption: **No**
- Non-exempt encryption: **No.** `ITSAppUsesNonExemptEncryption = false` is set in `app.json`.

## 10. Pricing and Availability

- App price: **Free** (with in-app subscriptions)
- Release: **Manually release this version**
- Availability: **United States** to start, recommended because the guidance follows US bodies (ACOG, CDC, FDA). Add more countries after a local clinical review. **OWNER INPUT**
- Mac (Apple silicon) and Vision Pro: **Off** for 1.0

## 11. EU Digital Services Act
Only needed if you distribute in the EU. Trader: **STRICTLYBASED LLC**. Address, phone and email: **OWNER INPUT** (verified).

## 12. Agreements, Tax, Banking
Paid Applications Agreement active; tax and banking complete. **OWNER**

## 13. Accessibility (App Store accessibility labels)
Claim only what you've tested on a device:
- Dark Interface: **Yes** (light, dark and system)
- Reduced Motion: **Yes, after a device check.** Every onboarding animation and the beating heart honour Reduce Motion.
- Sufficient Contrast: **Yes, after a device check.** All text pairs are ≥ 4.5:1 by design (`src/theme/theme.ts`).
- VoiceOver, Voice Control, Larger Text: **don't claim** until a full pass is done.

## 14. Final checklist

- [ ] Clinician review of `src/data/` (safety verdicts, targets, screenings) and sign-off recorded
- [ ] `npm run check:links` passes on your machine (every cited source URL loads)
- [ ] Worker deployed; `{API}/health`, `/privacy`, `/terms`, `/support` load publicly
- [ ] `ANTHROPIC_API_KEY` set (`docs/AI.md`) and one Ask and one Scan tested on a device
- [ ] RevenueCat: products, entitlement `premium`, default offering with `$rc_annual` and `$rc_monthly`, webhook to `{API}/v1/webhooks/revenuecat` (`docs/REVENUECAT.md`)
- [ ] Sandbox: trial start, purchase, Restore after reinstall, expiry re-locks the app
- [ ] Device test: camera and photo permissions, Sign in with Apple, backup and restore on a second phone, Delete account
- [ ] Weekly notification arrives (set the phone date ahead to test)
- [ ] Xcode Privacy Report reconciled with §4
- [ ] Version 1.0.0 (build 1), both subscriptions attached to the submission
- [ ] App Review contact info, DSA (if EU), manual release

## 15. Fields only the owner can fill
1. App Review name, phone and email.
2. Subscription prices and territories.
3. Confirm `getstrictly@gmail.com` (in the Privacy Policy, Terms and Support page) is the right, monitored support address, or change `CONTACT_EMAIL` in `src/legal/documents.ts` and `SUPPORT_EMAIL` in `worker/wrangler.toml`.
4. Confirm the legal entity name (**STRICTLYBASED LLC**) and the governing-law state in the Terms.
5. DSA trader details, if distributing in the EU.
