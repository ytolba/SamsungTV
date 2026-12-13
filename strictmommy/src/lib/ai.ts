import type { NutrientId } from "../data/nutrients";
import type { RedFlag } from "../logic/redflags";
import type { NutrientStatus } from "../logic/nutrition";
import type { GestationalAge } from "../logic/pregnancy";
import type { Profile } from "../contexts/PregnancyContext";
import { apiFetch } from "./api";

/**
 * Client for the AI features. Requests go to the StrictMommy server, which
 * holds the Claude API key; the app never sees it. What's sent is listed in
 * the consent screen (AiConsent) and the Privacy Policy: the question or
 * photo, week, trimester, diet, twins/teen flags and today's nutrient
 * progress. Never her name, due date, email or location.
 */

export type AiVerdict = "safe" | "limit" | "avoid" | "ask" | "none";

export type AskResult = {
  answer: string;
  verdict: AiVerdict;
  safetyIds: string[];
  nutrientIds: NutrientId[];
  seeProvider: boolean;
  followups: string[];
  redFlags: RedFlag[];
  remaining: number | null;
  status: "ok" | "red_flag_only" | "declined";
};

export type ScanMode = "meal" | "label" | "product";

export type ScanResult = {
  kind: "meal" | "nutrition_label" | "product" | "unclear";
  summary: string;
  foods: { foodId: string | null; label: string; servings: number }[];
  label: { name: string; nutrients: { nutrientId: NutrientId; amount: number }[] } | null;
  safetyIds: string[];
  product: { name: string; verdict: AiVerdict; concerns: string[] } | null;
  seeProvider: boolean;
  remaining: number | null;
  status: "ok" | "declined";
};

export type AiContext = { week?: number; trimester?: number; diet?: string; twins?: boolean; teen?: boolean; today?: string };

/** The minimum about her that makes answers fit. */
export function aiContext(profile: Profile | null, ga: GestationalAge | null, statuses?: NutrientStatus[]): AiContext {
  const ctx: AiContext = {};
  if (ga) {
    ctx.week = Math.max(0, Math.min(45, ga.weeks));
    ctx.trimester = ga.trimester;
  }
  if (profile) {
    ctx.diet = profile.diet;
    if (profile.twins) ctx.twins = true;
    if (profile.ageGroup === "teen") ctx.teen = true;
  }
  if (statuses?.length) {
    ctx.today = statuses
      .filter((s) => s.def.kind === "goal")
      .map((s) => `${s.def.name.toLowerCase()} ${Math.round(s.ratio * 100)}%`)
      .join(", ")
      .slice(0, 380);
  }
  return ctx;
}

const AI_TIMEOUT = 95_000;

export function askAi(token: string, question: string, history: { role: "user" | "assistant"; text: string }[], context: AiContext) {
  return apiFetch<AskResult>("/v1/ai/ask", { token, body: { question, history: history.slice(-8), context }, timeoutMs: AI_TIMEOUT });
}

export function scanAi(token: string, image: string, mode: ScanMode, context: AiContext, note?: string) {
  return apiFetch<ScanResult>("/v1/ai/scan", { token, body: { image, mediaType: "image/jpeg", mode, context, note }, timeoutMs: AI_TIMEOUT });
}

export type ReportReason = "wrong" | "unsafe" | "unhelpful" | "offensive" | "other";

export function reportAi(token: string, feature: "ask" | "scan", reason: ReportReason, excerpt: string) {
  return apiFetch<{ ok: true }>("/v1/ai/feedback", { token, body: { feature, reason, excerpt: excerpt.slice(0, 1000) } });
}
