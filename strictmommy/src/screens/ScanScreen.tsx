import React, { useState } from "react";
import { Image, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Text } from "../components/Text";
import { Body, Button, Card, Label, Row, Segmented, VerdictBadge } from "../components/ui";
import { AiConsent } from "../components/ai/AiConsent";
import { ReportSheet } from "../components/ai/ReportSheet";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { useAccount } from "../contexts/AccountContext";
import { FOOD_BY_ID } from "../data/foods";
import { NUTRIENT_BY_ID, type NutrientAmounts } from "../data/nutrients";
import { SAFETY_BY_ID } from "../data/safety";
import { dailyStatus, formatAmount } from "../logic/nutrition";
import { aiContext, scanAi, type ScanMode, type ScanResult } from "../lib/ai";
import { ApiError, apiConfigured } from "../lib/api";
import { BeatingHeart } from "../onboarding/Illustrations";
import { radius, type } from "../theme/theme";

const MODES: { value: ScanMode; label: string }[] = [
  { value: "meal", label: "Meal" },
  { value: "label", label: "Label" },
  { value: "product", label: "Product" },
];

const MODE_HELP: Record<ScanMode, string> = {
  meal: "Snap your plate. We'll match what we see to our food list so you can log it in one tap.",
  label: "Snap a Nutrition Facts or Supplement Facts panel to log it exactly.",
  product: "Snap a food, drink, medicine, skincare or cleaning product to check if it's OK while pregnant.",
};

