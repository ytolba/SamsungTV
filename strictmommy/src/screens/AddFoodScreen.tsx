import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Chip } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { FOODS, type FoodGroup } from "../data/foods";
import { NUTRIENT_BY_ID, type NutrientId } from "../data/nutrients";
import { fitsDiet } from "../logic/nutrition";
import { radius, type } from "../theme/theme";

const GROUPS: FoodGroup[] = ["Supplements", "Protein", "Seafood", "Dairy & alternatives", "Legumes & soy", "Grains", "Vegetables", "Fruit", "Nuts & seeds", "Drinks"];

/** The two or three nutrients a serving contributes most to, as share of target. */
function highlights(nutrients: Partial<Record<NutrientId, number>>): string {
  return (Object.entries(nutrients) as [NutrientId, number][])
    .map(([id, v]) => ({ id, share: v / NUTRIENT_BY_ID[id].target }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 3)
    .filter((x) => x.share >= 0.05)
    .map((x) => (x.id === "caffeine" ? `${Math.round(x.share * 200)} mg caffeine` : `${NUTRIENT_BY_ID[x.id].name} ${Math.round(x.share * 100)}%`))
    .join(" · ");
}

export default function AddFoodScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { addFood, data, today, targetProfile } = usePregnancy();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [showAll, setShowAll] = useState(false);
  const logged = data.food[today] ?? [];

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOODS.filter((f) => (showAll || fitsDiet(f.id, targetProfile.diet)))
      .filter((f) => !group || f.group === group)
      .filter((f) => !q || f.name.toLowerCase().includes(q) || f.group.toLowerCase().includes(q));
  }, [query, group, showAll, targetProfile.diet]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top"]}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, width: "100%", maxWidth: 640, alignSelf: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable accessibilityLabel="Done" onPress={() => nav.goBack()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="close" size={20} color={p.text} />
          </Pressable>
          <Text style={{ color: p.text, fontSize: 28, fontFamily: type.display, flex: 1 }} accessibilityRole="header">Log food</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Scan a meal or label" hitSlop={8} onPress={() => nav.navigate("Scan", { mode: "meal" })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="camera-outline" size={20} color={p.accentText} />
          </Pressable>
          <Pressable onPress={() => nav.goBack()}><Text style={{ color: p.accentText, fontWeight: "700", fontSize: 16 }}>Done</Text></Pressable>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, borderRadius: radius.pill, paddingHorizontal: 14, marginTop: 14, minHeight: 46 }}>
          <Ionicons name="search" size={18} color={p.textSoft} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search foods" placeholderTextColor={p.muted} accessibilityLabel="Search foods" style={{ flex: 1, color: p.text, fontSize: 16, paddingVertical: 11 }} autoCorrect={false} />
        </View>
      </View>
      <View style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
          <Chip label="All" selected={!group} onPress={() => setGroup(null)} />
          {GROUPS.map((g) => <Chip key={g} label={g} selected={group === g} onPress={() => setGroup(group === g ? null : g)} />)}
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        ListFooterComponent={targetProfile.diet !== "omnivore" ? (
          <Pressable onPress={() => setShowAll(!showAll)} style={{ padding: 14, alignItems: "center" }}>
            <Text style={{ color: p.accentText, fontWeight: "600" }}>{showAll ? "Show only foods that fit my diet" : "Show all foods"}</Text>
          </Pressable>
        ) : null}
        renderItem={({ item }) => {
          const count = logged.find((e) => e.foodId === item.id)?.servings ?? 0;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${item.name}`}
              onPress={() => addFood(item.id)}
              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: count ? p.surfaceMuted : p.surface, borderRadius: radius.large, borderWidth: 1, borderColor: count ? p.accentDim : p.border, padding: 14, marginBottom: 8, opacity: pressed ? 0.8 : 1 })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{item.name}</Text>
                <Text style={{ color: p.textSoft, fontSize: 13, marginTop: 2 }}>{item.serving}</Text>
                <Text style={{ color: p.accentText, fontSize: 12, marginTop: 4, fontWeight: "600" }}>{highlights(item.nutrients)}</Text>
                {item.note ? <Text style={{ color: p.muted, fontSize: 12, marginTop: 4 }}>{item.note}</Text> : null}
              </View>
              {count ? (
                <View style={{ minWidth: 34, height: 34, borderRadius: 17, backgroundColor: p.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
                  <Text style={{ color: p.onAccent, fontWeight: "800" }}>×{count}</Text>
                </View>
              ) : (
                <Ionicons name="add-circle-outline" size={28} color={p.textSoft} />
              )}
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
