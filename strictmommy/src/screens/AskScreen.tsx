import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Text, TextInput } from "../components/Text";
import { Body, Card, Chip, Label, Row, VerdictBadge } from "../components/ui";
import { MommyMark } from "../components/Brand";
import { AiConsent } from "../components/ai/AiConsent";
import { RedFlagCard } from "../components/ai/RedFlagCard";
import { ReportSheet } from "../components/ai/ReportSheet";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { useAccount } from "../contexts/AccountContext";
import { SAFETY_BY_ID, type SafetyItem } from "../data/safety";
import { NUTRIENT_BY_ID, type NutrientId } from "../data/nutrients";
import { detectRedFlags, SELF_HARM_MESSAGE, type RedFlag } from "../logic/redflags";
import { matchCatalog } from "../logic/search";
import { dailyStatus } from "../logic/nutrition";
import { aiContext, askAi, type AskResult } from "../lib/ai";
import { ApiError, apiConfigured } from "../lib/api";
import { useReducedMotion } from "../onboarding/Illustrations";
import { radius, type } from "../theme/theme";

type Turn =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; question: string; local: SafetyItem[]; redFlags: RedFlag[]; pending: boolean; result?: AskResult; error?: { code: string; message: string } };

const STARTERS: Record<1 | 2 | 3, string[]> = {
  1: ["Is it safe to eat sushi?", "What helps with morning sickness?", "Can I take Tylenol for a headache?", "How much coffee can I have?"],
  2: ["How much fish can I eat a week?", "Is it OK to dye my hair?", "Which foods have the most iron?", "Can I use a hot tub?"],
  3: ["What should I eat for more energy?", "Is it safe to fly now?", "What helps with heartburn?", "How do I count kicks?"],
};

const newId = () => Math.random().toString(36).slice(2, 10);

