/**
 * Privacy Policy and Terms of Use: one source of truth. The app renders them
 * in Profile → Legal, and the Cloudflare Worker serves the same text as web
 * pages at /privacy and /terms (the URLs App Store Connect asks for).
 *
 * Before submitting: confirm LEGAL_ENTITY, CONTACT_EMAIL and the mailing
 * address with the business owner, and have counsel review. Keep the "AI
 * processing" and "Data we collect" sections in step with the App Privacy
 * answers in docs/APP_STORE.md.
 */

export const LEGAL_ENTITY = "STRICTLYBASED LLC";
export const APP_NAME = "StrictMommy";
export const CONTACT_EMAIL = "getstrictly@gmail.com";
export const LEGAL_UPDATED = "December 13, 2026";

export const PRIVACY_POLICY = `# ${APP_NAME} Privacy Policy

Last updated: ${LEGAL_UPDATED}

${APP_NAME} ("we", "us") is made by ${LEGAL_ENTITY}. Pregnancy is personal, so we collect as little as we can, keep it on your phone by default, and never sell it or use it for advertising.

## The short version

- Everything you enter is stored **on your phone** unless you turn on backup.
- We have **no ads, no ad trackers and no data brokers**. We don't track you across other apps or websites.
- AI features only send what a question or photo needs, and only **after you agree**.
- You can **delete everything**, on the phone and on our servers, from Profile at any time.

## Data we collect

**On your phone only (by default):** your name or nickname, your baby's nickname, due date, height and pre-pregnancy weight, diet, twins/teen/Rh-negative answers, food and water logs, weight, blood pressure, blood sugar, kick counts and checklist progress.

**If you turn on backup (optional):** the same information is stored with our server provider, Cloudflare, so you can restore it on a new phone. It's linked to an anonymous account id, or to your Apple ID if you choose Sign in with Apple (we receive a private Apple user id and, only if you share it, an email address, which may be an Apple private-relay address).

**Purchases:** subscriptions are handled by Apple. We use RevenueCat to check whether your subscription is active. RevenueCat receives an anonymous app user id, your purchase history and device information needed to validate receipts. We never see your payment details.

**AI features (optional, with your consent):** when you use Ask or Scan, we send your question or photo, plus the context needed to answer well (your week of pregnancy, trimester, diet, twins/teen status and, for food questions, today's nutrient totals), through our server to our AI provider, Anthropic. We don't send your name, email, Apple ID or location. Anthropic processes this data to produce the answer and does not use it to train its models. Photos are not stored on our servers. We keep a short, anonymous record of AI requests (time, feature and size) for rate limiting and abuse prevention.

**Support:** if you email us, we receive your email address and what you write.

We do not collect precise location, contacts, browsing history or advertising identifiers.

## How we use data

Only to run ${APP_NAME}: show your plan, back up and restore your data if you ask, answer AI questions, check your subscription, prevent abuse, and reply to support. We do not use your health information for marketing or advertising, and we do not sell or share it with data brokers.

## Who we share it with

Only service providers that help run the app, under contracts that limit their use: Cloudflare (hosting and storage), RevenueCat (subscription status), Anthropic (AI answers, only when you use AI features) and Apple (purchases and Sign in with Apple). We may disclose information if the law requires it. If ${LEGAL_ENTITY} is ever sold or merged, this policy continues to apply to your data.

## Keeping data safe

Data travels over encrypted connections (HTTPS). Backups are encrypted (AES-256) before they're stored with Cloudflare, and can only be requested with your account's sign-in. No system is perfectly secure, so we collect as little as possible in the first place.

## How long we keep it

On your phone: until you delete it or the app. Backups: until you delete your account, or after 24 months without a sign-in. AI request logs: 30 days. Purchase records: as long as the law requires.

## Your choices and rights

- **Delete everything:** Profile → Account → Delete account removes your backup and account from our servers immediately and, if you used Sign in with Apple, revokes our access to it. Profile → Delete all data clears the phone.
- **Turn AI off:** Profile → AI features → turn off. Nothing more is sent.
- **Export or correct:** your data is visible and editable in the app. Email us for a copy of anything on our servers.
- Depending on where you live (for example, the EU, UK or US states such as California and Washington, whose My Health My Data Act covers consumer health data), you may have rights to access, correct, delete or port your data and to withdraw consent. Email us and we'll respond within 30 days. You can also complain to your local data protection authority.

## Children

${APP_NAME} is not directed to children under 13, and we don't knowingly collect their data. Teens can use it; we recommend doing so with a parent or trusted adult and their provider.

## Medical information

${APP_NAME} gives general education based on published guidance. It is not medical advice and doesn't create a doctor–patient relationship.

## Changes

We'll update the date above and tell you in the app about significant changes.

## Contact

${LEGAL_ENTITY} · ${CONTACT_EMAIL}
`;

