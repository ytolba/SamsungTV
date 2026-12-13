import { FOOD_BY_ID } from "../data/foods";
import { NUTRIENTS, type NutrientAmounts, type NutrientDef, type NutrientId } from "../data/nutrients";

export type Diet = "omnivore" | "pescatarian" | "vegetarian" | "vegan";

export type TargetProfile = {
  ageGroup: "teen" | "adult";
  twins: boolean;
  diet: Diet;
};

/** A logged food: a food id and how many servings. */
/**
 * One logged item. `foodId` points into FOODS; a scanned label instead carries
 * its own per-serving `custom` nutrients (foodId is then "custom").
 */
export type LogEntry = {
  id: string;
  foodId: string;
  servings: number;
  at: number;
  custom?: { name: string; serving: string; nutrients: NutrientAmounts; supplement: boolean };
};

/** Display name and serving for a log entry, scanned or from the food list. */
export function entryInfo(e: LogEntry): { name: string; serving: string; supplement: boolean } | null {
  if (e.custom) return { name: e.custom.name, serving: e.custom.serving, supplement: e.custom.supplement };
  const f = FOOD_BY_ID[e.foodId];
  return f ? { name: f.name, serving: f.serving, supplement: f.group === "Supplements" } : null;
}

/**
 * Daily target for one nutrient given the profile. Teens (14–18) need more
 * calcium; twins need more protein; vegetarians and vegans absorb about half
 * as much iron (NIH ODS: 1.8× the RDA).
 */
export function targetFor(n: NutrientDef, profile: TargetProfile): number {
  let t = n.target;
  if (profile.ageGroup === "teen" && n.teenTarget) t = n.teenTarget;
  if (profile.twins && n.twinTarget) t = n.twinTarget;
  if (n.id === "iron" && (profile.diet === "vegetarian" || profile.diet === "vegan")) t = Math.round(t * 1.8);
  return t;
}

export function targets(profile: TargetProfile): Record<NutrientId, number> {
  return Object.fromEntries(NUTRIENTS.map((n) => [n.id, targetFor(n, profile)])) as Record<NutrientId, number>;
}

export function totals(entries: LogEntry[]): Record<NutrientId, number> {
  const out = Object.fromEntries(NUTRIENTS.map((n) => [n.id, 0])) as Record<NutrientId, number>;
  for (const e of entries) {
    const nutrients = e.custom?.nutrients ?? FOOD_BY_ID[e.foodId]?.nutrients;
    if (!nutrients) continue;
    for (const [key, value] of Object.entries(nutrients) as [NutrientId, number][]) {
      if (key in out && Number.isFinite(value)) out[key] += value * e.servings;
    }
  }
  return out;
}

export type NutrientStatus = {
  def: NutrientDef;
  amount: number;
  target: number;
  /** 0–1+ of the target. For limits, how much of the ceiling is used. */
  ratio: number;
  state: "met" | "partial" | "low" | "under-limit" | "near-limit" | "over-limit";
};

export function statusFor(def: NutrientDef, amount: number, target: number): NutrientStatus {
  const ratio = target > 0 ? amount / target : 0;
  let state: NutrientStatus["state"];
  if (def.kind === "limit") state = ratio > 1 ? "over-limit" : ratio >= 0.75 ? "near-limit" : "under-limit";
  else state = ratio >= 1 ? "met" : ratio >= 0.5 ? "partial" : "low";
  return { def, amount, target, ratio, state };
}

export function dailyStatus(entries: LogEntry[], profile: TargetProfile): NutrientStatus[] {
  const t = targets(profile);
  const sum = totals(entries);
  return NUTRIENTS.map((n) => statusFor(n, sum[n.id], t[n.id]));
}

/**
 * One 0–100 number for the day: the average share of each goal met, each
 * capped at 100%. Going over the caffeine limit takes 10 points off.
 */
export function dailyScore(statuses: NutrientStatus[]): number {
  const goals = statuses.filter((s) => s.def.kind === "goal");
  if (goals.length === 0) return 0;
  const avg = goals.reduce((acc, s) => acc + Math.min(1, s.ratio), 0) / goals.length;
  const penalty = statuses.some((s) => s.state === "over-limit") ? 10 : 0;
  return Math.max(0, Math.round(avg * 100) - penalty);
}

