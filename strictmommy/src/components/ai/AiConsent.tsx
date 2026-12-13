import React from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { Body, Button, Card, Row } from "../ui";
import { usePalette } from "../../contexts/AppearanceContext";
import { openLink } from "../Sources";
import { LEGAL_URLS } from "../../config/monetization";
import { type } from "../../theme/theme";

/**
 * Explicit permission before anything goes to a third-party AI (App Store
 * 5.1.1 and 5.1.2(i)): says what is sent, to whom, and what isn't.
 */
export function AiConsent({ onAgree, onDecline, feature }: { onAgree: () => void; onDecline: () => void; feature: "ask" | "scan" }) {
  const p = usePalette();
  const bullet = (icon: keyof typeof Ionicons.glyphMap, text: string) => (
    <Row style={{ alignItems: "flex-start", marginBottom: 8 }}>
      <Ionicons name={icon} size={18} color={p.accentText} style={{ marginTop: 2 }} />
      <Body style={{ flex: 1, fontSize: 14.5 }}>{text}</Body>
    </Row>
  );
  return (
    <Card>
      <Text style={{ fontFamily: type.display, fontSize: 22, color: p.text, marginBottom: 6 }} accessibilityRole="header">
        {feature === "ask" ? "Before you ask" : "Before you scan"}
      </Text>
      <Body soft style={{ marginBottom: 12 }}>
        {feature === "ask" ? "Ask" : "Scan"} uses AI from <Text style={{ fontWeight: "800", color: p.text }}>Anthropic (Claude)</Text>. To answer, we send it:
      </Body>
      {feature === "ask" ? bullet("chatbubble-ellipses-outline", "Your question and the last few messages in this chat") : bullet("camera-outline", "The photo you take or choose")}
      {bullet("calendar-outline", "Your week, trimester and diet (and twins or teen, if they apply)")}
      {bullet("nutrition-outline", "Today's nutrient progress, so suggestions fit your day")}
      <Row style={{ alignItems: "flex-start", marginTop: 4, marginBottom: 12 }}>
        <Ionicons name="lock-closed-outline" size={18} color={p.good} style={{ marginTop: 2 }} />
        <Body soft style={{ flex: 1, fontSize: 14 }}>
          Never your name, due date, email or location. Anthropic uses it only to answer and doesn't train on it. Photos aren't stored.
        </Body>
      </Row>
      <View style={{ backgroundColor: p.surfaceMuted, borderRadius: 14, padding: 12, marginBottom: 14 }}>
        <Body style={{ fontSize: 13.5 }}>
          AI can make mistakes. Answers are general information, not medical advice. For anything urgent, call your provider or 911.
        </Body>
      </View>
      <Button label="I agree, turn it on" icon="checkmark" onPress={onAgree} />
      <Button label="Not now" variant="ghost" onPress={onDecline} style={{ marginTop: 4 }} />
      <Pressable accessibilityRole="link" onPress={() => openLink(LEGAL_URLS.privacy)} style={{ alignSelf: "center", padding: 6 }}>
        <Text style={{ color: p.accentText, fontWeight: "700", fontSize: 13 }}>Privacy Policy</Text>
      </Pressable>
      <Body soft style={{ fontSize: 12, textAlign: "center" }}>You can turn this off any time in Profile.</Body>
    </Card>
  );
}
