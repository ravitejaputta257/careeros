import type { NotificationPreferenceInput } from "@/features/notifications/types";

async function readApiError(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return payload?.error?.message ?? "Unable to complete the request.";
}

async function notificationFetch(path: string, init: RequestInit): Promise<void> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (!response.ok) throw new Error(await readApiError(response));
}

export async function sendNotificationAction(
  notificationId: string,
  action: "read" | "dismiss",
): Promise<void> {
  await notificationFetch(`/api/notifications/${notificationId}`, {
    method: "PATCH",
    body: JSON.stringify({ action }),
  });
}

export async function saveNotificationPreference(
  input: NotificationPreferenceInput,
): Promise<void> {
  await notificationFetch("/api/notifications/preferences", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
