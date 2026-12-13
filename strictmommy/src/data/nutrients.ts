/**
 * The nutrients StrictMommy tracks, their pregnancy targets and why each one
 * matters for the baby.
 *
 * Targets are the US Dietary Reference Intakes for pregnancy (RDA, or AI where
 * no RDA exists), from the NIH Office of Dietary Supplements fact sheets and the
 * National Academies. DHA follows the ACOG / international consensus of at
 * least 200 mg a day. Caffeine is a ceiling, not a target (ACOG Committee
 * Opinion 462: under 200 mg a day).
 */

import type { SourceId } from "./sources";

export type NutrientId =
  | "folate"
  | "iron"
  | "choline"
  | "dha"
  | "iodine"
  | "calcium"
  | "vitaminD"
  | "protein"
  | "b12"
  | "fiber"
  | "caffeine";

export type NutrientDef = {
  id: NutrientId;
  name: string;
  unit: string;
  /** Daily goal for ages 19+. `kind: "limit"` means stay under it. */
  target: number;
  /** Goal for ages 14–18 where it differs. */
  teenTarget?: number;
  /** Twin pregnancies where guidance differs. */
  twinTarget?: number;
  /** Tolerable upper intake (from all sources unless noted). */
  upperLimit?: { amount: number; note: string };
  /** Upper limit for ages 14–18 where it differs from the adult one. */
  teenUpperLimit?: number;
  /**
   * Which sources count toward the upper limit: everything you eat and take,
   * or supplements only (folic acid, magnesium).
   */
  upperLimitFrom?: "all" | "supplements";
  /** Research and guidance this entry follows. Filled from NUTRIENT_SOURCES. */
  sources: SourceId[];
  kind: "goal" | "limit";
  /** One line for lists. */
  short: string;
  /** What it does for the baby. */
  forBaby: string;
  /** When in pregnancy it matters most. */
  peak: string;
  tips: string[];
  /** Vegetarian or vegan cautions. */
  dietNote?: string;
};

