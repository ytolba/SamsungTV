import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays, bmi, bmiCategory, daysBetween, dueDateFromLMP, expectedGainAtWeek, gainGuideline, gestationalAge,
  parseDate, trimesterForWeek, lbToKg,
} from "../src/logic/pregnancy";
import { dailyScore, dailyStatus, fitsDiet, suggestFoods, targets, totals } from "../src/logic/nutrition";
import { bloodPressureFlag, glucoseFlag, hemoglobinFlag, kickSessionFlag } from "../src/logic/markers";
import { SAFETY } from "../src/data/safety";
import { FOODS } from "../src/data/foods";
import { NUTRIENT_BY_ID } from "../src/data/nutrients";
import { developmentForWeek, FETAL_WEIGHT_G, SCREENINGS } from "../src/data/timeline";
import { searchSafety } from "../src/logic/search";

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
