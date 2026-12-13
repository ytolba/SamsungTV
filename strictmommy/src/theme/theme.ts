import { Platform } from "react-native";

/**
 * StrictMommy design tokens.
 *
 * Built for expecting mothers: warm cream paper, a soft rose-peach accent and
 * a sage secondary, with deep plum ink instead of black. The feel is calm and
 * nurturing, but still confident: "strict" about what matters, gentle in tone.
 * Same system as StrictlyFuel (cards lift off the page, one light accent fill).
 *
 * Contrast (WCAG): every text/background pair below is at least 4.5:1 in both
 * modes; `onAccent` on `accent` is about 8.6:1.
 *
 *   - `text` / `textSoft` are the only text colours on page and card surfaces.
 *   - `onAccent` is the only text/icon colour on the rose accent fill.
 *   - `accentText` is the accent for text and icons on the page.
 *
 * Screens build styles with `useThemedStyles(palette => ...)` so both modes
 * work on every platform.
 */
export const lightPalette = {
  ink: "#3B2433",
  background: "#FBF5EF",
  surface: "#FFFCF8",
  surfaceMuted: "#F4E8E0",
  accent: "#EFB3A6",
  accentDim: "#E39A8B",
  accentText: "#A3405A",
  onAccent: "#3A1A26",
  sage: "#9DB8A2",
  sageSurface: "#E6EFE6",
  text: "#3B2433",
  textSoft: "#6F5A66",
  muted: "#7E6874",
  border: "#EDDDD3",
  borderStrong: "#D9C3B7",
  good: "#2F7550",
  goodSurface: "#E3F0E4",
  caution: "#8A5300",
  cautionSurface: "#FAEBD0",
  danger: "#B0363A",
  dangerSurface: "#FADFDB",
  info: "#3B5A96",
  infoSurface: "#E2E9F6",
  inverseText: "#FFFCF8",
  scrim: "rgba(40,16,30,0.55)",
} as const;

export const darkPalette = {
  ink: "#1B1017",
  background: "#25171F",
  surface: "#33222D",
  surfaceMuted: "#43303C",
  accent: "#F2B9AD",
  accentDim: "#D99A8D",
  accentText: "#F4BDB1",
  onAccent: "#3A1A26",
  sage: "#9DB8A2",
  sageSurface: "#2A3A2E",
  text: "#FBEFEA",
  textSoft: "#D6C3CB",
  muted: "#A8929D",
  border: "#4A3442",
  borderStrong: "#5F4555",
  good: "#8FD3A4",
  goodSurface: "#20382B",
  caution: "#F2C470",
  cautionSurface: "#433419",
  danger: "#FF9A90",
  dangerSurface: "#4C2226",
  info: "#A8BEF2",
  infoSurface: "#27304A",
  inverseText: "#FFFCF8",
  scrim: "rgba(10,4,8,0.72)",
} as const;

export type ColorKey = keyof typeof darkPalette;
export type Palette = { [K in ColorKey]: string };

/**
 * Typography: Fraunces, a soft, warm serif, for headings and the wordmark,
 * paired with Nunito, a rounded, friendly sans, for everything else. Loaded in
 * App.tsx; `components/Text.tsx` maps fontWeight onto the right Nunito file.
 */
export const type = {
  display: "Fraunces_600SemiBold",
  displayItalic: "Fraunces_600SemiBold_Italic",
  regular: "Nunito_400Regular",
  medium: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  heavy: "Nunito_800ExtraBold",
} as const;

export const radius = { small: 10, medium: 14, large: 20, xlarge: 26, pill: 999 } as const;

export const layout = { tabBarHeight: 70 } as const;

/** Soft, warm shadow for cards (native only; web gets a border). */
export const softShadow = Platform.select({
  ios: { shadowColor: "#6B3A4E", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 1 },
  default: {},
});
