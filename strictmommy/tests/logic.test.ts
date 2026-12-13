import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays, bmi, bmiCategory, daysBetween, dueDateFromLMP, expectedGainAtWeek, gainGuideline, gestationalAge,
  parseDate, trimesterForWeek, lbToKg,
} from "../src/logic/pregnancy";
import { dailyScore, dailyStatus, entryInfo, fitsDiet, suggestFoods, targets, totals, type LogEntry } from "../src/logic/nutrition";
import { bloodPressureFlag, glucoseFlag, hemoglobinFlag, kickSessionFlag } from "../src/logic/markers";
import { SAFETY } from "../src/data/safety";
import { FOODS } from "../src/data/foods";
import { NUTRIENT_BY_ID } from "../src/data/nutrients";
import { developmentForWeek, FETAL_WEIGHT_G, SCREENINGS } from "../src/data/timeline";
import { matchCatalog, searchSafety } from "../src/logic/search";

test("due date is LMP + 280 days", () => {
  const due = dueDateFromLMP(parseDate("2026-01-01"));
  assert.equal(daysBetween(parseDate("2026-01-01"), due), 280);
  assert.equal(due.getFullYear(), 2026);
  assert.equal(due.getMonth(), 9); // October
  assert.equal(due.getDate(), 8);
});

test("gestational age from due date", () => {
  const due = parseDate("2027-06-01");
  const ga = gestationalAge(due, addDays(due, -140)); // 20w0d
  assert.equal(ga.weeks, 20);
  assert.equal(ga.extraDays, 0);
  assert.equal(ga.trimester, 2);
  assert.equal(ga.daysUntilDue, 140);
  assert.equal(gestationalAge(due, addDays(due, -280 + 13 * 7 + 6)).trimester, 1);
  assert.equal(gestationalAge(due, addDays(due, -280 + 14 * 7)).trimester, 2);
});

test("days between survives DST", () => {
  assert.equal(daysBetween(parseDate("2026-03-01"), parseDate("2026-04-01")), 31);
  assert.equal(daysBetween(parseDate("2026-10-25"), parseDate("2026-11-05")), 11);
});

test("trimester boundaries follow ACOG", () => {
  assert.equal(trimesterForWeek(13), 1);
  assert.equal(trimesterForWeek(14), 2);
  assert.equal(trimesterForWeek(27), 2);
  assert.equal(trimesterForWeek(28), 3);
});

test("BMI categories and IOM weight gain", () => {
  assert.equal(bmiCategory(bmi(60, 165)), "normal");
  assert.equal(bmiCategory(18.4), "underweight");
  assert.equal(bmiCategory(25), "overweight");
  assert.equal(bmiCategory(30), "obese");
  const normal = gainGuideline("normal", false);
  assert.ok(Math.abs(normal.totalKg[0] - lbToKg(25)) < 0.1);
  assert.ok(Math.abs(normal.totalKg[1] - lbToKg(35)) < 0.1);
  assert.equal(gainGuideline("normal", true).weeklyKg, null);
});

test("expected gain curve is monotonic and capped", () => {
  let prev = [-1, -1];
  for (let w = 0; w <= 40; w++) {
    const r = expectedGainAtWeek("normal", false, w);
    assert.ok(r[0] <= r[1]);
    assert.ok(r[0] >= prev[0] && r[1] >= prev[1]);
    prev = r;
  }
  const end = expectedGainAtWeek("normal", false, 40);
  const g = gainGuideline("normal", false);
  assert.ok(end[1] <= g.totalKg[1]);
  assert.deepEqual(expectedGainAtWeek("obese", true, 40), [round(g2("obese")[0]), round(g2("obese")[1])]);
});
const round = (n: number) => Math.round(n * 10) / 10;
const g2 = (c: "obese") => gainGuideline(c, true).totalKg;

test("targets adjust for teens, twins and plant-based iron", () => {
  assert.equal(targets({ ageGroup: "adult", twins: false, diet: "omnivore" }).calcium, 1000);
  assert.equal(targets({ ageGroup: "teen", twins: false, diet: "omnivore" }).calcium, 1300);
  assert.equal(targets({ ageGroup: "adult", twins: true, diet: "omnivore" }).protein, 96);
  assert.equal(targets({ ageGroup: "adult", twins: false, diet: "vegan" }).iron, 49);
  assert.equal(targets({ ageGroup: "adult", twins: false, diet: "omnivore" }).iron, 27);
});

