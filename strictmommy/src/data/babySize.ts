import { FETAL_WEIGHT_G } from "./timeline";

/**
 * "Your baby is the size of…" comparisons. These are the familiar, friendly
 * comparisons used across pregnancy apps and ACOG patient materials: rough
 * length matches, for delight rather than measurement. Weights from week 14
 * come from the Hadlock 50th percentile (FETAL_WEIGHT_G); lengths before 14
 * weeks are approximate crown-to-rump lengths.
 */
export type BabySize = { week: number; thing: string; emoji: string; lengthCm: number };

const SIZES: BabySize[] = [
  { week: 4, thing: "poppy seed", emoji: "🌱", lengthCm: 0.1 },
  { week: 5, thing: "sesame seed", emoji: "🌱", lengthCm: 0.2 },
  { week: 6, thing: "lentil", emoji: "🌱", lengthCm: 0.5 },
  { week: 7, thing: "blueberry", emoji: "🫐", lengthCm: 1 },
  { week: 8, thing: "kidney bean", emoji: "🫘", lengthCm: 1.6 },
  { week: 9, thing: "cherry", emoji: "🍒", lengthCm: 2.3 },
  { week: 10, thing: "strawberry", emoji: "🍓", lengthCm: 3.1 },
  { week: 11, thing: "kiwi", emoji: "🥝", lengthCm: 4.1 },
  { week: 12, thing: "egg", emoji: "🥚", lengthCm: 5.4 },
  { week: 13, thing: "lemon", emoji: "🍋", lengthCm: 7.4 },
  { week: 14, thing: "peach", emoji: "🍑", lengthCm: 8.7 },
  { week: 15, thing: "apple", emoji: "🍎", lengthCm: 10.1 },
  { week: 16, thing: "avocado", emoji: "🥑", lengthCm: 11.6 },
  { week: 17, thing: "pear", emoji: "🍐", lengthCm: 13 },
  { week: 18, thing: "bell pepper", emoji: "🫑", lengthCm: 14.2 },
  { week: 19, thing: "mango", emoji: "🥭", lengthCm: 15.3 },
  { week: 20, thing: "banana", emoji: "🍌", lengthCm: 25.6 },
  { week: 21, thing: "carrot", emoji: "🥕", lengthCm: 26.7 },
  { week: 22, thing: "cucumber", emoji: "🥒", lengthCm: 27.8 },
  { week: 23, thing: "grapefruit", emoji: "🍊", lengthCm: 28.9 },
  { week: 24, thing: "ear of corn", emoji: "🌽", lengthCm: 30 },
  { week: 25, thing: "head of broccoli", emoji: "🥦", lengthCm: 34.6 },
  { week: 26, thing: "head of lettuce", emoji: "🥬", lengthCm: 35.6 },
  { week: 27, thing: "bunch of kale", emoji: "🥬", lengthCm: 36.6 },
  { week: 28, thing: "eggplant", emoji: "🍆", lengthCm: 37.6 },
  { week: 29, thing: "acorn squash", emoji: "🎃", lengthCm: 38.6 },
  { week: 30, thing: "cabbage", emoji: "🥬", lengthCm: 39.9 },
  { week: 31, thing: "coconut", emoji: "🥥", lengthCm: 41.1 },
  { week: 32, thing: "napa cabbage", emoji: "🥬", lengthCm: 42.4 },
  { week: 33, thing: "pineapple", emoji: "🍍", lengthCm: 43.7 },
  { week: 34, thing: "cantaloupe", emoji: "🍈", lengthCm: 45 },
  { week: 35, thing: "honeydew melon", emoji: "🍈", lengthCm: 46.2 },
  { week: 36, thing: "romaine lettuce", emoji: "🥬", lengthCm: 47.4 },
  { week: 37, thing: "bunch of Swiss chard", emoji: "🥬", lengthCm: 48.6 },
  { week: 38, thing: "leek", emoji: "🥬", lengthCm: 49.8 },
  { week: 39, thing: "small watermelon", emoji: "🍉", lengthCm: 50.7 },
  { week: 40, thing: "small pumpkin", emoji: "🎃", lengthCm: 51.2 },
];

/** Size comparison for a completed week (clamped to 4–40). */
export function babySizeForWeek(week: number): BabySize {
  const w = Math.max(4, Math.min(40, Math.floor(week)));
  return SIZES.find((s) => s.week === w) ?? SIZES[SIZES.length - 1];
}

/** Estimated weight in grams from week 14, else null. */
export function babyWeightForWeek(week: number): number | null {
  const w = Math.min(40, Math.floor(week));
  return FETAL_WEIGHT_G[w] ?? null;
}
