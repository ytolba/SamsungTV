import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Diet, LogEntry, TargetProfile } from "../logic/nutrition";
import { gestationalAge, parseDate, toISODate, type GestationalAge } from "../logic/pregnancy";
import type { GlucoseTiming } from "../logic/markers";

/**
 * All of StrictMommy's data lives on the device (AsyncStorage) in one
 * versioned document. If the user turns on backup (Profile → Account), the
 * same document is synced to the StrictMommy server (last write wins, by
 * `updatedAt`). AI features send only what each request needs, and only after
 * the user agrees.
 */

export type Units = "imperial" | "metric";

export type Profile = {
  name: string;
  /** What she's calling the baby for now ("Peanut"). Optional. */
  babyName?: string;
  dueDate: string; // YYYY-MM-DD
  heightCm: number;
  prePregnancyWeightKg: number;
  ageGroup: TargetProfile["ageGroup"];
  twins: boolean;
  diet: Diet;
  units: Units;
  rhNegative: boolean;
};

export type WeightEntry = { date: string; kg: number };
export type BpEntry = { at: number; sys: number; dia: number };
export type GlucoseEntry = { at: number; mgdl: number; timing: GlucoseTiming };
export type KickEntry = { at: number; kicks: number; minutes: number };

export type AppData = {
  version: 1;
  profile: Profile | null;
  food: Record<string, LogEntry[]>;
  water: Record<string, number>;
  weights: WeightEntry[];
  bp: BpEntry[];
  glucose: GlucoseEntry[];
  kicks: KickEntry[];
  doneScreenings: string[];
  /** When the user accepted the health disclaimer and terms, and agreed to AI processing. */
  consent: { termsAt: number | null; aiAt: number | null };
  /** Last local change, for backup sync. */
  updatedAt: number;
};

export const EMPTY_DATA: AppData = {
  version: 1,
  profile: null,
  food: {},
  water: {},
  weights: [],
  bp: [],
  glucose: [],
  kicks: [],
  doneScreenings: [],
  consent: { termsAt: null, aiAt: null },
  updatedAt: 0,
};
const EMPTY = EMPTY_DATA;
const STORAGE_KEY = "strictmommy:data:v1";

type Ctx = {
  ready: boolean;
  data: AppData;
  profile: Profile | null;
  ga: GestationalAge | null;
  today: string;
  targetProfile: TargetProfile;
  setProfile: (p: Profile) => void;
  addFood: (foodId: string, servings?: number, date?: string) => void;
  /** Log a scanned nutrition or supplement label (per-serving amounts). */
  addCustomFood: (custom: NonNullable<LogEntry["custom"]>, servings?: number, date?: string) => void;
  removeFood: (entryId: string, date?: string) => void;
  setServings: (entryId: string, servings: number, date?: string) => void;
  addWater: (delta: number, date?: string) => void;
  logWeight: (kg: number, date?: string) => void;
  removeWeight: (date: string) => void;
  logBp: (sys: number, dia: number) => void;
  logGlucose: (mgdl: number, timing: GlucoseTiming) => void;
  logKicks: (kicks: number, minutes: number) => void;
  removeEntry: (kind: "bp" | "glucose" | "kicks", at: number) => void;
  toggleScreening: (id: string) => void;
  acceptTerms: () => void;
  setAiConsent: (agreed: boolean) => void;
  /** Replace everything, e.g. when restoring a backup. */
  replaceAll: (next: AppData) => void;
  resetAll: () => void;
};