test("totals and score", () => {
  const profile = { ageGroup: "adult" as const, twins: false, diet: "omnivore" as const };
  const entries = [
    { id: "1", foodId: "egg", servings: 2, at: 0 },
    { id: "2", foodId: "coffee-12", servings: 2, at: 0 },
  ];
  const sum = totals(entries);
  assert.equal(sum.choline, 294);
  assert.equal(sum.caffeine, 280);
  const statuses = dailyStatus(entries, profile);
  assert.equal(statuses.find((s) => s.def.id === "caffeine")!.state, "over-limit");
  const score = dailyScore(statuses);
  assert.ok(score >= 0 && score <= 100);
  assert.equal(dailyScore(dailyStatus([], profile)), 0);
});

test("suggestions fill gaps, respect diet and caffeine", () => {
  const vegan = suggestFoods(dailyStatus([], { ageGroup: "adult", twins: false, diet: "vegan" }), "vegan", 10);
  assert.ok(vegan.length > 0);
  for (const s of vegan) assert.ok(fitsDiet(s.foodId, "vegan"), s.foodId);
  assert.ok(!fitsDiet("salmon", "vegetarian"));
  assert.ok(fitsDiet("salmon", "pescatarian"));
  assert.ok(!fitsDiet("chicken", "pescatarian"));
  assert.ok(!fitsDiet("greek-yogurt", "vegan"));
  assert.ok(fitsDiet("egg", "vegetarian"));
});

test("marker flags", () => {
  assert.equal(bloodPressureFlag(118, 76).level, "ok");
  assert.equal(bloodPressureFlag(142, 85).level, "watch");
  assert.equal(bloodPressureFlag(120, 92).level, "watch");
  assert.equal(bloodPressureFlag(162, 95).level, "urgent");
  assert.equal(glucoseFlag(90, "fasting").level, "ok");
  assert.equal(glucoseFlag(95, "fasting").level, "watch");
  assert.equal(glucoseFlag(130, "oneHour").level, "ok");
  assert.equal(hemoglobinFlag(10.7, 2).level, "ok");
  assert.equal(hemoglobinFlag(10.7, 3).level, "watch");
  assert.equal(kickSessionFlag(10, 25).level, "ok");
  assert.equal(kickSessionFlag(6, 121).level, "urgent");
});

test("data integrity", () => {
  const ids = new Set<string>();
  for (const s of SAFETY) {
    assert.ok(!ids.has(s.id), `duplicate safety id ${s.id}`);
    ids.add(s.id);
    assert.ok(s.summary.length > 0 && s.why.length > 0, s.id);
  }
  const foodIds = new Set<string>();
  for (const f of FOODS) {
    assert.ok(!foodIds.has(f.id), `duplicate food id ${f.id}`);
    foodIds.add(f.id);
    for (const k of Object.keys(f.nutrients)) assert.ok(k in NUTRIENT_BY_ID, `${f.id}: unknown nutrient ${k}`);
  }
  for (const s of SCREENINGS) assert.ok(s.fromWeek <= s.toWeek, s.id);
  for (let w = 0; w <= 42; w++) assert.ok(developmentForWeek(w));
  for (let w = 15; w <= 40; w++) assert.ok(FETAL_WEIGHT_G[w] > FETAL_WEIGHT_G[w - 1]);
});

test("safety search matches names, aliases and is forgiving", () => {
  assert.equal(searchSafety("tylenol")[0].id, "acetaminophen");
  assert.equal(searchSafety("Advil")[0].id, "nsaids");
  assert.equal(searchSafety("brie")[0].id, "soft-cheese");
  assert.equal(searchSafety("sushi")[0].id, "raw-sushi");
  assert.ok(searchSafety("hot tub").some((s) => s.id === "hot-tub"));
  assert.ok(searchSafety("retinol").some((s) => s.id === "retinoids"));
  assert.equal(searchSafety("").length, SAFETY.length);
  assert.equal(searchSafety("zzzzqqq").length, 0);
});

