import * as z from "zod/v4";

/**
 * Structured-output schemas. Kept to plain strings, numbers, enums and arrays
 * (no unions or nullable objects) so they compile to JSON schemas the
 * structured-outputs feature accepts. Ids are re-checked against the app's
 * catalogs after parsing; unknown ids are dropped.
 */

export const VERDICT = z.enum(["safe", "limit", "avoid", "ask", "none"]);

export const AskOutput = z.object({
  answer: z.string(),
  verdict: VERDICT,
  safety_ids: z.array(z.string()),
  nutrient_ids: z.array(z.string()),
  see_provider: z.boolean(),
  followups: z.array(z.string()),
});
export type AskOutput = z.infer<typeof AskOutput>;

export const ScanOutput = z.object({
  kind: z.enum(["meal", "nutrition_label", "product", "unclear"]),
  summary: z.string(),
  foods: z.array(z.object({ food_id: z.string(), label: z.string(), servings: z.number() })),
  label_name: z.string(),
  label_nutrients: z.array(z.object({ nutrient_id: z.string(), amount: z.number() })),
  safety_ids: z.array(z.string()),
  product_name: z.string(),
  product_verdict: VERDICT,
  product_concerns: z.array(z.string()),
  see_provider: z.boolean(),
});
export type ScanOutput = z.infer<typeof ScanOutput>;

/** What the client sends. */
export const AskInput = z.object({
  question: z.string().min(1).max(600),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(1500) }))
    .max(8)
    .default([]),
  context: z
    .object({
      week: z.number().int().min(0).max(45).optional(),
      trimester: z.number().int().min(1).max(3).optional(),
      diet: z.enum(["omnivore", "pescatarian", "vegetarian", "vegan"]).optional(),
      twins: z.boolean().optional(),
      teen: z.boolean().optional(),
      /** "folate 45%, iron 30%, …" from today's log, so food suggestions fit. */
      today: z.string().max(400).optional(),
    })
    .default({}),
});

export const ScanInput = z.object({
  image: z.string().min(100).max(3_000_000), // base64, ≤ ~2.2 MB of JPEG
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  mode: z.enum(["meal", "label", "product"]).default("meal"),
  note: z.string().max(200).optional(),
  context: AskInput.shape.context,
});

export const FeedbackInput = z.object({
  feature: z.enum(["ask", "scan"]),
  reason: z.enum(["wrong", "unsafe", "unhelpful", "offensive", "other"]),
  excerpt: z.string().max(1000).default(""),
});
