import React from "react";
import { Pressable, View } from "react-native";
import { Text } from "../components/Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Body, Button, Card, Disclaimer, ProgressBar, Row, ScreenShell, SectionTitle } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { FOOD_BY_ID } from "../data/foods";
import { NUTRIENT_BY_ID } from "../data/nutrients";
import { dailyScore, dailyStatus, entryInfo, formatAmount, suggestFoods, upperLimitWarnings, type NutrientStatus } from "../logic/nutrition";
import { type, type Palette } from "../theme/theme";

export function statusColor(p: Palette, s: NutrientStatus) {
  switch (s.state) {
    case "met": return p.good;
    // Shortfalls stay soft rose: encouraging, not alarming. Red is kept for real limits.
    case "partial": return p.accentDim;
    case "low": return p.accent;
    case "under-limit": return p.good;
    case "near-limit": return p.caution;
    case "over-limit": return p.danger;
  }
}

export default function NutrientsScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { data, today, targetProfile, addFood, setServings } = usePregnancy();
  const entries = data.food[today] ?? [];
  const statuses = dailyStatus(entries, targetProfile);
  const score = dailyScore(statuses);
  const suggestions = suggestFoods(statuses, targetProfile.diet, 4);
  const caffeine = statuses.find((s) => s.def.id === "caffeine")!;
  const limitWarnings = upperLimitWarnings(entries, targetProfile);

  return (
    <ScreenShell eyebrow="Today's nutrients" title="Nourish baby" action={
      <Pressable accessibilityLabel="Log food" onPress={() => nav.navigate("AddFood")} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.accent, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="add" size={24} color={p.onAccent} />
      </Pressable>
    }>
      <Card tone="accent">
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.onAccent, fontSize: 48, fontFamily: type.display, letterSpacing: -0.5 }}>{score}</Text>
            <Body onAccent style={{ fontWeight: "600" }}>Nutrient score today</Body>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Body onAccent style={{ fontWeight: "700" }}>{formatAmount(caffeine.amount, "mg")}</Body>
            <Body onAccent style={{ fontSize: 13, opacity: 0.8 }}>caffeine of 200 mg</Body>
          </View>
        </Row>
      </Card>

      {limitWarnings.map((w) => (
        <Card key={w.def.id} onPress={() => nav.navigate("NutrientDetail", { id: w.def.id })}>
          <Row style={{ alignItems: "flex-start" }}>
            <Ionicons name="information-circle" size={20} color={p.caution} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{w.def.name} is above the upper limit</Text>
              <Body soft style={{ fontSize: 13.5 }}>
                {w.supplementsOnly ? "Folic acid from supplements" : "Today's total"} is about {formatAmount(w.amount, w.def.id === "folate" ? "mcg" : w.def.unit)}, over {formatAmount(w.limit, w.def.id === "folate" ? "mcg" : w.def.unit)}. If your provider prescribed this, follow their plan; otherwise check your supplements with them.
              </Body>
            </View>
          </Row>
        </Card>
      ))}

      {entries.length === 0 ? (
        <Card tone="muted">
          <Body soft>Log what you eat and drink today, including your prenatal vitamin, to see which nutrients you've covered and what's still missing.</Body>
        </Card>
      ) : null}

      <SectionTitle>Targets</SectionTitle>
      <Card>
        {statuses.map((s, i) => (
          <Pressable key={s.def.id} accessibilityRole="button" onPress={() => nav.navigate("NutrientDetail", { id: s.def.id })} style={{ paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: p.border }}>
            <Row style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{s.def.name}</Text>
                <Text style={{ color: p.textSoft, fontSize: 12 }}>{s.def.short}</Text>
              </View>
              <Text style={{ color: p.textSoft, fontSize: 13 }}>
                {formatAmount(s.amount, "")}/ {formatAmount(s.target, s.def.unit)}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={p.muted} />
            </Row>
            <ProgressBar value={s.ratio} color={statusColor(p, s)} />
          </Pressable>
        ))}
      </Card>

      {suggestions.length ? (
        <>
          <SectionTitle>Close today's gaps</SectionTitle>
          {suggestions.map(({ foodId, covers }) => {
            const f = FOOD_BY_ID[foodId];
            return (
              <Card key={foodId}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{f.name}</Text>
                    <Text style={{ color: p.textSoft, fontSize: 13, marginTop: 2 }}>{f.serving} · {covers.map((c) => NUTRIENT_BY_ID[c].name).join(", ")}</Text>
                  </View>
                  <Pressable accessibilityLabel={`Add ${f.name}`} onPress={() => addFood(foodId)} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="add" size={20} color={p.text} />
                  </Pressable>
                </Row>
              </Card>
            );
          })}
        </>
      ) : null}

      <SectionTitle>Logged today</SectionTitle>
      {entries.length === 0 ? <Body soft>Nothing yet.</Body> : null}
      {entries.map((e) => {
        const f = entryInfo(e);
        if (!f) return null;
        return (
          <Card key={e.id}>
            <Row>
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{f.name}</Text>
                <Text style={{ color: p.textSoft, fontSize: 13 }}>{e.servings} × {f.serving}</Text>
              </View>
              <Pressable accessibilityLabel={`Less ${f.name}`} onPress={() => setServings(e.id, e.servings - 0.5)} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name={e.servings <= 0.5 ? "trash-outline" : "remove"} size={16} color={p.text} />
              </Pressable>
              <Pressable accessibilityLabel={`More ${f.name}`} onPress={() => setServings(e.id, e.servings + 0.5)} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="add" size={16} color={p.text} />
              </Pressable>
            </Row>
          </Card>
        );
      })}
      <Row style={{ marginTop: 6 }}>
        <Button label="Log food" icon="add-circle" onPress={() => nav.navigate("AddFood")} style={{ flex: 1 }} />
        <Button label="Scan" variant="secondary" icon="camera-outline" onPress={() => nav.navigate("Scan", { mode: "meal" })} />
      </Row>
      <Body soft style={{ fontSize: 12, marginTop: 14 }}>Nutrient values are typical USDA figures per serving and vary by brand and recipe.</Body>
      <Button label="How we calculate these" variant="secondary" icon="flask-outline" onPress={() => nav.navigate("Science")} />
      <Disclaimer />
    </ScreenShell>
  );
}
