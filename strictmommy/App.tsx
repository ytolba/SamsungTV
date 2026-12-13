import React, { useEffect } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Fraunces_600SemiBold_Italic } from "@expo-google-fonts/fraunces/600SemiBold_Italic";
import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular";
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AppNavigator";
import { AppearanceProvider, useAppearance } from "./src/contexts/AppearanceContext";
import { PregnancyProvider } from "./src/contexts/PregnancyContext";
import { AccountProvider } from "./src/contexts/AccountContext";
import { SubscriptionProvider } from "./src/contexts/SubscriptionContext";
import { BackgroundTasks } from "./src/lib/BackgroundTasks";
import { navigationRef } from "./src/navigation/navigationRef";
import { type } from "./src/theme/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Root() {
  const { palette, resolvedMode } = useAppearance();
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  // Hold on the splash colour until the brand fonts are in, so nothing flashes in the system font.
  if (!ready) return <View style={{ flex: 1, backgroundColor: palette.background }} />;

  const base = resolvedMode === "dark" ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: palette.background, card: palette.surface, text: palette.text, border: palette.border, primary: palette.accentText },
    fonts: {
      regular: { fontFamily: type.regular, fontWeight: "400" as const },
      medium: { fontFamily: type.medium, fontWeight: "600" as const },
      bold: { fontFamily: type.bold, fontWeight: "700" as const },
      heavy: { fontFamily: type.heavy, fontWeight: "800" as const },
    },
  };
  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} documentTitle={{ formatter: () => "StrictMommy" }}>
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
            <AccountProvider>
              <SubscriptionProvider>
                <BackgroundTasks />
                <Root />
              </SubscriptionProvider>
            </AccountProvider>
          </PregnancyProvider>
        </AppearanceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
