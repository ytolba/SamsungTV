import { createNavigationContainerRef } from "@react-navigation/native";

/** Lets non-screen code (link handlers, notifications) navigate. */
export const navigationRef = createNavigationContainerRef<any>();

export function navigate(name: string, params?: object) {
  if (navigationRef.isReady()) navigationRef.navigate(name, params);
}
