import type { NutrientAmounts } from "./nutrients";

/**
 * Foods for the daily nutrient log, per typical serving.
 *
 * Values are rounded approximations from USDA FoodData Central and the NIH
 * Office of Dietary Supplements food tables. Brands and preparation vary, so
 * treat the totals as a guide, not a lab result. Folate is in mcg DFE (folic
 * acid in fortified foods counted ×1.7) and DHA in mg.
 */

export type FoodGroup = "Protein" | "Seafood" | "Dairy & alternatives" | "Legumes & soy" | "Grains" | "Vegetables" | "Fruit" | "Nuts & seeds" | "Drinks" | "Supplements";

export type Food = {
  id: string;
  name: string;
  serving: string;
  group: FoodGroup;
  nutrients: NutrientAmounts;
  /** Shown on the food row, e.g. a safety reminder. */
  note?: string;
};

export const FOODS: Food[] = [
  // Protein
  { id: "egg", name: "Egg, cooked through", serving: "1 large", group: "Protein", nutrients: { folate: 22, iron: 0.6, choline: 147, dha: 29, iodine: 26, calcium: 25, vitaminD: 44, protein: 6.3, b12: 0.5 }, note: "Cook until the yolk is firm, unless the eggs are pasteurized." },
  { id: "chicken", name: "Chicken breast, cooked", serving: "3 oz (85 g)", group: "Protein", nutrients: { folate: 3, iron: 0.9, choline: 72, protein: 26, b12: 0.3, calcium: 13 } },
  { id: "beef", name: "Lean ground beef, cooked", serving: "3 oz (85 g)", group: "Protein", nutrients: { folate: 8, iron: 2.2, choline: 72, protein: 22, b12: 2.4, calcium: 10 }, note: "Cook to 160°F (71°C)." },
  { id: "turkey", name: "Turkey breast, roasted", serving: "3 oz (85 g)", group: "Protein", nutrients: { iron: 0.6, choline: 70, protein: 25, b12: 0.3, iodine: 30 } },
  { id: "pork", name: "Pork tenderloin, cooked", serving: "3 oz (85 g)", group: "Protein", nutrients: { iron: 0.9, choline: 87, protein: 22, b12: 0.5 } },

  // Seafood (all low-mercury "best choices" except where noted)
  { id: "salmon", name: "Salmon, cooked", serving: "3 oz (85 g)", group: "Seafood", nutrients: { folate: 25, iron: 0.3, choline: 80, dha: 1240, vitaminD: 447, protein: 22, b12: 2.6, calcium: 13, iodine: 12 } },
  { id: "sardines", name: "Sardines, canned with bones", serving: "3 oz (85 g)", group: "Seafood", nutrients: { iron: 2.5, choline: 64, dha: 430, vitaminD: 164, calcium: 325, protein: 21, b12: 7.6, iodine: 30 } },
  { id: "tuna-light", name: "Canned light tuna", serving: "3 oz (85 g)", group: "Seafood", nutrients: { iron: 1.3, choline: 25, dha: 170, vitaminD: 40, iodine: 7, protein: 20, b12: 2.5 }, note: "Low mercury: up to 2–3 servings a week." },
  { id: "cod", name: "Cod, cooked", serving: "3 oz (85 g)", group: "Seafood", nutrients: { iron: 0.4, choline: 71, dha: 130, iodine: 146, protein: 19, b12: 0.9, calcium: 12 } },
  { id: "shrimp", name: "Shrimp, cooked", serving: "3 oz (85 g)", group: "Seafood", nutrients: { iron: 0.4, choline: 70, dha: 120, iodine: 13, protein: 20, b12: 1.4, calcium: 60 } },
  { id: "trout", name: "Rainbow trout, cooked", serving: "3 oz (85 g)", group: "Seafood", nutrients: { iron: 0.3, choline: 70, dha: 440, vitaminD: 645, protein: 21, b12: 3.5, calcium: 73 } },

  // Dairy & alternatives
  { id: "milk", name: "Milk, pasteurized", serving: "1 cup", group: "Dairy & alternatives", nutrients: { calcium: 300, vitaminD: 120, iodine: 85, protein: 8, b12: 1.2, choline: 43 } },
  { id: "greek-yogurt", name: "Greek yogurt, plain", serving: "3/4 cup (170 g)", group: "Dairy & alternatives", nutrients: { calcium: 190, iodine: 87, protein: 17, b12: 1.3, choline: 26 } },
  { id: "yogurt", name: "Yogurt, plain low-fat", serving: "1 cup", group: "Dairy & alternatives", nutrients: { calcium: 415, iodine: 75, protein: 13, b12: 1.4, choline: 37 } },
  { id: "cheddar", name: "Cheddar cheese", serving: "1.5 oz (42 g)", group: "Dairy & alternatives", nutrients: { calcium: 307, iodine: 21, protein: 10, b12: 0.5, choline: 7 } },
  { id: "cottage", name: "Cottage cheese, pasteurized", serving: "1/2 cup", group: "Dairy & alternatives", nutrients: { calcium: 69, iodine: 32, protein: 12, b12: 0.5, choline: 20 } },
  { id: "soy-milk", name: "Soy milk, fortified", serving: "1 cup", group: "Dairy & alternatives", nutrients: { calcium: 300, vitaminD: 100, protein: 7, b12: 1.3, iron: 1, choline: 57, folate: 20 }, note: "Most plant milks have no iodine." },

  // Legumes & soy
  { id: "lentils", name: "Lentils, cooked", serving: "1/2 cup", group: "Legumes & soy", nutrients: { folate: 179, iron: 3.3, choline: 32, protein: 9, fiber: 7.8, calcium: 19 } },
  { id: "chickpeas", name: "Chickpeas, cooked", serving: "1/2 cup", group: "Legumes & soy", nutrients: { folate: 141, iron: 2.4, choline: 35, protein: 7.3, fiber: 6.3, calcium: 40 } },
  { id: "black-beans", name: "Black beans, cooked", serving: "1/2 cup", group: "Legumes & soy", nutrients: { folate: 128, iron: 1.8, choline: 28, protein: 7.6, fiber: 7.5, calcium: 23 } },
  { id: "kidney-beans", name: "Kidney beans, cooked", serving: "1/2 cup", group: "Legumes & soy", nutrients: { folate: 115, iron: 2, choline: 27, protein: 7.7, fiber: 5.7, calcium: 31 } },
  { id: "edamame", name: "Edamame, shelled", serving: "1/2 cup", group: "Legumes & soy", nutrients: { folate: 241, iron: 1.8, choline: 50, protein: 9, fiber: 4, calcium: 49 } },
  { id: "tofu", name: "Tofu, firm (calcium-set)", serving: "1/2 cup", group: "Legumes & soy", nutrients: { calcium: 253, iron: 3.4, protein: 10, choline: 35, folate: 19, fiber: 0.5 } },
  { id: "peanut-butter", name: "Peanut butter", serving: "2 tbsp", group: "Legumes & soy", nutrients: { folate: 20, iron: 0.6, choline: 20, protein: 7, fiber: 1.6, calcium: 17 } },

  // Grains
  { id: "fortified-cereal", name: "Fortified breakfast cereal", serving: "1 serving (25% DV)", group: "Grains", nutrients: { folate: 100, iron: 4.5, b12: 0.6, fiber: 3, protein: 3 }, note: "Fortification varies a lot: check your box." },
  { id: "oatmeal", name: "Oatmeal, cooked", serving: "1 cup", group: "Grains", nutrients: { iron: 2.1, protein: 6, fiber: 4, folate: 14, choline: 17, calcium: 21 } },
  { id: "quinoa", name: "Quinoa, cooked", serving: "1 cup", group: "Grains", nutrients: { folate: 78, iron: 2.8, choline: 43, protein: 8, fiber: 5.2, calcium: 31 } },
  { id: "enriched-rice", name: "White rice, enriched", serving: "1/2 cup cooked", group: "Grains", nutrients: { folate: 90, iron: 1.4, protein: 2.2, fiber: 0.3 } },
  { id: "bread", name: "Bread, whole wheat", serving: "1 slice", group: "Grains", nutrients: { folate: 14, iron: 0.8, protein: 3.6, fiber: 1.9, calcium: 50 } },
  { id: "enriched-bread", name: "Bread, enriched white", serving: "1 slice", group: "Grains", nutrients: { folate: 50, iron: 0.9, protein: 2.6, fiber: 0.6, calcium: 40 } },

  // Vegetables
  { id: "spinach", name: "Spinach, cooked", serving: "1/2 cup", group: "Vegetables", nutrients: { folate: 131, iron: 3.2, calcium: 122, fiber: 2.2, protein: 2.7, choline: 18 } },
  { id: "asparagus", name: "Asparagus, cooked", serving: "4 spears", group: "Vegetables", nutrients: { folate: 89, iron: 0.5, fiber: 1.2, protein: 1.4, choline: 16 } },
  { id: "broccoli", name: "Broccoli, cooked", serving: "1/2 cup", group: "Vegetables", nutrients: { folate: 52, iron: 0.5, calcium: 31, fiber: 2.6, protein: 1.9, choline: 31 } },
  { id: "brussels", name: "Brussels sprouts, cooked", serving: "1/2 cup", group: "Vegetables", nutrients: { folate: 78, iron: 0.9, calcium: 28, fiber: 2, protein: 2, choline: 32 } },
  { id: "kale", name: "Kale, cooked", serving: "1/2 cup", group: "Vegetables", nutrients: { folate: 9, iron: 0.6, calcium: 90, fiber: 2.6, protein: 2.5 } },
  { id: "potato", name: "Potato with skin, baked", serving: "1 medium", group: "Vegetables", nutrients: { folate: 48, iron: 1.9, choline: 26, fiber: 3.8, protein: 4.3, calcium: 26 } },
  { id: "sweet-potato", name: "Sweet potato, baked", serving: "1 medium", group: "Vegetables", nutrients: { folate: 7, iron: 0.8, fiber: 3.8, protein: 2, calcium: 43, choline: 15 } },
  { id: "avocado", name: "Avocado", serving: "1/2 fruit", group: "Vegetables", nutrients: { folate: 82, iron: 0.6, fiber: 6.7, protein: 2, choline: 14, calcium: 12 } },
  { id: "nori", name: "Nori seaweed", serving: "1 sheet", group: "Vegetables", nutrients: { iodine: 40, folate: 4 }, note: "Iodine varies a lot. Avoid kelp, which can be extremely high." },

  // Fruit
  { id: "orange", name: "Orange", serving: "1 medium", group: "Fruit", nutrients: { folate: 39, calcium: 52, fiber: 3.1, protein: 1.2 } },
  { id: "oj-fortified", name: "Orange juice, Ca + D fortified", serving: "1 cup", group: "Fruit", nutrients: { folate: 74, calcium: 350, vitaminD: 100, fiber: 0.5, protein: 1.7 }, note: "Pasteurized only." },
  { id: "strawberries", name: "Strawberries", serving: "1 cup", group: "Fruit", nutrients: { folate: 36, iron: 0.6, fiber: 3, calcium: 24 } },
  { id: "banana", name: "Banana", serving: "1 medium", group: "Fruit", nutrients: { folate: 24, iron: 0.3, fiber: 3.1, protein: 1.3, choline: 12 } },
  { id: "raspberries", name: "Raspberries", serving: "1 cup", group: "Fruit", nutrients: { folate: 26, iron: 0.8, fiber: 8, calcium: 31 } },

  // Nuts & seeds
  { id: "almonds", name: "Almonds", serving: "1 oz (23 nuts)", group: "Nuts & seeds", nutrients: { calcium: 76, iron: 1, fiber: 3.5, protein: 6, folate: 12 } },
  { id: "pumpkin-seeds", name: "Pumpkin seeds, shelled", serving: "1 oz", group: "Nuts & seeds", nutrients: { iron: 2.5, protein: 8.5, fiber: 1.7, folate: 16 } },
  { id: "chia", name: "Chia seeds", serving: "1 oz (2 tbsp)", group: "Nuts & seeds", nutrients: { calcium: 179, iron: 2.2, fiber: 9.8, protein: 4.7 }, note: "Its omega-3 is ALA, which barely converts to DHA." },
  { id: "walnuts", name: "Walnuts", serving: "1 oz", group: "Nuts & seeds", nutrients: { iron: 0.8, fiber: 1.9, protein: 4.3, folate: 28, calcium: 28 } },

  // Drinks (caffeine)
  { id: "coffee", name: "Coffee, brewed", serving: "8 oz", group: "Drinks", nutrients: { caffeine: 95 } },
  { id: "coffee-12", name: "Coffee, brewed (tall)", serving: "12 oz", group: "Drinks", nutrients: { caffeine: 140 } },
  { id: "espresso", name: "Espresso", serving: "1 shot", group: "Drinks", nutrients: { caffeine: 64 } },
  { id: "latte", name: "Latte (2 shots)", serving: "12–16 oz", group: "Drinks", nutrients: { caffeine: 128, calcium: 350, protein: 11, iodine: 90, b12: 1.3, vitaminD: 120 } },
  { id: "black-tea", name: "Black tea", serving: "8 oz", group: "Drinks", nutrients: { caffeine: 47 } },
  { id: "green-tea", name: "Green tea", serving: "8 oz", group: "Drinks", nutrients: { caffeine: 28 } },
  { id: "cola", name: "Cola", serving: "12 oz can", group: "Drinks", nutrients: { caffeine: 34 } },
  { id: "dark-chocolate", name: "Dark chocolate (70–85%)", serving: "1 oz", group: "Drinks", nutrients: { caffeine: 23, iron: 3.4, fiber: 3.1, protein: 2.2 } },
  { id: "decaf", name: "Decaf coffee", serving: "8 oz", group: "Drinks", nutrients: { caffeine: 2 } },

  // Supplements
  { id: "prenatal", name: "Prenatal vitamin (typical)", serving: "1 daily dose", group: "Supplements", nutrients: { folate: 680, iron: 27, iodine: 150, vitaminD: 400, b12: 2.6, calcium: 200, choline: 55 }, note: "Brands differ a lot. Check your label, especially for iodine, choline and DHA." },
  { id: "dha-supp", name: "DHA supplement (fish or algae oil)", serving: "1 softgel", group: "Supplements", nutrients: { dha: 200 }, note: "Not cod liver oil." },
  { id: "choline-supp", name: "Choline supplement", serving: "1 capsule", group: "Supplements", nutrients: { choline: 250 } },
  { id: "folic-acid-supp", name: "Folic acid tablet", serving: "400 mcg tablet", group: "Supplements", nutrients: { folate: 680 }, note: "400 mcg folic acid = 680 mcg DFE. Prescribed 4 mg doses are on purpose; follow your provider." },
  { id: "iron-supp", name: "Iron tablet (ferrous sulfate 325 mg)", serving: "1 tablet", group: "Supplements", nutrients: { iron: 65 }, note: "65 mg elemental iron. Usually prescribed for anemia. Take with vitamin C, away from calcium and tea." },
  { id: "vitd-supp", name: "Vitamin D3", serving: "1,000 IU softgel", group: "Supplements", nutrients: { vitaminD: 1000 } },
  { id: "calcium-supp", name: "Calcium supplement", serving: "500 mg tablet", group: "Supplements", nutrients: { calcium: 500 }, note: "Your body absorbs calcium best 500 mg at a time. Take it apart from iron." },
  { id: "iodine-supp", name: "Iodine (potassium iodide)", serving: "150 mcg tablet", group: "Supplements", nutrients: { iodine: 150 }, note: "The American Thyroid Association advises 150 mcg a day in pregnancy if your prenatal has none." },
];

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));