export default function AskScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { profile, ga, data, today, targetProfile, setAiConsent } = usePregnancy();
  const account = useAccount();
  const [input, setInput] = useState<string>(route.params?.q ?? "");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const consented = !!data.consent.aiAt;
  const busy = turns.some((t) => t.role === "assistant" && t.pending);
  const trimester = (ga?.trimester ?? 1) as 1 | 2 | 3;

  const history = useMemo(() => {
    const out: { role: "user" | "assistant"; text: string }[] = [];
    for (const t of turns) {
      if (t.role === "user") out.push({ role: "user", text: t.text });
      else if (t.result?.answer) out.push({ role: "assistant", text: t.result.answer });
    }
    return out;
  }, [turns]);

  const patch = (id: string, next: Partial<Extract<Turn, { role: "assistant" }>>) =>
    setTurns((ts) => ts.map((t) => (t.id === id && t.role === "assistant" ? { ...t, ...next } : t)));

  const run = async (id: string, question: string, prior: typeof history) => {
    patch(id, { pending: true, error: undefined });
    if (!apiConfigured()) {
      patch(id, { pending: false, error: { code: "ai_not_configured", message: "Ask isn't switched on in this version yet. Here's what our guide says:" } });
      return;
    }
    const token = await account.getToken();
    if (!token) {
      patch(id, { pending: false, error: { code: "network", message: "You appear to be offline. Here's what our guide says:" } });
      return;
    }
    try {
      const statuses = dailyStatus(data.food[today] ?? [], targetProfile);
      const result = await askAi(token, question, prior, aiContext(profile, ga, statuses));
      if (result.remaining != null) setRemaining(result.remaining);
      patch(id, { pending: false, result });
    } catch (e) {
      const err = e instanceof ApiError ? { code: e.code, message: e.message } : { code: "unknown", message: "Something went wrong. Please try again." };
      patch(id, { pending: false, error: err });
    }
  };

  const send = (text?: string) => {
    const q = (text ?? input).trim().slice(0, 600);
    if (!q || busy) return;
    setInput("");
    const redFlags = detectRedFlags(q);
    const local = matchCatalog(q, 3);
    const id = newId();
    const prior = history;
    setTurns((ts) => [...ts, { id: newId(), role: "user", text: q }, { id, role: "assistant", question: q, local, redFlags, pending: true }]);
    if (redFlags.some((f) => f.category === "self_harm")) {
      // People, not AI, for this. Shown instantly, online or not.
      const result: AskResult = { answer: SELF_HARM_MESSAGE, verdict: "none", safetyIds: [], nutrientIds: [], seeProvider: true, followups: [], redFlags, remaining: null, status: "red_flag_only" };
      setTimeout(() => patch(id, { pending: false, result }), 0);
      return;
    }
    run(id, q, prior);
  };

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [turns]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 12, width: "100%", maxWidth: 640, alignSelf: "center" }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} onPress={() => nav.goBack()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="arrow-back" size={20} color={p.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: type.display, fontSize: 24, color: p.text }} accessibilityRole="header">Ask StrictMommy</Text>
            <Text style={{ color: p.textSoft, fontSize: 12.5 }}>
              AI answers grounded in our cited guide{remaining != null ? ` · ${remaining} left today` : ""}
            </Text>
          </View>
        </View>

        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, width: "100%", maxWidth: 640, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
          {!consented ? (
            <AiConsent feature="ask" onAgree={() => setAiConsent(true)} onDecline={() => nav.goBack()} />
          ) : turns.length === 0 ? (
            <View style={{ alignItems: "center", paddingTop: 24 }}>
              <MommyMark size={56} />
              <Text style={{ fontFamily: type.display, fontSize: 22, color: p.text, textAlign: "center", marginTop: 14 }}>What's on your mind?</Text>
              <Body soft style={{ textAlign: "center", marginTop: 6, marginBottom: 18, maxWidth: 420 }}>
                Food, medicine, products, symptoms or what to eat today. Answers come from our cited guide, with sources you can check.
              </Body>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {STARTERS[trimester].map((s) => <Chip key={s} label={s} onPress={() => send(s)} />)}
              </View>
            </View>
          ) : (
            turns.map((t) =>
              t.role === "user" ? (
                <View key={t.id} style={{ alignSelf: "flex-end", maxWidth: "85%", backgroundColor: p.accent, borderRadius: radius.large, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 10, marginVertical: 8 }}>
                  <Text style={{ color: p.onAccent, fontSize: 15.5, lineHeight: 21 }}>{t.text}</Text>
                </View>
              ) : (
                <AnswerBlock key={t.id} turn={t} onFollowup={send} onRetry={() => run(t.id, t.question, history.slice(0, -1))} onReport={(text) => setReport(text)} />
              )
            )
          )}
        </ScrollView>

        {consented ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderTopColor: p.border, backgroundColor: p.background }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, width: "100%", maxWidth: 640, alignSelf: "center" }}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask anything about pregnancy…"
                placeholderTextColor={p.muted}
                accessibilityLabel="Your question"
                multiline
                maxLength={600}
                onSubmitEditing={() => send()}
                blurOnSubmit
                returnKeyType="send"
                style={{ flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, color: p.text, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 16 }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send"
                disabled={!input.trim() || busy}
                onPress={() => send()}
                style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: p.accent, alignItems: "center", justifyContent: "center", opacity: !input.trim() || busy ? 0.45 : 1 }}
              >
                <Ionicons name="arrow-up" size={22} color={p.onAccent} />
              </Pressable>
            </View>
            <Text style={{ color: p.muted, fontSize: 11, textAlign: "center", marginTop: 6 }}>AI can make mistakes. Not medical advice. In an emergency, call 911.</Text>
          </View>
        ) : null}
      </KeyboardAvoidingView>
      <ReportSheet visible={!!report} onClose={() => setReport(null)} feature="ask" excerpt={report ?? ""} />
    </SafeAreaView>
  );
}

