# StrictMommy algorithms: review and citations

Every calculation in the app, the guidance it follows, what changed in the
December 2026 review, and the known limits. The in-app version (plain
language, tappable sources) is `src/data/methods.ts`, shown in
Profile → Science & sources. Sources live in `src/data/sources.ts`; tests in
`tests/logic.test.ts` fail if any nutrient, safety verdict, screening or
method has no source, or cites one that doesn't exist.

> Run `npm run check:links` before each release. Health agencies move pages
> often, and a dead citation is an easy reason for review to question a
> health app (App Store guideline 1.4.1). The check could not be run from the
> build sandbox, so run it once from your own machine before the first
> submission.

## Summary of the review

| Area | Status | Change |
|---|---|---|
| Due date and gestational age | Correct | None. Documented that a provider's ultrasound date wins. |
| Trimesters | Correct | None (ACOG: 0–13, 14–27, 28+). |
| IOM weight-gain band | **Changed** | The band now covers both IOM statements (weekly rate and total), so healthy gains aren't flagged. See below. |
| Nutrient targets | Correct | Added the teen upper limits (folic acid 800 mcg, iodine 900 mcg, choline 3,000 mg, calcium 3,000 mg). |
| Upper-limit check | **New** | Warns when supplements push a nutrient over the Tolerable Upper Intake Level. |
| Supplements in the food log | **New** | Folic acid, iron, vitamin D, calcium and iodine tablets, so the upper-limit check is meaningful. |
| Daily score and suggestions | Correct | Documented as a motivation tool, not a clinical measure. |
| Extra calories | Correct | Third trimester is 452 kcal, shown as 450. No twin figure exists; documented. |
| Water goal | Correct | 10 cups of drinks; the 3 L Adequate Intake is total water including food. |
| Blood pressure | Correct | None. |
| Glucose targets | Correct | None. |
| Glucose lows | **Fixed** | Was "low under 60". Now ADA levels: under 70 is low (watch), under 54 is very low (urgent). |
| Hemoglobin | Correct | None. |
| Fetal weight | Correct | Values checked against Hadlock 1991 (50th percentile). |
| Kick counts | Correct | Added the AFFIRM trial caveat to the method text. |
| Screenings | **Fixed** | Nuchal translucency window is 11–13 weeks (was 11–14). Added a mood check-in (ACOG CPG 5) and the 28-week syphilis recheck (ACOG 2024). |
| Safety verdicts | Reviewed | All 115 now cite sources. Acetaminophen and COVID-19 vaccine text already reflects the 2025 federal changes. |

## 1. Due date and gestational age

`src/logic/pregnancy.ts`: `dueDateFromLMP`, `lmpFromDueDate`, `gestationalAge`.

- Due date = first day of last menstrual period (LMP) + 280 days (Naegele's
  rule). Gestational age = days since the LMP, so a due date entered from a
  provider is converted back to an LMP by subtracting 280 days.
- Dates are handled as UTC calendar days so daylight-saving changes don't add
  or lose a day (tested).
- Trimester: under 14 weeks is first, 14 to under 28 is second, 28 and later is
  third.

Limits: an ultrasound in the first trimester is the most accurate way to date
a pregnancy, and providers re-date when it differs from the LMP. The app asks
for the provider's due date first.

Sources: ACOG Committee Opinion 700 (2017).

## 2. Healthy weight-gain band

`expectedGainAtWeek(category, twins, week)`.

Total ranges by pre-pregnancy BMI (IOM 2009):

| BMI | Total (singleton) | 2nd/3rd trimester rate | Twins (provisional) |
|---|---|---|---|
| Under 18.5 | 28–40 lb | 1.0–1.3 lb/week | None given; shows the normal range with a note |
| 18.5–24.9 | 25–35 lb | 0.8–1.0 lb/week | 37–54 lb |
| 25–29.9 | 15–25 lb | 0.5–0.7 lb/week | 31–50 lb |
| 30 or more | 11–20 lb | 0.4–0.6 lb/week | 25–42 lb |

First trimester: 1.1–4.4 lb total in every category.

