import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Text } from "../components/Text";
import { Body, Button, Chip, Field, Row, Segmented } from "../components/ui";
import { Brand } from "../components/Brand";
import { openLink } from "../components/Sources";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy, type Profile, type Units } from "../contexts/PregnancyContext";
import { NUTRIENT_BY_ID } from "../data/nutrients";
import { developmentForWeek } from "../data/timeline";
import { babySizeForWeek, babyWeightForWeek } from "../data/babySize";
import type { Diet } from "../logic/nutrition";
import { targets } from "../logic/nutrition";
import {
  addDays, bmi, bmiCategory, BMI_LABEL, dueDateFromLMP, gainGuideline, gestationalAge, parseDate, toISODate,
} from "../logic/pregnancy";
import {
  datePlaceholder, defaultUnits, formatDateInput, formatGrams, formatWeightRange, heightFromImperial, parseUserDate, prettyDate, weightToKg,
} from "../logic/units";
import { LEGAL_URLS } from "../config/monetization";
import { radius, type } from "../theme/theme";
import { BeatingHeart, FloatingHearts, GrowingBaby, MarkerPreview, NutrientBlocks, PlanBuilder, VerdictCascade } from "./Illustrations";

/**
 * First-run onboarding: a short story that gets her excited about the baby
 * (growing, building blocks, what's safe, markers), five quick questions, a
 * "building your plan" moment and a personal reveal. Then the paywall.
 *
 * Health disclaimer acceptance is its own step (App Store 1.4.1), with links to
 * the Terms and Privacy Policy.
 */

type StepId = "welcome" | "grow" | "blocks" | "safe" | "markers" | "names" | "date" | "body" | "diet" | "extras" | "promise" | "building" | "reveal";

const STEPS: StepId[] = ["welcome", "grow", "blocks", "safe", "markers", "names", "date", "body", "diet", "extras", "promise", "building", "reveal"];

const DIETS: { value: Diet; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "omnivore", label: "I eat everything", icon: "restaurant-outline" },
  { value: "pescatarian", label: "Pescatarian", icon: "fish-outline" },
  { value: "vegetarian", label: "Vegetarian", icon: "leaf-outline" },
  { value: "vegan", label: "Vegan", icon: "flower-outline" },
];

const ND = Platform.OS !== "web";

function tap() {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => undefined);
}

