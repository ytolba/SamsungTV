import React, { useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { Body, Button } from "../ui";
import { usePalette } from "../../contexts/AppearanceContext";
import { useAccount } from "../../contexts/AccountContext";
import { reportAi, type ReportReason } from "../../lib/ai";
import { radius, type } from "../../theme/theme";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "wrong", label: "It's wrong or out of date" },
  { value: "unsafe", label: "It could be unsafe" },
  { value: "unhelpful", label: "It didn't answer my question" },
  { value: "offensive", label: "It's offensive or inappropriate" },
  { value: "other", label: "Something else" },
];

/** "Report this answer": lets her flag AI output for review (App Store 1.1 / 1.2 for generated content). */
export function ReportSheet({ visible, onClose, feature, excerpt }: { visible: boolean; onClose: () => void; feature: "ask" | "scan"; excerpt: string }) {
  const p = usePalette();
  const account = useAccount();
  const [state, setState] = useState<"choose" | "sending" | "sent" | "error">("choose");

  const send = async (reason: ReportReason) => {
    setState("sending");
    try {
      const token = await account.getToken();
      if (!token) throw new Error("offline");
      await reportAi(token, feature, reason, excerpt);
      setState("sent");
    } catch {
      setState("error");
    }
  };
  const close = () => {
    onClose();
    setTimeout(() => setState("choose"), 300);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close} transparent={Platform.OS === "web"}>
      <SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
        <View style={{ padding: 22, maxWidth: 560, width: "100%", alignSelf: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ flex: 1, fontFamily: type.display, fontSize: 24, color: p.text }} accessibilityRole="header">Report this answer</Text>
            <Pressable accessibilityLabel="Close" onPress={close} hitSlop={10}>
              <Ionicons name="close" size={24} color={p.text} />
            </Pressable>
          </View>
          {state === "sent" ? (
            <>
              <Body>Thank you. We review every report and use them to make answers safer.</Body>
              <Button label="Done" onPress={close} style={{ marginTop: 16 }} />
            </>
          ) : (
            <>
              <Body soft style={{ marginBottom: 14 }}>What's the problem? We'll send this answer's text with your report, nothing else.</Body>
              {REASONS.map((r) => (
                <Pressable
                  key={r.value}
                  accessibilityRole="button"
                  disabled={state === "sending"}
                  onPress={() => send(r.value)}
                  style={({ pressed }) => ({ padding: 16, borderRadius: radius.large, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface, marginBottom: 8, opacity: pressed || state === "sending" ? 0.6 : 1 })}
                >
                  <Text style={{ color: p.text, fontWeight: "600", fontSize: 15 }}>{r.label}</Text>
                </Pressable>
              ))}
              {state === "error" ? <Body style={{ color: p.danger, marginTop: 6 }}>We couldn't send that. Check your connection and try again.</Body> : null}
            </>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
