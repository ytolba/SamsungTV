import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "../components/Text";
import { useNavigation } from "@react-navigation/native";
import { Body, Button, Card, Row, ScreenShell } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { kickSessionFlag } from "../logic/markers";
import { type } from "../theme/theme";

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function KickCounterScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { logKicks, data } = usePregnancy();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [kicks, setKicks] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (startedAt == null) return;
    timer.current = setInterval(() => setNow(Date.now()), 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [startedAt]);

  const elapsed = startedAt ? now - startedAt : 0;
  const minutes = elapsed / 60000;
  const flag = kickSessionFlag(kicks, minutes);
  const finished = kicks >= 10 || minutes >= 120;

  useEffect(() => {
    if (finished && startedAt && !saved) {
      logKicks(kicks, minutes);
      setSaved(true);
      if (timer.current) clearInterval(timer.current);
    }
  }, [finished, startedAt, saved, kicks, minutes, logKicks]);

  const tap = () => {
    if (finished) return;
    if (startedAt == null) { setStartedAt(Date.now()); setNow(Date.now()); }
    setKicks((k) => k + 1);
  };
  const reset = () => { setStartedAt(null); setKicks(0); setSaved(false); };
  const stopEarly = () => {
    if (startedAt && kicks > 0 && !saved) logKicks(kicks, minutes);
    reset();
  };

  return (
    <ScreenShell eyebrow="Count to 10" title="Kick counter" onBack={() => nav.goBack()}>
      <Body soft style={{ marginBottom: 16 }}>
        Pick a time when your baby is usually active, often after a meal. Lie on your left side and tap for every kick, roll, swish or jab. Most babies reach 10 well within 2 hours.
      </Body>
      <View style={{ alignItems: "center", marginVertical: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Record movement. ${kicks} so far.`}
          onPress={tap}
          style={({ pressed }) => ({ width: 220, height: 220, borderRadius: 110, backgroundColor: finished ? p.goodSurface : p.accent, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
        >
          <Text style={{ color: finished ? p.good : p.onAccent, fontSize: 72, fontFamily: type.display }}>{kicks}</Text>
          <Text style={{ color: finished ? p.good : p.onAccent, fontWeight: "700" }}>{finished ? "Done" : startedAt ? "Tap each movement" : "Tap to start"}</Text>
        </Pressable>
        <Text style={{ color: p.text, fontSize: 28, fontWeight: "700", marginTop: 18, fontVariant: ["tabular-nums"] }}>{fmt(elapsed)}</Text>
      </View>
      {startedAt ? (
        <Card tone={flag.level === "urgent" ? "danger" : "surface"}>
          <Text style={{ color: flag.level === "urgent" ? p.danger : p.text, fontWeight: "700" }}>{flag.message}</Text>
        </Card>
      ) : null}
      <Row style={{ marginTop: 6 }}>
        {startedAt && !finished ? <Button label="Stop & save" variant="secondary" onPress={stopEarly} style={{ flex: 1 }} /> : null}
        {finished ? <Button label="New session" icon="refresh" onPress={reset} style={{ flex: 1 }} /> : null}
      </Row>
      <Card tone="muted" style={{ marginTop: 16 }}>
        <Body soft>
          Don't wait. If movement feels weaker or slower than usual, call your provider or labour & delivery the same day. The idea that babies move less near the end is a myth.
        </Body>
      </Card>
      {data.kicks.length ? (
        <Card>
          {data.kicks.slice(0, 5).map((k) => (
            <Row key={k.at} style={{ justifyContent: "space-between", paddingVertical: 4 }}>
              <Text style={{ color: p.textSoft }}>{new Date(k.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</Text>
              <Text style={{ color: p.text, fontWeight: "600" }}>{k.kicks} in {Math.max(1, Math.round(k.minutes))} min</Text>
            </Row>
          ))}
        </Card>
      ) : null}
    </ScreenShell>
  );
}
