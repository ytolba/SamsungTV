import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "../components/Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Body, Button, Card, Disclaimer, Label, ProgressBar, Row, ScreenShell, SectionTitle } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { NUTRIENT_BY_ID } from "../data/nutrients";
import { developmentForWeek, FETAL_WEIGHT_G, SCREENINGS, WARNING_SIGNS } from "../data/timeline";
import { dailyScore, dailyStatus, formatAmount } from "../logic/nutrition";
import { extraCalories, formatWeek } from "../logic/pregnancy";
import { formatGrams } from "../logic/units";
import { radius, type } from "../theme/theme";
import { babySizeForWeek } from "../data/babySize";

const WATER_GOAL = 10;

export default function TodayScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { profile, ga, data, today, targetProfile, addWater } = usePregnancy();
  const [showSigns, setShowSigns] = useState(false);
  if (!profile || !ga) return null;

  const stage = developmentForWeek(ga.weeks);
  const statuses = dailyStatus(data.food[today] ?? [], targetProfile);
  const score = dailyScore(statuses);
  const water = data.water[today] ?? 0;
  const weight = FETAL_WEIGHT_G[Math.min(40, ga.weeks)];

  const upcoming = SCREENINGS.filter((s) => s.toWeek >= ga.weeks && !data.doneScreenings.includes(s.id) && (s.id !== "rhogam" || profile.rhNegative))
    // Due now and required first, then due now but optional, then what's next.
    .sort((a, b) => {
      const rank = (s: typeof a) => (ga.weeks >= s.fromWeek ? (s.optional ? 1 : 0) : 2);
      return rank(a) - rank(b) || a.fromWeek - b.fromWeek;
    })
    .slice(0, 3);

  const weeksLeft = Math.max(0, Math.ceil(ga.daysUntilDue / 7));
  const size = ga.weeks >= 4 ? babySizeForWeek(ga.weeks) : null;
  const baby = profile.babyName?.trim() || "Baby";
  const kcal = extraCalories(ga.trimester);

  return (
    <ScreenShell eyebrow={profile.name ? `Hi ${profile.name}` : "Today"} title={formatWeek(ga)}>
      <Card tone="accent">
        <Row style={{ justifyContent: "space-between" }}>
          <Label onAccent>Trimester {ga.trimester}</Label>
          <Label onAccent>{ga.daysUntilDue >= 0 ? `${ga.daysUntilDue} days to go` : `${-ga.daysUntilDue} days past due`}</Label>
        </Row>
        <View style={{ marginVertical: 12 }}>
          <ProgressBar value={ga.progress} color={p.onAccent} track="rgba(58,26,38,0.14)" height={10} />
        </View>
        {size ? (
          <Row style={{ marginBottom: 10 }}>
            <Text style={{ fontSize: 34 }} accessibilityElementsHidden importantForAccessibility="no">{size.emoji}</Text>
            <Text style={{ color: p.onAccent, fontWeight: "800", fontSize: 15, flex: 1 }}>
              {baby} is about the size of {/^[aeiou]/i.test(size.thing) ? "an" : "a"} {size.thing}
            </Text>
          </Row>
        ) : null}
        <Text style={{ color: p.onAccent, fontSize: 22, lineHeight: 27, fontFamily: type.display, letterSpacing: -0.2 }}>{stage.headline}</Text>
        <Body onAccent style={{ marginTop: 6, opacity: 0.86 }}>{stage.body}</Body>
        {weight ? (
          <Row style={{ marginTop: 12 }}>
            <Ionicons name="scale-outline" size={16} color={p.onAccent} />
            <Body onAccent style={{ fontWeight: "600" }}>Typical baby weight now: about {formatGrams(weight, profile.units)}</Body>
          </Row>
        ) : null}
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask StrictMommy a question"
        onPress={() => nav.navigate("Ask")}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 50, opacity: pressed ? 0.8 : 1 })}
      >
        <Ionicons name="chatbubble-ellipses-outline" size={19} color={p.accentText} />
        <Text style={{ color: p.textSoft, fontSize: 15, flex: 1 }}>Ask anything… "Can I eat brie?"</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Scan a meal or product" hitSlop={8} onPress={() => nav.navigate("Scan")}>
          <Ionicons name="camera-outline" size={21} color={p.accentText} />
        </Pressable>
      </Pressable>

      <SectionTitle>This week, feed {profile.babyName?.trim() || "the baby"}</SectionTitle>
      <Card>
        <Body soft style={{ marginBottom: 12 }}>{stage.focusWhy}</Body>
        {stage.focus.map((id) => {
          const st = statuses.find((s) => s.def.id === id)!;
          return (
            <Pressable key={id} accessibilityRole="button" onPress={() => nav.navigate("NutrientDetail", { id })} style={{ marginBottom: 12 }}>
              <Row style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{NUTRIENT_BY_ID[id].name}</Text>
                <Text style={{ color: p.textSoft, fontSize: 13 }}>
                  {formatAmount(st.amount, st.def.unit)} / {formatAmount(st.target, st.def.unit)}
                </Text>
              </Row>
              <ProgressBar value={st.ratio} color={st.ratio >= 1 ? p.good : p.accentDim} />
            </Pressable>
          );
        })}
        {kcal > 0 ? <Body soft style={{ fontSize: 13 }}>Energy: about {kcal} kcal a day above your pre-pregnancy needs{profile.twins ? " (more with twins; ask your provider)" : ""}.</Body> : <Body soft style={{ fontSize: 13 }}>No extra calories are needed in the first trimester. Focus on quality.</Body>}
      </Card>

      <Row style={{ alignItems: "stretch" }}>
        <Card style={{ flex: 1 }} onPress={() => nav.navigate("Nutrients")}>
          <Label>Nutrient score</Label>
          <Text style={{ color: p.text, fontSize: 38, fontFamily: type.display, marginTop: 4 }}>{score}</Text>
          <Body soft style={{ fontSize: 13 }}>{statuses.filter((s) => s.state === "met").length} of {statuses.filter((s) => s.def.kind === "goal").length} goals met</Body>
        </Card>
        <Card style={{ flex: 1 }}>
          <Label>Water</Label>
          <Text style={{ color: p.text, fontSize: 38, fontFamily: type.display, marginTop: 4 }}>
            {water}<Text style={{ fontSize: 15, color: p.textSoft, fontWeight: "600" }}> / {WATER_GOAL} cups</Text>
          </Text>
          <Row style={{ marginTop: 6 }}>
            <Pressable accessibilityLabel="Remove a cup of water" onPress={() => addWater(-1)} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="remove" size={18} color={p.text} />
            </Pressable>
            <Pressable accessibilityLabel="Add a cup of water" onPress={() => addWater(1)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: p.accent, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="add" size={18} color={p.onAccent} />
            </Pressable>
          </Row>
        </Card>
      </Row>
      <Button label="Log food" icon="add-circle" onPress={() => nav.navigate("AddFood")} />

      <SectionTitle action={<Pressable onPress={() => nav.navigate("Markers")}><Text style={{ color: p.accentText, fontWeight: "700" }}>All markers</Text></Pressable>}>Coming up</SectionTitle>
      {upcoming.length === 0 ? <Card><Body soft>Nothing scheduled. You're nearly there.</Body></Card> : null}
      {upcoming.map((s) => {
        const now = ga.weeks >= s.fromWeek;
        return (
          <Card key={s.id}>
            <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{s.name}</Text>
                <Body soft style={{ fontSize: 13, marginTop: 4 }}>{s.what}</Body>
              </View>
              <View style={{ backgroundColor: now ? p.accent : p.surfaceMuted, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 }}>
                <Text style={{ color: now ? p.onAccent : p.textSoft, fontSize: 12, fontWeight: "700" }}>{now ? "Now" : `Wk ${s.fromWeek}`}{s.optional ? " · optional" : ""}</Text>
              </View>
            </Row>
          </Card>
        );
      })}

      <Card tone="danger" onPress={() => setShowSigns(!showSigns)}>
        <Row style={{ justifyContent: "space-between" }}>
          <Row>
            <Ionicons name="warning" size={18} color={p.danger} />
            <Text style={{ color: p.danger, fontWeight: "700", fontSize: 15 }}>When to call right away</Text>
          </Row>
          <Ionicons name={showSigns ? "chevron-up" : "chevron-down"} size={18} color={p.danger} />
        </Row>
        {showSigns ? (
          <View style={{ marginTop: 10 }}>
            {WARNING_SIGNS.map((w) => (
              <Row key={w} style={{ alignItems: "flex-start", marginBottom: 6 }}>
                <Text style={{ color: p.text }}>•</Text>
                <Body style={{ flex: 1, fontSize: 14 }}>{w}</Body>
              </Row>
            ))}
            <Body style={{ fontWeight: "700", marginTop: 6 }}>Call your provider now, or 911 in an emergency.</Body>
          </View>
        ) : null}
      </Card>
      {weeksLeft > 0 ? null : <Body soft>You've reached your due date. Keep an eye on movement and stay in touch with your provider.</Body>}
      <Disclaimer />
    </ScreenShell>
  );
}
