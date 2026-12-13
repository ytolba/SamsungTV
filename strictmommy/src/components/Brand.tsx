import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { usePalette } from "../contexts/AppearanceContext";

/**
 * StrictMommy mark: the Strictly lightning-cut shape softened into a crescent
 * cradling a small circle (the baby), drawn as one solid silhouette.
 */
export function MommyMark({ size = 36, color }: { size?: number; color?: string }) {
  const p = usePalette();
  const fill = color ?? p.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 6a44 44 0 1 0 0 88a44 44 0 0 0 0-88zm0 12a32 32 0 0 1 30 21H62a14 14 0 0 0-24 0H20A32 32 0 0 1 50 18zM18 51h20a12 12 0 0 0 24 0h20A32 32 0 0 1 18 51z" fill={fill} />
      <Circle cx="50" cy="46" r="7" fill={fill} />
    </Svg>
  );
}

export function Brand({ size = 34, color }: { size?: number; color?: string }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <MommyMark size={size} color={color} />
      <Text style={{ color: color ?? p.text, fontWeight: "700", fontSize: size * 0.5, letterSpacing: 2.4 }}>STRICTMOMMY</Text>
    </View>
  );
}
