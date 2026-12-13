import React from "react";
import { Linking, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { Body, Button, Card, Row } from "../ui";
import { usePalette } from "../../contexts/AppearanceContext";
import type { RedFlag } from "../../logic/redflags";

const tel = (n: string) => Linking.openURL(`tel:${n}`).catch(() => undefined);

/** Urgent-symptom guidance with call buttons. Never behind the paywall, never waits on AI. */
export function RedFlagCard({ flag }: { flag: RedFlag }) {
  const p = usePalette();
  return (
    <Card tone="danger" style={{ marginBottom: 10 }}>
      <Row style={{ alignItems: "flex-start" }}>
        <Ionicons name={flag.call === "988" ? "heart" : "warning"} size={20} color={p.danger} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: p.danger, fontWeight: "800", fontSize: 16 }} accessibilityRole="header">{flag.title}</Text>
          <Body style={{ marginTop: 4, fontSize: 14.5 }}>{flag.advice}</Body>
        </View>
      </Row>
      <View style={{ gap: 8, marginTop: 12 }}>
        {flag.call === "988" ? (
          <>
            <Button label="Call or text 988" variant="danger" icon="call" onPress={() => tel("988")} />
            <Button label="Call 911" variant="secondary" icon="call-outline" onPress={() => tel("911")} />
          </>
        ) : flag.call === "911" ? (
          <Button label="Call 911" variant="danger" icon="call" onPress={() => tel("911")} />
        ) : (
          <Button label="Call 911 if it's an emergency" variant="secondary" icon="call-outline" onPress={() => tel("911")} />
        )}
      </View>
    </Card>
  );
}
