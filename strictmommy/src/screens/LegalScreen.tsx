import React from "react";
import { View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Text } from "../components/Text";
import { ScreenShell } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { PRIVACY_POLICY, TERMS_OF_USE } from "../legal/documents";
import { type } from "../theme/theme";

/** In-app copy of the Privacy Policy and Terms, so they work offline and before a website exists. */
export default function LegalScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { doc } = (useRoute<any>().params ?? { doc: "privacy" }) as { doc: "privacy" | "terms" };
  const md = doc === "terms" ? TERMS_OF_USE : PRIVACY_POLICY;
  const lines = md.split("\n");
  const title = lines[0].replace(/^#\s*/, "");

  return (
    <ScreenShell title={title} onBack={() => nav.goBack()}>
      {lines.slice(1).map((line, i) => {
        if (!line.trim()) return <View key={i} style={{ height: 8 }} />;
        if (line.startsWith("## "))
          return (
            <Text key={i} accessibilityRole="header" style={{ fontFamily: type.display, fontSize: 19, color: p.text, marginTop: 10, marginBottom: 4 }}>
              {line.slice(3)}
            </Text>
          );
        const bullet = line.startsWith("- ");
        return (
          <View key={i} style={{ flexDirection: "row", gap: 8, marginBottom: 2 }}>
            {bullet ? <Text style={{ color: p.accentText, fontSize: 15, lineHeight: 22 }}>•</Text> : null}
            <Text style={{ flex: 1, color: p.text, fontSize: 15, lineHeight: 22 }}>{renderInline(bullet ? line.slice(2) : line, p.text)}</Text>
          </View>
        );
      })}
    </ScreenShell>
  );
}

/** **bold** only; that's all the documents use. */
function renderInline(text: string, color: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") ? (
      <Text key={i} style={{ fontWeight: "800", color }}>
        {part.slice(2, -2)}
      </Text>
    ) : (
      part
    )
  );
}
