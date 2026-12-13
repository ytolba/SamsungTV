import type { NutrientId } from "./nutrients";
import type { SourceId } from "./sources";

/**
 * Week-by-week content: prenatal screenings, the baby's development and which
 * nutrients matter most at each stage.
 *
 * Screening windows follow ACOG and CDC schedules for a typical low-risk US
 * pregnancy. Your provider's schedule may differ.
 */

export type Screening = {
  id: string;
  name: string;
  /** Inclusive gestational-week window. */
  fromWeek: number;
  toWeek: number;
  optional?: boolean;
  what: string;
  /** Extra detail for one group only, e.g. Rh-negative. */
  note?: string;
  sources?: SourceId[];
};

export const SCREENINGS: Screening[] = [
  { id: "first-visit", name: "First prenatal visit", fromWeek: 6, toWeek: 10, what: "Confirms your due date and checks blood type and Rh factor, hemoglobin (anemia), immunity to rubella and chickenpox, HIV, hepatitis B and C, syphilis, and a urine culture. Many practices do a dating ultrasound too." , sources: ["acog-co700-due-date", "acog-syphilis-2024"] },
  { id: "cfdna", name: "Cell-free DNA screening (NIPT)", fromWeek: 10, toWeek: 22, optional: true, what: "A blood test that screens for Down syndrome and other chromosome conditions. It can also tell you the sex if you want to know." , sources: ["acog-pb226-screening"] },
  { id: "nt-scan", name: "Nuchal translucency ultrasound", fromWeek: 11, toWeek: 13, optional: true, what: "Measures fluid at the back of the baby's neck as part of first-trimester screening." , sources: ["acog-pb226-screening"] },
  { id: "aspirin", name: "Ask about low-dose aspirin", fromWeek: 12, toWeek: 16, what: "If you're at higher risk of preeclampsia (high blood pressure, diabetes, twins, previous preeclampsia, or several moderate risk factors), low-dose aspirin started by 16 weeks lowers that risk." , sources: ["uspstf-aspirin"] },
  { id: "quad", name: "Quad screen / AFP", fromWeek: 15, toWeek: 22, optional: true, what: "A blood test that screens for neural tube defects and some chromosome conditions." , sources: ["acog-pb226-screening"] },
  { id: "anatomy", name: "Anatomy ultrasound", fromWeek: 18, toWeek: 22, what: "A detailed scan of the baby's organs, spine, heart, limbs and growth, plus the placenta's position." },
  { id: "glucose", name: "Glucose screening (gestational diabetes)", fromWeek: 24, toWeek: 28, what: "You drink a sugary solution, then have a blood draw. Hemoglobin and antibodies are often rechecked at the same visit, and ACOG now recommends rechecking syphilis around 28 weeks for everyone." , sources: ["acog-pb190-gdm", "acog-syphilis-2024"] },
  { id: "mood", name: "Mood & anxiety check-in", fromWeek: 24, toWeek: 32, what: "ACOG recommends screening for depression and anxiety at least once in pregnancy. Feeling low, anxious or not like yourself is common and very treatable, so mention it at any visit.", sources: ["acog-cpg5-mental-health"] },
  { id: "rhogam", name: "Rh immune globulin (if Rh-negative)", fromWeek: 28, toWeek: 28, what: "Given only if your blood type is Rh-negative. It stops your body making antibodies against an Rh-positive baby.", note: "Only if you're Rh-negative" , sources: ["acog-pb181-rh"] },
  { id: "kick-counts", name: "Start daily kick counts", fromWeek: 28, toWeek: 40, what: "Get to know your baby's normal movement pattern. Use the kick counter in Markers." , sources: ["acog-pb229-surveillance", "moore-1989-kicks"] },
  { id: "tdap", name: "Tdap vaccine", fromWeek: 27, toWeek: 36, what: "Recommended every pregnancy, ideally early in this window, to protect your newborn from whooping cough." , sources: ["cdc-vaccines-pregnancy"] },
  { id: "rsv", name: "RSV vaccine (Sept–Jan)", fromWeek: 32, toWeek: 36, what: "Given during RSV season. Alternatively, the baby can get an RSV antibody shot after birth." , sources: ["cdc-vaccines-pregnancy"] },
  { id: "gbs", name: "Group B strep swab", fromWeek: 36, toWeek: 37, what: "A quick swab. If it's positive, you get IV antibiotics in labour to protect the baby." , sources: ["acog-co797-gbs"] },
  { id: "birth-plan", name: "Birth plan & hospital bag", fromWeek: 35, toWeek: 37, what: "Pre-register at your hospital, install the car seat, and talk through your plan and your postpartum support." },
  { id: "weekly-visits", name: "Weekly visits begin", fromWeek: 36, toWeek: 40, what: "Visits are about every 4 weeks until 28, every 2 weeks until 36, then weekly." },
  { id: "postdates", name: "Post-dates plan", fromWeek: 39, toWeek: 41, what: "Discuss induction timing and extra monitoring if you go past your due date." },
];

