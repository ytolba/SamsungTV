import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../components/Text";
import { Body, Button } from "../components/ui";
import { BeatingHeart } from "../onboarding/Illustrations";
import { openLink } from "../components/Sources";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { canPreviewUnlock, useSubscription, type PlanInfo } from "../contexts/SubscriptionContext";
import { FALLBACK_TRIAL_DAYS, LEGAL_URLS } from "../config/monetization";
import { WARNING_SIGNS } from "../data/timeline";
import { scheduleTrialReminder } from "../lib/notifications";
import { radius, type } from "../theme/theme";

/**
 * The hard paywall, written against App Store guideline 3.1.2 and Apple's
 * subscription-disclosure expectations:
 *  - the billed price is the largest pricing text; "free" is never bigger;
 *  - trial length and the price after it are stated next to the button;
 *  - auto-renewal and how to cancel are stated before purchase;
 *  - Restore Purchases, Terms of Use and Privacy Policy are on this screen;
 *  - the trial is only offered when StoreKit says she's eligible;
 *  - urgent warning signs and crisis numbers are always available here.
 */
export default function PaywallScreen() {
  const p = usePalette();
  const { profile } = usePregnancy();
  const sub = useSubscription();
  const [selected, setSelected] = useState<PlanInfo["plan"]>("yearly");
  const [busy, setBusy] = useState<"buy" | "restore" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remind, setRemind] = useState(true);
  const [signsOpen, setSignsOpen] = useState(false);

  useEffect(() => {
    if (sub.plans.length && !sub.plans.some((x) => x.plan === selected)) setSelected(sub.plans[0].plan);
  }, [selected, sub.plans]);

  const plan = sub.plans.find((x) => x.plan === selected) ?? null;
  const baby = profile?.babyName || "your baby";
  const period = (x: PlanInfo) => (x.plan === "yearly" ? "year" : "month");

  const buy = async () => {
    if (!plan) return;
    setError(null);
    setBusy("buy");
    const res = await sub.purchase(plan);
    setBusy(null);
    if (res.ok && plan.trial && remind) scheduleTrialReminder(plan.trial.days).catch(() => undefined);
    if (!res.ok && !res.cancelled && res.error) setError(res.error);
  };

  const restore = async () => {
    setError(null);
    setBusy("restore");
    const res = await sub.restore();
    setBusy(null);
    if (!res.ok && res.error) {
      if (Platform.OS === "web") setError(res.error);
      else Alert.alert("Restore Purchases", res.error);
    }
  };

  const ctaLabel = plan ? (plan.trial ? `Start my ${plan.trial.days}-day free trial` : `Subscribe for ${plan.price}/${period(plan)}`) : "Continue";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: "center" }}>
          <BeatingHeart size={130} />
          <Text style={[styles.title, { color: p.text }]} accessibilityRole="header">
            Give {baby}{"\n"}
            <Text style={{ fontFamily: type.displayItalic, color: p.accentText }}>the best start.</Text>
          </Text>
        </View>

        <View style={{ gap: 10, marginTop: 18, marginBottom: 18 }}>
          <Benefit icon="nutrition-outline" text="A personal nutrient plan that changes every week" />
          <Benefit icon="shield-checkmark-outline" text="Instant “Can I?” answers on 115+ foods, medicines and more" />
          <Benefit icon="pulse-outline" text="Healthy gain range, BP, sugar, kick counter and checkups" />
          <Benefit icon="sparkles-outline" text="Ask anything, and scan meals and labels with AI" />
          <Benefit icon="document-text-outline" text="Every answer backed by ACOG, CDC, FDA and NIH sources" />
        </View>

        {sub.status === "loading" ? (
          <ActivityIndicator color={p.accentText} style={{ marginVertical: 30 }} />
        ) : sub.plans.length === 0 ? (
          <View style={[styles.notice, { backgroundColor: p.surfaceMuted }]}>
            <Body soft style={{ textAlign: "center" }}>
              {sub.status === "unavailable"
                ? "Subscriptions aren't available in this preview. Install StrictMommy from the App Store to start your trial."
                : "We couldn't load subscription options. Check your connection and try again."}
            </Body>
            {sub.status === "ready" ? <Button label="Try again" variant="secondary" icon="refresh" onPress={sub.refresh} style={{ marginTop: 10 }} /> : null}
          </View>
        ) : (
          <View style={{ gap: 10 }} accessibilityRole="radiogroup">
            {sub.plans.map((x) => (
              <PlanCard key={x.plan} info={x} selected={selected === x.plan} onPress={() => setSelected(x.plan)} />
            ))}
          </View>
        )}

        {plan?.trial ? (
          <>
            <TrialTimeline days={plan.trial.days} price={`${plan.price}/${period(plan)}`} />
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: remind }} onPress={() => setRemind(!remind)} style={styles.remindRow}>
              <Ionicons name={remind ? "notifications" : "notifications-off-outline"} size={18} color={remind ? p.accentText : p.textSoft} />
              <Text style={{ flex: 1, color: p.text, fontSize: 14 }}>Remind me 2 days before my trial ends</Text>
              <Ionicons name={remind ? "toggle" : "toggle-outline"} size={30} color={remind ? p.accentText : p.muted} />
            </Pressable>
          </>
        ) : null}

        {error ? (
          <View style={[styles.notice, { backgroundColor: p.dangerSurface }]} accessibilityLiveRegion="polite">
            <Text style={{ color: p.danger, textAlign: "center" }}>{error}</Text>
          </View>
        ) : null}

        <Button
          label={busy === "buy" ? "Opening the App Store…" : ctaLabel}
          icon={plan?.trial ? "gift-outline" : "heart"}
          onPress={buy}
          disabled={!plan || busy !== null}
          style={{ marginTop: 14 }}
        />

        {plan ? (
          <Text style={[styles.fine, { color: p.textSoft }]}>
            {plan.trial
              ? `Free for ${plan.trial.days} days, then ${plan.price} per ${period(plan)}. `
              : `${plan.price} per ${period(plan)}. `}
            Your subscription renews automatically unless you cancel at least 24 hours before the end of the {plan.trial ? "trial or current period" : "current period"}. Your {Platform.OS === "android" ? "Google Play" : "Apple ID"} account is charged within 24 hours before renewal. Cancel any time in Settings → {Platform.OS === "android" ? "Google Play → Subscriptions" : "Apple ID → Subscriptions"}.
          </Text>
        ) : (
          <Text style={[styles.fine, { color: p.textSoft }]}>
            New subscribers may get a {FALLBACK_TRIAL_DAYS}-day free trial. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the period.
          </Text>
        )}

        <View style={styles.links}>
          <LinkText label={busy === "restore" ? "Restoring…" : "Restore Purchases"} onPress={restore} />
          <Dot />
          <LinkText label="Terms of Use" onPress={() => openLink(LEGAL_URLS.terms)} />
          <Dot />
          <LinkText label="Privacy Policy" onPress={() => openLink(LEGAL_URLS.privacy)} />
        </View>

        <Pressable accessibilityRole="button" onPress={() => setSignsOpen(true)} style={[styles.urgent, { borderColor: p.border }]}>
          <Ionicons name="alert-circle-outline" size={18} color={p.danger} />
          <Text style={{ color: p.text, fontWeight: "700", flex: 1 }}>Worried about a symptom right now?</Text>
          <Ionicons name="chevron-forward" size={16} color={p.muted} />
        </Pressable>

        {canPreviewUnlock() ? (
          <Pressable accessibilityRole="button" onPress={sub.unlockPreview} style={{ alignSelf: "center", marginTop: 16 }}>
            <Text style={{ color: p.muted, fontSize: 12 }}>Continue in preview mode (development only)</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <WarningSignsSheet visible={signsOpen} onClose={() => setSignsOpen(false)} />
    </SafeAreaView>
  );
}

