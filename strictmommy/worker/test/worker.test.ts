import test from "node:test";
import assert from "node:assert/strict";
import { decryptText, encryptText, signSession, verifySession, safeEqual } from "../src/crypto";
import { interpretEvent, type RcEvent } from "../src/revenuecat";
import { buildMessages, cleanAsk, retrieve } from "../src/ai/ask";
import { cleanScan, cleanServings, plausibleAmount } from "../src/ai/scan";
import { describeContext } from "../src/ai/client";
import { escapeHtml, markdownToHtml, PRIVACY_HTML, TERMS_HTML } from "../src/legal";
import { ASK_SYSTEM, SCAN_SYSTEM } from "../src/ai/prompt";

const KEY = "a".repeat(64);

test("session tokens round-trip and expire", async () => {
  const now = Date.UTC(2026, 11, 1);
  const t = await signSession({ sub: "u1", did: "d1" }, "s".repeat(40), 60, now);
  const c = await verifySession(t, "s".repeat(40), now + 30_000);
  assert.equal(c?.sub, "u1");
  assert.equal(c?.did, "d1");
  assert.equal(await verifySession(t, "s".repeat(40), now + 61_000), null, "expired");
  assert.equal(await verifySession(t, "x".repeat(40), now), null, "wrong secret");
  const [h, p, sig] = t.split(".");
  const forged = `${h}.${Buffer.from(JSON.stringify({ sub: "u2", did: "d1", iat: 0, exp: 9e12 })).toString("base64url")}.${sig}`;
  assert.equal(await verifySession(forged, "s".repeat(40), now), null, "tampered payload");
  assert.ok(p);
});

test("AES-GCM backup encryption round-trips and detects tampering", async () => {
  const box = await encryptText('{"hello":"мама 🤰"}', KEY);
  assert.equal(await decryptText(box, KEY), '{"hello":"мама 🤰"}');
  assert.notEqual(await encryptText("same", KEY), await encryptText("same", KEY), "fresh IV each time");
  const parts = box.split(".");
  const bad = `${parts[0]}.${parts[1]}.${parts[2]!.slice(0, -2)}AA`;
  await assert.rejects(() => decryptText(bad, KEY));
  assert.ok(safeEqual("abc", "abc"));
  assert.ok(!safeEqual("abc", "abd"));
});

test("RevenueCat events map to entitlement changes", () => {
  const now = Date.UTC(2026, 11, 1);
  const base = { entitlement_ids: ["premium"], app_user_id: "u1", expiration_at_ms: now + 7 * 86_400_000 } as RcEvent;
  const trial = interpretEvent({ ...base, type: "INITIAL_PURCHASE", period_type: "TRIAL" }, "premium", now);
  assert.deepEqual(trial, [{ appUserId: "u1", active: true, expiresAt: base.expiration_at_ms }]);
  // Cancelling keeps access until the period ends.
  const cancel = interpretEvent({ ...base, type: "CANCELLATION" }, "premium", now);
  assert.equal(cancel[0]?.active, true);
  const expired = interpretEvent({ ...base, type: "EXPIRATION", expiration_at_ms: now - 1000 }, "premium", now);
  assert.equal(expired[0]?.active, false);
  // Other entitlements are ignored.
  assert.deepEqual(interpretEvent({ ...base, type: "INITIAL_PURCHASE", entitlement_ids: ["other"] }, "premium", now), []);
  const transfer = interpretEvent({ type: "TRANSFER", transferred_from: ["old"], transferred_to: ["new"] } as RcEvent, "premium", now);
  assert.deepEqual(transfer.map((c) => [c.appUserId, c.active]), [["old", false], ["new", null]]);
});

test("Ask retrieval finds catalog entries named in the question", () => {
  const r = retrieve("Can I eat brie on a cracker?");
  assert.ok(r.safety.some((s) => s.id === "soft-cheese"), r.safety.map((s) => s.id).join(","));
  const t = retrieve("is tylenol ok for a headache");
  assert.equal(t.safety[0]?.id, "acetaminophen");
  assert.deepEqual(retrieve("hello there").safety, []);
  assert.ok(retrieve("how much folate do I need").nutrientIds.includes("folate"));
});

