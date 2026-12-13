import React from "react";
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps, type TextStyle } from "react-native";
import { type } from "../theme/theme";

/**
 * Drop-in Text / TextInput that apply the brand fonts.
 *
 * Custom fonts on Android ignore `fontWeight`, so instead of a weight we pick
 * the matching Nunito file. An explicit `fontFamily` (e.g. the Fraunces
 * display face) is kept as is.
 */
const BY_WEIGHT: Record<string, string> = {
  "100": type.regular, "200": type.regular, "300": type.regular, "400": type.regular, normal: type.regular,
  "500": type.medium, "600": type.medium,
  "700": type.bold, bold: type.bold,
  "800": type.heavy, "900": type.heavy,
};

function withFont(style: TextProps["style"]) {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const { fontWeight, fontFamily, ...rest } = flat;
  const family = fontFamily && fontFamily !== "System" ? fontFamily : BY_WEIGHT[String(fontWeight ?? "400")] ?? type.regular;
  return [rest, { fontFamily: family }];
}

export const Text = React.forwardRef<React.ElementRef<typeof RNText>, TextProps>(function Text({ style, ...props }, ref) {
  return <RNText ref={ref} {...props} style={withFont(style)} />;
});

export const TextInput = React.forwardRef<React.ElementRef<typeof RNTextInput>, TextInputProps>(function TextInput({ style, ...props }, ref) {
  return <RNTextInput ref={ref} {...props} style={withFont(style)} />;
});