/**
 * Foods that best close today's biggest gaps: score each food by how much of
 * the missing amount one serving covers, summed over the nutrients that are
 * still short. Foods that would push caffeine over the limit are skipped, and
 * so are foods that don't fit the diet.
 */
const NOT_VEGETARIAN = new Set(["Protein", "Seafood"]);
const NOT_VEGAN_IDS = new Set(["egg", "milk", "greek-yogurt", "yogurt", "cheddar", "cottage", "latte"]);

export function fitsDiet(foodId: string, diet: Diet): boolean {
  const food = FOOD_BY_ID[foodId];
  if (!food) return false;
  if (diet === "omnivore") return true;
  if (diet === "pescatarian") return food.group !== "Protein" || food.id === "egg";
  if (NOT_VEGETARIAN.has(food.group) && food.id !== "egg") return false;
  if (diet === "vegan" && (NOT_VEGAN_IDS.has(food.id) || food.id === "dha-supp")) return false;
  return true;
}

export function suggestFoods(statuses: NutrientStatus[], diet: Diet, limit = 5): { foodId: string; covers: NutrientId[] }[] {
  const gaps = statuses.filter((s) => s.def.kind === "goal" && s.ratio < 1);
  const caffeine = statuses.find((s) => s.def.id === "caffeine");
  const caffeineLeft = caffeine ? caffeine.target - caffeine.amount : Infinity;
  const scored = Object.values(FOOD_BY_ID)
    .filter((f) => fitsDiet(f.id, diet) && f.group !== "Drinks")
    .filter((f) => (f.nutrients.caffeine ?? 0) <= caffeineLeft)
    .map((f) => {
      let score = 0;
      const covers: NutrientId[] = [];
      for (const g of gaps) {
        const v = f.nutrients[g.def.id] ?? 0;
        if (v <= 0) continue;
        const missing = g.target - g.amount;
        const share = Math.min(v, missing) / g.target;
        if (share >= 0.1) covers.push(g.def.id);
        score += share;
      }
      return { foodId: f.id, covers, score };
    })
    .filter((x) => x.score > 0.15 && x.covers.length > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ foodId, covers }) => ({ foodId, covers }));
}

export function formatAmount(value: number, unit: string): string {
  const v = value >= 100 ? Math.round(value) : value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${v.toLocaleString("en-US")} ${unit}`;
}

export function topSources(nutrientId: NutrientId, diet: Diet, limit = 6) {
  return Object.values(FOOD_BY_ID)
    .filter((f) => fitsDiet(f.id, diet) && f.group !== "Supplements" && (f.nutrients[nutrientId] ?? 0) > 0)
    .sort((a, b) => (b.nutrients[nutrientId] ?? 0) - (a.nutrients[nutrientId] ?? 0))
    .slice(0, limit);
}

export type { NutrientAmounts };

/**
 * Upper-limit check (Tolerable Upper Intake Levels, National Academies via
 * NIH ODS). For most nutrients the UL covers everything you eat and take. For
 * folate it covers only folic acid from supplements, so supplement folate is
 * converted back from DFE (1 mcg folic acid with food = 1.7 mcg DFE).
 * A provider may prescribe more on purpose (iron for anemia, 4 mg folic acid
 * after a neural tube defect), so this is a gentle "check with them", never a
 * stop.
 */
export type LimitWarning = { def: NutrientDef; amount: number; limit: number; supplementsOnly: boolean };

const DFE_PER_MCG_FOLIC_ACID = 1.7;

export function upperLimitWarnings(entries: LogEntry[], profile: TargetProfile): LimitWarning[] {
  const all = totals(entries);
  const supplementEntries = entries.filter((e) => entryInfo(e)?.supplement);
  const fromSupplements = totals(supplementEntries);
  const out: LimitWarning[] = [];
  for (const def of NUTRIENTS) {
    if (!def.upperLimit) continue;
    const limit = profile.ageGroup === "teen" && def.teenUpperLimit ? def.teenUpperLimit : def.upperLimit.amount;
    const supplementsOnly = def.upperLimitFrom === "supplements";
    let amount = supplementsOnly ? fromSupplements[def.id] : all[def.id];
    if (def.id === "folate" && supplementsOnly) amount = amount / DFE_PER_MCG_FOLIC_ACID;
    if (amount > limit) out.push({ def, amount: Math.round(amount), limit, supplementsOnly });
  }
  return out;
}
