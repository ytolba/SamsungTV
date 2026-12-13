import React from "react";
import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { Text } from "./Text";
import { usePalette } from "../contexts/AppearanceContext";
import { type } from "../theme/theme";

/**
 * The mark is one soft heart. Nothing to decode: expecting mothers have enough
 * on their minds. The app icon is a cream heart on blush (scripts/generate-icons.js);
 * in the app the heart is rose on the page.
 */
export const HEART_PATH =
  "M50 84C24 67 10 52 10 35C10 22 20 13 32 13C40 13 46 17 50 24C54 17 60 13 68 13C80 13 90 22 90 35C90 52 76 67 50 84Z";

/** App-icon colours, kept in one place so screens can echo the icon. */
export const ICON_COLORS = { tile: "#E8A598", heart: "#FFF8F1" } as const;

export function MommyMark({ size = 36, color }: { size?: number; color?: string }) {
  const p = usePalette();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="StrictMommy">
      <Path d={HEART_PATH} fill={color ?? p.accentDim} />
    </Svg>
  );
}

/** The app icon as a component: cream heart on a blush tile. */
export function MommyTile({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="StrictMommy">
      <Rect x={0} y={0} width={100} height={100} rx={22.5} fill={ICON_COLORS.tile} />
      <Path d={HEART_PATH} fill={ICON_COLORS.heart} transform="translate(20 20) scale(0.6)" />
    </Svg>
  );
}

/** Wordmark: "Strict" upright, "Mommy" in italic rose. */
export function Brand({ size = 34 }: { size?: number }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: size * 0.28 }}>
      <MommyMark size={size} />
      <Text style={{ fontFamily: type.display, fontSize: size * 0.78, color: p.text, letterSpacing: -0.3 }}>
        Strict<Text style={{ fontFamily: type.displayItalic, color: p.accentText }}>Mommy</Text>
      </Text>
    </View>
  );
}
