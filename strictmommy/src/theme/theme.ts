import { Platform } from "react-native";

/**
 * StrictMommy design tokens.
 *
 * Same system as StrictlyFuel (the page is the brand colour, cards lift off
 * it, one light accent fill) with the green/lime swapped for plum/blush.
 *
 *   - `text` / `textSoft` are the ONLY text colours on page and card surfaces.
 *   - `onAccent` is the ONLY text/icon colour on the blush accent fill.
 *   - `accentText` is the accent to use for text and icons on the page.
 *
 * Screens never read a palette directly: they build styles with
 * `useThemedStyles(palette => StyleSheet.create(...))` so light and dark mode
 * work on every platform.
 */
export const lightPalette = {
  ink: "#4A1E3D",
  background: "#F6ECE6",
  surface: "#FFF8F3",
  surfaceMuted: "#EFDFD8",
  accent: "#F2A7B8",
  accentDim: "#E58CA1",
  accentText: "#9A2E58",
  onAccent: "#2A0E20",
  text: "#2E1428",
  textSoft: "#6E5566",
  muted: "#8F7A87",
  border: "#E2CFC8",
  borderStrong: "#C9B0AA",
  good: "#23794A",
  goodSurface: "#DCEFDF",
  caution: "#9A6200",
  cautionSurface: "#F7E7C4",
  danger: "#B3342F",
  dangerSurface: "#F7D9D5",
  info: "#3B5BA8",
  infoSurface: "#DCE4F6",
  inverseText: "#FFF8F3",
  scrim: "rgba(20,6,16,0.6)",
} as const;

export const darkPalette = {
  ink: "#1A0A16",
  background: "#2A1424",
  surface: "#3A1E33",
  surfaceMuted: "#4A2842",
  accent: "#F6B3C2",
  accentDim: "#E08FA3",
  accentText: "#F6B3C2",
  onAccent: "#2A0E20",
  text: "#FBEDEA",
  textSoft: "#CDB5C2",
  muted: "#9C8394",
  border: "#563250",
  borderStrong: "#6E4266",
  good: "#86D59B",
  goodSurface: "#1F3A2A",
  caution: "#F2C46B",
  cautionSurface: "#43341A",
  danger: "#FF8F86",
  dangerSurface: "#4A1F22",
  info: "#9DB6F2",
  infoSurface: "#26304C",
  inverseText: "#FFF8F3",
  scrim: "rgba(10,2,8,0.72)",
} as const;

export type ColorKey = keyof typeof darkPalette;
export type Palette = { [K in ColorKey]: string };

export const radius = { small: 8, medium: 12, large: 16, xlarge: 22, pill: 999 } as const;

export const type = { sans: "System", mono: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }) } as const;

export const layout = { tabBarHeight: 70 } as const;
