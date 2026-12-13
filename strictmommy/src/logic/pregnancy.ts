/**
 * Pregnancy dating and weight-gain guidance. Pure functions only — no React,
 * no storage — so they can be unit-tested with plain Node.
 *
 * Sources:
 *  - Dating: Naegele's rule, 280 days from the first day of the last
 *    menstrual period (LMP) to the estimated due date (EDD).
 *  - Weight gain: Institute of Medicine (IOM) / National Academies 2009,
 *    "Weight Gain During Pregnancy: Reexamining the Guidelines", endorsed by
 *    ACOG Committee Opinion 548.
 */

export const PREGNANCY_DAYS = 280;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Parses YYYY-MM-DD as a local calendar date (no timezone drift). */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const out = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  out.setDate(out.getDate() + days);
  return out;
}

/** Whole calendar days from a to b (b - a), ignoring time of day and DST. */
export function daysBetween(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / DAY_MS);
}

export function dueDateFromLMP(lmp: Date): Date {
  return addDays(lmp, PREGNANCY_DAYS);
}

export function lmpFromDueDate(due: Date): Date {
  return addDays(due, -PREGNANCY_DAYS);
}

export type Trimester = 1 | 2 | 3;

export type GestationalAge = {
  /** Total days since LMP. */
  days: number;
  /** Completed weeks (the "20" in 20w3d). */
  weeks: number;
  /** Extra days (the "3" in 20w3d). */
  extraDays: number;
  trimester: Trimester;
  daysUntilDue: number;
  /** 0–1 through a 40-week pregnancy, clamped. */
  progress: number;
  label: string;
};

/**
 * ACOG convention: first trimester through 13w6d, second 14w0d–27w6d, third
 * from 28w0d.
 */
export function trimesterForWeek(weeks: number): Trimester {
  if (weeks < 14) return 1;
  if (weeks < 28) return 2;
  return 3;
}

export function gestationalAge(dueDate: Date, today: Date = new Date()): GestationalAge {
  const lmp = lmpFromDueDate(dueDate);
  const days = Math.max(0, daysBetween(lmp, today));
  const weeks = Math.floor(days / 7);
  const extraDays = days % 7;
  return {
    days,
    weeks,
    extraDays,
    trimester: trimesterForWeek(weeks),
    daysUntilDue: daysBetween(today, dueDate),
    progress: Math.min(1, Math.max(0, days / PREGNANCY_DAYS)),
    label: `${weeks}w ${extraDays}d`,
  };
}

// ---------------------------------------------------------------------------
// BMI and weight gain
// ---------------------------------------------------------------------------

export type BmiCategory = "underweight" | "normal" | "overweight" | "obese";

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return "underweight";
  if (value < 25) return "normal";
  if (value < 30) return "overweight";
  return "obese";
}

export const BMI_LABEL: Record<BmiCategory, string> = {
  underweight: "Underweight (BMI under 18.5)",
  normal: "Normal weight (BMI 18.5–24.9)",
  overweight: "Overweight (BMI 25–29.9)",
  obese: "Obesity (BMI 30 or higher)",
};

export type GainGuideline = {
  /** Total recommended gain over the pregnancy, in kg. */
  totalKg: [number, number];
  /** Weekly gain in the 2nd and 3rd trimesters, in kg. Null when IOM gives none. */
  weeklyKg: [number, number] | null;
  note?: string;
};

const LB = 0.45359237;
const lb = (a: number, b: number): [number, number] => [round1(a * LB), round1(b * LB)];

/** IOM 2009 singleton guidance (lb converted to kg). */
const SINGLETON: Record<BmiCategory, GainGuideline> = {
  underweight: { totalKg: lb(28, 40), weeklyKg: lb(1, 1.3) },
  normal: { totalKg: lb(25, 35), weeklyKg: lb(0.8, 1) },
  overweight: { totalKg: lb(15, 25), weeklyKg: lb(0.5, 0.7) },
  obese: { totalKg: lb(11, 20), weeklyKg: lb(0.4, 0.6) },
};

