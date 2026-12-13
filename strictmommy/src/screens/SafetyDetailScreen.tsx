import React from "react";
import { View } from "react-native";
import { Text } from "../components/Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Body, Card, Chip, Disclaimer, Label, Row, ScreenShell, SectionTitle, VerdictBadge, verdictColors } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { SAFETY, SAFETY_BY_ID, safetySources } from "../data/safety";
import { Sources } from "../components/Sources";
import { type } from "../theme/theme";

export default function SafetyDetailScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { id } = useRoute<any>().params as { id: string };
  const item = SAFETY_BY_ID[id];
  if (!item) return null;
  const c = verdictColors(p, item.verdict);
  const related = SAFETY.filter((s) => s.category === item.category && s.id !== item.id).slice(0, 6);

  return (
    <ScreenShell eyebrow={item.category} title={item.name} onBack={() => nav.goBack()}>
      <View style={{ backgroundColor: c.bg, borderRadius: 20, padding: 18, marginBottom: 12 }}>
        <VerdictBadge verdict={item.verdict} large />
        <Text style={{ color: p.text, fontSize: 21, fontFamily: type.display, marginTop: 12, lineHeight: 27 }}>{item.summary}</Text>
        {item.timing ? (
          <Row style={{ marginTop: 10 }}>
            <Ionicons name="time-outline" size={16} color={c.fg} />
            <Text style={{ color: c.fg, fontWeight: "600", flex: 1 }}>{item.timing}</Text>
          </Row>
        ) : null}
      </View>

      <Card>
        <Label style={{ marginBottom: 6 }}>Why</Label>
        <Body>{item.why}</Body>
      </Card>

      {item.howTo?.length ? (
        <Card>
          <Label style={{ marginBottom: 8 }}>{item.verdict === "avoid" ? "Instead" : "How to do it safely"}</Label>
          {item.howTo.map((h) => (
            <Row key={h} style={{ alignItems: "flex-start", marginBottom: 8 }}>
              <Ionicons name="checkmark" size={16} color={p.good} style={{ marginTop: 2 }} />
              <Body style={{ flex: 1 }}>{h}</Body>
            </Row>
          ))}
        </Card>
      ) : null}

      {item.category === "Medicine" || item.verdict === "ask" ? (
        <Card tone="muted">
          <Body soft>
            Check doses and your own history with your provider or pharmacist. In the US, MotherToBaby (1-866-626-6847, or text 855-999-3525) gives free expert answers on medicines in pregnancy.
          </Body>
        </Card>
      ) : null}

      {related.length ? (
        <>
          <SectionTitle>More in {item.category}</SectionTitle>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {related.map((r) => <Chip key={r.id} label={r.name} onPress={() => nav.push("SafetyDetail", { id: r.id })} />)}
          </View>
        </>
      ) : null}
      <Sources ids={safetySources(item)} />
      <Disclaimer />
    </ScreenShell>
  );
}