const RAW_NUTRIENTS: Omit<NutrientDef, "sources">[] = [
  {
    id: "folate",
    name: "Folate",
    unit: "mcg DFE",
    target: 600,
    upperLimit: { amount: 1000, note: "The 1,000 mcg ceiling applies to folic acid from supplements and fortified foods, not folate from whole foods. Your provider may prescribe more (often 4,000 mcg) after a previous neural tube defect. Ages 14–18: 800 mcg." },
    teenUpperLimit: 800,
    upperLimitFrom: "supplements",
    kind: "goal",
    short: "Closes the neural tube",
    forBaby:
      "The neural tube, which becomes the brain and spinal cord, closes by about week 6 of pregnancy, often before you know you're pregnant. Enough folate early on cuts the risk of neural tube defects such as spina bifida.",
    peak: "Before conception and weeks 0–12",
    tips: [
      "Take a supplement with 400 mcg folic acid every day, starting at least a month before conception if you can.",
      "Lentils, edamame, asparagus, spinach and fortified grains are the richest food sources.",
      "Folic acid counts 1.7× toward DFE: 400 mcg folic acid = 680 mcg DFE.",
    ],
  },
  {
    id: "iron",
    name: "Iron",
    unit: "mg",
    target: 27,
    upperLimit: { amount: 45, note: "From all sources. Take more only if your provider prescribes it for anemia." },
    upperLimitFrom: "all",
    kind: "goal",
    short: "Builds blood for two",
    forBaby:
      "Your blood volume grows by about 45% to supply the placenta. Iron carries oxygen to the baby and builds the iron stores they live on for their first six months. Low iron is linked to preterm birth and low birth weight.",
    peak: "Second and third trimesters",
    tips: [
      "Eat vitamin C (citrus, peppers, strawberries) with plant iron to absorb up to 3× more.",
      "Take iron 1–2 hours apart from calcium, coffee and tea, which block absorption.",
      "Heme iron from red meat, poultry and fish is absorbed best.",
    ],
    dietNote: "Plant iron is absorbed less well, so vegetarians may need about 1.8× as much. Ask about a ferritin check.",
  },
  {
    id: "choline",
    name: "Choline",
    unit: "mg",
    target: 450,
    upperLimit: { amount: 3500, note: "From all sources (3,000 mg for ages 14–18)." },
    teenUpperLimit: 3000,
    upperLimitFrom: "all",
    kind: "goal",
    short: "Brain and memory centres",
    forBaby:
      "Choline helps build the brain's memory centre (the hippocampus) and, like folate, helps prevent neural tube defects. Most prenatal vitamins contain little or none, and over 90% of pregnant people fall short.",
    peak: "Whole pregnancy, especially the third trimester",
    tips: [
      "Two eggs give you about 290 mg, the easiest way to get there.",
      "Check your prenatal's label. If it has under 100 mg, ask about a separate choline supplement.",
    ],
    dietNote: "Vegans get most choline from soy, beans, quinoa and cruciferous vegetables, and often need a supplement.",
  },
  {
    id: "dha",
    name: "DHA (omega-3)",
    unit: "mg",
    target: 200,
    kind: "goal",
    short: "Eyes and brain",
    forBaby:
      "DHA is a building block of the baby's brain and retina. It builds up fastest in the third trimester, when the brain triples in size. Getting enough is also linked to lower rates of early preterm birth.",
    peak: "Third trimester",
    tips: [
      "Eat 8–12 oz a week of low-mercury fish such as salmon, sardines, trout or anchovies.",
      "If you don't eat fish, an algae-oil DHA supplement works. Avoid cod liver oil, which carries too much vitamin A.",
      "The omega-3 in walnuts, chia and flax (ALA) converts poorly to DHA.",
    ],
    dietNote: "Vegans and vegetarians: use an algae-based DHA supplement.",
  },
  {
    id: "iodine",
    name: "Iodine",
    unit: "mcg",
    target: 220,
    upperLimit: { amount: 1100, note: "From all sources (900 mcg for ages 14–18). Kelp supplements can far exceed this." },
    teenUpperLimit: 900,
    upperLimitFrom: "all",
    kind: "goal",
    short: "Thyroid and brain wiring",
    forBaby:
      "The baby relies on your thyroid hormone until about week 18, and iodine is how you make it. Even mild deficiency is linked to lower IQ. Many prenatal vitamins have none.",
    peak: "First half of pregnancy",
    tips: [
      "ACOG and the American Thyroid Association advise a prenatal with 150 mcg iodine.",
      "Dairy, eggs, cod and iodized salt are reliable sources. Sea salt and most plant milks are not.",
    ],
    dietNote: "Vegans get little iodine without iodized salt or a supplement.",
  },
  {
    id: "calcium",
    name: "Calcium",
    unit: "mg",
    target: 1000,
    teenTarget: 1300,
    upperLimit: { amount: 2500, note: "From all sources (3,000 mg for ages 14–18)." },
    teenUpperLimit: 3000,
    upperLimitFrom: "all",
    kind: "goal",
    short: "Bones and teeth",
    forBaby:
      "The baby's skeleton takes about 30 g of calcium, mostly in the third trimester. If you don't eat enough, it comes out of your own bones.",
    peak: "Third trimester",
    tips: [
      "Three servings of dairy or calcium-fortified alternatives a day covers most of it.",
      "Your body absorbs calcium best 500 mg or less at a time.",
    ],
  },
  {
    id: "vitaminD",
    name: "Vitamin D",
    unit: "IU",
    target: 600,
    upperLimit: { amount: 4000, note: "From all sources." },
    upperLimitFrom: "all",
    kind: "goal",
    short: "Puts calcium to work",
    forBaby: "Vitamin D lets you absorb the calcium the baby's bones need, and it supports the immune system.",
    peak: "Second and third trimesters",
    tips: [
      "Few foods have much: fatty fish, fortified milk and eggs are the best.",
      "If you get little sun, ask your provider to check your level.",
    ],
  },
  {
    id: "protein",
    name: "Protein",
    unit: "g",
    target: 71,
    twinTarget: 96,
    kind: "goal",
    short: "Growth of every tissue",
    forBaby:
      "Protein builds the baby's muscles and organs, the placenta, and your own growing uterus and blood supply. Needs rise most in the second half of pregnancy.",
    peak: "Second and third trimesters",
    tips: [
      "That's about 1.1 g per kg of body weight. Spread it over 3 meals and 2 snacks.",
      "Greek yogurt, eggs, lentils, tofu, fish and lean meat are all good sources.",
    ],
  },
  {
    id: "b12",
    name: "Vitamin B12",
    unit: "mcg",
    target: 2.6,
    kind: "goal",
    short: "Nerves and red blood cells",
    forBaby: "B12 works with folate in building the neural tube and forming red blood cells. Low B12 raises the risk of neural tube defects.",
    peak: "Whole pregnancy",
    tips: ["Animal foods, fortified cereals and nutritional yeast are good sources."],
    dietNote: "Vegans need a B12 supplement or fortified foods. Plants contain no reliable B12.",
  },
  {
    id: "fiber",
    name: "Fibre",
    unit: "g",
    target: 28,
    kind: "goal",
    short: "Keeps things moving",
    forBaby:
      "Fibre is mostly for you. It eases pregnancy constipation, steadies blood sugar and is linked to lower gestational diabetes risk.",
    peak: "Whole pregnancy",
    tips: ["Beans, lentils, berries, oats and whole grains. Raise your intake slowly and drink more water as you do."],
  },
  {
    id: "caffeine",
    name: "Caffeine",
    unit: "mg",
    target: 200,
    kind: "limit",
    short: "Stay under 200 mg",
    forBaby:
      "Caffeine crosses the placenta, and the baby can't break it down. ACOG advises staying under 200 mg a day, about one 12-oz coffee.",
    peak: "Whole pregnancy",
    tips: [
      "Brewed coffee varies widely; café drinks can carry 300 mg or more.",
      "Tea, cola, chocolate and energy drinks all count.",
    ],
  },
];

/** The guidance behind each target, limit and "why it matters". */
export const NUTRIENT_SOURCES: Record<NutrientId, SourceId[]> = {
  folate: ["ods-folate", "uspstf-folic-acid", "acog-nutrition-faq"],
  iron: ["ods-iron", "acog-pb233-anemia", "cdc-1998-iron"],
  choline: ["ods-choline", "acog-nutrition-faq"],
  dha: ["ods-omega3", "fda-epa-fish", "acog-nutrition-faq"],
  iodine: ["ods-iodine", "ata-2017-thyroid"],
  calcium: ["ods-calcium", "acog-nutrition-faq"],
  vitaminD: ["ods-vitamin-d", "acog-nutrition-faq"],
  protein: ["nasem-dri-macronutrients", "dga-2020"],
  b12: ["ods-b12"],
  fiber: ["nasem-dri-macronutrients", "dga-2020"],
  caffeine: ["acog-co462-caffeine"],
};

export const NUTRIENTS: NutrientDef[] = RAW_NUTRIENTS.map((n) => ({ ...n, sources: NUTRIENT_SOURCES[n.id] }));

export const NUTRIENT_BY_ID: Record<NutrientId, NutrientDef> = Object.fromEntries(
  NUTRIENTS.map((n) => [n.id, n])
) as Record<NutrientId, NutrientDef>;

export type NutrientAmounts = Partial<Record<NutrientId, number>>;