/** IOM 2009 provisional twin guidance. No range is given for underweight. */
const TWINS: Record<BmiCategory, GainGuideline> = {
  underweight: {
    totalKg: lb(37, 54),
    weeklyKg: null,
    note: "IOM gives no twin range for a starting BMI under 18.5; this shows the normal-weight range. Your provider will set your target.",
  },
  normal: { totalKg: lb(37, 54), weeklyKg: null },
  overweight: { totalKg: lb(31, 50), weeklyKg: null },
  obese: { totalKg: lb(25, 42), weeklyKg: null },
};

/** First-trimester total gain, all categories: 0.5–2 kg (1.1–4.4 lb). */
export const FIRST_TRIMESTER_GAIN_KG: [number, number] = lb(1.1, 4.4);

export function gainGuideline(category: BmiCategory, twins: boolean): GainGuideline {
  return twins ? TWINS[category] : SINGLETON[category];
}

/**
 * The recommended cumulative gain range at a given week.
 *
 * Weeks 0–13: linear up to the first-trimester range (IOM: 0.5–2 kg total).
 *
 * After week 13, IOM gives two statements that don't reconcile exactly: a
 * weekly rate for the 2nd and 3rd trimesters, and a total for the pregnancy.
 * For a normal BMI, 2 kg + 27 weeks at the weekly rate ends at 10.3–14.3 kg,
 * while the total is 11.3–15.9 kg. So we compute both models (the weekly-rate
 * line, and a straight line from the first-trimester range to the total at
 * week 40) and show their union, capped at the total. A gain consistent with
 * either IOM statement is "within", which avoids flagging healthy gains.
 *
 * Twins have no weekly rate in IOM 2009, so only the total-anchored line is
 * used.
 */
export function expectedGainAtWeek(category: BmiCategory, twins: boolean, week: number): [number, number] {
  const g = gainGuideline(category, twins);
  const w = Math.max(0, Math.min(40, week));
  const [t1Low, t1High] = FIRST_TRIMESTER_GAIN_KG;
  if (w <= 13) {
    const f = w / 13;
    return [round1(t1Low * f), round1(t1High * f)];
  }
  const after = w - 13;
  const f = after / 27;
  const anchoredLow = t1Low + (g.totalKg[0] - t1Low) * f;
  const anchoredHigh = t1High + (g.totalKg[1] - t1High) * f;
  if (!g.weeklyKg) return [round1(anchoredLow), round1(anchoredHigh)];
  const rateLow = t1Low + after * g.weeklyKg[0];
  const rateHigh = t1High + after * g.weeklyKg[1];
  return [round1(Math.min(anchoredLow, rateLow)), round1(Math.min(g.totalKg[1], Math.max(anchoredHigh, rateHigh)))];
}

export type GainStatus = "below" | "within" | "above";

export function gainStatus(gainKg: number, range: [number, number]): GainStatus {
  if (gainKg < range[0]) return "below";
  if (gainKg > range[1]) return "above";
  return "within";
}

/**
 * Extra daily calories on top of pre-pregnancy needs, singleton (National
 * Academies DRI 2005, Dietary Guidelines 2020–2025): none in the first
 * trimester, 340 kcal in the second and 452 (shown as 450) in the third.
 * There's no official figure for twins; providers usually add more.
 */
export function extraCalories(trimester: Trimester): number {
  return trimester === 1 ? 0 : trimester === 2 ? 340 : 450;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export const kgToLb = (kg: number) => kg / LB;
export const lbToKg = (lbs: number) => lbs * LB;

export function formatWeek(ga: Pick<GestationalAge, "weeks" | "extraDays">): string {
  const d = ga.extraDays === 0 ? "" : ` ${ga.extraDays} day${ga.extraDays === 1 ? "" : "s"}`;
  return `${ga.weeks} week${ga.weeks === 1 ? "" : "s"}${d}`;
}