export type DevelopmentStage = {
  fromWeek: number;
  toWeek: number;
  headline: string;
  body: string;
  /** Nutrients to prioritise in this window. */
  focus: NutrientId[];
  focusWhy: string;
};

export const DEVELOPMENT: DevelopmentStage[] = [
  { fromWeek: 0, toWeek: 5, headline: "Implantation and the very first cells", body: "The embryo implants and starts forming three cell layers that will become every organ. The neural tube begins forming.", focus: ["folate", "iodine", "b12"], focusWhy: "Folate is most critical now: the neural tube closes by about week 6, often before you've had a positive test." },
  { fromWeek: 6, toWeek: 9, headline: "Heartbeat, neural tube and limb buds", body: "The neural tube has closed. The heart starts beating, and arms, legs, eyes and ears begin to form. This is the most sensitive window for birth defects.", focus: ["folate", "choline", "b12"], focusWhy: "Keep up folate, choline and B12 for the brain and spinal cord. Eat small, frequent meals if nausea hits." },
  { fromWeek: 10, toWeek: 13, headline: "All organs are in place", body: "The embryo is now called a fetus. Every major organ has formed and starts maturing. Fingers, toes and tooth buds appear.", focus: ["iodine", "folate", "protein"], focusWhy: "The baby depends on your thyroid hormone, so iodine matters now." },
  { fromWeek: 14, toWeek: 17, headline: "Bones harden and the skeleton forms", body: "Bones start to mineralize. The baby makes practice breathing movements and can make facial expressions.", focus: ["calcium", "vitaminD", "protein"], focusWhy: "Your energy needs rise by about 340 kcal a day in the second trimester. Calcium and vitamin D support the hardening bones." },
  { fromWeek: 18, toWeek: 22, headline: "Senses switch on, and you feel movement", body: "Most people first feel 'quickening' between 18 and 22 weeks. Hearing develops; the baby can hear your heartbeat and voice. The anatomy scan happens now.", focus: ["iron", "protein", "dha"], focusWhy: "Your blood volume is expanding fast, so iron needs peak. Pair plant iron with vitamin C." },
  { fromWeek: 23, toWeek: 27, headline: "Lungs branch out and the brain folds", body: "The lungs develop surfactant. The brain grows rapidly and starts forming its folds. A baby born now could survive with intensive care.", focus: ["dha", "choline", "iron"], focusWhy: "The brain's growth spurt starts. Aim for 2–3 servings a week of low-mercury fish, or a DHA supplement." },
  { fromWeek: 28, toWeek: 31, headline: "Third trimester: eyes open, fat stores begin", body: "The baby opens their eyes, sleeps and wakes in cycles, and starts gaining fat. Weight roughly doubles over the next 6 weeks.", focus: ["dha", "calcium", "iron"], focusWhy: "Most of the calcium for the skeleton and most of the DHA for the brain are deposited in the third trimester. Energy needs are now about 450 kcal a day above baseline." },
  { fromWeek: 32, toWeek: 36, headline: "Rapid brain growth and gaining weight", body: "The baby gains about half a pound a week. The brain grows quickly, and the lungs and immune system mature. Most babies settle head-down.", focus: ["dha", "choline", "protein"], focusWhy: "The brain triples in size during the third trimester, and DHA and choline are its building blocks." },
  { fromWeek: 37, toWeek: 42, headline: "Full term: getting ready for birth", body: "From 39 weeks the baby is full term. They're stocking up on iron and antibodies from you for their first months.", focus: ["iron", "protein", "fiber"], focusWhy: "The baby builds iron stores to last about 6 months. Fibre and fluids help with late-pregnancy constipation." },
];

