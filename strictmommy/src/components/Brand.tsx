import React from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Text } from "./Text";
import { usePalette } from "../contexts/AppearanceContext";
import { type } from "../theme/theme";

/** The embrace: a rose crescent (mother) cradling a sage circle (baby). */
export const MARK_PATH = "M56.39 6.47A44 44 0 1 0 93.97 51.57A34 34 0 1 1 56.39 6.47Z";
export const MARK_BABY = { cx: 58, cy: 46, r: 14 } as const;

export function MommyMark({ size = 36, color, babyColor }: { size?: number; color?: string; babyColor?: string }) {
  const p = usePalette();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="StrictMommy">
      <Path d={MARK_PATH} fill={color ?? p.accentText} />
      <Circle {...MARK_BABY} fill={babyColor ?? p.sage} />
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
