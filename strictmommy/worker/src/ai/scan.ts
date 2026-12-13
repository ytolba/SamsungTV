import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NUTRIENT_BY_ID, type NutrientId } from "../../../src/data/nutrients";
import { effortOf, type Env } from "../env";
import { HttpError } from "../http";
import type { Session } from "../auth";
import { SCAN_SYSTEM, VALID } from "./prompt";
import { ScanInput, ScanOutput } from "./schemas";
import { aiClient, clampText, describeContext, FALLBACK_BETA, logCall, mapAiError, release, reserve } from "./client";

export type ScanResponse = {
  kind: "meal" | "nutrition_label" | "product" | "unclear";
  summary: string;
  foods: { foodId: string | null; label: string; servings: number }[];
  label: { name: string; nutrients: { nutrientId: NutrientId; amount: number }[] } | null;
  safetyIds: string[];
  product: { name: string; verdict: "safe" | "limit" | "avoid" | "ask" | "none"; concerns: string[] } | null;
  seeProvider: boolean;
  remaining: number | null;
  status: "ok" | "declined";
};

const MODE_HINT: Record<"meal" | "label" | "product", string> = {
  meal: "She tapped Meal: she wants to log what's on the plate.",
  label: "She tapped Label: she photographed a nutrition or supplement facts label to log.",
  product: "She tapped Product: she wants to know if this product is OK to use while pregnant.",
};

/** Rounds servings to the nearest quarter, within a sensible range. */
export function cleanServings(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(6, Math.max(0.25, Math.round(n * 4) / 4));
}

/** Drops label amounts that can't be right (negative, or 20× the upper limit / target). */
export function plausibleAmount(id: NutrientId, amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0) return false;
  const def = NUTRIENT_BY_ID[id];
  const ceiling = Math.max(def.upperLimit?.amount ?? 0, def.target) * 20;
  return amount <= ceiling;
}

export function cleanScan(out: ScanOutput): Omit<ScanResponse, "remaining" | "status"> {
  const foods = out.kind === "meal"
    ? out.foods
        .slice(0, 8)
        .map((f) => ({ foodId: VALID.foods.has(f.food_id) ? f.food_id : null, label: clampText(f.label || "Food", 60), servings: cleanServings(f.servings) }))
    : [];
  const labelNutrients = out.label_nutrients
    .filter((n) => VALID.nutrients.has(n.nutrient_id))
    .map((n) => ({ nutrientId: n.nutrient_id as NutrientId, amount: Math.round(n.amount * 10) / 10 }))
    .filter((n) => plausibleAmount(n.nutrientId, n.amount));
  const seen = new Set<string>();
  const dedupedLabel = labelNutrients.filter((n) => (seen.has(n.nutrientId) ? false : (seen.add(n.nutrientId), true)));
  return {
    kind: out.kind,
    summary: clampText(out.summary, 500),
    foods,
    label: out.kind === "nutrition_label" && dedupedLabel.length ? { name: clampText(out.label_name || "Scanned label", 60), nutrients: dedupedLabel } : null,
    safetyIds: [...new Set(out.safety_ids.filter((id) => VALID.safety.has(id)))].slice(0, 4),
    product:
      out.kind === "product"
        ? { name: clampText(out.product_name || "This product", 80), verdict: out.product_verdict, concerns: out.product_concerns.map((c) => clampText(c, 80)).slice(0, 4) }
        : null,
    seeProvider: out.see_provider,
  };
}

export async function handleScan(env: Env, session: Session, body: unknown): Promise<ScanResponse> {
  const parsed = ScanInput.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "bad_request", "That photo couldn't be read. Please try another.");
  const { image, mediaType, mode, note, context } = parsed.data;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new HttpError(400, "bad_request", "That photo couldn't be read. Please try another.");

  const client = aiClient(env);
  const remaining = await reserve(env, session.userId, "scan");

  try {
    const res = await client.beta.messages.parse({
      model: env.AI_MODEL || "claude-opus-5-5",
      max_tokens: 3000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [{ type: "text", text: SCAN_SYSTEM, cache_control: { type: "ephemeral" } }],
      output_config: { effort: effortOf(env.AI_EFFORT_SCAN, "low"), format: betaZodOutputFormat(ScanOutput) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
            { type: "text", text: [`<about_her>${describeContext(context)}</about_her>`, MODE_HINT[mode], note ? `<her_note>${note}</her_note>` : ""].filter(Boolean).join("\n") },
          ],
        },
      ],
    });

    if (res.stop_reason === "refusal") {
      await logCall(env, session.userId, "scan", `refusal:${res.stop_details?.category ?? "none"}`, res.model, res.usage);
      return {
        kind: "unclear",
        summary: "I can't help with this photo. Try a clear picture of just the food, label or product.",
        foods: [],
        label: null,
        safetyIds: [],
        product: null,
        seeProvider: false,
        remaining,
        status: "declined",
      };
    }
    const out = res.parsed_output;
    if (!out) {
      await logCall(env, session.userId, "scan", `no_output:${res.stop_reason}`, res.model, res.usage);
      await release(env, session.userId, "scan");
      throw new HttpError(502, "ai_incomplete", "That scan didn't come through. Please try again.");
    }
    await logCall(env, session.userId, "scan", "ok", res.model, res.usage);
    return { ...cleanScan(out), remaining, status: "ok" };
  } catch (e) {
    if (e instanceof HttpError) throw e;
    await release(env, session.userId, "scan");
    await logCall(env, session.userId, "scan", "error", null, null);
    throw mapAiError(e);
  }
}
