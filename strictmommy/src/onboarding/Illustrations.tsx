import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from "react-native";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../components/Text";
import { MommyMark } from "../components/Brand";
import { VerdictBadge } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { SAFETY_BY_ID } from "../data/safety";
import { babySizeForWeek } from "../data/babySize";
import { radius, type } from "../theme/theme";

/**
 * Onboarding illustrations. All motion is built from core Animated + SVG so it
 * runs the same on iOS, Android and web, stays crisp at any size, follows
 * light and dark mode, and adds nothing to the download. Every animation is
 * decorative: the text next to it says the same thing for VoiceOver users, and
 * motion stops when Reduce Motion is on.
 */

const ND = Platform.OS !== "web";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v) => mounted && setReduced(!!v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (v: boolean) => setReduced(!!v));
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

/** A gentle double heartbeat, looping. */
function useHeartbeat(play: boolean) {
  const beat = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!play) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1.07, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(beat, { toValue: 1, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.timing(beat, { toValue: 1.04, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(beat, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [beat, play]);
  return beat;
}

/** Soft rings around the heart, like a womb or a ripple. */
function Rings({ size }: { size: number }) {
  const p = usePalette();
  const c = size / 2;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={c} cy={c} r={c - 1} fill={p.surfaceMuted} />
      <Circle cx={c} cy={c} r={c * 0.78} fill={p.background} opacity={0.55} />
      <Circle cx={c} cy={c} r={c * 0.56} fill={p.surfaceMuted} opacity={0.7} />
    </Svg>
  );
}

/** The welcome heart: beating softly inside its rings. */
export function BeatingHeart({ size = 220 }: { size?: number }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const beat = useHeartbeat(!reduced);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessible={false}>
      <Rings size={size} />
      <Animated.View style={{ transform: [{ scale: beat }] }}>
        <MommyMark size={size * 0.46} color={p.accentDim} />
      </Animated.View>
    </View>
  );
}

/**
 * Week 4 to week 40 in a few seconds: the heart grows from a poppy seed to a
 * small pumpkin while the week and size comparison count up.
 */
export function GrowingBaby({ play, size = 230 }: { play: boolean; size?: number }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [week, setWeek] = useState(4);
  const beat = useHeartbeat(play && !reduced);

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      setWeek(40);
      return;
    }
    if (!play) return;
    progress.setValue(0);
    setWeek(4);
    const id = progress.addListener(({ value }) => setWeek(Math.round(4 + value * 36)));
    const anim = Animated.timing(progress, { toValue: 1, duration: 4600, delay: 350, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => {
      anim.stop();
      progress.removeListener(id);
    };
  }, [play, progress, reduced]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.14, 1] });
  const s = babySizeForWeek(week);
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Rings size={size} />
        <Animated.View style={{ transform: [{ scale }] }}>
          <Animated.View style={{ transform: [{ scale: beat }] }}>
            <MommyMark size={size * 0.5} color={p.accentDim} />
          </Animated.View>
        </Animated.View>
      </View>
      <View style={[styles.pill, { backgroundColor: p.surface, borderColor: p.border, marginTop: 14 }]} accessibilityLiveRegion="none">
        <Text style={{ fontFamily: type.display, fontSize: 18, color: p.text }}>
          Week {week}
          <Text style={{ fontFamily: type.regular, fontSize: 15, color: p.textSoft }}>
            {"  "}
            {s.emoji} {s.thing}
          </Text>
        </Text>
      </View>
    </View>
  );
}

export const BUILDING_BLOCKS = [
  { id: "folate", name: "Folate", builds: "Brain & spine", icon: "git-network-outline" },
  { id: "dha", name: "DHA", builds: "Brain & eyes", icon: "eye-outline" },
  { id: "iron", name: "Iron", builds: "Blood & oxygen", icon: "water-outline" },
  { id: "calcium", name: "Calcium", builds: "Bones & teeth", icon: "body-outline" },
  { id: "choline", name: "Choline", builds: "Memory", icon: "bulb-outline" },
  { id: "iodine", name: "Iodine", builds: "Thyroid & IQ", icon: "flash-outline" },
] as const;