// ---------------------------------------------------------------------------
// Review fixes and citations
// ---------------------------------------------------------------------------
import { upperLimitWarnings } from "../src/logic/nutrition";
import { SOURCES, type SourceId } from "../src/data/sources";
import { NUTRIENTS } from "../src/data/nutrients";
import { safetySources } from "../src/data/safety";
import { METHODS } from "../src/data/methods";

test("gain band covers both IOM statements and ends at the IOM total", () => {
  const lbs = (kg: number) => kg / 0.45359237;
  const end = expectedGainAtWeek("normal", false, 40);
  // Upper end reaches the 35 lb total; lower end allows the weekly-rate path (≈22.7 lb).
  assert.ok(Math.abs(lbs(end[1]) - 35) < 0.3);
  assert.ok(lbs(end[0]) <= 25);
  // At week 27 a 19.5 lb gain is within at least one IOM model.
  const mid = expectedGainAtWeek("normal", false, 27);
  assert.ok(lbs(mid[1]) >= 19.5);
  // Obese upper end never exceeds the 20 lb total.
  for (let w = 0; w <= 40; w++) assert.ok(lbs(expectedGainAtWeek("obese", false, w)[1]) <= 20.1);
});

test("glucose lows follow ADA levels", () => {
  assert.equal(glucoseFlag(72, "fasting").level, "ok");
  assert.equal(glucoseFlag(65, "fasting").level, "watch");
  assert.equal(glucoseFlag(50, "fasting").level, "urgent");
});

test("upper-limit warnings: supplements, teens and folic acid", () => {
  const adult = { ageGroup: "adult" as const, twins: false, diet: "omnivore" as const };
  const teen = { ...adult, ageGroup: "teen" as const };
  const e = (foodId: string, servings = 1) => ({ id: foodId, foodId, servings, at: 0 });
  // One prenatal is fine.
  assert.deepEqual(upperLimitWarnings([e("prenatal")], adult), []);
  // Prenatal + iron tablet = 92 mg iron > 45.
  const iron = upperLimitWarnings([e("prenatal"), e("iron-supp")], adult);
  assert.ok(iron.some((w) => w.def.id === "iron" && w.amount === 92));
  // Two prenatals: 800 mcg folic acid, under the adult 1,000.
  assert.ok(!upperLimitWarnings([e("prenatal", 2)], adult).some((w) => w.def.id === "folate"));
  // Prenatal + folic acid tablet + 1 more prenatal: 1,200 mcg folic acid.
  assert.ok(upperLimitWarnings([e("prenatal", 2), e("folic-acid-supp")], adult).some((w) => w.def.id === "folate"));
  // Food folate never counts toward the folic acid limit.
  assert.ok(!upperLimitWarnings([e("lentils", 10)], adult).some((w) => w.def.id === "folate"));
  // Iodine 1,050 mcg: under the adult 1,100 limit, over the teen 900.
  const iodine = [e("prenatal"), e("iodine-supp", 6)];
  assert.ok(!upperLimitWarnings(iodine, adult).some((w) => w.def.id === "iodine"));
  assert.ok(upperLimitWarnings(iodine, teen).some((w) => w.def.id === "iodine"));
});

