# StrictMommy

StrictMommy is the pregnancy sister app to StrictlyFuel. It covers what's safe to eat, take, use and do while pregnant, which nutrients to eat for the baby's growth each week, and the markers to hit.

It uses the same Expo / React Native stack and the same Strictly design system, re-skinned in plum and blush. This first version is **local-first**: there's no account and no backend, and all data stays on the device (AsyncStorage).

| Today | Nutrients | Can I? | Markers |
| --- | --- | --- | --- |
| ![](docs/screenshots/03-today.png) | ![](docs/screenshots/05-nutrients.png) | ![](docs/screenshots/07-safety-detail.png) | ![](docs/screenshots/08-markers.png) |

## Features

- **Today:** gestational age, trimester and days to go; what the baby is developing this week and their typical weight; the 3 nutrients to focus on this week with today's progress; water; upcoming checkups; urgent warning signs.
- **Can I?:** about 115 searchable entries across food, drinks, medicine, vaccines, beauty and skincare, activities, and home. Each gives a verdict (*Safe / Limit / Avoid / Ask your provider*), the reason, and how to do it safely. Brand names and aliases work ("Tylenol", "Advil", "brie", "Zyn"), and ties rank the riskier answer first.
- **Nutrients:** daily targets for folate, iron, choline, DHA, iodine, calcium, vitamin D, protein, B12 and fibre, plus a 200 mg caffeine limit. Targets adjust for teens, twins and vegetarian or vegan iron needs. You log from about 60 foods and supplements, see a daily score, and get "close today's gaps" suggestions that respect your diet and caffeine budget. Each nutrient has a page on what it does for the baby, when it matters most, tips, and the best sources.
- **Markers:** weight gain against the IOM 2009 range for your starting BMI (singleton or twins), with a chart; blood-pressure log with preeclampsia thresholds; glucose log against ACOG gestational-diabetes targets; a count-to-10 kick counter; and a checkup and screening checklist (NIPT, anatomy scan, glucose test, Tdap, RSV, GBS and more).
- **Profile:** edit your details, set light, dark or system appearance, see sources, and delete all data.

## Where the guidance comes from

NIH Office of Dietary Supplements and National Academies DRIs (nutrient targets); IOM 2009 / ACOG CO 548 (weight gain); FDA, USDA and CDC (food safety); FDA/EPA fish advice; ACOG, SMFM, CDC and MotherToBaby (medicines, vaccines, screenings, warning signs); Hadlock (fetal weight). Food nutrient values are rounded USDA FoodData Central figures.

The content is general education, not medical advice, and the app says so throughout. **Have a clinician review `src/data/` before you ship to the App Store.** Medical apps get extra scrutiny under App Review guideline 1.4.1.

## Layout

```
src/
  data/        safety.ts, nutrients.ts, foods.ts, timeline.ts   ← all the content
  logic/       pregnancy.ts (dating, IOM gain), nutrition.ts, markers.ts, search.ts, units.ts  ← pure, unit-tested
  contexts/    AppearanceContext (theme), PregnancyContext (profile + logs, persisted)
  screens/     Onboarding, Today, CanI, SafetyDetail, Nutrients, NutrientDetail, AddFood, Markers, KickCounter, Profile
  components/  ui.tsx (ScreenShell, Card, VerdictBadge, ...), Brand.tsx
tests/         logic.test.ts
```

## Run

```sh
npm install
npm start          # Expo; press i for iOS, w for web
npm test           # logic + data integrity tests
npm run typecheck
```

## Next, from StrictlyFuel

These pieces port over directly when you're ready:

- **Supabase auth and sync:** move `PregnancyContext` storage behind the StrictlyFuel `supabase.ts` and service layer.
- **AI scan:** reuse the `analyze-meal` and `analyze-food-label` edge functions. Add a pregnancy-safety pass that maps the identified foods and ingredients onto `SAFETY` (for example, flagging unpasteurized soft cheese or high-mercury fish in a photo).
- **Barcode lookup:** run the product's ingredients through `searchSafety` and the product's nutrients into the daily log.
- **RevenueCat paywall:** reuse `RevenuCatProvider` and `PaywallScreen`.
- **Apple Health:** read weight and blood pressure into Markers.