export const TERMS_OF_USE = `# ${APP_NAME} Terms of Use

Last updated: ${LEGAL_UPDATED}

These terms are an agreement between you and ${LEGAL_ENTITY} ("we", "us") about your use of the ${APP_NAME} app. By using the app you agree to them. If you don't agree, please don't use the app.

## 1. Not medical advice

${APP_NAME} gives general information about nutrition, safety and common prenatal care, based on published guidance from organizations such as ACOG, the CDC, FDA and NIH. **It is not medical advice, diagnosis or treatment**, and it doesn't replace your doctor, midwife or pharmacist. Every pregnancy is different. Always follow your own provider's advice, and never stop, start or change a medicine because of the app. **If you think you have an emergency, call 911 (or your local emergency number) or go to labor and delivery right away.**

## 2. AI features

Ask and Scan use artificial intelligence. AI can be wrong, incomplete or out of date. Answers are for general information only and must not be relied on for medical decisions. Photo scans estimate foods and products; check labels and portions yourself. You agree not to submit other people's personal information or anything unlawful.

## 3. Subscriptions and free trial

- ${APP_NAME} requires a subscription ("Premium"), billed through your Apple ID (or Google Play account).
- If a free trial is offered and you're eligible, you won't be charged during the trial. **Unless you cancel at least 24 hours before the trial ends, your subscription starts and renews automatically** at the price shown when you subscribed.
- Subscriptions renew automatically for the same period unless you turn off auto-renew at least 24 hours before the end of the current period. Your account is charged within 24 hours before each renewal.
- Manage or cancel in your device's Settings → Apple ID → Subscriptions (or Google Play → Subscriptions). Deleting the app does not cancel a subscription.
- Payment and refunds are handled by Apple (or Google) under their terms. Any unused part of a free trial is forfeited when you buy a subscription.
- We may change prices in the future; Apple will tell you in advance, and you can cancel before a new price takes effect.

## 4. Your account and data

You don't need an account to subscribe. If you turn on backup or Sign in with Apple, keep your device secure. You can delete your account and data in the app at any time. Our Privacy Policy explains how we handle data.

## 5. Acceptable use

Don't misuse the app: no reverse engineering except as the law allows, no automated scraping or abuse of the AI features, no attempts to break security, and nothing unlawful.

## 6. Our content

The app, its design, text and database are owned by ${LEGAL_ENTITY} or its licensors. We grant you a personal, non-transferable, revocable license to use the app on Apple-branded devices you own or control, as permitted by the App Store Usage Rules.

## 7. Disclaimers and limits

The app is provided "as is" and "as available". To the fullest extent the law allows, we disclaim all warranties, express or implied, including accuracy, fitness for a particular purpose and non-infringement, and we are not liable for indirect, incidental or consequential damages, or for decisions made based on the app. Our total liability is limited to the amount you paid for the app in the 12 months before the claim. Some places don't allow these limits, so they may not apply to you.

## 8. Changes and ending

We may update the app and these terms. We'll tell you about significant changes in the app. You can stop using the app at any time. We may suspend access if you break these terms.

## 9. Apple terms

These terms are between you and ${LEGAL_ENTITY}, not Apple. Apple is not responsible for the app or its content. Apple has no obligation to provide maintenance or support for the app. If the app fails to conform to any applicable warranty, you may notify Apple and Apple will refund the purchase price (if any); to the maximum extent the law allows, Apple has no other warranty obligation for the app. ${LEGAL_ENTITY}, not Apple, is responsible for any product claims, including product liability, failure to meet legal or regulatory requirements, and consumer protection claims, and for investigating and defending any third-party claim that the app infringes intellectual property. You confirm you are not in a country subject to a US Government embargo or designated as a "terrorist supporting" country, and you are not on any US Government list of prohibited or restricted parties. You must comply with applicable third-party terms (for example, your wireless data agreement) when using the app. Apple and its subsidiaries are third-party beneficiaries of these terms and may enforce them against you.

## 10. Law

These terms are governed by the laws of the US state where ${LEGAL_ENTITY} is organized, except where your local consumer law gives you more protection.

## 11. Contact

Questions, complaints or claims: ${LEGAL_ENTITY} · ${CONTACT_EMAIL}
`;
