import React, { useEffect, useRef } from "react";
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { Text, TextInput } from "./Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useThemedStyles, usePalette } from "../contexts/AppearanceContext";
import { radius, softShadow, type, type Palette } from "../theme/theme";
import { VERDICT_META, type Verdict } from "../data/safety";

export function ScreenShell({ children, title, eyebrow, onBack, action, scroll = true }: {
  children: React.ReactNode; title?: string; eyebrow?: string; onBack?: () => void; action?: React.ReactNode; scroll?: boolean;
}) {
  const s = useThemedStyles(shellStyles);
  const palette = usePalette();
  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entrance, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== "web" }).start();
  }, [entrance]);
  const header = title || onBack || action ? (
    <View style={s.header}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} onPress={onBack} style={s.back}>
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
        {title ? <Text style={s.title} accessibilityRole="header">{title}</Text> : null}
      </View>
      {action ?? null}
    </View>
  ) : null;
  const content = (
    <Animated.View style={{ opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [7, 0] }) }] }}>
      {header}
      {children}
    </Animated.View>
  );
  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <KeyboardAvoidingView style={s.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {scroll ? (
          <ScrollView style={s.safe} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {content}
          </ScrollView>
        ) : (
          <View style={[s.safe, s.content]}>{content}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const shellStyles = (p: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: p.background },
  content: { paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center" },
  header: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" },
  eyebrow: { fontFamily: type.bold, fontSize: 12, letterSpacing: 1.2, color: p.accentText, textTransform: "uppercase", marginBottom: 2 },
  title: { fontFamily: type.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.4, color: p.text },
});

export function Card({ children, style, tone = "surface", onPress }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; tone?: "surface" | "accent" | "muted" | "danger"; onPress?: () => void;
}) {
  const s = useThemedStyles(cardStyles);
  const toneStyle = tone === "accent" ? s.accent : tone === "muted" ? s.muted : tone === "danger" ? s.danger : null;
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, toneStyle, pressed && { opacity: 0.8 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, toneStyle, style]}>{children}</View>;
}

const cardStyles = (p: Palette) => StyleSheet.create({
  card: { backgroundColor: p.surface, borderRadius: radius.large, borderWidth: 1, borderColor: p.border, padding: 18, marginBottom: 12, ...softShadow },
  accent: { backgroundColor: p.accent, borderColor: p.accent },
  muted: { backgroundColor: p.sageSurface, borderColor: p.sageSurface, shadowOpacity: 0, elevation: 0 },
  danger: { backgroundColor: p.dangerSurface, borderColor: p.danger },
});

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  const s = useThemedStyles(textStyles);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, marginBottom: 10 }}>
      <Text style={s.section} accessibilityRole="header">{children}</Text>
      {action}
    </View>
  );
}

export function Body({ children, soft, style, onAccent }: { children: React.ReactNode; soft?: boolean; style?: StyleProp<any>; onAccent?: boolean }) {
  const s = useThemedStyles(textStyles);
  return <Text style={[s.body, soft && s.soft, onAccent && s.onAccent, style]}>{children}</Text>;
}

export function Label({ children, onAccent, style }: { children: React.ReactNode; onAccent?: boolean; style?: StyleProp<any> }) {
  const s = useThemedStyles(textStyles);
  return <Text style={[s.label, onAccent && s.onAccent, style]}>{children}</Text>;
}

const textStyles = (p: Palette) => StyleSheet.create({
  section: { fontFamily: type.display, fontSize: 20, letterSpacing: -0.2, color: p.text },
  body: { fontSize: 15, lineHeight: 22, color: p.text },
  soft: { color: p.textSoft },
  label: { fontFamily: type.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: p.textSoft },
  onAccent: { color: p.onAccent },
});

export function verdictColors(p: Palette, v: Verdict) {
  switch (v) {
    case "safe": return { fg: p.good, bg: p.goodSurface, icon: "checkmark-circle" as const };
    case "limit": return { fg: p.caution, bg: p.cautionSurface, icon: "alert-circle" as const };
    case "avoid": return { fg: p.danger, bg: p.dangerSurface, icon: "close-circle" as const };
    case "ask": return { fg: p.info, bg: p.infoSurface, icon: "help-circle" as const };
  }
}

export function VerdictBadge({ verdict, large }: { verdict: Verdict; large?: boolean }) {
  const p = usePalette();
  const c = verdictColors(p, verdict);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: c.bg, borderRadius: radius.pill, paddingHorizontal: large ? 12 : 9, paddingVertical: large ? 7 : 4, alignSelf: "flex-start" }}>
      <Ionicons name={c.icon} size={large ? 18 : 13} color={c.fg} />
      <Text style={{ color: c.fg, fontWeight: "700", fontSize: large ? 15 : 12 }}>{large ? VERDICT_META[verdict].label : VERDICT_META[verdict].short}</Text>
    </View>
  );
}

export function ProgressBar({ value, color, track, height = 8 }: { value: number; color?: string; track?: string; height?: number }) {
  const p = usePalette();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? p.surfaceMuted, overflow: "hidden" }}>
      <View style={{ width: `${pct * 100}%`, height: "100%", borderRadius: height, backgroundColor: color ?? p.accent }} />
    </View>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: selected ? p.accent : p.surface, borderWidth: 1, borderColor: selected ? p.accent : p.border }}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? p.onAccent : p.textSoft} /> : null}
      <Text style={{ color: selected ? p.onAccent : p.text, fontWeight: selected ? "700" : "500", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, variant = "primary", icon, disabled, style }: {
  label: string; onPress: () => void; variant?: "primary" | "secondary" | "ghost" | "danger"; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const bg = variant === "primary" ? p.accent : variant === "secondary" ? p.surface : variant === "danger" ? p.dangerSurface : "transparent";
  const fg = variant === "primary" ? p.onAccent : variant === "danger" ? p.danger : p.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 52, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: bg, borderWidth: variant === "secondary" ? 1 : 0, borderColor: p.border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: "800", fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, error, ...props }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const p = usePalette();
  return (
    <View style={{ marginBottom: 14, flex: (props.style as any)?.flex }}>
      <Text style={{ color: p.textSoft, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <TextInput
        placeholderTextColor={p.muted}
        accessibilityLabel={label}
        {...props}
        style={[{ minHeight: 48, borderRadius: radius.medium, borderWidth: 1, borderColor: error ? p.danger : p.border, backgroundColor: p.surface, color: p.text, paddingHorizontal: 14, fontSize: 16 }, props.style]}
      />
      {error ? <Text style={{ color: p.danger, fontSize: 12, marginTop: 5 }}>{error}</Text> : hint ? <Text style={{ color: p.muted, fontSize: 12, marginTop: 5 }}>{hint}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: "row", backgroundColor: p.surfaceMuted, borderRadius: radius.pill, padding: 3, marginBottom: 14 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={{ flex: 1, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: on ? p.surface : "transparent", alignItems: "center" }}>
            <Text style={{ color: on ? p.text : p.textSoft, fontWeight: on ? "700" : "500", fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap: 10 }, style]}>{children}</View>;
}

export function Divider() {
  const p = usePalette();
  return <View style={{ height: 1, backgroundColor: p.border, marginVertical: 10 }} />;
}

export function Disclaimer() {
  const p = usePalette();
  return (
    <Text style={{ color: p.muted, fontSize: 12, lineHeight: 17, marginTop: 18, textAlign: "center" }}>
      StrictMommy is general education based on ACOG, CDC, FDA and NIH guidance. It isn't medical advice and doesn't replace your OB, midwife or pharmacist.
    </Text>
  );
}