const PregnancyContext = createContext<Ctx | undefined>(undefined);

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function PregnancyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const [today, setToday] = useState(() => toISODate(new Date()));

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppData>;
          if (parsed.version === 1) setData({ ...EMPTY, ...parsed, consent: { ...EMPTY.consent, ...parsed.consent } } as AppData);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  // Persist after the first load. Writes are small; no debounce needed.
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => undefined);
  }, [data]);

  // Roll the day over if the app stays open past midnight.
  useEffect(() => {
    const t = setInterval(() => {
      const now = toISODate(new Date());
      setToday((prev) => (prev === now ? prev : now));
    }, 60_000);
    return () => clearInterval(t);
  }, []);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => ({ ...fn(d), updatedAt: Date.now() })), []);

  const value = useMemo<Ctx>(() => {
    const profile = data.profile;
    const ga = profile ? gestationalAge(parseDate(profile.dueDate), parseDate(today)) : null;
    const targetProfile: TargetProfile = {
      ageGroup: profile?.ageGroup ?? "adult",
      twins: profile?.twins ?? false,
      diet: profile?.diet ?? "omnivore",
    };
    const day = (date?: string) => date ?? today;
    return {
      ready,
      data,
      profile,
      ga,
      today,
      targetProfile,
      setProfile: (p) => update((d) => ({ ...d, profile: p })),
      addFood: (foodId, servings = 1, date) =>
        update((d) => {
          const key = day(date);
          const list = d.food[key] ?? [];
          const existing = list.find((e) => e.foodId === foodId);
          const next = existing
            ? list.map((e) => (e === existing ? { ...e, servings: e.servings + servings } : e))
            : [...list, { id: newId(), foodId, servings, at: Date.now() }];
          return { ...d, food: { ...d.food, [key]: next } };
        }),
      addCustomFood: (custom, servings = 1, date) =>
        update((d) => {
          const key = day(date);
          return { ...d, food: { ...d.food, [key]: [...(d.food[key] ?? []), { id: newId(), foodId: "custom", servings, at: Date.now(), custom }] } };
        }),
      removeFood: (entryId, date) =>
        update((d) => {
          const key = day(date);
          return { ...d, food: { ...d.food, [key]: (d.food[key] ?? []).filter((e) => e.id !== entryId) } };
        }),
      setServings: (entryId, servings, date) =>
        update((d) => {
          const key = day(date);
          const list = (d.food[key] ?? [])
            .map((e) => (e.id === entryId ? { ...e, servings: Math.round(servings * 2) / 2 } : e))
            .filter((e) => e.servings > 0);
          return { ...d, food: { ...d.food, [key]: list } };
        }),
      addWater: (delta, date) =>
        update((d) => {
          const key = day(date);
          return { ...d, water: { ...d.water, [key]: Math.max(0, (d.water[key] ?? 0) + delta) } };
        }),
      logWeight: (kg, date) =>
        update((d) => {
          const key = day(date);
          const weights = [...d.weights.filter((w) => w.date !== key), { date: key, kg }].sort((a, b) => a.date.localeCompare(b.date));
          return { ...d, weights };
        }),
      removeWeight: (date) => update((d) => ({ ...d, weights: d.weights.filter((w) => w.date !== date) })),
      logBp: (sys, dia) => update((d) => ({ ...d, bp: [{ at: Date.now(), sys, dia }, ...d.bp] })),
      logGlucose: (mgdl, timing) => update((d) => ({ ...d, glucose: [{ at: Date.now(), mgdl, timing }, ...d.glucose] })),
      logKicks: (kicks, minutes) => update((d) => ({ ...d, kicks: [{ at: Date.now(), kicks, minutes }, ...d.kicks] })),
      removeEntry: (kind, at) => update((d) => ({ ...d, [kind]: (d[kind] as { at: number }[]).filter((e) => e.at !== at) })),
      toggleScreening: (id) =>
        update((d) => ({
          ...d,
          doneScreenings: d.doneScreenings.includes(id) ? d.doneScreenings.filter((x) => x !== id) : [...d.doneScreenings, id],
        })),
      acceptTerms: () => update((d) => ({ ...d, consent: { ...d.consent, termsAt: Date.now() } })),
      setAiConsent: (agreed) => update((d) => ({ ...d, consent: { ...d.consent, aiAt: agreed ? Date.now() : null } })),
      replaceAll: (next) => setData({ ...EMPTY, ...next, consent: { ...EMPTY.consent, ...next.consent } }),
      resetAll: () => update(() => EMPTY),
    };
  }, [data, ready, today, update]);

  return <PregnancyContext.Provider value={value}>{children}</PregnancyContext.Provider>;
}

export function usePregnancy() {
  const v = useContext(PregnancyContext);
  if (!v) throw new Error("usePregnancy must be used inside PregnancyProvider");
  return v;
}
