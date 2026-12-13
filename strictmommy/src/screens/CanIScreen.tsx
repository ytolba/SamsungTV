import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Chip, VerdictBadge } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { SAFETY_CATEGORIES, type SafetyCategory } from "../data/safety";
import { searchSafety } from "../logic/search";
import { radius, type } from "../theme/theme";

const POPULAR = ["Sushi", "Coffee", "Tylenol", "Brie", "Hot tub", "Retinol", "Hair dye", "Deli meat"];

export default function CanIScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SafetyCategory | null>(null);
  const results = useMemo(() => searchSafety(query, category), [query, category]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top"]}>
      <View style={{ paddingHorizontal: 20, width: "100%", maxWidth: 640, alignSelf: "center" }}>
        <Text style={{ fontFamily: type.bold, fontSize: 12, letterSpacing: 1.2, color: p.accentText, marginTop: 14 }}>SAFETY CHECK</Text>
        <Text style={{ color: p.text, fontSize: 30, fontFamily: type.display, letterSpacing: -0.4, marginTop: 2 }} accessibilityRole="header">Can I…?</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.pill, paddingHorizontal: 14, marginTop: 14, minHeight: 48 }}>
          <Ionicons name="search" size={18} color={p.textSoft} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Food, medicine, product, activity…"
            placeholderTextColor={p.muted}
            accessibilityLabel="Search"
            autoCorrect={false}
            returnKeyType="search"
            style={{ flex: 1, color: p.text, fontSize: 16, paddingVertical: 12 }}
          />
          {query ? (
            <Pressable accessibilityLabel="Clear search" onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={p.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
          <Chip label="All" selected={!category} onPress={() => setCategory(null)} />
          {SAFETY_CATEGORIES.map((c) => <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(category === c ? null : c)} />)}
        </ScrollView>
      </View>
      <FlatList
        data={results}
        keyExtractor={(i) => i.id}
        keyboardShouldPersistTaps="handled"
        style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        ListHeaderComponent={!query && !category ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            <Text style={{ color: p.textSoft, fontSize: 13, width: "100%" }}>Popular searches</Text>
            {POPULAR.map((q) => <Chip key={q} label={q} icon="search" onPress={() => setQuery(q)} />)}
          </View>
        ) : null}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text style={{ color: p.text, fontWeight: "700", fontSize: 16 }}>No match for "{query}"</Text>
            <Text style={{ color: p.textSoft, textAlign: "center", marginTop: 6 }}>Try a simpler word or a brand name, or ask about it below. For medicines, your pharmacist or MotherToBaby (1-866-626-6847, free) can help too.</Text>
          </View>
        }
        ListFooterComponent={
          <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => nav.navigate("Ask", query.trim() ? { q: `Is ${query.trim()} safe while pregnant?` } : undefined)}
              style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, borderRadius: radius.pill, backgroundColor: p.accent, opacity: pressed ? 0.8 : 1 })}
            >
              <Ionicons name="chatbubble-ellipses" size={17} color={p.onAccent} />
              <Text style={{ color: p.onAccent, fontWeight: "800" }} numberOfLines={1}>{query.trim() ? `Ask about "${query.trim().slice(0, 18)}"` : "Ask a question"}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan a product"
              onPress={() => nav.navigate("Scan", { mode: "product" })}
              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, opacity: pressed ? 0.8 : 1 })}
            >
              <Ionicons name="barcode-outline" size={18} color={p.text} />
              <Text style={{ color: p.text, fontWeight: "800" }}>Scan</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => nav.navigate("SafetyDetail", { id: item.id })}
            style={({ pressed }) => ({ backgroundColor: p.surface, borderRadius: radius.large, borderWidth: 1, borderColor: p.border, padding: 14, marginBottom: 10, opacity: pressed ? 0.8 : 1 })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <Text style={{ color: p.text, fontWeight: "700", fontSize: 15, flex: 1 }}>{item.name}</Text>
              <VerdictBadge verdict={item.verdict} />
            </View>
            <Text style={{ color: p.textSoft, marginTop: 5, fontSize: 14, lineHeight: 19 }}>{item.summary}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
