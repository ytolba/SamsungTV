import React from "react";
import { Platform, View } from "react-native";
import { Text } from "../components/Text";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { usePalette } from "../contexts/AppearanceContext";
import { usePregnancy } from "../contexts/PregnancyContext";
import { layout, radius } from "../theme/theme";
import TodayScreen from "../screens/TodayScreen";
import CanIScreen from "../screens/CanIScreen";
import NutrientsScreen from "../screens/NutrientsScreen";
import MarkersScreen from "../screens/MarkersScreen";
import ProfileScreen from "../screens/ProfileScreen";
import OnboardingScreen from "../screens/OnboardingScreen";
import OnboardingFlow from "../onboarding/OnboardingFlow";
import PaywallScreen from "../screens/PaywallScreen";
import LegalScreen from "../screens/LegalScreen";
import AskScreen from "../screens/AskScreen";
import ScanScreen from "../screens/ScanScreen";
import AccountScreen from "../screens/AccountScreen";
import { useAccount } from "../contexts/AccountContext";
import { useSubscription } from "../contexts/SubscriptionContext";
import SafetyDetailScreen from "../screens/SafetyDetailScreen";
import NutrientDetailScreen from "../screens/NutrientDetailScreen";
import AddFoodScreen from "../screens/AddFoodScreen";
import KickCounterScreen from "../screens/KickCounterScreen";
import ScienceScreen from "../screens/ScienceScreen";

export type TabParamList = { Today: undefined; CanI: undefined; Nutrients: undefined; Markers: undefined; Profile: undefined };

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createStackNavigator();

const TABS: Record<keyof TabParamList, { label: string; icon: [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap] }> = {
  Today: { label: "Today", icon: ["heart", "heart-outline"] },
  CanI: { label: "Can I?", icon: ["shield-checkmark", "shield-checkmark-outline"] },
  Nutrients: { label: "Nutrients", icon: ["nutrition", "nutrition-outline"] },
  Markers: { label: "Markers", icon: ["pulse", "pulse-outline"] },
  Profile: { label: "Profile", icon: ["person", "person-outline"] },
};

function Tabs() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: layout.tabBarHeight + insets.bottom,
          paddingBottom: insets.bottom + 6,
          paddingTop: 8,
          backgroundColor: p.surface,
          borderTopColor: p.border,
          ...(Platform.OS === "android" ? { elevation: 8 } : {}),
        },
        tabBarLabel: ({ focused }) => (
          <Text style={{ color: focused ? p.text : p.textSoft, fontSize: 10, fontWeight: focused ? "800" : "500", marginTop: 2 }} numberOfLines={1}>
            {TABS[route.name].label}
          </Text>
        ),
        tabBarIcon: ({ focused }) => (
          <View style={{ width: 44, height: 28, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: focused ? p.accent : "transparent" }}>
            <Ionicons name={TABS[route.name].icon[focused ? 0 : 1]} size={19} color={focused ? p.onAccent : p.textSoft} />
          </View>
        ),
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="CanI" component={CanIScreen} />
      <Tab.Screen name="Nutrients" component={NutrientsScreen} />
      <Tab.Screen name="Markers" component={MarkersScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function EditProfile({ navigation }: any) {
  return <OnboardingScreen onBack={() => navigation.goBack()} onDone={() => navigation.goBack()} />;
}

/**
 * Gate order: onboarding (profile + accepted disclaimer) → paywall (premium
 * entitlement) → the app. Legal documents are reachable from every stage.
 */
export default function AppNavigator() {
  const p = usePalette();
  const { ready, profile, data } = usePregnancy();
  const account = useAccount();
  const sub = useSubscription();
  const onboarded = !!profile && !!data.consent.termsAt;
  const checkingSubscription = onboarded && sub.status === "loading";
  if (!ready || !account.ready || checkingSubscription) return <View style={{ flex: 1, backgroundColor: p.background }} />;
  return (
    <Stack.Navigator
      // headerMode "float" (already the iOS default) also stops the web build from
      // letting a long screen grow the whole page, which pushed Ask's composer off-screen.
      screenOptions={{ headerShown: false, headerMode: "float", cardStyle: { backgroundColor: p.background } }}
    >
      {!onboarded ? (
        <Stack.Screen name="Onboarding" component={OnboardingFlow} />
      ) : !sub.isPremium ? (
        <Stack.Screen name="Paywall" component={PaywallScreen} />
      ) : (
        <>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="SafetyDetail" component={SafetyDetailScreen} />
          <Stack.Screen name="NutrientDetail" component={NutrientDetailScreen} />
          <Stack.Screen name="AddFood" component={AddFoodScreen} options={{ presentation: "modal" }} />
          <Stack.Screen name="KickCounter" component={KickCounterScreen} />
          <Stack.Screen name="EditProfile" component={EditProfile} />
          <Stack.Screen name="Science" component={ScienceScreen} />
          <Stack.Screen name="Ask" component={AskScreen} />
          <Stack.Screen name="Scan" component={ScanScreen} options={{ presentation: "modal" }} />
          <Stack.Screen name="Account" component={AccountScreen} />
        </>
      )}
      <Stack.Screen name="Legal" component={LegalScreen} />
    </Stack.Navigator>
  );
}
