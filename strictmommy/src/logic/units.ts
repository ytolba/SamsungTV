import { kgToLb, lbToKg } from "./pregnancy";

export type Units = "imperial" | "metric";

export function formatWeight(kg: number, units: Units, digits = 1): string {
  const v = units === "imperial" ? kgToLb(kg) : kg;
  const f = 10 ** digits;
  return `${Math.round(v * f) / f} ${units === "imperial" ? "lb" : "kg"}`;
}

export function formatWeightRange(range: [number, number], units: Units): string {
  const conv = (kg: number) => Math.round(units === "imperial" ? kgToLb(kg) : kg);
  return `${conv(range[0])}–${conv(range[1])} ${units === "imperial" ? "lb" : "kg"}`;
}

export function weightToKg(value: number, units: Units): number {
  return units === "imperial" ? lbToKg(value) : value;
}

export function formatGrams(g: number, units: Units): string {
  if (units === "metric") return g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g} g`;
  const oz = g / 28.3495;
  const lb = Math.floor(oz / 16);
  const rem = Math.round(oz - lb * 16);
  if (lb === 0) return `${Math.round(oz * 10) / 10} oz`;
  return rem === 16 ? `${lb + 1} lb` : `${lb} lb ${rem} oz`;
}

export function heightFromImperial(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54;
}

export function heightToImperial(cm: number): { feet: number; inches: number } {
  const total = Math.round(cm / 2.54);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

/** Parses MM/DD/YYYY (imperial) or DD/MM/YYYY (metric) into YYYY-MM-DD, or null. */
export function parseUserDate(text: string, units: Units): string | null {
  const m = text.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [month, day] = units === "imperial" ? [a, b] : [b, a];
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(y, month - 1, day);
  if (d.getMonth() !== month - 1) return null;
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatUserDate(iso: string, units: Units): string {
  const [y, m, d] = iso.split("-");
  return units === "imperial" ? `${m}/${d}/${y}` : `${d}/${m}/${y}`;
}

export function datePlaceholder(units: Units): string {
  return units === "imperial" ? "MM/DD/YYYY" : "DD/MM/YYYY";
}

export function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
