import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Switch, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as AppleAuthentication from "expo-apple-authentication";
import { Text } from "../components/Text";
import { Body, Button, Card, Label, Row, ScreenShell, SectionTitle } from "../components/ui";
import { usePalette, useAppearance } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { useAccount } from "../contexts/AccountContext";
import { useSubscription } from "../contexts/SubscriptionContext";
import { LEGAL_URLS } from "../config/monetization";
import { downloadBackup, uploadBackup } from "../lib/backup";
import { ApiError } from "../lib/api";
import { cancelWeeklyUpdates } from "../lib/notifications";
import { useDevicePrefs } from "../lib/devicePrefs";

function confirm(title: string, message: string, action: string, destructive = false): Promise<boolean> {
  if (Platform.OS === "web") {
    // eslint-disable-next-line no-alert
    return Promise.resolve(typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: action, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
    ])
  );
}

function notify(title: string, message: string) {
  if (Platform.OS === "web") {
    // eslint-disable-next-line no-alert
    if (typeof window !== "undefined") window.alert(`${title}\n\n${message}`);
  } else Alert.alert(title, message);
}

const when = (ms: number | null) =>
  ms ? new Date(ms).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Never";

/**
 * Profile → Account. Backup is optional; Sign in with Apple only matters for
 * moving to a new phone. Delete account is always here (App Store 5.1.1(v)).
 */
