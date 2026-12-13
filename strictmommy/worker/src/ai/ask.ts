import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { SafetyItem } from "../../../src/data/safety";
import { matchCatalog } from "../../../src/logic/search";
import { NUTRIENTS } from "../../../src/data/nutrients";
import { detectRedFlags, normalizeQuestion, SELF_HARM_MESSAGE, type RedFlag } from "../../../src/logic/redflags";
import { effortOf, type Env } from "../env";
import { HttpError } from "../http";
import type { Session } from "../auth";
import { ASK_SYSTEM, VALID } from "./prompt";
import { AskInput, AskOutput } from "./schemas";
import { aiClient, clampText, describeContext, FALLBACK_BETA, logCall, mapAiError, release, reserve } from "./client";

export type AskResponse = {
  answer: string;
  verdict: "safe" | "limit" | "avoid" | "ask" | "none";
  safetyIds: string[];
  nutrientIds: string[];
  seeProvider: boolean;
  followups: string[];
  redFlags: RedFlag[];
  /** Asks left today, when known. */
  remaining: number | null;
  status: "ok" | "red_flag_only" | "declined";
};

const DECLINED_ANSWER =
  "I can't help with that one here. For questions about medicines or your health history, your provider, pharmacist or MotherToBaby (1-866-626-6847, free and confidential) can give you an answer that fits you.";

/** Catalog entries named in the question, plus nutrients mentioned by name. */
export function retrieve(question: string, max = 5): { safety: SafetyItem[]; nutrientIds: string[] } {
  const q = ` ${normalizeQuestion(question).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ")} `;
  const nutrientIds = NUTRIENTS.filter((n) => q.includes(` ${n.name.toLowerCase()} `) || q.includes(` ${n.id.toLowerCase()} `)).map((n) => n.id);
  return { safety: matchCatalog(question, max), nutrientIds };
}

function entryText(s: SafetyItem): string {
  return `- ${s.id}: ${s.name}. Verdict: ${s.verdict}. ${s.summary} Why: ${s.why}${s.howTo?.length ? ` How: ${s.howTo.join(" ")}` : ""}`;
}

/** Builds a valid alternating history that starts with the user. */
export function buildMessages(history: { role: "user" | "assistant"; text: string }[], finalUserText: string): BetaMessageParam[] {
  const out: BetaMessageParam[] = [];
  for (const h of history) {
    const text = h.text.trim();
    if (!text) continue;
    if (out.length === 0 && h.role === "assistant") continue;
    const last = out[out.length - 1];
    if (last && last.role === h.role) {
      last.content = `${last.content as string}\n\n${text}`;
    } else out.push({ role: h.role, content: text });
  }
  if (out.length && out[out.length - 1]!.role === "user") out.pop(); // unanswered turn; the new question replaces it
  out.push({ role: "user", content: finalUserText });
  return out;
}

export function cleanAsk(out: AskOutput): Omit<AskResponse, "redFlags" | "remaining" | "status"> {
  const uniq = (xs: string[]) => [...new Set(xs)];
  return {
    answer: clampText(out.answer, 1600),
    verdict: out.verdict,
    safetyIds: uniq(out.safety_ids.filter((id) => VALID.safety.has(id))).slice(0, 4),
    nutrientIds: uniq(out.nutrient_ids.filter((id) => VALID.nutrients.has(id))).slice(0, 3),
    seeProvider: out.see_provider,
    followups: out.followups.map((f) => clampText(f, 70)).filter(Boolean).slice(0, 3),
  };
}

export async function handleAsk(env: Env, session: Session, body: unknown): Promise<AskResponse> {
  const parsed = AskInput.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "bad_request", "Please type a question (up to 600 characters).");
  const { question, history, context } = parsed.data;

  const redFlags = detectRedFlags(question);
  // Thoughts of self-harm: answer with people who can help, right away.
  if (redFlags.some((f) => f.category === "self_harm")) {
    return { answer: SELF_HARM_MESSAGE, verdict: "none", safetyIds: [], nutrientIds: [], seeProvider: true, followups: [], redFlags, remaining: null, status: "red_flag_only" };
  }

  const client = aiClient(env);
  const remaining = await reserve(env, session.userId, "ask");

  const hits = retrieve(question);
  const userText = [
    `<about_her>${describeContext(context)}</about_her>`,
    hits.safety.length ? `<catalog_matches>\n${hits.safety.map(entryText).join("\n")}\n</catalog_matches>` : "",
    redFlags.length ? `<app_note>The app has already shown her urgent-care guidance for: ${redFlags.map((f) => f.title).join("; ")}. Remind her to contact her provider now and keep the rest brief.</app_note>` : "",
    `<question>${question}</question>`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await client.beta.messages.parse({
      model: env.AI_MODEL || "claude-opus-5-5",
      max_tokens: 3000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [{ type: "text", text: ASK_SYSTEM, cache_control: { type: "ephemeral" } }],
      output_config: { effort: effortOf(env.AI_EFFORT_ASK, "medium"), format: betaZodOutputFormat(AskOutput) },
      messages: buildMessages(history, userText),
    });

    if (res.stop_reason === "refusal") {
      await logCall(env, session.userId, "ask", `refusal:${res.stop_details?.category ?? "none"}`, res.model, res.usage);
      return { answer: DECLINED_ANSWER, verdict: "none", safetyIds: hits.safety.slice(0, 3).map((s) => s.id), nutrientIds: [], seeProvider: true, followups: [], redFlags, remaining, status: "declined" };
    }
    const out = res.parsed_output;
    if (!out) {
      await logCall(env, session.userId, "ask", `no_output:${res.stop_reason}`, res.model, res.usage);
      await release(env, session.userId, "ask");
      throw new HttpError(502, "ai_incomplete", "That answer didn't come through. Please try again.");
    }
    await logCall(env, session.userId, "ask", "ok", res.model, res.usage);
    const clean = cleanAsk(out);
    return { ...clean, seeProvider: clean.seeProvider || redFlags.length > 0, redFlags, remaining, status: "ok" };
  } catch (e) {
    if (e instanceof HttpError) throw e;
    await release(env, session.userId, "ask");
    await logCall(env, session.userId, "ask", "error", null, null);
    throw mapAiError(e);
  }
}