export default function OnboardingFlow() {
  const p = usePalette();
  const { setProfile, acceptTerms, today, data } = usePregnancy();
  const [step, setStep] = useState(0);
  const id = STEPS[step];

  // Answers
  const [units, setUnits] = useState<Units>(() => defaultUnits());
  const [name, setName] = useState("");
  const [babyName, setBabyName] = useState("");
  const [dateMode, setDateMode] = useState<"due" | "lmp" | "weeks">("due");
  const [dateText, setDateText] = useState("");
  const [weeksAlong, setWeeksAlong] = useState(12);
  const [feet, setFeet] = useState("");
  const [inches, setInches] = useState("");
  const [cm, setCm] = useState("");
  const [weight, setWeight] = useState("");
  const [diet, setDiet] = useState<Diet>("omnivore");
  const [twins, setTwins] = useState(false);
  const [teen, setTeen] = useState(false);
  const [rhNegative, setRhNegative] = useState(false);
  const [agreed, setAgreed] = useState(!!data.consent.termsAt);
  const [touched, setTouched] = useState(false);

  // Derived
  const parsed = parseUserDate(dateText, units);
  const dueDate =
    dateMode === "weeks"
      ? toISODate(addDays(parseDate(today), (40 * 7) - weeksAlong * 7))
      : parsed
        ? dateMode === "due"
          ? parsed
          : toISODate(dueDateFromLMP(parseDate(parsed)))
        : null;
  const ga = dueDate ? gestationalAge(parseDate(dueDate), parseDate(today)) : null;
  const dateError =
    dateMode === "weeks" ? null : !dateText ? "Enter a date" : !parsed ? `Use ${datePlaceholder(units)}` : ga && (ga.weeks > 43 || ga.daysUntilDue > 300) ? "That date is outside a current pregnancy" : null;
  const heightCm = units === "imperial" ? heightFromImperial(Number(feet) || 0, Number(inches) || 0) : Number(cm) || 0;
  const weightKg = weightToKg(Number(weight) || 0, units);
  const bodyError = heightCm < 120 || heightCm > 220 ? "Enter your height" : weightKg < 30 || weightKg > 250 ? "Enter your weight before pregnancy" : null;
  const b = !bodyError ? bmi(weightKg, heightCm) : null;

  const profile: Profile | null = dueDate && !bodyError
    ? {
        name: name.trim(),
        babyName: babyName.trim() || undefined,
        dueDate,
        heightCm,
        prePregnancyWeightKg: weightKg,
        ageGroup: teen ? "teen" : "adult",
        twins,
        diet,
        units,
        rhNegative,
      }
    : null;

  // Step transition
  const fade = useRef(new Animated.Value(1)).current;
  const go = (to: number) => {
    Animated.timing(fade, { toValue: 0, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start(() => {
      setStep(to);
      setTouched(false);
      Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    });
  };
  const next = () => {
    tap();
    go(Math.min(STEPS.length - 1, step + 1));
  };
  const back = () => go(Math.max(0, step - 1));

  const canContinue = (): boolean => {
    if (id === "date") return !dateError;
    if (id === "body") return !bodyError;
    if (id === "promise") return agreed;
    return true;
  };

  const onPrimary = () => {
    if (!canContinue()) {
      setTouched(true);
      return;
    }
    if (id === "promise") acceptTerms();
    if (id === "reveal" && profile) {
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      setProfile(profile); // The navigator moves on to the paywall.
      return;
    }
    next();
  };

  const cta: Partial<Record<StepId, string>> = {
    welcome: "Let's begin",
    markers: "Make my plan",
    promise: "I agree",
    reveal: "Start my plan",
  };

  const storyStep = ["welcome", "grow", "blocks", "safe", "markers"].includes(id);
  const questionIndex = ["names", "date", "body", "diet", "extras", "promise"].indexOf(id);
  const progress = step / (STEPS.length - 1);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {id === "reveal" ? <FloatingHearts /> : null}

        {/* Top bar: back + progress */}
        <View style={styles.topBar}>
          {step > 0 && id !== "building" ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={back} style={[styles.back, { borderColor: p.border, backgroundColor: p.surface }]}>
              <Ionicons name="arrow-back" size={18} color={p.text} />
            </Pressable>
          ) : (
            <View style={{ width: 36 }} />
          )}
          <View style={[styles.track, { backgroundColor: p.surfaceMuted }]} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: "100%", borderRadius: 3, backgroundColor: p.accentDim }} />
          </View>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View style={{ opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }], width: "100%" }}>
            {id === "welcome" ? (
              <Story
                art={<BeatingHeart size={230} />}
                eyebrow={<Brand size={28} />}
                title="Hello, mama."
                titleAccent="Let's grow this little one together."
                body="Every bite you take this week is building your baby's brain, bones and heart. StrictMommy shows you exactly what they need, and what to skip."
              />
            ) : null}
            {id === "grow" ? (
              <Story
                art={<GrowingBaby play />}
                title="From a poppy seed"
                titleAccent="to a pumpkin in 40 weeks."
                body="Each week your baby builds something new. We'll show you what's happening right now, and how big they are."
              />
            ) : null}
            {id === "blocks" ? (
              <Story
                art={<NutrientBlocks play />}
                title="You're their"
                titleAccent="building blocks."
                body="Folate closes the neural tube by week 6. DHA builds the brain. Calcium hardens bones. We'll track the 10 nutrients that matter most."
              />
            ) : null}
            {id === "safe" ? (
              <Story
                art={<VerdictCascade play />}
                title="Can I eat that?"
                titleAccent="Clear answers, in seconds."
                body="115 foods, medicines, products and activities, each with a verdict and the reason, from ACOG, CDC, FDA and NIH guidance."
              />
            ) : null}
            {id === "markers" ? (
              <Story
                art={<MarkerPreview play />}
                title="The markers"
                titleAccent="that really matter."
                body="Healthy weight gain for your body, blood pressure, blood sugar, kick counts and every checkup, on one calm timeline."
              />
            ) : null}

            {id === "names" ? (
              <Question n={questionIndex} title="What should we call you?" sub="And your little one, if they have a nickname yet. Both are optional.">
                <Field label="Your first name" value={name} onChangeText={setName} placeholder="e.g. Sara" autoCapitalize="words" autoComplete="given-name" returnKeyType="next" />
                <Field label="Baby's nickname" value={babyName} onChangeText={setBabyName} placeholder="e.g. Peanut, Bean, Little One" autoCapitalize="words" />
              </Question>
            ) : null}

            {id === "date" ? (
              <Question n={questionIndex} title={`When is ${babyName.trim() || "your baby"} due?`} sub="If your provider gave you a due date from an ultrasound, use that one. It's the most accurate.">
                <Segmented
                  options={[
                    { value: "due", label: "Due date" },
                    { value: "lmp", label: "Last period" },
                    { value: "weeks", label: "Weeks along" },
                  ]}
                  value={dateMode}
                  onChange={(m) => {
                    tap();
                    setDateMode(m);
                  }}
                />
                {dateMode === "weeks" ? (
                  <WeeksStepper value={weeksAlong} onChange={setWeeksAlong} />
                ) : (
                  <>
                    <Field
                      label={dateMode === "due" ? "Due date" : "First day of your last period"}
                      value={dateText}
                      onChangeText={(t) => setDateText(formatDateInput(t))}
                      placeholder={datePlaceholder(units)}
                      keyboardType="number-pad"
                      maxLength={10}
                      error={touched ? dateError : null}
                    />
                    <Pressable onPress={() => { const u = units === "imperial" ? "metric" : "imperial"; if (parsed) setDateText(formatDateFor(parsed, u)); setUnits(u); }} accessibilityRole="button">
                      <Text style={{ color: p.accentText, fontWeight: "700", fontSize: 13, marginTop: -4 }}>
                        Use {units === "imperial" ? "DD/MM/YYYY" : "MM/DD/YYYY"} instead
                      </Text>
                    </Pressable>
                  </>
                )}
                {ga && !dateError ? (
                  <View style={[styles.callout, { backgroundColor: p.sageSurface }]}>
                    <Ionicons name="sparkles" size={16} color={p.good} />
                    <Text style={{ color: p.text, flex: 1 }}>
                      You're <Text style={{ fontWeight: "800" }}>{ga.weeks} weeks{ga.extraDays ? `, ${ga.extraDays} days` : ""}</Text> along. Due {prettyDate(dueDate!)}.
                    </Text>
                  </View>
                ) : null}
              </Question>
            ) : null}

            {id === "body" ? (
              <Question n={questionIndex} title="Before pregnancy, you were…" sub="Your height and pre-pregnancy weight set your healthy weight-gain range (IOM guidelines). A best guess is fine.">
                <Segmented
                  options={[{ value: "imperial", label: "lb · ft" }, { value: "metric", label: "kg · cm" }]}
                  value={units}
                  onChange={(u) => {
                    if (u === units) return;
                    if (parsed) setDateText(formatDateFor(parsed, u));
                    if (Number(weight) > 0) setWeight(String(Math.round(u === "metric" ? Number(weight) * 0.45359237 : Number(weight) / 0.45359237)));
                    if (u === "metric" && heightCm > 0) setCm(String(Math.round(heightCm)));
                    if (u === "imperial" && Number(cm) > 0) {
                      const total = Math.round(Number(cm) / 2.54);
                      setFeet(String(Math.floor(total / 12)));
                      setInches(String(total % 12));
                    }
                    setUnits(u);
                  }}
                />
                {units === "imperial" ? (
                  <Row style={{ alignItems: "flex-start" }}>
                    <View style={{ flex: 1 }}><Field label="Height (ft)" value={feet} onChangeText={setFeet} keyboardType="number-pad" placeholder="5" maxLength={1} /></View>
                    <View style={{ flex: 1 }}><Field label="(in)" value={inches} onChangeText={setInches} keyboardType="number-pad" placeholder="5" maxLength={2} /></View>
                  </Row>
                ) : (
                  <Field label="Height (cm)" value={cm} onChangeText={setCm} keyboardType="number-pad" placeholder="165" maxLength={3} />
                )}
                <Field
                  label={`Weight before pregnancy (${units === "imperial" ? "lb" : "kg"})`}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  placeholder={units === "imperial" ? "140" : "64"}
                  maxLength={5}
                  error={touched ? bodyError : null}
                  hint={b ? `BMI ${b.toFixed(1)} · ${BMI_LABEL[bmiCategory(b)]}` : undefined}
                />
              </Question>
            ) : null}

            {id === "diet" ? (
              <Question n={questionIndex} title="How do you eat?" sub="We'll suggest foods that fit, and adjust your iron goal for plant-based diets.">
                <View style={{ gap: 10 }}>
                  {DIETS.map((d) => (
                    <BigOption key={d.value} label={d.label} icon={d.icon} selected={diet === d.value} onPress={() => { tap(); setDiet(d.value); }} />
                  ))}
                </View>
              </Question>
            ) : null}

            {id === "extras" ? (
              <Question n={questionIndex} title="Anything else we should know?" sub="Tap any that apply. These change your targets and checkups.">
                <View style={{ gap: 10 }}>
                  <BigOption label="Expecting twins" sub="More protein, and a twin weight range" icon="people-outline" selected={twins} onPress={() => { tap(); setTwins(!twins); }} multi />
                  <BigOption label="I'm 18 or younger" sub="Teens need more calcium" icon="school-outline" selected={teen} onPress={() => { tap(); setTeen(!teen); }} multi />
                  <BigOption label="My blood type is Rh-negative" sub="Adds the Rh immune globulin checkup" icon="water-outline" selected={rhNegative} onPress={() => { tap(); setRhNegative(!rhNegative); }} multi />
                </View>
              </Question>
            ) : null}

            {id === "promise" ? (
              <Question n={questionIndex} title="One gentle promise" sub="StrictMommy is here to inform and encourage you. It doesn't replace your doctor or midwife.">
                <View style={{ gap: 10 }}>
                  <PromiseRow icon="medkit-outline" text="I'll check with my provider before changing medicines or treatment. Their advice comes first." />
                  <PromiseRow icon="call-outline" text="For urgent symptoms I'll call my provider, or 911 in an emergency, rather than wait on an app." />
                  <PromiseRow icon="lock-closed-outline" text="My data stays on this phone unless I turn on backup. AI features ask before sending anything." />
                </View>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agreed }}
                  onPress={() => { tap(); setAgreed(!agreed); }}
                  style={[styles.agree, { borderColor: agreed ? p.accentText : p.border, backgroundColor: p.surface }]}
                >
                  <Ionicons name={agreed ? "checkbox" : "square-outline"} size={22} color={agreed ? p.accentText : p.textSoft} />
                  <Text style={{ flex: 1, color: p.text, fontSize: 14 }}>
                    I understand, and I agree to the{" "}
                    <Text style={{ color: p.accentText, fontWeight: "700" }} onPress={() => openLink(LEGAL_URLS.terms)} accessibilityRole="link">Terms</Text> and{" "}
                    <Text style={{ color: p.accentText, fontWeight: "700" }} onPress={() => openLink(LEGAL_URLS.privacy)} accessibilityRole="link">Privacy Policy</Text>.
                  </Text>
                </Pressable>
                {touched && !agreed ? <Text style={{ color: p.danger, fontSize: 13, marginTop: 6 }}>Tick the box to continue.</Text> : null}
              </Question>
            ) : null}

            {id === "building" ? (
              <View style={{ paddingTop: 20 }}>
                <Text style={[styles.title, { color: p.text, textAlign: "center", marginBottom: 20 }]}>
                  Building {name.trim() ? `${name.trim()}'s` : "your"} plan
                </Text>
                <PlanBuilder
                  steps={[
                    "Setting your nutrient goals (NIH, National Academies)",
                    `Personalizing your weight range (IOM ${profile?.twins ? "twins" : "2009"})`,
                    "Mapping your checkups and screenings",
                    `Finding what ${babyName.trim() || "your baby"} needs this week`,
                  ]}
                  onDone={next}
                />
              </View>
            ) : null}

            {id === "reveal" && profile && ga ? <Reveal profile={profile} weeks={ga.weeks} days={ga.extraDays} daysUntilDue={ga.daysUntilDue} /> : null}
          </Animated.View>
        </ScrollView>

        {id !== "building" ? (
          <View style={styles.footer}>
            <Button label={cta[id] ?? "Continue"} icon={id === "reveal" ? "heart" : "arrow-forward"} onPress={onPrimary} disabled={touched && !canContinue()} />
            {storyStep && id !== "welcome" ? (
              <Pressable accessibilityRole="button" onPress={() => go(STEPS.indexOf("names"))} hitSlop={8} style={{ alignSelf: "center", marginTop: 10 }}>
                <Text style={{ color: p.textSoft, fontWeight: "600" }}>Skip the tour</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function formatDateFor(iso: string, units: Units): string {
  const [y, m, d] = iso.split("-");
  return units === "imperial" ? `${m}/${d}/${y}` : `${d}/${m}/${y}`;
}

function Story({ art, eyebrow, title, titleAccent, body }: { art: React.ReactNode; eyebrow?: React.ReactNode; title: string; titleAccent: string; body: string }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: "center" }}>
      {eyebrow ? <View style={{ marginBottom: 18 }}>{eyebrow}</View> : null}
      <View style={{ minHeight: 280, width: "100%", alignItems: "center", justifyContent: "center", marginBottom: 22 }}>{art}</View>
      <Text style={[styles.title, { color: p.text, textAlign: "center" }]} accessibilityRole="header">
        {title}
        {"\n"}
        <Text style={{ fontFamily: type.displayItalic, color: p.accentText }}>{titleAccent}</Text>
      </Text>
      <Body soft style={{ textAlign: "center", marginTop: 10, fontSize: 16, lineHeight: 24 }}>
        {body}
      </Body>
    </View>
  );
}

function Question({ n, title, sub, children }: { n: number; title: string; sub: string; children: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ paddingTop: 8 }}>
      <Text style={{ color: p.accentText, fontWeight: "800", fontSize: 12, letterSpacing: 1.2, marginBottom: 6 }}>
        {n >= 0 ? `QUESTION ${n + 1} OF 6` : ""}
      </Text>
      <Text style={[styles.title, { color: p.text }]} accessibilityRole="header">
        {title}
      </Text>
      <Body soft style={{ marginTop: 6, marginBottom: 20 }}>
        {sub}
      </Body>
      {children}
    </View>
  );
}

