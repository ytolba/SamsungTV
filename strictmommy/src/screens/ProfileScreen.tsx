import React from "react";
import { Alert, Linking, Platform, Pressable, Switch, View } from "react-native";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Text } from "../components/Text";
import { Body, Button, Card, Disclaimer, Row, ScreenShell, SectionTitle, Segmented } from "../components/ui";
import { MommyMark } from "../components/Brand";
import { openLink } from "../components/Sources";
import { useAppearance, usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { useAccount } from "../contexts/AccountContext";
import { useSubscription } from "../contexts/SubscriptionContext";
import { ENV } from "../config/env";
import { LEGAL_URLS } from "../config/monetization";
import { bmi, bmiCategory, BMI_LABEL } from "../logic/pregnancy";
import { formatWeight, prettyDate } from "../logic/units";
import { useDevicePrefs } from "../lib/devicePrefs";
import { cancelWeeklyUpdates, scheduleWeeklyUpdates } from "../lib/notifications";

const DIET_LABEL = { omnivore: "Eats everything", pescatarian: "Pescatarian", vegetarian: "Vegetarian", vegan: "Vegan" } as const;

function ListRow({ icon, label, detail, onPress, right, last }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; detail?: string; onPress?: () => void; right?: React.ReactNode; last?: boolean;
}) {
  const p = usePalette();
  const body = (
    <Row style={{ paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: p.border }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: p.surfaceMuted, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={17} color={p.accentText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{label}</Text>
        {detail ? <Text style={{ color: p.textSoft, fontSize: 12.5, marginTop: 1 }}>{detail}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={17} color={p.muted} /> : null)}
    </Row>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export default function ProfileScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { mode, setMode } = useAppearance();
  const { profile, data, resetAll } = usePregnancy();
  const account = useAccount();
  const sub = useSubscription();
  const [devicePrefs, setDevicePrefs] = useDevicePrefs();
  if (!profile) return null;

  const reset = () => {
    const msg = "Delete all StrictMommy data on this phone? Your account and any backup stay until you delete them in Account & data. This can't be undone.";
    if (Platform.OS === "web") {
      // eslint-disable-next-line no-alert
      if (typeof window !== "undefined" && window.confirm(msg)) resetAll();
      return;
    }
    Alert.alert("Delete data on this phone?", msg, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: resetAll }]);
  };

  const toggleWeekly = async (on: boolean) => {
    if (on) {
      const ok = await scheduleWeeklyUpdates(profile.dueDate, profile.babyName);
      if (!ok && Platform.OS !== "web") {
        Alert.alert("Notifications are off", "To get weekly updates, allow notifications for StrictMommy in Settings.", [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings().catch(() => undefined) },
        ]);
        return;
      }
      setDevicePrefs({ weeklyUpdates: ok });
    } else {
      await cancelWeeklyUpdates();
      setDevicePrefs({ weeklyUpdates: false });
    }
  };

  const backupDetail = !account.serverAvailable
    ? "On this phone only"
    : account.prefs.backupEnabled
      ? account.prefs.backupConflict ? "Needs your attention" : "Backup on"
      : "Backup off";
  const version = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <ScreenShell eyebrow="Profile" title={profile.name || "You"} action={<MommyMark size={40} />}>
      <Card>
        {[
          ["Due date", prettyDate(profile.dueDate)],
          ...(profile.babyName ? [["Baby's nickname", profile.babyName]] : []),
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

      <SectionTitle>Settings</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="cloud-outline" label="Account & data" detail={backupDetail} onPress={() => nav.navigate("Account")} />
        <ListRow
          icon="sparkles-outline"
          label="Subscription"
          detail={sub.isPremium ? (sub.periodType === "TRIAL" ? "Free trial" : "Premium") : "Inactive"}
          onPress={() => nav.navigate("Account")}
        />
        <ListRow icon="chatbubbles-outline" label="Ask & Scan (AI)" detail={data.consent.aiAt ? "On" : "Off"} onPress={() => nav.navigate("Account")} />
        <ListRow
          icon="notifications-outline"
          label="Weekly baby updates"
          detail="A note each new week: size, growth and what to eat"
          last
          right={
            <Switch
              accessibilityLabel="Weekly baby updates"
              value={!!devicePrefs?.weeklyUpdates}
              onValueChange={toggleWeekly}
              trackColor={{ true: p.accentDim, false: p.surfaceMuted }}
              thumbColor={Platform.OS === "android" ? p.surface : undefined}
            />
          }
        />
      </Card>

      <SectionTitle>Appearance</SectionTitle>
      <Segmented options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} value={mode} onChange={setMode} />

      <SectionTitle>Science & help</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="flask-outline" label="How we calculate & sources" detail="Every formula and the research behind it" onPress={() => nav.navigate("Science")} />
        <ListRow icon="mail-outline" label="Contact support" detail={ENV.supportEmail} onPress={() => Linking.openURL(`mailto:${ENV.supportEmail}?subject=StrictMommy%20support`).catch(() => undefined)} />
        <ListRow icon="call-outline" label="MotherToBaby" detail="Free medicine & exposure experts · 1-866-626-6847" onPress={() => Linking.openURL("tel:18666266847").catch(() => undefined)} />
        <ListRow icon="heart-outline" label="988 Suicide & Crisis Lifeline" detail="Call or text 988, any time" onPress={() => Linking.openURL("tel:988").catch(() => undefined)} last />
      </Card>

      <SectionTitle>Legal</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="shield-checkmark-outline" label="Privacy Policy" onPress={() => openLink(LEGAL_URLS.privacy)} />
        <ListRow icon="document-text-outline" label="Terms of Use" onPress={() => openLink(LEGAL_URLS.terms)} last />
      </Card>

      <SectionTitle>This phone</SectionTitle>
      <Card>
        <Body soft style={{ fontSize: 14, marginBottom: 12 }}>Your plan and logs are stored on this phone{account.prefs.backupEnabled ? " and backed up, encrypted, to our server" : ""}.</Body>
        <Button label="Delete data on this phone" variant="danger" icon="trash-outline" onPress={reset} />
      </Card>
      <Disclaimer />
      <Text style={{ color: p.muted, fontSize: 11.5, textAlign: "center", marginTop: 8 }}>StrictMommy {version}</Text>
    </ScreenShell>
  );
}