function Benefit({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={[styles.benefitIcon, { backgroundColor: p.sageSurface }]}>
        <Ionicons name={icon} size={17} color={p.good} />
      </View>
      <Text style={{ flex: 1, color: p.text, fontSize: 15, lineHeight: 21 }}>{text}</Text>
    </View>
  );
}

function PlanCard({ info, selected, onPress }: { info: PlanInfo; selected: boolean; onPress: () => void }) {
  const p = usePalette();
  const yearly = info.plan === "yearly";
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${yearly ? "Yearly" : "Monthly"}, ${info.price} per ${yearly ? "year" : "month"}${info.trial ? `, ${info.trial.days}-day free trial` : ""}`}
      onPress={onPress}
      style={[styles.plan, { borderColor: selected ? p.accentText : p.border, backgroundColor: p.surface, borderWidth: selected ? 2 : 1 }]}
    >
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? p.accentText : p.muted} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontWeight: "800", fontSize: 16 }}>{yearly ? "Yearly" : "Monthly"}</Text>
        {/* The billed amount is the most prominent price text. */}
        <Text style={{ color: p.text, fontSize: 20, fontFamily: type.display, marginTop: 2 }}>
          {info.price}
          <Text style={{ fontSize: 14, fontFamily: type.regular, color: p.textSoft }}> / {yearly ? "year" : "month"}</Text>
        </Text>
        <Text style={{ color: p.textSoft, fontSize: 13 }}>
          {[yearly && info.perMonth ? `${info.perMonth}/month, billed yearly` : null, info.trial ? `${info.trial.days}-day free trial` : null].filter(Boolean).join(" · ")}
        </Text>
      </View>
      {yearly && info.savePercent ? (
        <View style={[styles.badge, { backgroundColor: p.accent }]}>
          <Text style={{ color: p.onAccent, fontWeight: "800", fontSize: 12 }}>Save {info.savePercent}%</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function TrialTimeline({ days, price }: { days: number; price: string }) {
  const p = usePalette();
  const rows = [
    { icon: "lock-open-outline" as const, title: "Today", text: "Full access. You won't be charged during the trial." },
    { icon: "notifications-outline" as const, title: `Day ${Math.max(1, days - 2)}`, text: "We'll remind you that your trial is ending." },
    { icon: "card-outline" as const, title: `Day ${days}`, text: `Your subscription starts at ${price}, unless you cancel before.` },
  ];
  return (
    <View style={[styles.timeline, { backgroundColor: p.surface, borderColor: p.border }]}>
      {rows.map((r, i) => (
        <View key={r.title} style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ alignItems: "center" }}>
            <View style={[styles.tlDot, { backgroundColor: i === 0 ? p.accent : p.surfaceMuted }]}>
              <Ionicons name={r.icon} size={15} color={i === 0 ? p.onAccent : p.textSoft} />
            </View>
            {i < rows.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: p.border, minHeight: 14 }} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: i < rows.length - 1 ? 12 : 0 }}>
            <Text style={{ color: p.text, fontWeight: "800" }}>{r.title}</Text>
            <Text style={{ color: p.textSoft, fontSize: 13.5 }}>{r.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}>
      <Text style={{ color: p.textSoft, fontWeight: "700", fontSize: 13, textDecorationLine: "underline" }}>{label}</Text>
    </Pressable>
  );
}

function Dot() {
  const p = usePalette();
  return <Text style={{ color: p.muted }}>·</Text>;
}

/** Safety information is never behind the paywall. */
export function WarningSignsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const p = usePalette();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} transparent={Platform.OS === "web"}>
      <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
        <ScrollView contentContainerStyle={{ padding: 22, maxWidth: 560, width: "100%", alignSelf: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
            <Text style={{ flex: 1, fontFamily: type.display, fontSize: 26, color: p.text }} accessibilityRole="header">
              Call now if you have
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={26} color={p.text} />
            </Pressable>
          </View>
          <Body soft style={{ marginBottom: 12 }}>
            Any of these means call your provider right away, or 911 (or your local emergency number) in an emergency. Don't wait.
          </Body>
          {WARNING_SIGNS.map((w) => (
            <View key={w} style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
              <Ionicons name="alert-circle" size={18} color={p.danger} style={{ marginTop: 2 }} />
              <Text style={{ flex: 1, color: p.text, fontSize: 15, lineHeight: 21 }}>{w}</Text>
            </View>
          ))}
          <View style={{ gap: 10, marginTop: 10 }}>
            <Button label="Call 911" variant="danger" icon="call" onPress={() => openTel("911")} />
            <Button label="988 Suicide & Crisis Lifeline" variant="secondary" icon="heart-outline" onPress={() => openTel("988")} />
          </View>
          <Body soft style={{ fontSize: 12.5, marginTop: 12 }}>Source: CDC Hear Her urgent maternal warning signs.</Body>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function openTel(n: string) {
  Linking.openURL(`tel:${n}`).catch(() => undefined);
}

const styles = StyleSheet.create({
  scroll: { padding: 22, paddingTop: 12, maxWidth: 560, width: "100%", alignSelf: "center" },
  title: { fontFamily: type.display, fontSize: 30, lineHeight: 37, letterSpacing: -0.4, textAlign: "center", marginTop: 10 },
  benefitIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.large, padding: 16 },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  notice: { borderRadius: radius.medium, padding: 14, marginTop: 10 },
  timeline: { borderRadius: radius.large, borderWidth: 1, padding: 16, marginTop: 14 },
  tlDot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  remindRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 4 },
  fine: { fontSize: 12, lineHeight: 17, textAlign: "center", marginTop: 12 },
  links: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, marginTop: 14, flexWrap: "wrap" },
  urgent: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.medium, padding: 14, marginTop: 18 },
});
