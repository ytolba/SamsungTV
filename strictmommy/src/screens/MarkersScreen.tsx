import React, { useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";
import { Text } from "../components/Text";
import Svg, { Circle, Line, Path, Polygon, Text as SvgText } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Body, Button, Card, Disclaimer, Field, Label, Row, ScreenShell, SectionTitle, Segmented } from "../components/ui";
import { Sources } from "../components/Sources";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { SCREENINGS } from "../data/timeline";
import { bloodPressureFlag, GLUCOSE_LABEL, glucoseFlag, kickSessionFlag, type Flag, type GlucoseTiming } from "../logic/markers";
import { bmi, bmiCategory, BMI_LABEL, expectedGainAtWeek, gainGuideline, gainStatus, gestationalAge, kgToLb, lmpFromDueDate, daysBetween, parseDate } from "../logic/pregnancy";
import { formatWeight, formatWeightRange, weightToKg } from "../logic/units";
import { type, type Palette } from "../theme/theme";

function flagColor(p: Palette, f: Flag) {
  return f.level === "urgent" ? p.danger : f.level === "watch" ? p.caution : p.good;
}

function confirm(message: string, onYes: () => void) {
  if (Platform.OS === "web") {
    // eslint-disable-next-line no-alert
    if (typeof window !== "undefined" && window.confirm(message)) onYes();
    return;
  }
  Alert.alert(message, undefined, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: onYes }]);
}

function FlagLine({ flag }: { flag: Flag }) {
  const p = usePalette();
  const c = flagColor(p, flag);
  return (
    <Row style={{ alignItems: "flex-start", marginTop: 8 }}>
      <Ionicons name={flag.level === "ok" ? "checkmark-circle" : flag.level === "watch" ? "alert-circle" : "warning"} size={16} color={c} style={{ marginTop: 2 }} />
      <Text style={{ color: c, flex: 1, fontWeight: "600", lineHeight: 19 }}>{flag.message}</Text>
    </Row>
  );
}

/** Weight gain so far against the IOM band for this BMI, weeks 0–40. */
function GainChart({ points, category, twins, units, currentWeek }: { points: { week: number; gainKg: number }[]; category: ReturnType<typeof bmiCategory>; twins: boolean; units: "imperial" | "metric"; currentWeek: number }) {
  const p = usePalette();
  const W = 320, H = 170, padL = 30, padB = 22, padT = 8, padR = 8;
  const conv = (kg: number) => (units === "imperial" ? kgToLb(kg) : kg);
  const maxY = Math.ceil(Math.max(conv(gainGuideline(category, twins).totalKg[1]), ...points.map((pt) => conv(pt.gainKg)), 5) / 5) * 5;
  const minY = Math.min(0, Math.floor(Math.min(...points.map((pt) => conv(pt.gainKg)), 0) / 5) * 5);
  const x = (w: number) => padL + (w / 40) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - minY) / (maxY - minY)) * (H - padT - padB);
  const weeks = Array.from({ length: 41 }, (_, i) => i);
  const upper = weeks.map((w) => `${x(w)},${y(conv(expectedGainAtWeek(category, twins, w)[1]))}`);
  const lower = weeks.slice().reverse().map((w) => `${x(w)},${y(conv(expectedGainAtWeek(category, twins, w)[0]))}`);
  const sorted = [...points].sort((a, b) => a.week - b.week);
  const line = sorted.map((pt, i) => `${i ? "L" : "M"}${x(pt.week)},${y(conv(pt.gainKg))}`).join(" ");
  const ticks = [0, maxY / 2, maxY];
  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} accessibilityLabel="Weight gain chart">
      {ticks.map((t) => (
        <React.Fragment key={t}>
          <Line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={p.border} strokeWidth={1} />
          <SvgText x={padL - 5} y={y(t) + 3} fontSize={9} fontFamily={type.regular} fill={p.muted} textAnchor="end">{Math.round(t)}</SvgText>
        </React.Fragment>
      ))}
      {[0, 13, 27, 40].map((w) => (
        <SvgText key={w} x={x(w)} y={H - 6} fontSize={9} fontFamily={type.regular} fill={p.muted} textAnchor="middle">{w === 0 ? "wk 0" : w}</SvgText>
      ))}
      <Polygon points={[...upper, ...lower].join(" ")} fill={p.sage} opacity={0.35} />
      <Line x1={x(currentWeek)} x2={x(currentWeek)} y1={padT} y2={H - padB} stroke={p.accentText} strokeDasharray="3,3" strokeWidth={1} />
      {line ? <Path d={line} stroke={p.text} strokeWidth={2} fill="none" /> : null}
      {sorted.map((pt) => <Circle key={`${pt.week}-${pt.gainKg}`} cx={x(pt.week)} cy={y(conv(pt.gainKg))} r={3.5} fill={p.text} />)}
    </Svg>
  );
}

