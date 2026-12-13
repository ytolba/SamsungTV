import React from "react";
import { Alert, Linking, Platform, View } from "react-native";
import { Text } from "../components/Text";
import { useNavigation } from "@react-navigation/native";
import { Body, Button, Card, Disclaimer, Label, Row, ScreenShell, SectionTitle, Segmented } from "../components/ui";
import { MommyMark } from "../components/Brand";
import { useAppearance, usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { bmi, bmiCategory, BMI_LABEL } from "../logic/pregnancy";
import { formatWeight, prettyDate } from "../logic/units";

const DIET_LABEL = { omnivore: "Eats everything", pescatarian: "Pescatarian", vegetarian: "Vegetarian", vegan: "Vegan" } as const;

export default function ProfileScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { mode, setMode } = useAppearance();
  const { profile, resetAll } = usePregnancy();
  if (!profile) return null;

  const reset = () => {
    const msg = "Delete all StrictMommy data on this device? This can't be undone.";
    if (Platform.OS === "web") {
      // eslint-disable-next-line no-alert
      if (typeof window !== "undefined" && window.confirm(msg)) resetAll();
      return;
    }
    Alert.alert("Delete all data?", msg, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: resetAll }]);
  };

  return (
    <ScreenShell eyebrow="Profile" title={profile.name || "You"} action={<MommyMark size={40} />}>
      <Card>
        {[
          ["Due date", prettyDate(profile.dueDate)],
          ["Pre-pregnancy weight", formatWeight(profile.prePregnancyWeightKg, profile.units)],
          ["Starting BMI", BMI_LABEL[bmiCategory(bmi(profile.prePregnancyWeightKg, profile.heightCm))]],
          ["Diet", DIET_LABEL[profile.diet]],
          ["Pregnancy", profile.twins ? "Twins" : "Singleton"],
          ["Rh factor", profile.rhNegative ? "Rh-negative" : "Rh-positive / unknown"],
        ].map(([k, v]) => (
          <Row key={k} style={{ justifyContent: "space-between", paddingVertical: 7 }}>
            <Text style={{ color: p.textSoft }}>{k}</Text>
            <Text style={{ color: p.text, fontWeight: "600", flexShrink: 1, textAlign: "right" }}>{v}</Text>
          </Row>
        ))}
        <Button label="Edit details" variant="secondary" icon="create-outline" onPress={() => nav.navigate("EditProfile")} style={{ marginTop: 10 }} />
      </Card>

      <SectionTitle>Appearance</SectionTitle>
      <Segmented options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} value={mode} onChange={setMode} />

      <SectionTitle>Where the guidance comes from</SectionTitle>
      <Card>
        <Body soft style={{ fontSize: 14 }}>
          Nutrient targets: NIH Office of Dietary Supplements and National Academies DRIs for pregnancy. Weight gain: IOM 2009 guidelines. Food safety: FDA, USDA and CDC. Fish: FDA/EPA advice. Medicines, vaccines and screenings: ACOG, CDC and MotherToBaby. Baby growth: Hadlock fetal weight reference.
        </Body>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          <Button label="MotherToBaby" variant="secondary" icon="call-outline" onPress={() => Linking.openURL("tel:18666266847")} />
          <Button label="988 crisis line" variant="secondary" icon="heart-outline" onPress={() => Linking.openURL("tel:988")} />
        </View>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Label style={{ marginBottom: 6 }}>Stored on this device only</Label>
        <Body soft style={{ fontSize: 14, marginBottom: 12 }}>StrictMommy has no account and no server in this version. Deleting the app deletes your data.</Body>
        <Button label="Delete all data" variant="danger" icon="trash-outline" onPress={reset} />
      </Card>
      <Disclaimer />
    </ScreenShell>
  );
}
