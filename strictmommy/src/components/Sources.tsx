import React from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { Text } from "./Text";
import { Card, Label } from "./ui";
import { usePalette } from "../contexts/AppearanceContext";
import { sourcesFor, type Source, type SourceId } from "../data/sources";
import { navigate } from "../navigation/navigationRef";

export async function openLink(url: string) {
  // In-app documents: strictmommy://privacy, strictmommy://terms
  const internal = url.match(/^strictmommy:\/\/(privacy|terms)$/);
  if (internal) {
    navigate("Legal", { doc: internal[1] });
    return;
  }
  try {
    await WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
  } catch {
    // Web or no browser available: fall back to a new tab.
    if (typeof window !== "undefined") window.open(url, "_blank", "noopener");
  }
}

export function SourceRow({ source }: { source: Source }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${source.title}, ${source.org} ${source.year}. Opens in browser.`}
      onPress={() => openLink(source.url)}
      style={({ pressed }) => ({ flexDirection: "row", gap: 10, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}
    >
      <Ionicons name="document-text-outline" size={16} color={p.accentText} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontSize: 14, fontWeight: "600" }}>{source.title}</Text>
        <Text style={{ color: p.textSoft, fontSize: 12.5 }}>
          {source.citation ?? `${source.org}, ${source.year}`}
        </Text>
      </View>
      <Ionicons name="open-outline" size={14} color={p.muted} style={{ marginTop: 3 }} />
    </Pressable>
  );
}

/** A card listing the research behind what's on screen. Tap to open. */
export function Sources({ ids, title = "Sources" }: { ids: readonly SourceId[] | undefined; title?: string }) {
  const list = sourcesFor(ids);
  if (list.length === 0) return null;
  return (
    <Card>
      <Label style={{ marginBottom: 2 }}>{title}</Label>
      {list.map((s) => (
        <SourceRow key={s.id} source={s} />
      ))}
    </Card>
  );
}
