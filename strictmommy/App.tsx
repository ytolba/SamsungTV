import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AppNavigator";
import { AppearanceProvider, useAppearance } from "./src/contexts/AppearanceContext";
import { PregnancyProvider } from "./src/contexts/PregnancyContext";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Root() {
  const { palette, resolvedMode } = useAppearance();
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  const base = resolvedMode === "dark" ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: palette.background, card: palette.surface, text: palette.text, border: palette.border, primary: palette.accentText },
  };
  return (
    <NavigationContainer theme={navTheme} documentTitle={{ formatter: () => "StrictMommy" }}>
      <StatusBar style={resolvedMode === "dark" ? "light" : "dark"} />
      <AppNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppearanceProvider>
          <PregnancyProvider>
            <Root />
          </PregnancyProvider>
        </AppearanceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
