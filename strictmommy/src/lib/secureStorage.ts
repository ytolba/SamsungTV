import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

/**
 * Small secrets (the device secret and session token) go in the iOS Keychain /
 * Android Keystore via expo-secure-store. The web preview has no secure store,
 * so it falls back to AsyncStorage (localStorage), which is fine for a preview.
 */
const useSecure = Platform.OS === "ios" || Platform.OS === "android";

export async function secureGet(key: string): Promise<string | null> {
  try {
    return useSecure ? await SecureStore.getItemAsync(key) : await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function secureSet(key: string, value: string | null): Promise<void> {
  try {
    if (value === null) {
      if (useSecure) await SecureStore.deleteItemAsync(key);
      else await AsyncStorage.removeItem(key);
    } else if (useSecure) {
      await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
    } else {
      await AsyncStorage.setItem(key, value);
    }
  } catch {
    // Storage full or unavailable: the app keeps working offline.
  }
}