export function developmentForWeek(week: number): DevelopmentStage {
  return DEVELOPMENT.find((d) => week >= d.fromWeek && week <= d.toWeek) ?? DEVELOPMENT[DEVELOPMENT.length - 1];
}

/**
 * Estimated fetal weight at the 50th percentile by completed week (Hadlock
 * 1991 ultrasound reference), in grams. Individual babies vary widely; your
 * provider tracks growth by fundal height and ultrasound.
 */
export const FETAL_WEIGHT_G: Record<number, number> = {
  14: 93, 15: 117, 16: 146, 17: 181, 18: 223, 19: 273, 20: 331, 21: 399, 22: 478, 23: 568, 24: 670,
  25: 785, 26: 913, 27: 1055, 28: 1210, 29: 1379, 30: 1559, 31: 1751, 32: 1953, 33: 2162, 34: 2377,
  35: 2595, 36: 2813, 37: 3028, 38: 3236, 39: 3435, 40: 3619,
};

/**
 * Body markers and the thresholds that matter in pregnancy.
 *  - Blood pressure: ACOG Practice Bulletin 222. 140/90 or higher is
 *    hypertension; 160/110 or higher is severe and needs care right away.
 *  - Glucose: ACOG Practice Bulletin 190 targets when monitoring gestational
 *    diabetes; lows use the ADA hypoglycemia levels.
 *  - Hemoglobin: CDC anemia cut-offs by trimester.
 */
export const BP_THRESHOLDS = { elevatedSys: 140, elevatedDia: 90, severeSys: 160, severeDia: 110 } as const;

export const GLUCOSE_TARGETS = { fasting: 95, oneHour: 140, twoHour: 120 } as const;

/** ADA hypoglycemia levels, mg/dL. */
export const GLUCOSE_LOW = { level1: 70, level2: 54 } as const;

export const HEMOGLOBIN_MIN: Record<1 | 2 | 3, number> = { 1: 11, 2: 10.5, 3: 11 };

/**
 * Urgent warning signs, adapted from the CDC "Hear Her" campaign and the
 * AWHONN urgent maternal warning signs. Any of these means call your provider
 * now, or 911 for an emergency.
 */
export const WARNING_SIGNS_SOURCES: SourceId[] = ["cdc-hear-her"];

export const WARNING_SIGNS: string[] = [
  "Vaginal bleeding, or fluid leaking",
  "A severe headache that won't go away, or vision changes (blurring, spots, flashing lights)",
  "Sudden swelling of your face or hands",
  "Severe belly pain that doesn't go away",
  "Your baby moving less than usual, or not at all",
  "Fever of 100.4°F (38°C) or higher",
  "Chest pain, a fast heartbeat, or trouble breathing",
  "Regular contractions before 37 weeks (4 or more an hour)",
  "Severe nausea or vomiting, or being unable to keep fluids down",
  "Fainting, or seizures",
  "Thoughts of harming yourself or your baby (call or text 988 in the US)",
];
