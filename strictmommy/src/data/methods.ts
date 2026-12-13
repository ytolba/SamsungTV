import type { SourceId } from "./sources";

/**
 * How StrictMommy calculates what it shows, in plain words, with the research
 * behind each method. Shown in Profile → Science & sources. docs/ALGORITHMS.md
 * holds the developer version with formulas and known limits.
 */
export type Method = {
  id: string;
  title: string;
  /** What the app does. */
  how: string;
  /** The honest caveat. */
  limits?: string;
  sources: SourceId[];
};

export const METHODS: Method[] = [
  {
    id: "dating",
    title: "Your week of pregnancy",
    how: "Pregnancy is counted from the first day of your last period: 280 days (40 weeks) to the due date. If you enter your period date we add 280 days; if you enter a due date we count back. Trimesters follow ACOG: weeks 0–13, 14–27 and 28 onward.",
    limits: "An early ultrasound is the most accurate way to date a pregnancy. If your provider gives you a due date, use theirs.",
    sources: ["acog-co700-due-date"],
  },
  {
    id: "weight-gain",
    title: "Healthy weight gain range",
    how: "Your pre-pregnancy BMI sets your total range (IOM 2009): 28–40 lb if under 18.5, 25–35 lb for 18.5–24.9, 15–25 lb for 25–29.9 and 11–20 lb for 30 or more. Twins: 37–54, 31–50 and 25–42 lb. In the first trimester the range grows to 1.1–4.4 lb, then by IOM's weekly rate. IOM's weekly rates and totals differ slightly, so the band covers both.",
    limits: "These are population ranges, not a personal prescription. Your provider may set a different goal.",
    sources: ["iom-2009-weight-gain", "acog-co548-weight-gain"],
  },
  {
    id: "targets",
    title: "Daily nutrient goals",
    how: "Goals are the US Dietary Reference Intakes for pregnancy: the RDA, or the Adequate Intake where no RDA exists. Ages 14–18 get the teen values (more calcium). Twins get more protein. Vegetarian and vegan iron goals are 1.8× higher because plant iron is absorbed less well. DHA follows the consensus of at least 200 mg a day.",
    sources: ["ods-folate", "ods-iron", "ods-choline", "ods-iodine", "ods-calcium", "ods-vitamin-d", "ods-b12", "ods-omega3", "nasem-dri-macronutrients"],
  },
  {
    id: "food-values",
    title: "Food nutrient values",
    how: "Each food's values are rounded per-serving figures from USDA FoodData Central and the NIH food tables. Folate is in DFE, which counts folic acid as 1.7× food folate because it's absorbed better. Photo scans match what's on your plate to these same foods, so the numbers always come from the database, never from a guess.",
    limits: "Brands, portions and cooking vary. Treat totals as a guide, not a lab result.",
    sources: ["ods-folate", "dga-2020"],
  },
  {
    id: "upper-limits",
    title: "Upper limits",
    how: "If the day's iron, iodine, choline, calcium or vitamin D from everything you logged goes above the Tolerable Upper Intake Level, or folic acid from supplements goes above 1,000 mcg (800 mcg ages 14–18), we show a gentle note to check with your provider.",
    limits: "Providers sometimes prescribe more on purpose, such as iron for anemia or 4 mg of folic acid. Follow their plan.",
    sources: ["ods-iron", "ods-iodine", "ods-folate", "ods-vitamin-d", "ods-calcium", "ods-choline"],
  },
  {
    id: "score",
    title: "The daily nourish score",
    how: "For each nutrient goal we take the share you've reached today, up to 100%, and average them. Going over the caffeine limit takes 10 points off. It's a motivation tool, not a medical measure.",
    sources: ["acog-co462-caffeine"],
  },
  {
    id: "suggestions",
    title: "Food suggestions",
    how: "We score every food that fits your diet by how much of each remaining gap one serving would close, and suggest the top few. Foods that would push caffeine over the limit are skipped.",
    sources: ["acog-nutrition-faq"],
  },
  {
    id: "calories",
    title: "Extra calories",
    how: "None extra in the first trimester, about 340 a day in the second and 450 in the third, for one baby.",
    sources: ["nasem-dri-macronutrients", "dga-2020"],
  },
  {
    id: "water",
    title: "Water goal",
    how: "About 10 cups (2.3 L) of drinks a day. The National Academies' Adequate Intake for total water in pregnancy is 3 L, and food usually supplies the rest.",
    sources: ["nasem-dri-water"],
  },
  {
    id: "blood-pressure",
    title: "Blood pressure",
    how: "140/90 or higher is high for pregnancy: rest and recheck, then call your provider if it's still high. 160/110 or higher is the severe range and needs care right away.",
    sources: ["acog-pb222-hypertension"],
  },
  {
    id: "glucose",
    title: "Blood sugar",
    how: "Targets when monitoring gestational diabetes: fasting under 95, 1 hour after a meal under 140, 2 hours after under 120 mg/dL. Under 70 is low and under 54 is very low (ADA hypoglycemia levels).",
    limits: "Your provider may give you different targets.",
    sources: ["acog-pb190-gdm", "ada-standards-hypoglycemia"],
  },
  {
    id: "hemoglobin",
    title: "Hemoglobin (anemia)",
    how: "Anemia in pregnancy is hemoglobin under 11 g/dL in the first and third trimesters and under 10.5 in the second.",
    sources: ["cdc-1998-iron", "acog-pb233-anemia"],
  },
  {
    id: "baby-size",
    title: "Baby's estimated weight",
    how: "The 50th-percentile estimated fetal weight for each completed week, from Hadlock's ultrasound standard.",
    limits: "Healthy babies vary widely around the middle. Your provider tracks growth with fundal height and ultrasound.",
    sources: ["hadlock-1991"],
  },
  {
    id: "kicks",
    title: "Kick counts",
    how: "From 28 weeks, lie on your side and time how long 10 movements take. Most babies get there well within 2 hours. Fewer than 10 in 2 hours, or less movement than usual, means call your provider now.",
    limits: "Formal counting hasn't been shown to prevent stillbirth in large trials (AFFIRM). What matters most is knowing your baby's normal pattern and acting the same day if it changes.",
    sources: ["moore-1989-kicks", "acog-pb229-surveillance", "affirm-2018"],
  },
  {
    id: "screenings",
    title: "Screening timeline",
    how: "Windows follow ACOG and CDC schedules for a typical low-risk US pregnancy: dating and first labs at 6–10 weeks, genetic screening from 10 weeks, anatomy scan at 18–22, glucose test at 24–28, Tdap at 27–36, RSV at 32–36 in season and group B strep at 36–37.",
    limits: "Your provider's schedule may differ, especially if your pregnancy is higher risk.",
    sources: ["acog-pb226-screening", "acog-pb190-gdm", "cdc-vaccines-pregnancy", "acog-co797-gbs", "acog-pb181-rh", "uspstf-aspirin", "acog-syphilis-2024", "acog-cpg5-mental-health"],
  },
  {
    id: "warning-signs",
    title: "Urgent warning signs",
    how: "The list follows the CDC Hear Her urgent maternal warning signs. Any of them means call your provider now, or 911 in an emergency.",
    sources: ["cdc-hear-her"],
  },
  {
    id: "ai",
    title: "Ask & Scan (AI)",
    how: "Answers come from an AI model instructed to stay within ACOG, CDC, FDA and NIH guidance and grounded in StrictMommy's own safety and nutrition database, which it cites. Urgent symptoms are caught before the AI is asked and shown the warning-signs card. Scans only identify foods and products; every number comes from our database.",
    limits: "AI can be wrong. It never replaces your provider, and it won't diagnose or change medicines.",
    sources: ["mothertobaby", "cdc-hear-her"],
  },
];
