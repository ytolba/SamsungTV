import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Text } from "../components/Text";
import { Body, Card, Label, ScreenShell, SectionTitle } from "../components/ui";
import { SourceRow } from "../components/Sources";
import { usePalette } from "../contexts/AppearanceContext";
import { METHODS } from "../data/methods";
import { ALL_SOURCES, sourcesFor } from "../data/sources";

/** Profile → Science & sources: how every number is worked out, and the research behind it. */
export default function ScienceScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <ScreenShell eyebrow="How we know" title="Science & sources" onBack={() => nav.goBack()}>
      <Card tone="muted">
        <Body>
          Everything in StrictMommy follows published guidance from ACOG, the CDC, FDA, NIH and the National Academies. Tap any
          method to see exactly how it works and where it comes from.
        </Body>
      </Card>

      <SectionTitle>How we calculate</SectionTitle>
      {METHODS.map((m) => {
        const expanded = open === m.id;
        return (
          <Card key={m.id}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setOpen(expanded ? null : m.id)}
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              <Text style={{ flex: 1, color: p.text, fontSize: 16, fontWeight: "700" }}>{m.title}</Text>
              <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={p.muted} />
            </Pressable>
            {expanded ? (
              <View style={{ marginTop: 8 }}>
                <Body>{m.how}</Body>
                {m.limits ? (
                  <Body soft style={{ marginTop: 8, fontSize: 13.5 }}>
                    Good to know: {m.limits}
                  </Body>
                ) : null}
                <Label style={{ marginTop: 12 }}>Sources</Label>
                {sourcesFor(m.sources).map((s) => (
                  <SourceRow key={s.id} source={s} />
                ))}
              </View>
            ) : null}
          </Card>
        );
      })}

      <SectionTitle>All sources</SectionTitle>
      <Card>
        {ALL_SOURCES.map((s) => (
          <SourceRow key={s.id} source={s} />
        ))}
      </Card>
      <Body soft style={{ fontSize: 12.5, textAlign: "center", marginTop: 4 }}>
        StrictMommy is for education and doesn't replace care from your own provider.
      </Body>
    </ScreenShell>
  );
}
