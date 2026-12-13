import type { AppData } from "../contexts/PregnancyContext";
import { apiFetch } from "./api";

/** Encrypted cloud backup of the whole local document (see worker PUT /v1/backup). */

export function uploadBackup(token: string, data: AppData, force = false) {
  return apiFetch<{ ok: true; serverUpdatedAt: number }>("/v1/backup", {
    method: "PUT",
    token,
    body: { data, clientUpdatedAt: data.updatedAt || Date.now(), force },
  });
}

export async function downloadBackup(token: string): Promise<{ data: AppData; clientUpdatedAt: number; serverUpdatedAt: number }> {
  const res = await apiFetch<{ data: AppData; clientUpdatedAt: number; serverUpdatedAt: number }>("/v1/backup", { token });
  if (!res?.data || (res.data as { version?: number }).version !== 1) throw new Error("This backup is from a newer version of StrictMommy. Update the app, then try again.");
  return res;
}

export function deleteBackup(token: string) {
  return apiFetch<{ ok: true }>("/v1/backup", { method: "DELETE", token });
}
