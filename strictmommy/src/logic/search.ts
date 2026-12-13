import { SAFETY, type SafetyCategory, type SafetyItem, type Verdict } from "../data/safety";

/** On equal relevance, the riskier answer comes first. */
const RISK: Record<Verdict, number> = { avoid: 0, limit: 1, ask: 2, safe: 3 };

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Ranks "Can I?" entries for a query. Exact name or alias beats a prefix,
 * which beats a word match, which beats a match in the summary text. Ties go to the riskier verdict, so
 * "sushi" shows raw sushi (avoid) before cooked rolls (safe).
 */
export function searchSafety(query: string, category?: SafetyCategory | null): SafetyItem[] {
  const pool = category ? SAFETY.filter((s) => s.category === category) : SAFETY;
  const q = norm(query);
  if (!q) return pool;
  const words = q.split(" ");
  const scored: { item: SafetyItem; score: number }[] = [];
  for (const item of pool) {
    const names = [item.name, ...(item.aliases ?? [])].map(norm);
    let score = 0;
    for (const n of names) {
      if (n === q) score = Math.max(score, 100);
      else if (n.startsWith(q)) score = Math.max(score, 80);
      else if (n.split(" ").some((w) => w.startsWith(q))) score = Math.max(score, 60);
      else if (n.includes(q)) score = Math.max(score, 50);
      else if (words.length > 1 && words.every((w) => n.includes(w))) score = Math.max(score, 45);
    }
    if (score === 0) {
      const text = norm(`${item.summary} ${item.why}`);
      if (words.every((w) => w.length > 2 && text.includes(w))) score = 10;
    }
    if (score > 0) scored.push({ item, score });
  }
  return scored.sort((a, b) => b.score - a.score || RISK[a.item.verdict] - RISK[b.item.verdict] || a.item.name.localeCompare(b.item.name)).map((s) => s.item);
}

/**
 * Catalog entries named inside a free-text question ("can I eat brie on a
 * cracker?" → Soft cheese). Used by Ask: the app shows these instantly, even
 * offline, and the server hands the full entries to the AI as grounding.
 * Longer (more specific) name matches rank first.
 */
const GENERIC = new Set(["drink", "drinks", "food", "foods", "medicine", "pain reliever"]);

export function matchCatalog(question: string, max = 5): SafetyItem[] {
  const q = ` ${norm(question)} `;
  const scored: { item: SafetyItem; score: number }[] = [];
  for (const item of SAFETY) {
    let best = 0;
    for (const raw of [item.name, ...(item.aliases ?? [])]) {
      // "Soft cheese (brie, feta, goat)" → "soft cheese"; "Hot tubs & saunas" → "hot tubs", "saunas".
      for (const part of raw.replace(/\(.*?\)/g, "").split(/\s*(?:&|\/|,|\bor\b)\s*/i)) {
        const n = norm(part);
        // Skip fragments too generic to mean anything alone ("raw" from "Raw or runny eggs", "drink").
        if (n.length < 3 || GENERIC.has(n) || (part !== raw && !n.includes(" ") && n.length < 5)) continue;
        const variants = [n, `${n}s`, `${n}es`, n.endsWith("s") ? n.slice(0, -1) : n];
        if (variants.some((v) => q.includes(` ${v} `))) best = Math.max(best, n.length);
      }
    }
    if (best > 0) scored.push({ item, score: best });
  }
  return scored.sort((a, b) => b.score - a.score || RISK[a.item.verdict] - RISK[b.item.verdict]).slice(0, max).map((s) => s.item);
}
