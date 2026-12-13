import React from "react";
import { Pressable, View } from "react-native";
import { Text } from "../components/Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Body, Card, Disclaimer, Label, ProgressBar, Row, ScreenShell, SectionTitle } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { NUTRIENT_BY_ID, type NutrientId } from "../data/nutrients";
import { dailyStatus, formatAmount, topSources } from "../logic/nutrition";
import { statusColor } from "./NutrientsScreen";
import { Sources } from "../components/Sources";

export default function NutrientDetailScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { id } = useRoute<any>().params as { id: NutrientId };
  const { data, today, targetProfile, addFood } = usePregnancy();
  const def = NUTRIENT_BY_ID[id];
  if (!def) return null;
  const status = dailyStatus(data.food[today] ?? [], targetProfile).find((s) => s.def.id === id)!;
  const sources = def.kind === "goal" ? topSources(id, targetProfile.diet, 6) : topSources(id, "omnivore", 8);

  return (
    <ScreenShell eyebrow={def.kind === "limit" ? "Daily limit" : `Peak need: ${def.peak}`} title={def.name} onBack={() => nav.goBack()}>
      <Card>
        <Row style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <Label>{def.kind === "limit" ? "Today vs limit" : "Today vs goal"}</Label>
          <Text style={{ color: p.text, fontWeight: "700" }}>{formatAmount(status.amount, "")}/ {formatAmount(status.target, def.unit)}</Text>
        </Row>
        <ProgressBar value={status.ratio} color={statusColor(p, status)} height={10} />
        {def.upperLimit ? <Body soft style={{ fontSize: 13, marginTop: 10 }}>Upper limit: {formatAmount(targetProfile.ageGroup === "teen" && def.teenUpperLimit ? def.teenUpperLimit : def.upperLimit.amount, def.id === "folate" ? "mcg folic acid" : def.unit)}. {def.upperLimit.note}</Body> : null}
        {status.target !== def.target ? <Body soft style={{ fontSize: 13, marginTop: 6 }}>Your target is adjusted for your profile (standard: {formatAmount(def.target, def.unit)}).</Body> : null}
      </Card>

      <Card tone="accent">
        <Label onAccent style={{ marginBottom: 6 }}>For the baby</Label>
        <Body onAccent>{def.forBaby}</Body>
      </Card>

      <SectionTitle>How to hit it</SectionTitle>
      <Card>
        {def.tips.map((t) => (
          <Row key={t} style={{ alignItems: "flex-start", marginBottom: 8 }}>
            <Ionicons name="sparkles" size={14} color={p.accentText} style={{ marginTop: 3 }} />
            <Body style={{ flex: 1 }}>{t}</Body>
          </Row>
        ))}
        {def.dietNote ? <Body soft style={{ fontSize: 13, marginTop: 4 }}>{def.dietNote}</Body> : null}
      </Card>

      <SectionTitle>{def.kind === "limit" ? "Where it comes from" : "Best sources"}</SectionTitle>
      {sources.map((f) => (
        <Card key={f.id}>
          <Row>
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{f.name}</Text>
              <Text style={{ color: p.textSoft, fontSize: 13 }}>
                {f.serving} · {formatAmount(f.nutrients[id] ?? 0, def.unit)}
                {def.kind === "goal" ? ` (${Math.round(((f.nutrients[id] ?? 0) / status.target) * 100)}%)` : ""}
              </Text>
            </View>
            <Pressable accessibilityLabel={`Add ${f.name}`} onPress={() => addFood(f.id)} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="add" size={20} color={p.text} />
            </Pressable>
          </Row>
        </Card>
      ))}
      <Sources ids={def.sources} />
      <Disclaimer />
    </ScreenShell>
  );
}
