import { BP_THRESHOLDS, GLUCOSE_TARGETS, HEMOGLOBIN_MIN } from "../data/timeline";
import type { Trimester } from "./pregnancy";

export type Flag = { level: "ok" | "watch" | "urgent"; message: string };

export function bloodPressureFlag(sys: number, dia: number): Flag {
  if (sys >= BP_THRESHOLDS.severeSys || dia >= BP_THRESHOLDS.severeDia)
    return { level: "urgent", message: "Severe range. Call your provider or go to labour & delivery now, especially if you have a headache, vision changes or pain under your ribs." };
  if (sys >= BP_THRESHOLDS.elevatedSys || dia >= BP_THRESHOLDS.elevatedDia)
    return { level: "watch", message: "High for pregnancy (140/90 or above). Rest 15 minutes and recheck. If it's still high, call your provider today." };
  return { level: "ok", message: "In the normal range for pregnancy." };
}

export type GlucoseTiming = "fasting" | "oneHour" | "twoHour";

export const GLUCOSE_LABEL: Record<GlucoseTiming, string> = { fasting: "Fasting", oneHour: "1 h after meal", twoHour: "2 h after meal" };

export function glucoseFlag(mgdl: number, timing: GlucoseTiming): Flag {
  const target = GLUCOSE_TARGETS[timing];
  if (mgdl >= target) return { level: "watch", message: `At or above the ${GLUCOSE_LABEL[timing].toLowerCase()} target (under ${target} mg/dL). Share your log with your provider.` };
  if (mgdl < 60) return { level: "watch", message: "Low. Eat 15 g of fast carbs, then recheck in 15 minutes." };
  return { level: "ok", message: `Within target (under ${target} mg/dL).` };
}

export function hemoglobinFlag(gdl: number, trimester: Trimester): Flag {
  const min = HEMOGLOBIN_MIN[trimester];
  if (gdl < min) return { level: "watch", message: `Below ${min} g/dL suggests anemia for trimester ${trimester}. Ask about iron and ferritin.` };
  return { level: "ok", message: "In the normal range." };
}

/**
 * Kick counting ("count to 10"): most babies reach 10 movements well within
 * 2 hours. Taking longer than usual, or 2 hours without reaching 10, is a
 * reason to call your provider. Don't wait until the next day.
 */
export function kickSessionFlag(kicks: number, minutes: number): Flag {
  if (kicks >= 10) return { level: "ok", message: `10 movements in ${Math.max(1, Math.round(minutes))} min.` };
  if (minutes >= 120) return { level: "urgent", message: "Fewer than 10 movements in 2 hours. Call your provider or labour & delivery now." };
  return { level: "ok", message: "Keep counting while lying on your side." };
}
