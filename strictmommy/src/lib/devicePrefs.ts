import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Settings that belong to this phone rather than her data (they aren't backed
 * up): notification choices, mostly.
 */
export type DevicePrefs = { weeklyUpdates: boolean };
const KEY = "strictmommy:device:v1";
const DEFAULTS: DevicePrefs = { weeklyUpdates: false };

let cache: DevicePrefs | null = null;
const listeners = new Set<(p: DevicePrefs) => void>();

async function load(): Promise<DevicePrefs> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = { ...DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<DevicePrefs>) : {}) };
  } catch {
    cache = { ...DEFAULTS };
  }
  return cache;
}

export function useDevicePrefs(): [DevicePrefs | null, (patch: Partial<DevicePrefs>) => void] {
  const [prefs, setPrefs] = useState<DevicePrefs | null>(cache);
  useEffect(() => {
    let alive = true;
    load().then((p) => alive && setPrefs(p));
    listeners.add(setPrefs);
    return () => {
      alive = false;
      listeners.delete(setPrefs);
    };
  }, []);
  const update = useCallback((patch: Partial<DevicePrefs>) => {
    const next = { ...(cache ?? DEFAULTS), ...patch };
    cache = next;
    listeners.forEach((l) => l(next));
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return [prefs, update];
}
