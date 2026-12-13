import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { usePregnancy } from "../contexts/PregnancyContext";
import { useAccount } from "../contexts/AccountContext";
import { ApiError, apiConfigured } from "./api";
import { uploadBackup } from "./backup";
import { useDevicePrefs } from "./devicePrefs";
import { scheduleWeeklyUpdates } from "./notifications";

/**
 * Invisible helpers that run while the app is open:
 *  - Auto-backup: a few seconds after a change, if backup is on.
 *  - Weekly baby updates: tops up the next 8 weekly notifications, if on.
 */
export function BackgroundTasks() {
  const { data, ready } = usePregnancy();
  const account = useAccount();
  const [devicePrefs] = useDevicePrefs();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(data);
  latest.current = data;

  const { backupEnabled, lastBackupAt, backupConflict } = account.prefs;
  useEffect(() => {
    if (!ready || !account.ready || !backupEnabled || backupConflict || !apiConfigured()) return;
    if (!data.profile || data.updatedAt <= (lastBackupAt ?? 0)) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const token = await account.getToken();
      if (!token) return; // offline: try again on the next change or app open
      try {
        await uploadBackup(token, latest.current);
        account.markBackedUp(Date.now());
      } catch (e) {
        if (e instanceof ApiError && e.code === "newer_backup") account.markBackupConflict(true);
      }
    }, 4000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, account.ready, backupEnabled, backupConflict, lastBackupAt, data.updatedAt, data.profile]);

  const dueDate = data.profile?.dueDate;
  const babyName = data.profile?.babyName;
  const weekly = devicePrefs?.weeklyUpdates;
  useEffect(() => {
    if (!weekly || !dueDate) return;
    const run = () => scheduleWeeklyUpdates(dueDate, babyName).catch(() => undefined);
    run();
    const sub = AppState.addEventListener("change", (s) => s === "active" && run());
    return () => sub.remove();
  }, [weekly, dueDate, babyName]);

  return null;
}