/** Long side ≤ 1280 px, JPEG ~0.7: plenty for labels, small enough to send quickly. */
async function prepare(uri: string, width: number, height: number): Promise<{ uri: string; base64: string }> {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 1280) ctx.resize(width >= height ? { width: 1280 } : { height: 1280 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new Error("no image data");
  return { uri: out.uri, base64: out.base64 };
}

export default function ScanScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { profile, ga, data, today, targetProfile, setAiConsent, addFood, addCustomFood } = usePregnancy();
  const account = useAccount();
  const [mode, setMode] = useState<ScanMode>(route.params?.mode ?? "meal");
  const [photo, setPhoto] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [logged, setLogged] = useState(false);
  const [report, setReport] = useState(false);

  const pick = async (source: "camera" | "library") => {
    setError(null);
    if (!apiConfigured()) {
      setState("error");
      setError("Scan isn't switched on in this version yet. You can still log food by searching.");
      return;
    }
    try {
      if (source === "camera" && Platform.OS !== "web") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setState("error");
          setError("Camera access is off. You can turn it on in Settings, or choose a photo instead.");
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.9, allowsEditing: false, exif: false };
      const res = source === "camera" && Platform.OS !== "web" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      setPhoto(asset.uri);
      setState("working");
      setResult(null);
      setLogged(false);
      const img = await prepare(asset.uri, asset.width || 1280, asset.height || 1280);
      const token = await account.getToken();
      if (!token) throw new ApiError(0, "network", "You appear to be offline. Reconnect and try again.");
      const statuses = dailyStatus(data.food[today] ?? [], targetProfile);
      const out = await scanAi(token, img.base64, mode, aiContext(profile, ga, statuses));
      setResult(out);
      setPicked(Object.fromEntries(out.foods.map((f, i) => [i, f.foodId ? f.servings : 0])));
      setState("done");
    } catch (e) {
      setState("error");
      setError(e instanceof ApiError ? e.message : "We couldn't read that photo. Please try again.");
    }
  };

  const logMeal = () => {
    if (!result) return;
    result.foods.forEach((f, i) => {
      const servings = picked[i] ?? 0;
      if (f.foodId && servings > 0) addFood(f.foodId, servings);
    });
    setLogged(true);
  };

  const logLabel = () => {
    if (!result?.label) return;
    const nutrients: NutrientAmounts = {};
    for (const n of result.label.nutrients) nutrients[n.nutrientId] = n.amount;
    const supplement = mode === "label" && /vitamin|prenatal|supplement|capsule|tablet|softgel|gumm/i.test(result.label.name + " " + result.summary);
    addCustomFood({ name: result.label.name, serving: "1 serving (from label)", nutrients, supplement });
    setLogged(true);
  };

  const reset = () => {
    setPhoto(null);
    setResult(null);
    setState("idle");
    setError(null);
  };

  const consented = !!data.consent.aiAt;
  const pickedCount = Object.values(picked).filter((v) => v > 0).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top", "bottom"]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 12, width: "100%", maxWidth: 640, alignSelf: "center" }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} onPress={() => nav.goBack()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="close" size={20} color={p.text} />
        </Pressable>
        <Text style={{ fontFamily: type.display, fontSize: 26, color: p.text, flex: 1 }} accessibilityRole="header">Scan</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
        {!consented ? (
          <AiConsent feature="scan" onAgree={() => setAiConsent(true)} onDecline={() => nav.goBack()} />
        ) : (
          <>
            {state !== "working" ? <Segmented options={MODES} value={mode} onChange={(m) => { setMode(m); if (state !== "idle") reset(); }} /> : null}

            {state === "idle" || state === "error" ? (
              <Card>
                <Body soft style={{ marginBottom: 14 }}>{MODE_HELP[mode]}</Body>
                {Platform.OS !== "web" ? <Button label="Take a photo" icon="camera" onPress={() => pick("camera")} /> : null}
                <Button label="Choose a photo" variant={Platform.OS === "web" ? "primary" : "secondary"} icon="images-outline" onPress={() => pick("library")} style={{ marginTop: 8 }} />
                {error ? <Body style={{ color: p.danger, marginTop: 12 }}>{error}</Body> : null}
                {error && !apiConfigured() ? <Button label="Search foods instead" variant="ghost" icon="search" onPress={() => nav.navigate("AddFood")} style={{ marginTop: 4 }} /> : null}
                <Text style={{ color: p.muted, fontSize: 11.5, marginTop: 12, textAlign: "center" }}>Photos go to our AI provider to be read, then are discarded. AI can make mistakes.</Text>
              </Card>
            ) : null}

            {photo && state !== "idle" ? (
              <Image source={{ uri: photo }} accessibilityIgnoresInvertColors style={{ width: "100%", height: 220, borderRadius: radius.large, marginBottom: 12, backgroundColor: p.surfaceMuted }} resizeMode="cover" />
            ) : null}

            {state === "working" ? (
              <View style={{ alignItems: "center", paddingVertical: 16 }}>
                <BeatingHeart size={110} />
                <Text style={{ color: p.textSoft, marginTop: 8 }}>{mode === "product" ? "Checking ingredients…" : mode === "label" ? "Reading the label…" : "Looking at your plate…"}</Text>
              </View>
            ) : null}

            {state === "done" && result ? (
              <>
                <Card>
                  {result.product && result.product.verdict !== "none" ? <View style={{ marginBottom: 10 }}><VerdictBadge verdict={result.product.verdict} large /></View> : null}
                  {result.product ? <Text style={{ color: p.text, fontWeight: "800", fontSize: 17, marginBottom: 4 }}>{result.product.name}</Text> : null}
                  <Body>{result.summary}</Body>
                  {result.product?.concerns.length ? (
                    <View style={{ marginTop: 10 }}>
                      {result.product.concerns.map((c) => (
                        <Row key={c} style={{ alignItems: "flex-start", marginBottom: 4 }}>
                          <Ionicons name="alert-circle-outline" size={16} color={p.caution} style={{ marginTop: 2 }} />
                          <Body style={{ flex: 1, fontSize: 14 }}>{c}</Body>
                        </Row>
                      ))}
                    </View>
                  ) : null}
                  {result.seeProvider ? <Body style={{ color: p.info, fontSize: 13.5, marginTop: 10 }}>Check with your provider or pharmacist before using it.</Body> : null}
                </Card>

                {result.kind === "meal" && result.foods.length ? (
                  <Card>
                    <Label style={{ marginBottom: 10 }}>What we see</Label>
                    {result.foods.map((f, i) => {
                      const food = f.foodId ? FOOD_BY_ID[f.foodId] : null;
                      const servings = picked[i] ?? 0;
                      return (
                        <Row key={i} style={{ paddingVertical: 8, borderBottomWidth: i < result.foods.length - 1 ? 1 : 0, borderBottomColor: p.border }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: p.text, fontWeight: "700" }}>{food?.name ?? f.label}</Text>
                            <Text style={{ color: p.textSoft, fontSize: 12.5 }}>{food ? `${food.serving}${f.label && f.label !== food.name ? ` · looks like ${f.label.toLowerCase()}` : ""}` : "Not in our food list yet"}</Text>
                          </View>
                          {food ? (
                            <Row style={{ gap: 6 }}>
                              <Pressable accessibilityLabel={`Less ${food.name}`} onPress={() => setPicked({ ...picked, [i]: Math.max(0, servings - 0.5) })} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
                                <Ionicons name="remove" size={16} color={p.text} />
                              </Pressable>
                              <Text style={{ color: p.text, fontWeight: "800", minWidth: 34, textAlign: "center" }}>{servings ? `×${servings}` : "–"}</Text>
                              <Pressable accessibilityLabel={`More ${food.name}`} onPress={() => setPicked({ ...picked, [i]: Math.min(6, servings + 0.5) })} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
                                <Ionicons name="add" size={16} color={p.text} />
                              </Pressable>
                            </Row>
                          ) : null}
                        </Row>
                      );
                    })}
                    {logged ? (
                      <Row style={{ marginTop: 12, justifyContent: "center" }}>
                        <Ionicons name="checkmark-circle" size={18} color={p.good} />
                        <Text style={{ color: p.good, fontWeight: "800" }}>Logged to today</Text>
                      </Row>
                    ) : (
                      <Button label={pickedCount ? `Log ${pickedCount} item${pickedCount === 1 ? "" : "s"}` : "Nothing to log"} icon="add-circle" disabled={!pickedCount} onPress={logMeal} style={{ marginTop: 12 }} />
                    )}
                  </Card>
                ) : null}

                {result.label ? (
                  <Card>
                    <Label style={{ marginBottom: 8 }}>{result.label.name} · per serving</Label>
                    {result.label.nutrients.map((n) => (
                      <Row key={n.nutrientId} style={{ justifyContent: "space-between", paddingVertical: 5 }}>
                        <Text style={{ color: p.text }}>{NUTRIENT_BY_ID[n.nutrientId].name}</Text>
                        <Text style={{ color: p.text, fontWeight: "700" }}>{formatAmount(n.amount, NUTRIENT_BY_ID[n.nutrientId].unit)}</Text>
                      </Row>
                    ))}
                    {logged ? (
                      <Row style={{ marginTop: 12, justifyContent: "center" }}>
                        <Ionicons name="checkmark-circle" size={18} color={p.good} />
                        <Text style={{ color: p.good, fontWeight: "800" }}>Logged to today</Text>
                      </Row>
                    ) : (
                      <Button label="Log 1 serving" icon="add-circle" onPress={logLabel} style={{ marginTop: 12 }} />
                    )}
                    <Text style={{ color: p.muted, fontSize: 11.5, marginTop: 8 }}>Double-check the numbers against the label.</Text>
                  </Card>
                ) : null}

                {result.safetyIds.length ? (
                  <>
                    <Label style={{ marginTop: 6, marginBottom: 8 }}>From the StrictMommy guide</Label>
                    {result.safetyIds.map((id) => SAFETY_BY_ID[id]).filter(Boolean).map((s) => (
                      <Card key={s.id} onPress={() => nav.navigate("SafetyDetail", { id: s.id })}>
                        <Row style={{ justifyContent: "space-between" }}>
                          <Text style={{ color: p.text, fontWeight: "700", flex: 1 }}>{s.name}</Text>
                          <VerdictBadge verdict={s.verdict} />
                        </Row>
                        <Text style={{ color: p.textSoft, fontSize: 13, marginTop: 4 }}>{s.summary}</Text>
                      </Card>
                    ))}
                  </>
                ) : null}

                <Row style={{ justifyContent: "space-between", marginTop: 4 }}>
                  <Button label="Scan another" variant="secondary" icon="camera-outline" onPress={reset} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Report this result" onPress={() => setReport(true)} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: 8 }}>
                    <Ionicons name="flag-outline" size={14} color={p.textSoft} />
                    <Text style={{ color: p.textSoft, fontSize: 12.5, fontWeight: "700" }}>Report</Text>
                  </Pressable>
                </Row>
              </>
            ) : null}
          </>
        )}
      </ScrollView>
      <ReportSheet visible={report} onClose={() => setReport(false)} feature="scan" excerpt={result ? `${result.kind}: ${result.summary}` : ""} />
    </SafeAreaView>
  );
}