function BigOption({ label, sub, icon, selected, onPress, multi }: { label: string; sub?: string; icon: keyof typeof Ionicons.glyphMap; selected: boolean; onPress: () => void; multi?: boolean }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={multi ? { checked: selected } : { selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: selected ? p.accent : p.surface, borderColor: selected ? p.accent : p.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={[styles.optionIcon, { backgroundColor: selected ? p.surface : p.surfaceMuted }]}>
        <Ionicons name={icon} size={18} color={p.accentText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: selected ? p.onAccent : p.text, fontWeight: "700", fontSize: 16 }}>{label}</Text>
        {sub ? <Text style={{ color: selected ? p.onAccent : p.textSoft, fontSize: 13 }}>{sub}</Text> : null}
      </View>
      <Ionicons name={selected ? (multi ? "checkbox" : "radio-button-on") : multi ? "square-outline" : "radio-button-off"} size={22} color={selected ? p.onAccent : p.muted} />
    </Pressable>
  );
}

function PromiseRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const p = usePalette();
  return (
    <View style={[styles.option, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={[styles.optionIcon, { backgroundColor: p.sageSurface }]}>
        <Ionicons name={icon} size={18} color={p.good} />
      </View>
      <Text style={{ flex: 1, color: p.text, fontSize: 14.5, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

function WeeksStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const p = usePalette();
  const btn = (delta: number, icon: "remove" | "add") => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? "One week less" : "One week more"}
      onPress={() => { tap(); onChange(Math.max(4, Math.min(41, value + delta))); }}
      style={[styles.stepBtn, { backgroundColor: p.surface, borderColor: p.border }]}
    >
      <Ionicons name={icon} size={24} color={p.text} />
    </Pressable>
  );
  return (
    <View style={{ alignItems: "center", marginVertical: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 24 }}>
        {btn(-1, "remove")}
        <View style={{ alignItems: "center", minWidth: 90 }} accessible accessibilityLabel={`${value} weeks`}>
          <Text style={{ fontFamily: type.display, fontSize: 52, color: p.text }}>{value}</Text>
          <Text style={{ color: p.textSoft, fontWeight: "600" }}>weeks along</Text>
        </View>
        {btn(1, "add")}
      </View>
      <Text style={{ color: p.textSoft, fontSize: 13, marginTop: 10, textAlign: "center" }}>We'll estimate your due date. You can change it any time in Profile.</Text>
    </View>
  );
}

function Reveal({ profile, weeks, days, daysUntilDue }: { profile: Profile; weeks: number; days: number; daysUntilDue: number }) {
  const p = usePalette();
  const size = babySizeForWeek(weeks);
  const grams = babyWeightForWeek(weeks);
  const stage = developmentForWeek(weeks);
  const t = targets({ ageGroup: profile.ageGroup, twins: profile.twins, diet: profile.diet });
  const g = gainGuideline(bmiCategory(bmi(profile.prePregnancyWeightKg, profile.heightCm)), profile.twins);
  const baby = profile.babyName || "Your baby";
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: ND }).start();
  }, [pop]);
  const focus = useMemo(() => stage.focus.map((n) => NUTRIENT_BY_ID[n]), [stage]);

  return (
    <View>
      <Text style={{ color: p.accentText, fontWeight: "800", fontSize: 12, letterSpacing: 1.2, textAlign: "center" }}>
        WEEK {weeks}
        {days ? ` · DAY ${days}` : ""} · {Math.max(0, daysUntilDue)} DAYS TO GO
      </Text>
      <Animated.View style={{ alignItems: "center", marginVertical: 14, transform: [{ scale: pop }] }}>
        <View style={[styles.emojiBubble, { backgroundColor: p.surfaceMuted }]}>
          <Text style={{ fontSize: 64 }} accessibilityElementsHidden importantForAccessibility="no">{size.emoji}</Text>
        </View>
      </Animated.View>
      <Text style={[styles.title, { color: p.text, textAlign: "center" }]} accessibilityRole="header">
        {baby} is the size of {/^[aeiou]/i.test(size.thing) ? "an" : "a"}{"\n"}
        <Text style={{ fontFamily: type.displayItalic, color: p.accentText }}>{size.thing}</Text>
      </Text>
      <Body soft style={{ textAlign: "center", marginTop: 6 }}>
        {grams ? `About ${formatGrams(grams, profile.units)}. ` : ""}
        {stage.headline}.
      </Body>

      <View style={[styles.revealCard, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={{ color: p.textSoft, fontWeight: "800", fontSize: 11.5, letterSpacing: 1.1, marginBottom: 10 }}>
          THIS WEEK, FEED {baby.toUpperCase()}
        </Text>
        {focus.map((n) => (
          <Row key={n.id} style={{ justifyContent: "space-between", paddingVertical: 6 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.text, fontWeight: "800", fontSize: 15 }}>{n.name}</Text>
              <Text style={{ color: p.textSoft, fontSize: 12.5 }}>{n.short}</Text>
            </View>
            <Text style={{ color: p.accentText, fontWeight: "800" }}>
              {t[n.id].toLocaleString("en-US")} {n.unit}
            </Text>
          </Row>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <MiniStat label="Due" value={prettyDate(profile.dueDate)} />
        <MiniStat label="Healthy gain" value={formatWeightRange(g.totalKg, profile.units)} />
      </View>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  const p = usePalette();
  return (
    <View style={[styles.mini, { backgroundColor: p.sageSurface }]}>
      <Text style={{ color: p.textSoft, fontSize: 11.5, fontWeight: "800", letterSpacing: 1 }}>{label.toUpperCase()}</Text>
      <Text style={{ color: p.text, fontWeight: "800", fontSize: 15, marginTop: 2 }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4, maxWidth: 640, width: "100%", alignSelf: "center" },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  scroll: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 24, maxWidth: 560, width: "100%", alignSelf: "center", flexGrow: 1, justifyContent: "center" },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 12, maxWidth: 560, width: "100%", alignSelf: "center" },
  title: { fontFamily: type.display, fontSize: 30, lineHeight: 37, letterSpacing: -0.4 },
  callout: { flexDirection: "row", gap: 10, alignItems: "center", borderRadius: radius.medium, padding: 14, marginTop: 6 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.large, borderWidth: 1, padding: 14, minHeight: 60 },
  optionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  agree: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.medium, borderWidth: 1.5, padding: 14, marginTop: 16 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  emojiBubble: { width: 120, height: 120, borderRadius: 60, alignItems: "center", justifyContent: "center" },
  revealCard: { borderRadius: radius.large, borderWidth: 1, padding: 16, marginTop: 18, marginBottom: 10 },
  mini: { flex: 1, borderRadius: radius.medium, padding: 12 },
});
