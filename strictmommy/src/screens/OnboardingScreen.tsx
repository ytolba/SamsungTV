import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { Text } from "../components/Text";
import { Brand } from "../components/Brand";
import { Body, Button, Card, Chip, Disclaimer, Field, Label, Row, ScreenShell, SectionTitle, Segmented } from "../components/ui";
import { usePalette } from "../contexts/AppearanceContext";
import { type } from "../theme/theme";
import { usePregnancy, type Profile, type Units } from "../contexts/PregnancyContext";
import type { Diet } from "../logic/nutrition";
import { BMI_LABEL, bmi, bmiCategory, dueDateFromLMP, formatWeek, gestationalAge, parseDate, toISODate } from "../logic/pregnancy";
import { datePlaceholder, formatUserDate, heightFromImperial, heightToImperial, parseUserDate, prettyDate, weightToKg } from "../logic/units";

const DIETS: { value: Diet; label: string }[] = [
  { value: "omnivore", label: "Everything" },
  { value: "pescatarian", label: "Pescatarian" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
];

/** Used for first-run setup and, with `existing`, for editing the profile later. */
export default function OnboardingScreen({ onDone, onBack }: { onDone?: () => void; onBack?: () => void }) {
  const p = usePalette();
  const { profile: existing, setProfile, today } = usePregnancy();
  const [units, setUnits] = useState<Units>(existing?.units ?? "imperial");
  const [name, setName] = useState(existing?.name ?? "");
  const [dateMode, setDateMode] = useState<"due" | "lmp">("due");
  const [dateText, setDateText] = useState(existing ? formatUserDate(existing.dueDate, existing.units) : "");
  const ft = existing ? heightToImperial(existing.heightCm) : null;
  const [feet, setFeet] = useState(ft ? String(ft.feet) : "");
  const [inches, setInches] = useState(ft ? String(ft.inches) : "");
  const [cm, setCm] = useState(existing ? String(Math.round(existing.heightCm)) : "");
  const [weight, setWeight] = useState(
    existing ? String(Math.round(existing.units === "imperial" ? existing.prePregnancyWeightKg / 0.45359237 : existing.prePregnancyWeightKg)) : ""
  );
  const [teen, setTeen] = useState(existing?.ageGroup === "teen");
  const [twins, setTwins] = useState(existing?.twins ?? false);
  const [diet, setDiet] = useState<Diet>(existing?.diet ?? "omnivore");
  const [rhNegative, setRhNegative] = useState(existing?.rhNegative ?? false);
  const [touched, setTouched] = useState(false);

  const parsedDate = parseUserDate(dateText, units);
  const dueDate = parsedDate ? (dateMode === "due" ? parsedDate : toISODate(dueDateFromLMP(parseDate(parsedDate)))) : null;
  const ga = dueDate ? gestationalAge(parseDate(dueDate), parseDate(today)) : null;
  const dateError = !dateText ? "Enter a date" : !parsedDate ? `Use ${datePlaceholder(units)}` : ga && (ga.weeks > 43 || ga.daysUntilDue > 300) ? "That date is outside a current pregnancy" : null;

  const heightCm = units === "imperial" ? heightFromImperial(Number(feet) || 0, Number(inches) || 0) : Number(cm) || 0;
  const weightKg = weightToKg(Number(weight) || 0, units);
  const heightError = heightCm < 120 || heightCm > 220 ? "Enter your height" : null;
  const weightError = weightKg < 30 || weightKg > 250 ? "Enter your weight before pregnancy" : null;
  const b = !heightError && !weightError ? bmi(weightKg, heightCm) : null;

  const valid = !dateError && !heightError && !weightError && dueDate;

  const switchUnits = (u: Units) => {
    if (u === units) return;
    // Carry values across so switching doesn't wipe the form.
    if (parsedDate) setDateText(formatUserDate(parsedDate, u));
    if (u === "metric" && heightCm > 0) setCm(String(Math.round(heightCm)));
    if (u === "imperial" && Number(cm) > 0) {
      const h = heightToImperial(Number(cm));
      setFeet(String(h.feet));
      setInches(String(h.inches));
    }
    if (Number(weight) > 0) setWeight(String(Math.round(u === "metric" ? Number(weight) * 0.45359237 : Number(weight) / 0.45359237)));
    setUnits(u);
  };

  const save = () => {
    setTouched(true);
    if (!valid || !dueDate) return;
    const profile: Profile = {
      name: name.trim(),
      dueDate,
      heightCm,
      prePregnancyWeightKg: weightKg,
      ageGroup: teen ? "teen" : "adult",
      twins,
      diet,
      units,
      rhNegative,
    };
    setProfile(profile);
    onDone?.();
  };

  const summary = useMemo(() => {
    if (!ga || !dueDate) return null;
    return `${formatWeek(ga)} today · due ${prettyDate(dueDate)}`;
  }, [ga, dueDate]);

  return (
    <ScreenShell onBack={onBack} title={existing ? "Your pregnancy" : undefined}>
      {!existing ? (
        <View style={{ paddingTop: 28, paddingBottom: 18 }}>
          <Brand size={34} />
          <Text style={{ color: p.text, fontSize: 36, lineHeight: 42, fontFamily: type.display, letterSpacing: -0.5, marginTop: 28 }}>
            Strict about what matters.{"\n"}<Text style={{ fontFamily: type.displayItalic, color: p.accentText }}>Gentle on you.</Text>
          </Text>
          <Body soft style={{ marginTop: 8 }}>
            Clear answers on what's safe, what to eat for your baby's growth each week, and the checkups and markers that matter. Tell us a little about you:
          </Body>
        </View>
      ) : null}

      <Segmented options={[{ value: "imperial", label: "lb · ft · MM/DD" }, { value: "metric", label: "kg · cm · DD/MM" }]} value={units} onChange={switchUnits} />

      <Field label="Your first name (optional)" value={name} onChangeText={setName} placeholder="e.g. Sara" autoCapitalize="words" />

      <SectionTitle>Dating</SectionTitle>
      <Segmented options={[{ value: "due", label: "I know my due date" }, { value: "lmp", label: "First day of last period" }]} value={dateMode} onChange={setDateMode} />
      <Field
        label={dateMode === "due" ? "Due date" : "First day of your last period"}
        value={dateText}
        onChangeText={setDateText}
        placeholder={datePlaceholder(units)}
        keyboardType="numbers-and-punctuation"
        error={touched ? dateError : null}
        hint={summary ?? (dateMode === "lmp" ? "We'll add 280 days. An ultrasound date from your provider is more accurate if you have one." : undefined)}
      />

      <SectionTitle>Before pregnancy</SectionTitle>
      <Body soft style={{ marginBottom: 12 }}>Your height and pre-pregnancy weight set your healthy weight-gain range (IOM guidelines).</Body>
      {units === "imperial" ? (
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}><Field label="Height (ft)" value={feet} onChangeText={setFeet} keyboardType="number-pad" placeholder="5" /></View>
          <View style={{ flex: 1 }}><Field label="(in)" value={inches} onChangeText={setInches} keyboardType="number-pad" placeholder="5" /></View>
        </Row>
      ) : (
        <Field label="Height (cm)" value={cm} onChangeText={setCm} keyboardType="number-pad" placeholder="165" />
      )}
      {touched && heightError ? <Text style={{ color: p.danger, marginTop: -8, marginBottom: 10, fontSize: 12 }}>{heightError}</Text> : null}
      <Field label={`Pre-pregnancy weight (${units === "imperial" ? "lb" : "kg"})`} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder={units === "imperial" ? "140" : "64"} error={touched ? weightError : null} hint={b ? `BMI ${b.toFixed(1)}: ${BMI_LABEL[bmiCategory(b)]}` : undefined} />

      <SectionTitle>About you</SectionTitle>
      <Label style={{ marginBottom: 8 }}>How you eat</Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {DIETS.map((d) => <Chip key={d.value} label={d.label} selected={diet === d.value} onPress={() => setDiet(d.value)} />)}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <Chip label="Expecting twins" icon="people" selected={twins} onPress={() => setTwins(!twins)} />
        <Chip label="I'm 18 or younger" icon="school" selected={teen} onPress={() => setTeen(!teen)} />
        <Chip label="Rh-negative blood type" icon="water" selected={rhNegative} onPress={() => setRhNegative(!rhNegative)} />
      </View>

      <Card tone="muted" style={{ marginTop: 18 }}>
        <Body soft>Everything stays on this phone. Nothing is uploaded.</Body>
      </Card>

      <Button label={existing ? "Save" : "Start"} icon={existing ? "checkmark" : "arrow-forward"} onPress={save} disabled={touched && !valid} />
      <Disclaimer />
    </ScreenShell>
  );
}