export default function MarkersScreen() {
  const p = usePalette();
  const nav = useNavigation<any>();
  const { profile, ga, data, today, logWeight, removeWeight, logBp, logGlucose, removeEntry, toggleScreening } = usePregnancy();
  const [weightText, setWeightText] = useState("");
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [glucose, setGlucose] = useState("");
  const [timing, setTiming] = useState<GlucoseTiming>("fasting");
  const [showAllScreenings, setShowAllScreenings] = useState(false);
  if (!profile || !ga) return null;

  const unitLabel = profile.units === "imperial" ? "lb" : "kg";
  const category = bmiCategory(bmi(profile.prePregnancyWeightKg, profile.heightCm));
  const guideline = gainGuideline(category, profile.twins);
  const lmp = lmpFromDueDate(parseDate(profile.dueDate));
  const points = data.weights.map((w) => ({ week: Math.max(0, Math.min(40, daysBetween(lmp, parseDate(w.date)) / 7)), gainKg: w.kg - profile.prePregnancyWeightKg }));
  const latest = data.weights[data.weights.length - 1];
  const latestGa = latest ? gestationalAge(parseDate(profile.dueDate), parseDate(latest.date)) : null;
  const expectedNow = expectedGainAtWeek(category, profile.twins, latestGa ? latestGa.days / 7 : ga.days / 7);
  const gainNow = latest ? latest.kg - profile.prePregnancyWeightKg : null;
  const gStatus = gainNow != null ? gainStatus(gainNow, expectedNow) : null;

  const weightVal = Number(weightText);
  const weightOk = weightVal > 0 && weightToKg(weightVal, profile.units) > 30 && weightToKg(weightVal, profile.units) < 250;
  const sysN = Number(sys), diaN = Number(dia);
  const bpOk = sysN >= 60 && sysN <= 250 && diaN >= 30 && diaN <= 160;
  const gluN = Number(glucose);
  const gluOk = gluN >= 20 && gluN <= 600;
  const lastBp = data.bp[0];
  const lastKicks = data.kicks[0];

  const screenings = SCREENINGS.filter((s) => s.id !== "rhogam" || profile.rhNegative);
  const visibleScreenings = showAllScreenings ? screenings : screenings.filter((s) => s.toWeek >= ga.weeks - 1);

  return (
    <ScreenShell eyebrow={`Week ${ga.weeks}`} title="Markers">
      {/* Weight ----------------------------------------------------------- */}
      <SectionTitle>Weight gain</SectionTitle>
      <Card>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Label>Gained so far</Label>
            <Text style={{ color: p.text, fontSize: 34, fontFamily: type.display, marginTop: 4 }}>
              {gainNow != null ? `${gainNow >= 0 ? "+" : ""}${formatWeight(gainNow, profile.units)}` : "—"}
            </Text>
            <Body soft style={{ fontSize: 13 }}>Healthy range now: {formatWeightRange(expectedNow, profile.units)}</Body>
          </View>
          {gStatus ? (
            <View style={{ backgroundColor: gStatus === "within" ? p.goodSurface : p.cautionSurface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
              <Text style={{ color: gStatus === "within" ? p.good : p.caution, fontWeight: "700", fontSize: 12 }}>
                {gStatus === "within" ? "On track" : gStatus === "below" ? "Below range" : "Above range"}
              </Text>
            </View>
          ) : null}
        </Row>
        <View style={{ marginVertical: 10 }}>
          <GainChart points={points} category={category} twins={profile.twins} units={profile.units} currentWeek={ga.days / 7} />
        </View>
        <Body soft style={{ fontSize: 13 }}>
          {BMI_LABEL[category]}. Total goal: {formatWeightRange(guideline.totalKg, profile.units)}
          {guideline.weeklyKg ? `, about ${guideline.weeklyKg.map((k) => (Math.round((profile.units === "imperial" ? kgToLb(k) : k) * 10) / 10)).join("–")} ${unitLabel} a week after the first trimester` : ""}. {guideline.note ?? ""}
        </Body>
        {gStatus && gStatus !== "within" ? (
          <Body soft style={{ fontSize: 13, marginTop: 6 }}>
            One reading outside the band isn't a problem. Weight swings with fluid and time of day. Bring the trend to your next visit.
          </Body>
        ) : null}
        <Row style={{ marginTop: 12, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <Field label={`Today's weight (${unitLabel})`} value={weightText} onChangeText={setWeightText} keyboardType="decimal-pad" placeholder={unitLabel === "lb" ? "152.4" : "69.1"} />
          </View>
          <Button label="Log" disabled={!weightOk} onPress={() => { logWeight(weightToKg(weightVal, profile.units)); setWeightText(""); }} style={{ marginBottom: 14 }} />
        </Row>
        {data.weights.slice(-3).reverse().map((w) => (
          <Row key={w.date} style={{ justifyContent: "space-between", paddingVertical: 4 }}>
            <Text style={{ color: p.textSoft }}>{w.date === today ? "Today" : w.date}</Text>
            <Row>
              <Text style={{ color: p.text, fontWeight: "600" }}>{formatWeight(w.kg, profile.units)}</Text>
              <Pressable accessibilityLabel="Delete weight" hitSlop={8} onPress={() => confirm("Delete this weight?", () => removeWeight(w.date))}>
                <Ionicons name="trash-outline" size={16} color={p.muted} />
              </Pressable>
            </Row>
          </Row>
        ))}
      </Card>

      {/* Kicks ------------------------------------------------------------ */}
      <SectionTitle>Baby's movements</SectionTitle>
      <Card onPress={() => nav.navigate("KickCounter")}>
        <Row>
          <Ionicons name="footsteps" size={22} color={p.accentText} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.text, fontWeight: "700", fontSize: 15 }}>Kick counter</Text>
            <Body soft style={{ fontSize: 13 }}>
              {ga.weeks < 28 ? "Daily counts usually start at 28 weeks. You may feel flutters from 18–22 weeks." : lastKicks ? `Last: ${lastKicks.kicks} movements in ${Math.max(1, Math.round(lastKicks.minutes))} min` : "Time how long it takes to feel 10 movements."}
            </Body>
          </View>
          <Ionicons name="chevron-forward" size={18} color={p.muted} />
        </Row>
        {lastKicks ? <FlagLine flag={kickSessionFlag(lastKicks.kicks, lastKicks.minutes)} /> : null}
      </Card>

      {/* Blood pressure --------------------------------------------------- */}
      <SectionTitle>Blood pressure</SectionTitle>
      <Card>
        <Body soft style={{ fontSize: 13 }}>Preeclampsia can start after 20 weeks with few symptoms. A home cuff makes it easy to spot early. Sit for 5 minutes with your arm at heart height before measuring.</Body>
        <Row style={{ marginTop: 12, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}><Field label="Systolic (top)" value={sys} onChangeText={setSys} keyboardType="number-pad" placeholder="118" /></View>
          <View style={{ flex: 1 }}><Field label="Diastolic (bottom)" value={dia} onChangeText={setDia} keyboardType="number-pad" placeholder="76" /></View>
          <Button label="Log" disabled={!bpOk} onPress={() => { logBp(sysN, diaN); setSys(""); setDia(""); }} style={{ marginBottom: 14 }} />
        </Row>
        {lastBp ? (
          <>
            <Text style={{ color: p.text, fontFamily: type.display, fontSize: 22 }}>Latest: {lastBp.sys}/{lastBp.dia}</Text>
            <FlagLine flag={bloodPressureFlag(lastBp.sys, lastBp.dia)} />
          </>
        ) : null}
        {data.bp.slice(1, 4).map((b) => (
          <Row key={b.at} style={{ justifyContent: "space-between", paddingVertical: 3 }}>
            <Text style={{ color: p.textSoft }}>{new Date(b.at).toLocaleDateString()}</Text>
            <Row>
              <Text style={{ color: flagColor(p, bloodPressureFlag(b.sys, b.dia)), fontWeight: "600" }}>{b.sys}/{b.dia}</Text>
              <Pressable accessibilityLabel="Delete reading" hitSlop={8} onPress={() => confirm("Delete this reading?", () => removeEntry("bp", b.at))}>
                <Ionicons name="trash-outline" size={15} color={p.muted} />
              </Pressable>
            </Row>
          </Row>
        ))}
      </Card>

      {/* Glucose ---------------------------------------------------------- */}
      <SectionTitle>Blood sugar (if you monitor it)</SectionTitle>
      <Card>
        <Body soft style={{ fontSize: 13, marginBottom: 10 }}>For gestational diabetes. ACOG targets: fasting under 95, 1 hour after a meal under 140, 2 hours after under 120 mg/dL.</Body>
        <Segmented options={(Object.keys(GLUCOSE_LABEL) as GlucoseTiming[]).map((k) => ({ value: k, label: GLUCOSE_LABEL[k] }))} value={timing} onChange={setTiming} />
        <Row style={{ alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}><Field label="Glucose (mg/dL)" value={glucose} onChangeText={setGlucose} keyboardType="number-pad" placeholder="88" /></View>
          <Button label="Log" disabled={!gluOk} onPress={() => { logGlucose(gluN, timing); setGlucose(""); }} style={{ marginBottom: 14 }} />
        </Row>
        {data.glucose.slice(0, 4).map((g) => (
          <View key={g.at} style={{ paddingVertical: 3 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Text style={{ color: p.textSoft }}>{new Date(g.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · {GLUCOSE_LABEL[g.timing]}</Text>
              <Row>
                <Text style={{ color: flagColor(p, glucoseFlag(g.mgdl, g.timing)), fontWeight: "600" }}>{g.mgdl}</Text>
                <Pressable accessibilityLabel="Delete reading" hitSlop={8} onPress={() => confirm("Delete this reading?", () => removeEntry("glucose", g.at))}>
                  <Ionicons name="trash-outline" size={15} color={p.muted} />
                </Pressable>
              </Row>
            </Row>
          </View>
        ))}
      </Card>

      {/* Screenings ------------------------------------------------------- */}
      <SectionTitle action={<Pressable onPress={() => setShowAllScreenings(!showAllScreenings)}><Text style={{ color: p.accentText, fontWeight: "700" }}>{showAllScreenings ? "Upcoming only" : "Show all"}</Text></Pressable>}>Checkups & screenings</SectionTitle>
      {visibleScreenings.map((s) => {
        const done = data.doneScreenings.includes(s.id);
        const now = ga.weeks >= s.fromWeek && ga.weeks <= s.toWeek;
        return (
          <Card key={s.id} onPress={() => toggleScreening(s.id)} style={done ? { opacity: 0.6 } : undefined}>
            <Row style={{ alignItems: "flex-start" }}>
              <Ionicons name={done ? "checkmark-circle" : "ellipse-outline"} size={22} color={done ? p.good : now ? p.accentText : p.muted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: "700", fontSize: 15, textDecorationLine: done ? "line-through" : "none" }}>{s.name}</Text>
                <Text style={{ color: now ? p.accentText : p.textSoft, fontSize: 12, fontWeight: "700", marginTop: 2 }}>
                  {s.fromWeek === s.toWeek ? `Week ${s.fromWeek}` : `Weeks ${s.fromWeek}–${s.toWeek}`}{now ? " · now" : ""}{s.optional ? " · optional" : ""}
                </Text>
                <Body soft style={{ fontSize: 13, marginTop: 4 }}>{s.what}</Body>
              </View>
            </Row>
          </Card>
        );
      })}
      <Sources ids={["iom-2009-weight-gain", "acog-pb222-hypertension", "acog-pb190-gdm", "ada-standards-hypoglycemia", "acog-pb229-surveillance"]} />
      <Button label="How we calculate these" variant="secondary" icon="flask-outline" onPress={() => nav.navigate("Science")} />
      <Disclaimer />
    </ScreenShell>
  );
}