**The problem found in review.** IOM's weekly rates and totals don't
reconcile. For a normal BMI, 4.4 lb by week 13 plus 27 weeks at 1.0 lb/week
ends at 31.4 lb, not 35. At 0.8 lb/week the floor ends at 22.7 lb, not 25. The
old curve used only the weekly rate, so a woman at 33 lb at 40 weeks (inside
IOM's total range) was shown as "above".

**The fix.** For weeks 13–40 the app computes two lines:

1. the weekly-rate line: first-trimester range + weeks × IOM weekly rate;
2. the total-anchored line: a straight line from the first-trimester range at
   week 13 to the IOM total at week 40.

The band is their union (lower = the smaller floor, upper = the larger
ceiling, capped at the IOM total). A gain consistent with either IOM statement
counts as "within". Twins have no weekly rate in IOM 2009, so only the second
line is used.

Why the union and not the intersection: the gain chart is a reassurance and
conversation tool, not a diagnosis. False "above/below" flags cause real worry
for stressed parents, and the provider is the one who acts on weight. The
message for an out-of-band gain is "talk to your provider", never a diet
instruction.

Sources: IOM 2009; ACOG Committee Opinion 548.

## 3. Daily nutrient goals

`targetFor(def, profile)` in `src/logic/nutrition.ts`; values in
`src/data/nutrients.ts`.

| Nutrient | Goal (19+) | Teen (14–18) | Upper limit (adult / teen) | Basis |
|---|---|---|---|---|
| Folate | 600 mcg DFE | 600 | 1,000 / 800 mcg folic acid (supplements and fortified foods only) | RDA |
| Iron | 27 mg | 27 | 45 / 45 mg | RDA |
| Choline | 450 mg | 450 | 3,500 / 3,000 mg | AI |
| DHA | 200 mg | 200 | none set | Consensus (ACOG, FDA/EPA fish advice) |
| Iodine | 220 mcg | 220 | 1,100 / 900 mcg | RDA |
| Calcium | 1,000 mg | 1,300 | 2,500 / 3,000 mg | RDA |
| Vitamin D | 600 IU | 600 | 4,000 / 4,000 IU | RDA |
| Protein | 71 g (twins 96 g) | 71 | none | RDA (+50 g/day for twins from the 2nd trimester) |
| Vitamin B12 | 2.6 mcg | 2.6 | none | RDA |
| Fiber | 28 g | 28 | none | AI |
| Caffeine | under 200 mg | | | ACOG CO 462 (a ceiling) |

Adjustments:

- Teens get the teen calcium goal and teen upper limits.
- Twins get 96 g protein.
- Vegetarian and vegan iron goal = 27 × 1.8 = 49 mg, because non-heme iron is
  less bioavailable (National Academies, via NIH ODS).

Sources: NIH ODS fact sheets (folate, iron, choline, omega-3, iodine, calcium,
vitamin D, B12); National Academies DRI 2005 (protein, fiber); USPSTF 2023
(folic acid); ATA 2017 (iodine).

## 4. Upper-limit check (new)

`upperLimitWarnings(entries, profile)`.

For each nutrient with a Tolerable Upper Intake Level:

- iron, iodine, choline, calcium and vitamin D: total from everything logged
  that day;
- folate: only supplements count, converted from DFE back to folic acid
  (÷ 1.7, since 1 mcg folic acid taken with food = 1.7 mcg DFE). Food folate
  has no upper limit.

If the amount is strictly above the limit (the teen limit for ages 14–18), the
Nutrients screen shows a gentle card: "If your provider prescribed this,
follow their plan; otherwise check your supplements with them." It never says
stop, because providers prescribe more on purpose (iron for anemia, 4 mg
folic acid after a neural tube defect).

Tested cases: one prenatal is fine; a prenatal plus an iron tablet (92 mg)
warns; food folate never warns; 1,050 mcg iodine warns for teens only.

## 5. Daily nourish score

`dailyScore(statuses)`: the mean of min(1, amount ÷ goal) over the 10 goal
nutrients, × 100, rounded, minus 10 if any limit (caffeine) is exceeded,
floored at 0.

Limits: every nutrient weighs the same, so fiber counts as much as folate.
This is deliberate (simple, explainable) and the score is described in the app
as motivation, not a clinical measure.

## 6. Food suggestions

`suggestFoods(statuses, diet, limit)`: for every food that fits the diet (and
isn't a drink or something that would push caffeine over its limit), score =
Σ over unmet goals of min(food amount, remaining gap) ÷ goal. Keep foods that
close at least 15% in total and at least 10% of one nutrient, sorted by score.

## 7. Extra calories

None extra in the first trimester, +340 kcal/day in the second and +452 in the
third (shown as 450), for a singleton. Sources: National Academies DRI 2005;
Dietary Guidelines 2020–2025. There's no official twin figure; the app says
providers usually add more.

## 8. Water

10 cups (about 2.3 L) of drinks a day. The National Academies' Adequate Intake
for pregnancy is 3.0 L of total water, of which food typically supplies about
20%. Source: DRI for Water (2005).

## 9. Blood pressure

`bloodPressureFlag(sys, dia)`:

- 160 systolic or 110 diastolic or higher → urgent: severe range, call now or
  go to labor and delivery (especially with headache, vision changes or pain
  under the ribs).
- 140 or 90 or higher → watch: rest 15 minutes and recheck; call today if it's
  still high. (ACOG diagnoses gestational hypertension on two readings 4 hours
  apart.)
- Otherwise OK.

Source: ACOG Practice Bulletin 222 (2020).

## 10. Glucose

`glucoseFlag(mgdl, timing)`:

- Targets: fasting < 95, 1 hour after a meal < 140, 2 hours after < 120 mg/dL
  (ACOG Practice Bulletin 190; ADA Standards of Care, Section 15).
- Under 54 mg/dL → urgent (ADA level 2 hypoglycemia).
- Under 70 mg/dL → watch (ADA level 1); "rule of 15" advice.
- At or above the target → watch: share your log with your provider.

**Fix:** the low threshold was 60 mg/dL, which isn't an ADA level.

## 11. Hemoglobin

`hemoglobinFlag(gdl, trimester)`: anemia is below 11.0 g/dL (first and third
trimesters) or 10.5 g/dL (second). Sources: CDC MMWR 1998; ACOG Practice
Bulletin 233 (2021).

## 12. Baby's estimated weight

`FETAL_WEIGHT_G`: Hadlock 1991 50th-percentile estimated fetal weight by
completed week, 14–40. Values checked against the published table. Limits:
the normal range around the 50th percentile is wide (the 10th–90th percentile
at 40 weeks is about 2.9–4.4 kg). The app shows "about" and a comparison, never
a growth judgement.

## 13. Kick counts

`kickSessionFlag(kicks, minutes)`: "count to 10". Ten movements → OK, with
the time. Under 10 after 120 minutes → urgent: call now.

Sources: Moore & Piacquadio 1989; ACOG Practice Bulletin 229.

Caveat (now shown in the app): the large AFFIRM trial (Lancet 2018) found that
a reduced-movement awareness package did not reduce stillbirth. The useful
message is "know your baby's normal pattern, and act the same day if it
changes", which is what the app says.

## 14. Screening timeline

`SCREENINGS` in `src/data/timeline.ts`, with sources per item. Sorting on
Today: due now and required first, then due now and optional, then upcoming.

Fixes: the nuchal translucency window is now 11–13 weeks (11 0/7 to 13 6/7);
there's a new mood and anxiety check-in at 24–32 weeks (ACOG Clinical Practice
Guideline 5); and the 24–28 week visit notes the syphilis recheck ACOG now
recommends for everyone (Clinical Practice Advisory, 2024).

## 15. Safety search

`searchSafety(query, items)`: normalized (lowercase, accents and punctuation
stripped) scoring. Exact name or alias 100, name prefix 80, word prefix 60,
substring 50, all query words present 45, match in the summary or why text 10.
Ties go to the riskier verdict first (avoid, limit, ask, safe), so "sushi"
shows raw sushi before cooked rolls. Tested.

## 16. AI (Ask and Scan)

See `docs/AI.md`. Arithmetic never comes from the model: scans return food
and nutrient ids from the app's own database, and the app adds up the
nutrients with the same `totals()` used for manual logging. Label amounts the
model reads are dropped if negative or over 20× the nutrient's target or upper
limit, and servings are rounded to quarters within 0.25–6.

Urgent warning signs are detected in code, in the app and again on the server,
before any model is called (`src/logic/redflags.ts`, shared by both). A match
always shows the matching advice and call buttons. Thoughts of self-harm never
go to the model at all: the app shows 988 and 911 immediately, even offline.

`matchCatalog(question)` finds catalog entries named inside a free-text
question (name or alias, singular or plural, compound names split on "&", "/",
"or"), longest match first, ties to the riskier verdict. The app shows these
instantly under every answer, and the server gives their full entries to the
model as grounding. Tested.