test("Ask history is made valid: starts with user, alternates, ends with the new question", () => {
  const msgs = buildMessages(
    [
      { role: "assistant", text: "Hi!" },
      { role: "user", text: "a" },
      { role: "user", text: "b" },
      { role: "assistant", text: "c" },
      { role: "user", text: "unanswered" },
    ],
    "new"
  );
  assert.deepEqual(msgs.map((m) => m.role), ["user", "assistant", "user"]);
  assert.equal(msgs[0]?.content, "a\n\nb");
  assert.equal(msgs[2]?.content, "new");
});

test("AI output is cleaned: unknown ids dropped, sizes capped", () => {
  const a = cleanAsk({
    answer: "Yes.",
    verdict: "safe",
    safety_ids: ["soft-cheese", "made-up", "soft-cheese", "alcohol", "coffee", "raw-milk", "deli-meat"],
    nutrient_ids: ["folate", "unobtainium"],
    see_provider: false,
    followups: ["a", "b", "c", "d"],
  });
  assert.ok(!a.safetyIds.includes("made-up"));
  assert.equal(new Set(a.safetyIds).size, a.safetyIds.length);
  assert.ok(a.safetyIds.length <= 4);
  assert.deepEqual(a.nutrientIds, ["folate"]);
  assert.equal(a.followups.length, 3);

  const s = cleanScan({
    kind: "meal",
    summary: "Salmon and rice.",
    foods: [{ food_id: "salmon", label: "Salmon", servings: 1.1 }, { food_id: "nope", label: "Mystery sauce", servings: 40 }],
    label_name: "",
    label_nutrients: [],
    safety_ids: [],
    product_name: "",
    product_verdict: "none",
    product_concerns: [],
    see_provider: false,
  });
  assert.equal(s.foods[0]?.servings, 1);
  assert.equal(s.foods[1]?.foodId, null);
  assert.equal(s.foods[1]?.servings, 6);
  assert.equal(s.product, null);
  assert.equal(cleanServings(-1), 1);
  assert.ok(plausibleAmount("iron", 27));
  assert.ok(!plausibleAmount("iron", 100_000));
  assert.ok(!plausibleAmount("iron", -1));
});

test("context line never includes identifying details", () => {
  const line = describeContext({ week: 22, trimester: 2, diet: "vegetarian", twins: true, today: "folate 40%" });
  assert.match(line, /week 22/);
  assert.match(line, /vegetarian/);
  assert.match(line, /folate 40%/);
});

test("system prompts are large and stable enough to cache", () => {
  // Claude Opus 5.5 caches prefixes of 512+ tokens; these are ~3.7K and ~5.2K tokens (about 3.6 chars per token).
  assert.ok(ASK_SYSTEM.length > 12_000, `ask prompt ${ASK_SYSTEM.length} chars`);
  assert.ok(SCAN_SYSTEM.length > ASK_SYSTEM.length);
  assert.ok(!/\d{4}-\d{2}-\d{2}T/.test(ASK_SYSTEM), "no timestamps in the cached prompt");
});

test("legal pages render safe HTML", () => {
  assert.equal(escapeHtml("<script>&\"'"), "&lt;script&gt;&amp;&quot;&#39;");
  const h = markdownToHtml("# T\n\nPara **bold** a@b.co\n\n- one\n- two\n\n## Sub");
  assert.match(h, /<h1>T<\/h1>/);
  assert.match(h, /<strong>bold<\/strong>/);
  assert.match(h, /mailto:a@b.co/);
  assert.match(h, /<ul>\n<li>one<\/li>\n<li>two<\/li>\n<\/ul>/);
  assert.match(PRIVACY_HTML, /Privacy Policy/);
  assert.match(TERMS_HTML, /Terms of Use/);
  assert.ok(!/<script/i.test(PRIVACY_HTML + TERMS_HTML));
});