test("every claim cites real sources", () => {
  const known = new Set(Object.keys(SOURCES));
  const check = (ids: readonly SourceId[], where: string) => {
    assert.ok(ids.length > 0, `${where} has no sources`);
    for (const id of ids) assert.ok(known.has(id), `${where} cites unknown source ${id}`);
  };
  for (const n of NUTRIENTS) check(n.sources, `nutrient ${n.id}`);
  for (const s of SAFETY) check(safetySources(s), `safety ${s.id}`);
  for (const m of METHODS) check(m.sources, `method ${m.id}`);
  for (const s of SCREENINGS) if (s.sources) check(s.sources, `screening ${s.id}`);
  for (const src of Object.values(SOURCES)) {
    assert.match(src.url, /^https:\/\//, `${src.id} url`);
    assert.ok(src.year >= 1989 && src.year <= 2026, `${src.id} year`);
  }
});

import { defaultUnits, formatDateInput, parseUserDate } from "../src/logic/units";
import { babySizeForWeek, babyWeightForWeek } from "../src/data/babySize";

test("date input auto-formats and units follow the locale", () => {
  assert.equal(formatDateInput("03"), "03");
  assert.equal(formatDateInput("0312"), "03/12");
  assert.equal(formatDateInput("03122027"), "03/12/2027");
  assert.equal(formatDateInput("03/12/20271"), "03/12/2027");
  assert.equal(parseUserDate(formatDateInput("03122027"), "imperial"), "2027-03-12");
  assert.equal(defaultUnits("en-US"), "imperial");
  assert.equal(defaultUnits("en-GB"), "metric");
  assert.equal(defaultUnits("fr-FR"), "metric");
});

test("baby size covers every week and uses Hadlock weights", () => {
  for (let w = 0; w <= 42; w++) assert.ok(babySizeForWeek(w).thing.length > 0);
  assert.equal(babySizeForWeek(20).thing, "banana");
  assert.equal(babyWeightForWeek(20), 331);
  assert.equal(babyWeightForWeek(10), null);
});

import { detectRedFlags, SELF_HARM_MESSAGE } from "../src/logic/redflags";

test("red flags catch emergencies and skip benign phrasing", () => {
  const cats = (q: string) => detectRedFlags(q).map((f) => f.category);
  assert.ok(cats("I'm bleeding and cramping").includes("bleeding"));
  assert.ok(cats("soaking through a pad every hour").includes("bleeding"));
  assert.ok(cats("Worst headache of my life and seeing spots").includes("headache_vision"));
  assert.ok(cats("my baby hasn't moved since this morning").includes("movement"));
  assert.ok(cats("I think my water broke").includes("fluid"));
  assert.ok(cats("chest pain and short of breath").includes("breathing_chest"));
  assert.ok(cats("fever of 101.2").includes("fever"));
  assert.ok(cats("I want to kill myself").includes("self_harm"));
  assert.equal(detectRedFlags("I want to kill myself")[0].call, "988");
  assert.ok(cats("I fell down the stairs on my belly").includes("trauma"));
  // Benign
  assert.deepEqual(cats("Is it normal to have bleeding gums?"), []);
  assert.deepEqual(cats("Can I eat sushi?"), []);
  assert.deepEqual(cats("How much water should I drink? I fill my water bottle 3 times"), []);
  assert.deepEqual(cats("What are the warning signs of preeclampsia?"), []);
  assert.deepEqual(cats("Is Tylenol safe for a mild headache?"), []);
});

test("Ask matches catalog entries named inside a question", () => {
  const ids = (q: string) => matchCatalog(q).map((s) => s.id);
  assert.ok(ids("Can I eat brie on a cracker?").includes("soft-cheese"));
  assert.equal(ids("is tylenol ok for a headache?")[0], "acetaminophen");
  assert.deepEqual(ids("good morning"), []);
  // Plurals and punctuation.
  assert.ok(ids("Are hot tubs OK??").length > 0);
});

test("scanned labels count toward totals and supplement limits", () => {
  const label: LogEntry = {
    id: "x",
    foodId: "custom",
    servings: 2,
    at: 0,
    custom: { name: "Prenatal Plus", serving: "1 tablet", nutrients: { folate: 1360, iron: 27 }, supplement: true },
  };
  const t = totals([label]);
  assert.equal(t.folate, 2720);
  assert.equal(t.iron, 54);
  assert.equal(entryInfo(label)?.name, "Prenatal Plus");
  // 2,720 mcg DFE of folic acid = 1,600 mcg folic acid > the 1,000 mcg supplement limit.
  const warnings = upperLimitWarnings([label], { ageGroup: "adult", twins: false, diet: "omnivore" });
  assert.ok(warnings.some((w) => w.def.id === "folate" && w.supplementsOnly));
  // Same nutrients from a food label don't trip the supplements-only folate limit.
  const food: LogEntry = { ...label, custom: { ...label.custom!, supplement: false } };
  assert.ok(!upperLimitWarnings([food], { ageGroup: "adult", twins: false, diet: "omnivore" }).some((w) => w.def.id === "folate"));
  // Junk values are ignored rather than poisoning the totals.
  const junk: LogEntry = { ...label, custom: { ...label.custom!, nutrients: { iron: Number.NaN } } };
  assert.equal(totals([junk]).iron, 0);
});

test("the self-harm message points to 988 and 911", () => {
  assert.match(SELF_HARM_MESSAGE, /988/);
  assert.match(SELF_HARM_MESSAGE, /911/);
});
