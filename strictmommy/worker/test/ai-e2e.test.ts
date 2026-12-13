/**
 * End-to-end AI flow without a real key: a local server stands in for the
 * Claude API, and node:sqlite stands in for D1. Checks the exact request we
 * send (model, fallbacks beta, structured output, cached system prompt) and
 * how responses, refusals, limits and errors come back to the app.
 */
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import type { AddressInfo } from "node:net";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite") as { DatabaseSync: new (p: string) => any };

function fakeD1(): D1Database {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync(path.join(__dirname, "../../../migrations/0001_init.sql"), "utf8"));
  const stmt = (sql: string, args: unknown[] = []): D1PreparedStatement => ({
    bind: (...a: unknown[]) => stmt(sql, a),
    first: async <T>() => (db.prepare(sql).get(...(args as any[])) as T) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...(args as any[])) as T[] }),
    run: async () => db.prepare(sql).run(...(args as any[])),
  });
  return { prepare: (sql: string) => stmt(sql), batch: async (s: D1PreparedStatement[]) => Promise.all(s.map((x) => x.run())) };
}

type Captured = { headers: http.IncomingHttpHeaders; body: any };
let server: http.Server;
let captured: Captured[] = [];
let reply: (body: any) => { status: number; json: unknown } = () => ({ status: 500, json: {} });

before(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      const body = JSON.parse(raw);
      captured.push({ headers: req.headers, body });
      const r = reply(body);
      res.writeHead(r.status, { "content-type": "application/json", "request-id": "req_test" });
      res.end(JSON.stringify(r.json));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

function message(text: string, stop_reason = "end_turn", stop_details: unknown = null) {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: text ? [{ type: "text", text }] : [],
    stop_reason,
    stop_details,
    stop_sequence: null,
    usage: { input_tokens: 40, output_tokens: 120, cache_read_input_tokens: 9000, cache_creation_input_tokens: 0 },
  };
}

async function setup(limit = "40") {
  const env = {
    DB: fakeD1(),
    APP_BUNDLE_ID: "com.strictmommy.app",
    PREMIUM_ENTITLEMENT: "premium",
    AI_MODEL: "claude-opus-5-5",
    AI_EFFORT_ASK: "medium",
    AI_EFFORT_SCAN: "low",
    AI_DAILY_ASK_LIMIT: limit,
    AI_DAILY_SCAN_LIMIT: "20",
    SUPPORT_EMAIL: "help@example.com",
    ANTHROPIC_API_KEY: "sk-ant-test-not-real",
  };
  await env.DB.prepare("INSERT INTO entitlements (app_user_id, active, expires_at, updated_at) VALUES (?, 1, ?, ?)").bind("u1", Date.now() + 86_400_000, Date.now()).run();
  captured = [];
  return env;
}
const session = { userId: "u1", deviceId: "u1" };

test("Ask sends a cached, structured, fallback-enabled request and returns cleaned output", async () => {
  const { handleAsk } = await import("../src/ai/ask");
  const env = await setup();
  reply = () => ({
    status: 200,
    json: message(
      JSON.stringify({
        answer: "Yes, if it's pasteurized. Baked brie is safest.",
        verdict: "limit",
        safety_ids: ["soft-cheese", "invented-id"],
        nutrient_ids: ["calcium"],
        see_provider: false,
        followups: ["What about feta?"],
      })
    ),
  });
  const res = await handleAsk(env as any, session, { question: "Can I eat brie?", context: { week: 20, trimester: 2, diet: "vegetarian" } });
  assert.equal(res.status, "ok");
  assert.equal(res.verdict, "limit");
  assert.deepEqual(res.safetyIds, ["soft-cheese"]);
  assert.deepEqual(res.nutrientIds, ["calcium"]);
  assert.equal(res.remaining, 39);

  const req = captured[0]!;
  assert.equal(req.body.model, "claude-opus-5-5");
  assert.equal(req.body.fallbacks, "default");
  assert.match(String(req.headers["anthropic-beta"]), /server-side-fallback-2026-07-01/);
  assert.equal(req.body.output_config.effort, "medium");
  assert.equal(req.body.output_config.format.type, "json_schema");
  assert.equal(req.body.system[0].cache_control.type, "ephemeral");
  assert.equal(req.body.thinking, undefined, "Opus 5.5 thinking is adaptive by default");
  assert.equal(req.body.tool_choice, undefined);
  const userTurn = req.body.messages.at(-1).content as string;
  assert.match(userTurn, /week 20/);
  assert.match(userTurn, /soft-cheese/, "retrieved catalog entry included");
  assert.match(userTurn, /<question>Can I eat brie\?<\/question>/);
  // Metadata log only.
  const log = await env.DB.prepare("SELECT status, cache_read_tokens FROM ai_log").first<{ status: string; cache_read_tokens: number }>();
  assert.deepEqual({ ...log }, { status: "ok", cache_read_tokens: 9000 });
});

