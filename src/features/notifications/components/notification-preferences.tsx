"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { saveNotificationPreference } from "@/features/notifications/client";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PREFERENCES_NOTE,
} from "@/features/notifications/constants";
import { formatNotificationCategory } from "@/features/notifications/format";
import type {
  NotificationCategory,
  NotificationPreferenceInput,
  NotificationPreferenceView,
} from "@/features/notifications/types";

type NotificationPreferencesProps = {
  preferences: NotificationPreferenceView[];
  emailConfigured: boolean;
};

function preferenceKey(category: NotificationCategory, channel: "IN_APP" | "EMAIL"): string {
  return `${category}:${channel}`;
}

function toInput(preference: NotificationPreferenceView): NotificationPreferenceInput {
  return {
    category: preference.category,
    channel: preference.channel,
    enabled: preference.enabled,
    quietHoursStart: preference.quietHoursStart,
    quietHoursEnd: preference.quietHoursEnd,
  };
}

export function NotificationPreferences({
  preferences,
  emailConfigured,
}: NotificationPreferencesProps) {
  const router = useRouter();
  const saved = new Map(
    preferences.map((preference) => [
      preferenceKey(preference.category, preference.channel as "IN_APP" | "EMAIL"),
      preference,
    ]),
  );
  const [draft, setDraft] = useState<Record<string, NotificationPreferenceView>>(() =>
    Object.fromEntries(
      preferences
        .filter((preference) => preference.channel !== "PUSH")
        .map((preference) => [
          preferenceKey(preference.category, preference.channel as "IN_APP" | "EMAIL"),
          preference,
        ]),
    ),
  );
  const [busyCategory, setBusyCategory] = useState<NotificationCategory | null>(null);

  function get(category: NotificationCategory, channel: "IN_APP" | "EMAIL") {
    return draft[preferenceKey(category, channel)] ?? saved.get(preferenceKey(category, channel));
  }

  function update(
    category: NotificationCategory,
    channel: "IN_APP" | "EMAIL",
    patch: Partial<NotificationPreferenceView>,
  ) {
    const key = preferenceKey(category, channel);
    setDraft((current) => {
      const existing = current[key];
      if (!existing) return current;
      return { ...current, [key]: { ...existing, ...patch } };
    });
  }

  function isDirty(category: NotificationCategory): boolean {
    return (["IN_APP", "EMAIL"] as const).some((channel) => {
      const current = get(category, channel);
      const original = saved.get(preferenceKey(category, channel));
      return (
        current !== undefined &&
        original !== undefined &&
        (current.enabled !== original.enabled ||
          current.quietHoursStart !== original.quietHoursStart ||
          current.quietHoursEnd !== original.quietHoursEnd)
      );
    });
  }

  function quietHoursIncomplete(category: NotificationCategory): boolean {
    const email = get(category, "EMAIL");
    if (!email?.enabled) return false;
    return Boolean(email.quietHoursStart) !== Boolean(email.quietHoursEnd);
  }

  function hasSavedPreference(category: NotificationCategory): boolean {
    return (["IN_APP", "EMAIL"] as const).some((channel) => get(category, channel)?.saved);
  }

  async function saveCategory(category: NotificationCategory) {
    const inApp = get(category, "IN_APP");
    const email = get(category, "EMAIL");
    if (!inApp || !email || quietHoursIncomplete(category)) return;

    setBusyCategory(category);
    try {
      await saveNotificationPreference(toInput(inApp));
      if (emailConfigured) await saveNotificationPreference(toInput(email));
      toast.success(`${formatNotificationCategory(category)} preferences saved.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save preferences.");
    } finally {
      setBusyCategory(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Notification preferences</CardTitle>
        <CardDescription>
          {NOTIFICATION_PREFERENCES_NOTE} {emailConfigured ? "" : "Email is currently unavailable because no provider is configured."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {NOTIFICATION_CATEGORIES.map((category) => {
          const inApp = get(category, "IN_APP");
          const email = get(category, "EMAIL");
          if (!inApp || !email) return null;

          const headingId = `notification-category-${category.toLowerCase()}`;
          const invalidQuietHours = quietHoursIncomplete(category);
          const busy = busyCategory === category;

          return (
            <form
              key={category}
              className="rounded-lg border border-border/70 bg-muted/20 p-4"
              aria-labelledby={headingId}
              onSubmit={(event) => {
                event.preventDefault();
                void saveCategory(category);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id={headingId} className="text-sm font-semibold">
                  {formatNotificationCategory(category)}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isDirty(category)
                    ? "Unsaved changes"
                    : hasSavedPreference(category)
                      ? "Saved preferences"
                      : "Default preferences"}
                </p>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-end">
                <FormField
                  label="In-app"
                  htmlFor={`${headingId}-in-app`}
                  hint="Updates appear in this workspace."
                >
                  <div className="flex h-10 items-center gap-2">
                    <Checkbox
                      id={`${headingId}-in-app`}
                      checked={inApp.enabled}
                      onChange={(event) => update(category, "IN_APP", { enabled: event.target.checked })}
                    />
                    <span className="text-sm text-muted-foreground">Enabled</span>
                  </div>
                </FormField>

                <FormField
                  label="Email"
                  htmlFor={`${headingId}-email`}
                  hint={emailConfigured ? "Generic subject and body only." : "Provider not configured."}
                >
                  <div className="flex h-10 items-center gap-2">
                    <Checkbox
                      id={`${headingId}-email`}
                      checked={email.enabled}
                      disabled={!emailConfigured}
                      onChange={(event) => update(category, "EMAIL", { enabled: event.target.checked })}
                    />
                    <span className="text-sm text-muted-foreground">Enabled</span>
                  </div>
                </FormField>

                <div className="grid grid-cols-2 gap-2">
                  <FormField label="Quiet from" htmlFor={`${headingId}-quiet-start`}>
                    <Input
                      id={`${headingId}-quiet-start`}
                      type="time"
                      value={email.quietHoursStart ?? ""}
                      disabled={!emailConfigured || !email.enabled}
                      aria-invalid={invalidQuietHours}
                      onChange={(event) =>
                        update(category, "EMAIL", {
                          quietHoursStart: event.target.value || null,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="Quiet until" htmlFor={`${headingId}-quiet-end`}>
                    <Input
                      id={`${headingId}-quiet-end`}
                      type="time"
                      value={email.quietHoursEnd ?? ""}
                      disabled={!emailConfigured || !email.enabled}
                      aria-invalid={invalidQuietHours}
                      onChange={(event) =>
                        update(category, "EMAIL", {
                          quietHoursEnd: event.target.value || null,
                        })
                      }
                    />
                  </FormField>
                </div>

                <Button type="submit" variant="outline" disabled={busy || invalidQuietHours}>
                  {busy ? "Saving…" : "Save"}
                </Button>
              </div>
              {invalidQuietHours ? (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  Set both quiet-hour times or clear both fields.
                </p>
              ) : null}
            </form>
          );
        })}
      </CardContent>
    </Card>
  );
}
