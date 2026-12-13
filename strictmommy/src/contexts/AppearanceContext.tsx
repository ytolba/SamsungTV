import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { darkPalette, lightPalette, type Palette } from "../theme/theme";

export type AppearanceMode = "system" | "light" | "dark";

type AppearanceContextValue = {
  mode: AppearanceMode;
  resolvedMode: "light" | "dark";
  palette: Palette;
  setMode: (mode: AppearanceMode) => void;
};

const STORAGE_KEY = "strictmommy:appearance:v1";
const AppearanceContext = createContext<AppearanceContextValue | undefined>(undefined);

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const systemMode = useColorScheme();
  const [mode, setModeState] = useState<AppearanceMode>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "light" || saved === "dark" || saved === "system") setModeState(saved);
      })
      .catch(() => undefined);
  }, []);

  const setMode = (next: AppearanceMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  };

  const resolvedMode: "light" | "dark" = mode === "system" ? (systemMode === "dark" ? "dark" : "light") : mode;
  const value = useMemo<AppearanceContextValue>(
    () => ({ mode, resolvedMode, palette: resolvedMode === "light" ? lightPalette : darkPalette, setMode }),
    [mode, resolvedMode]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("useAppearance must be used inside AppearanceProvider");
  return value;
}

export function usePalette() {
  return useAppearance().palette;
}

/** Builds a StyleSheet from the active palette, rebuilt only when it changes. */
export function useThemedStyles<T>(factory: (palette: Palette) => T): T {
  const palette = usePalette();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => factory(palette), [palette]);
}