/** Nutrients land one by one as building blocks; the heart pulses as each arrives. */
export function NutrientBlocks({ play }: { play: boolean }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const items = useRef(BUILDING_BLOCKS.map(() => new Animated.Value(0))).current;
  const absorb = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return items.forEach((v) => v.setValue(1));
    if (!play) return;
    items.forEach((v) => v.setValue(0));
    const seq = Animated.stagger(
      330,
      items.map((v) =>
        Animated.parallel([
          Animated.spring(v, { toValue: 1, friction: 7, tension: 70, useNativeDriver: ND }),
          Animated.sequence([
            Animated.delay(160),
            Animated.timing(absorb, { toValue: 1.12, duration: 120, useNativeDriver: ND }),
            Animated.spring(absorb, { toValue: 1, friction: 4, useNativeDriver: ND }),
          ]),
        ])
      )
    );
    seq.start();
    return () => seq.stop();
  }, [absorb, items, play, reduced]);

  return (
    <View style={{ alignItems: "center", width: "100%" }}>
      <Animated.View style={{ transform: [{ scale: absorb }], marginBottom: 16 }}>
        <BeatingHeart size={120} />
      </Animated.View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center", width: "100%" }}>
        {BUILDING_BLOCKS.map((b, i) => {
          const v = items[i];
          const sage = i % 2 === 1;
          return (
            <Animated.View
              key={b.id}
              style={{
                width: "47%",
                opacity: v,
                transform: [
                  { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
                  { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                ],
              }}
            >
              <View style={[styles.block, { backgroundColor: sage ? p.sageSurface : p.surface, borderColor: sage ? p.sageSurface : p.border }]}>
                <View style={[styles.blockIcon, { backgroundColor: sage ? p.sage : p.accent }]}>
                  <Ionicons name={b.icon as any} size={16} color={p.onAccent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: p.text, fontSize: 15, fontWeight: "800" }}>{b.name}</Text>
                  <Text style={{ color: p.textSoft, fontSize: 12.5 }}>{b.builds}</Text>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

/** Real answers from the Can I? database slide in. */
export function VerdictCascade({ play }: { play: boolean }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const ids = ["cooked-sushi", "coffee", "deli-meat", "acetaminophen", "hot-tub"];
  const rows = ids.map((id) => SAFETY_BY_ID[id]).filter(Boolean);
  const vals = useRef(rows.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (reduced) return vals.forEach((v) => v.setValue(1));
    if (!play) return;
    vals.forEach((v) => v.setValue(0));
    const a = Animated.stagger(260, vals.map((v) => Animated.spring(v, { toValue: 1, friction: 8, tension: 60, useNativeDriver: ND })));
    a.start();
    return () => a.stop();
  }, [play, reduced, vals]);
  return (
    <View style={{ width: "100%", gap: 10 }}>
      {rows.map((r, i) => (
        <Animated.View
          key={r.id}
          style={{ opacity: vals[i], transform: [{ translateX: vals[i].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}
        >
          <View style={[styles.verdictRow, { backgroundColor: p.surface, borderColor: p.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>{r.name}</Text>
              <Text style={{ color: p.textSoft, fontSize: 12.5 }} numberOfLines={1}>
                {r.summary}
              </Text>
            </View>
            <VerdictBadge verdict={r.verdict} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

/** A gain chart that draws itself, with blood pressure and kick counts. */
export function MarkerPreview({ play }: { play: boolean }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const W = 300;
  const H = 130;
  const reveal = useRef(new Animated.Value(0)).current;
  const pills = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      reveal.setValue(1);
      pills.setValue(1);
      return;
    }
    if (!play) return;
    reveal.setValue(0);
    pills.setValue(0);
    const a = Animated.sequence([
      Animated.timing(reveal, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.spring(pills, { toValue: 1, friction: 7, useNativeDriver: ND }),
    ]);
    a.start();
    return () => a.stop();
  }, [pills, play, reduced, reveal]);

  const band = useMemo(() => {
    const top: string[] = [];
    const bottom: string[] = [];
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * W;
      const t = i / 10;
      top.push(`${x},${H - 10 - (t * t * 0.35 + t * 0.55) * (H - 30)}`);
      bottom.unshift(`${x},${H - 10 - (t * t * 0.25 + t * 0.4) * (H - 40)}`);
    }
    return [...top, ...bottom].join(" ");
  }, []);
  const line = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 10;
      pts.push(`${(i / 10) * W},${H - 10 - (t * t * 0.3 + t * 0.48) * (H - 34)}`);
    }
    return pts.join(" ");
  }, []);
  const last = line.split(" ").pop()!.split(",").map(Number);

  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <View style={[styles.chartCard, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={{ color: p.textSoft, fontSize: 12, fontWeight: "700", letterSpacing: 1, marginBottom: 8 }}>WEIGHT GAIN VS YOUR HEALTHY RANGE</Text>
        <View style={{ width: W, height: H, maxWidth: "100%" }}>
          <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            <Polygon points={band} fill={p.sageSurface} />
            <Polyline points={line} fill="none" stroke={p.accentText} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={last[0]} cy={last[1]} r={6} fill={p.accentText} />
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              right: 0,
              backgroundColor: p.surface,
              width: reveal.interpolate({ inputRange: [0, 1], outputRange: [W, 0] }),
            }}
          />
        </View>
      </View>
      <Animated.View style={{ flexDirection: "row", gap: 10, marginTop: 12, opacity: pills, transform: [{ scale: pills.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}>
        <StatPill icon="pulse" label="118/76" sub="BP normal" />
        <StatPill icon="footsteps-outline" label="10 kicks" sub="in 24 min" />
        <StatPill icon="calendar-outline" label="Week 20" sub="Anatomy scan" />
      </Animated.View>
    </View>
  );
}

function StatPill({ icon, label, sub }: { icon: keyof typeof Ionicons.glyphMap; label: string; sub: string }) {
  const p = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: p.surface, borderColor: p.border }]}>
      <Ionicons name={icon} size={16} color={p.accentText} />
      <Text style={{ color: p.text, fontWeight: "800", fontSize: 14, marginTop: 4 }}>{label}</Text>
      <Text style={{ color: p.textSoft, fontSize: 11.5 }}>{sub}</Text>
    </View>
  );
}

/** "Building your plan": steps tick off one by one, then onDone fires. */
export function PlanBuilder({ steps, onDone }: { steps: string[]; onDone: () => void }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const [done, setDone] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  const finished = useRef(false);

  useEffect(() => {
    const per = reduced ? 250 : 850;
    const timers = steps.map((_, i) => setTimeout(() => setDone(i + 1), per * (i + 1)));
    Animated.timing(bar, { toValue: 1, duration: per * steps.length, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start();
    const end = setTimeout(() => {
      if (!finished.current) {
        finished.current = true;
        onDone();
      }
    }, per * steps.length + 650);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pct = Math.round((done / steps.length) * 100);
  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <BeatingHeart size={150} />
      <Text style={{ fontFamily: type.display, fontSize: 44, color: p.text, marginTop: 10 }} accessibilityLabel={`${pct} percent`}>
        {pct}%
      </Text>
      <View style={{ width: "100%", height: 8, borderRadius: 4, backgroundColor: p.surfaceMuted, overflow: "hidden", marginTop: 8, marginBottom: 22 }}>
        <Animated.View style={{ height: 8, borderRadius: 4, backgroundColor: p.accentDim, width: bar.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
      </View>
      <View style={{ width: "100%", gap: 12 }}>
        {steps.map((s, i) => {
          const state = i < done ? "done" : i === done ? "active" : "todo";
          return (
            <View key={s} style={{ flexDirection: "row", alignItems: "center", gap: 12, opacity: state === "todo" ? 0.45 : 1 }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: state === "done" ? p.good : p.surfaceMuted,
                }}
              >
                {state === "done" ? <Ionicons name="checkmark" size={16} color={p.inverseText} /> : <Ionicons name="ellipsis-horizontal" size={14} color={p.textSoft} />}
              </View>
              <Text style={{ flex: 1, color: p.text, fontSize: 15, fontWeight: state === "active" ? "700" : "500" }}>{s}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Little hearts drifting up behind the reveal. */
export function FloatingHearts({ count = 12, height = 520 }: { count?: number; height?: number }) {
  const p = usePalette();
  const reduced = useReducedMotion();
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: `${(i * 83) % 100}%` as const,
        size: 12 + ((i * 7) % 18),
        delay: (i * 430) % 3000,
        duration: 4200 + ((i * 613) % 2600),
        color: i % 3 === 0 ? p.sage : i % 3 === 1 ? p.accent : p.accentDim,
      })),
    [count, p]
  );
  const vals = useRef(hearts.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (reduced) return;
    const loops = vals.map((v, i) =>
      Animated.loop(Animated.sequence([Animated.delay(hearts[i].delay), Animated.timing(v, { toValue: 1, duration: hearts[i].duration, easing: Easing.linear, useNativeDriver: ND })]))
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [hearts, reduced, vals]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]} accessible={false} importantForAccessibility="no-hide-descendants">
      {hearts.map((h, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            bottom: -30,
            left: h.left,
            opacity: vals[i].interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.7, 0.5, 0] }),
            transform: [
              { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, -height] }) },
              { translateX: vals[i].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? 14 : -14, 0] }) },
            ],
          }}
        >
          <MommyMark size={h.size} color={h.color} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 9 },
  block: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.medium, borderWidth: 1, padding: 12 },
  blockIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  verdictRow: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.medium, borderWidth: 1, padding: 12 },
  chartCard: { borderRadius: radius.large, borderWidth: 1, padding: 16, alignItems: "flex-start", width: "100%", overflow: "hidden" },
  stat: { flex: 1, alignItems: "center", borderRadius: radius.medium, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 6 },
});
