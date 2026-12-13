import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { developmentForWeek } from "../data/timeline";
import { babySizeForWeek } from "../data/babySize";
import { addDays, lmpFromDueDate, parseDate } from "../logic/pregnancy";

/**
 * Local notifications only (no push server, no tokens leave the phone):
 *  - a reminder two days before a free trial ends (we promise this on the paywall);
 *  - optional weekly "your baby this week" updates.
 * Permission is asked only when she opts in, never at launch.
 */

const supported = Platform.OS === "ios" || Platform.OS === "android";
const WEEKLY_PREFIX = "weekly-";
const TRIAL_ID = "trial-reminder";

Notifications.setNotificationHandler?.({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } });
  return asked.granted;
}

export async function scheduleTrialReminder(trialDays: number): Promise<boolean> {
  if (!supported || trialDays < 3) return false;
  if (!(await ensurePermission())) return false;
  await Notifications.cancelScheduledNotificationAsync(TRIAL_ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: TRIAL_ID,
    content: {
      title: "Your StrictMommy trial ends in 2 days",
      body: "If you'd like to keep it, there's nothing to do. To cancel, go to Settings → Apple ID → Subscriptions.",
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: (trialDays - 2) * 86_400, repeats: false },
  });
  return true;
}

/** Schedules the next 8 weekly updates on the day each new week starts, at 9am local time. */
export async function scheduleWeeklyUpdates(dueDate: string, babyName?: string): Promise<boolean> {
  if (!supported) return false;
  if (!(await ensurePermission())) return false;
  await cancelWeeklyUpdates();
  const lmp = lmpFromDueDate(parseDate(dueDate));
  const now = Date.now();
  let scheduled = 0;
  for (let week = 4; week <= 41 && scheduled < 8; week++) {
    const d = addDays(lmp, week * 7);
    const at = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 9, 0, 0);
    if (at.getTime() <= now) continue;
    const size = babySizeForWeek(week);
    const stage = developmentForWeek(week);
    await Notifications.scheduleNotificationAsync({
      identifier: `${WEEKLY_PREFIX}${week}`,
      content: {
        title: `Week ${week}: ${babyName || "Baby"} is the size of ${/^[aeiou]/i.test(size.thing) ? "an" : "a"} ${size.thing} ${size.emoji}`,
        body: `${stage.headline}. See what to eat this week.`,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
    scheduled++;
  }
  return scheduled > 0;
}

export async function cancelWeeklyUpdates(): Promise<void> {
  if (!supported) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier.startsWith(WEEKLY_PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}