export default function AccountScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { resolvedMode } = useAppearance();
  const { data, replaceAll, resetAll, setAiConsent } = usePregnancy();
  const account = useAccount();
  const sub = useSubscription();
  const [, setDevicePrefs] = useDevicePrefs();
  const [busy, setBusy] = useState<null | "backup" | "restore" | "apple" | "delete">(null);
  const { prefs } = account;

  const backupNow = async (force = false) => {
    setBusy("backup");
    try {
      const token = await account.getToken();
      if (!token) throw new ApiError(0, "network", "You appear to be offline.");
      await uploadBackup(token, data, force);
      account.markBackedUp(Date.now());
    } catch (e) {
      if (e instanceof ApiError && e.code === "newer_backup") account.markBackupConflict(true);
      else notify("Backup didn't finish", e instanceof ApiError ? e.message : "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy("restore");
    try {
      const token = await account.getToken();
      if (!token) throw new ApiError(0, "network", "You appear to be offline.");
      const backup = await downloadBackup(token);
      setBusy(null);
      const ok = await confirm(
        "Restore this backup?",
        `From ${when(backup.clientUpdatedAt)}. It replaces what's on this phone now.`,
        "Restore"
      );
      if (!ok) return;
      replaceAll(backup.data);
      account.markBackedUp(Date.now());
      notify("Restored", "Your plan and logs are back.");
    } catch (e) {
      notify("Couldn't restore", e instanceof ApiError ? e.message : (e as Error)?.message || "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const toggleBackup = async (on: boolean) => {
    account.setBackupEnabled(on);
    if (on) await backupNow();
  };

  const apple = async () => {
    setBusy("apple");
    const res = await account.signInWithApple();
    setBusy(null);
    if (res.error) notify("Sign in with Apple", res.error);
    // A different phone already backed up to this Apple ID: offer its data.
    if (res.ok && res.switchedUser) await restore();
    else if (res.ok) await backupNow();
  };

  const deleteAccount = async () => {
    const ok = await confirm(
      "Delete your account?",
      "This permanently deletes your StrictMommy account, your backup on our servers and everything on this phone, and disconnects Sign in with Apple. It can't be undone.\n\nYour App Store subscription is separate: to stop being charged, cancel it in Settings → Apple ID → Subscriptions.",
      "Delete everything",
      true
    );
    if (!ok) return;
    setBusy("delete");
    const res = await account.deleteAccount();
    setBusy(null);
    if (!res.ok) {
      notify("Couldn't delete your account", res.error ?? "Please try again when you're online.");
      return;
    }
    await cancelWeeklyUpdates().catch(() => undefined);
    setDevicePrefs({ weeklyUpdates: false });
    resetAll();
    notify("Account deleted", "Your account and data have been deleted. Remember to cancel your subscription in Settings if you no longer want it.");
  };

  return (
    <ScreenShell eyebrow="Profile" title="Account & data" onBack={() => nav.goBack()}>
      <SectionTitle>Backup</SectionTitle>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.text, fontWeight: "800", fontSize: 16 }}>Back up my data</Text>
            <Body soft style={{ fontSize: 13.5, marginTop: 2 }}>Encrypted on our servers, so a new phone can pick up where you left off.</Body>
          </View>
          <Switch
            accessibilityLabel="Back up my data"
            value={prefs.backupEnabled}
            disabled={!account.serverAvailable || !!busy}
            onValueChange={toggleBackup}
            trackColor={{ true: p.accentDim, false: p.surfaceMuted }}
            thumbColor={Platform.OS === "android" ? p.surface : undefined}
          />
        </Row>
        {!account.serverAvailable ? <Body soft style={{ fontSize: 13, marginTop: 10 }}>Backup isn't available in this version. Your data stays on this phone.</Body> : null}
        {prefs.backupEnabled ? (
          <>
            <Row style={{ justifyContent: "space-between", marginTop: 12 }}>
              <Text style={{ color: p.textSoft, fontSize: 13 }}>Last backup</Text>
              <Text style={{ color: p.text, fontSize: 13, fontWeight: "700" }}>{busy === "backup" ? "Backing up…" : when(prefs.lastBackupAt)}</Text>
            </Row>
            {prefs.backupConflict ? (
              <Card tone="muted" style={{ marginTop: 12, marginBottom: 0 }}>
                <Body style={{ fontSize: 14 }}>There's a newer backup from another phone. Which do you want to keep?</Body>
                <Button label="Use the newer backup" icon="cloud-download-outline" onPress={restore} style={{ marginTop: 10 }} />
                <Button label="Keep this phone's data" variant="secondary" onPress={() => backupNow(true)} style={{ marginTop: 8 }} />
              </Card>
            ) : (
              <Row style={{ marginTop: 12, gap: 8 }}>
                <Button label="Back up now" variant="secondary" icon="cloud-upload-outline" disabled={!!busy} onPress={() => backupNow(true)} style={{ flex: 1 }} />
                <Button label="Restore" variant="secondary" icon="cloud-download-outline" disabled={!!busy} onPress={restore} style={{ flex: 1 }} />
              </Row>
            )}
          </>
        ) : null}
      </Card>

      {prefs.backupEnabled && Platform.OS === "ios" ? (
        <Card>
          <Text style={{ color: p.text, fontWeight: "800", fontSize: 16 }}>New phone?</Text>
          {prefs.appleLinked ? (
            <Row style={{ marginTop: 8 }}>
              <Ionicons name="checkmark-circle" size={18} color={p.good} />
              <Body style={{ flex: 1, fontSize: 14 }}>Linked to your Apple ID{prefs.email ? ` (${prefs.email})` : ""}. Sign in with Apple on your new phone to restore.</Body>
            </Row>
          ) : (
            <>
              <Body soft style={{ fontSize: 13.5, marginTop: 4, marginBottom: 12 }}>
                Link your Apple ID so you can restore on another iPhone. We don't ask for your name or email.
              </Body>
              {account.appleAvailable ? (
                busy === "apple" ? (
                  <ActivityIndicator color={p.accentText} />
                ) : (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={resolvedMode === "dark" ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                    cornerRadius={26}
                    style={{ height: 52, width: "100%" }}
                    onPress={apple}
                  />
                )
              ) : (
                <Body soft style={{ fontSize: 13 }}>Sign in with Apple isn't available on this device.</Body>
              )}
            </>
          )}
        </Card>
      ) : null}

      <SectionTitle>Subscription</SectionTitle>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <Text style={{ color: p.text, fontWeight: "800", fontSize: 16 }}>StrictMommy Premium</Text>
          <Text style={{ color: sub.isPremium ? p.good : p.textSoft, fontWeight: "800" }}>{sub.isPremium ? (sub.periodType === "TRIAL" ? "Free trial" : "Active") : "Inactive"}</Text>
        </Row>
        {sub.expiresAt ? (
          <Body soft style={{ fontSize: 13.5, marginTop: 4 }}>
            {sub.willRenew ? "Renews" : "Ends"} {new Date(sub.expiresAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
          </Body>
        ) : null}
        <Row style={{ marginTop: 12, gap: 8 }}>
          <Button label="Manage" variant="secondary" icon="settings-outline" onPress={() => Linking.openURL(sub.managementURL ?? LEGAL_URLS.manageSubscriptions).catch(() => undefined)} style={{ flex: 1 }} />
          <Button
            label="Restore"
            variant="secondary"
            icon="refresh"
            onPress={async () => {
              const r = await sub.restore();
              notify(r.ok && r.found ? "Restored" : "Restore purchases", r.ok ? (r.found ? "Your subscription is active." : "We didn't find an active subscription for this Apple ID.") : r.error ?? "Please try again.");
            }}
            style={{ flex: 1 }}
          />
        </Row>
      </Card>

      <SectionTitle>AI features</SectionTitle>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.text, fontWeight: "800", fontSize: 16 }}>Ask and Scan</Text>
            <Body soft style={{ fontSize: 13.5, marginTop: 2 }}>
              {data.consent.aiAt ? "On. Questions and photos go to Anthropic (Claude) to be answered, never with your name." : "Off. Nothing is sent to our AI provider."}
            </Body>
          </View>
          <Switch
            accessibilityLabel="Ask and Scan"
            value={!!data.consent.aiAt}
            onValueChange={(on) => setAiConsent(on)}
            trackColor={{ true: p.accentDim, false: p.surfaceMuted }}
            thumbColor={Platform.OS === "android" ? p.surface : undefined}
          />
        </Row>
      </Card>

      <SectionTitle>Delete</SectionTitle>
      <Card>
        <Label style={{ marginBottom: 6 }}>Delete account</Label>
        <Body soft style={{ fontSize: 13.5, marginBottom: 12 }}>
          Removes your account and backup from our servers, disconnects Sign in with Apple, and clears this phone. Cancel your subscription separately in Settings.
        </Body>
        {busy === "delete" ? <ActivityIndicator color={p.danger} /> : <Button label="Delete account" variant="danger" icon="trash-outline" onPress={deleteAccount} />}
      </Card>
    </ScreenShell>
  );
}