test("a refusal becomes a kind redirect, not an error", async () => {
  const { handleAsk } = await import("../src/ai/ask");
  const env = await setup();
  reply = () => ({ status: 200, json: message("", "refusal", { type: "refusal", category: null, explanation: null }) });
  const res = await handleAsk(env as any, session, { question: "Can I take sertraline?" });
  assert.equal(res.status, "declined");
  assert.match(res.answer, /MotherToBaby/);
  assert.equal(res.seeProvider, true);
});

test("red flags ride along with the answer", async () => {
  const { handleAsk } = await import("../src/ai/ask");
  const env = await setup();
  reply = () => ({ status: 200, json: message(JSON.stringify({ answer: "Please call your provider now.", verdict: "none", safety_ids: [], nutrient_ids: [], see_provider: false, followups: [] })) });
  const res = await handleAsk(env as any, session, { question: "I'm bleeding and cramping at 20 weeks, is that ok?" });
  assert.ok(res.redFlags.some((f) => f.category === "bleeding"));
  assert.equal(res.seeProvider, true, "forced on when a red flag is present");
  assert.match(captured[0]!.body.messages.at(-1).content, /<app_note>/);
});

test("daily limit, premium check and API errors", async () => {
  const { handleAsk } = await import("../src/ai/ask");
  const env = await setup("1");
  reply = () => ({ status: 200, json: message(JSON.stringify({ answer: "ok", verdict: "none", safety_ids: [], nutrient_ids: [], see_provider: false, followups: [] })) });
  await handleAsk(env as any, session, { question: "hi" });
  await assert.rejects(() => handleAsk(env as any, session, { question: "again" }), (e: any) => e.status === 429 && e.code === "daily_limit");

  await assert.rejects(() => handleAsk(env as any, { userId: "nobody", deviceId: "x" }, { question: "hi" }), (e: any) => e.status === 402);

  const env2 = await setup();
  reply = () => ({ status: 429, json: { type: "error", error: { type: "rate_limit_error", message: "slow down" } } });
  await assert.rejects(() => handleAsk(env2 as any, session, { question: "hi" }), (e: any) => e.status === 503 && e.code === "ai_busy");
  // The failed call is given back.
  const used = await env2.DB.prepare("SELECT count FROM ai_usage WHERE user_id = 'u1'").first<{ count: number }>();
  assert.equal(used?.count, 0);
});

test("Scan sends the photo and maps foods, labels and products", async () => {
  const { handleScan } = await import("../src/ai/scan");
  const env = await setup();
  reply = () => ({
    status: 200,
    json: message(
      JSON.stringify({
        kind: "nutrition_label",
        summary: "A prenatal vitamin label.",
        foods: [],
        label_name: "Prenatal One",
        label_nutrients: [{ nutrient_id: "folate", amount: 680 }, { nutrient_id: "iron", amount: 27 }, { nutrient_id: "bogus", amount: 1 }],
        safety_ids: ["prenatal-vitamin", "nope"],
        product_name: "",
        product_verdict: "none",
        product_concerns: [],
        see_provider: false,
      })
    ),
  });
  const image = Buffer.alloc(300, 7).toString("base64");
  const res = await handleScan(env as any, session, { image, mode: "label", context: { week: 12 } });
  assert.equal(res.kind, "nutrition_label");
  assert.deepEqual(res.label, { name: "Prenatal One", nutrients: [{ nutrientId: "folate", amount: 680 }, { nutrientId: "iron", amount: 27 }] });
  const req = captured[0]!;
  assert.equal(req.body.output_config.effort, "low");
  assert.equal(req.body.messages[0].content[0].type, "image");
  assert.equal(req.body.messages[0].content[0].source.media_type, "image/jpeg");
  assert.match(req.body.messages[0].content[1].text, /Label/);
});

test("AI is off cleanly without a key", async () => {
  const { handleAsk } = await import("../src/ai/ask");
  const env = { ...(await setup()), ANTHROPIC_API_KEY: undefined };
  await assert.rejects(() => handleAsk(env as any, session, { question: "hi" }), (e: any) => e.status === 503 && e.code === "ai_not_configured");
});