function AnswerBlock({ turn, onFollowup, onRetry, onReport }: {
  turn: Extract<Turn, { role: "assistant" }>;
  onFollowup: (q: string) => void;
  onRetry: () => void;
  onReport: (text: string) => void;
}) {
  const p = usePalette();
  const nav = useNavigation<any>();
  const r = turn.result;
  const flags = r?.redFlags?.length ? r.redFlags : turn.redFlags;
  const related = useMemo(() => {
    const ids = [...(r?.safetyIds ?? []), ...turn.local.map((s) => s.id)];
    return [...new Set(ids)].map((id) => SAFETY_BY_ID[id]).filter(Boolean).slice(0, 4);
  }, [r, turn.local]);

  return (
    <View style={{ marginVertical: 8 }}>
      {flags.map((f) => <RedFlagCard key={f.category} flag={f} />)}

      {turn.pending ? <Thinking /> : null}

      {r ? (
        <Card style={{ borderTopLeftRadius: 6 }}>
          {r.verdict !== "none" ? <View style={{ marginBottom: 10 }}><VerdictBadge verdict={r.verdict} large /></View> : null}
          <Body style={{ fontSize: 15.5, lineHeight: 23 }}>{r.answer}</Body>
          {r.seeProvider && r.status === "ok" ? (
            <Row style={{ marginTop: 10, alignItems: "flex-start" }}>
              <Ionicons name="medkit-outline" size={16} color={p.info} style={{ marginTop: 2 }} />
              <Body style={{ flex: 1, fontSize: 13.5, color: p.info }}>Worth checking with your provider.</Body>
            </Row>
          ) : null}
          {r.nutrientIds.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {r.nutrientIds.filter((id) => NUTRIENT_BY_ID[id as NutrientId]).map((id) => (
                <Chip key={id} label={NUTRIENT_BY_ID[id as NutrientId].name} icon="nutrition-outline" onPress={() => nav.navigate("NutrientDetail", { id })} />
              ))}
            </View>
          ) : null}
          {r.status !== "red_flag_only" ? (
            <Row style={{ justifyContent: "space-between", marginTop: 12 }}>
              <Text style={{ color: p.muted, fontSize: 11.5 }}>AI answer · check sources below</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Report this answer" onPress={() => onReport(r.answer)} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Ionicons name="flag-outline" size={14} color={p.textSoft} />
                <Text style={{ color: p.textSoft, fontSize: 12, fontWeight: "700" }}>Report</Text>
              </Pressable>
            </Row>
          ) : null}
        </Card>
      ) : null}

      {turn.error ? (
        <Card tone="muted">
          <Body>{turn.error.message}</Body>
          {turn.error.code !== "ai_not_configured" && turn.error.code !== "daily_limit" && turn.error.code !== "premium_required" ? (
            <Pressable accessibilityRole="button" onPress={onRetry} style={{ marginTop: 10, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Ionicons name="refresh" size={16} color={p.accentText} />
              <Text style={{ color: p.accentText, fontWeight: "800" }}>Try again</Text>
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      {related.length && (r || turn.error || turn.pending) ? (
        <View style={{ marginTop: 4 }}>
          <Label style={{ marginBottom: 8 }}>From the StrictMommy guide</Label>
          {related.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              onPress={() => nav.navigate("SafetyDetail", { id: s.id })}
              style={({ pressed }) => ({ backgroundColor: p.surface, borderRadius: radius.large, borderWidth: 1, borderColor: p.border, padding: 12, marginBottom: 8, opacity: pressed ? 0.8 : 1 })}
            >
              <Row style={{ justifyContent: "space-between" }}>
                <Text style={{ color: p.text, fontWeight: "700", flex: 1 }}>{s.name}</Text>
                <VerdictBadge verdict={s.verdict} />
              </Row>
              <Text style={{ color: p.textSoft, fontSize: 13, marginTop: 4 }}>{s.summary} <Text style={{ color: p.accentText, fontWeight: "700" }}>Sources ›</Text></Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {r?.followups?.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
          {r.followups.map((f) => <Chip key={f} label={f} icon="chatbubble-outline" onPress={() => onFollowup(f)} />)}
        </View>
      ) : null}
    </View>
  );
}

function Thinking() {
  const p = usePalette();
  const reduced = useReducedMotion();
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;
  useEffect(() => {
    if (reduced) {
      dots.forEach((d) => d.setValue(0.8));
      return;
    }
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(d, { toValue: 1, duration: 380, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(d, { toValue: 0.3, duration: 380, useNativeDriver: Platform.OS !== "web" }),
          Animated.delay((2 - i) * 160),
        ])
      )
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [dots, reduced]);
  return (
    <View accessibilityLabel="Thinking" style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: p.surface, borderRadius: radius.large, borderTopLeftRadius: 6, borderWidth: 1, borderColor: p.border, paddingHorizontal: 16, paddingVertical: 14, alignSelf: "flex-start", marginBottom: 10 }}>
      {dots.map((d, i) => <Animated.View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.accentDim, opacity: d }} />)}
      <Text style={{ color: p.textSoft, fontSize: 13 }}>Checking our guide…</Text>
    </View>
  );
}
