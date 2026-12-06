"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellOff, Check, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { sendNotificationAction } from "@/features/notifications/client";
import {
  formatNotificationCategory,
  formatNotificationChannel,
  formatNotificationCount,
} from "@/features/notifications/format";
import type { NotificationItem } from "@/features/notifications/types";
import { formatDateTime } from "@/lib/date";

type NotificationListProps = {
  items: NotificationItem[];
  timeZone: string;
};

export function NotificationList({ items, timeZone }: NotificationListProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function runAction(id: string, action: "read" | "dismiss") {
    setBusyId(id);
    try {
      await sendNotificationAction(id, action);
      toast.success(action === "read" ? "Notification marked as read." : "Notification dismissed.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update the notification.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <BellOff aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <p className="font-medium">No notifications in this view</p>
            <p className="text-sm text-muted-foreground">
              Save reminders, revisions, follow-ups, or AI results to generate in-app updates.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul aria-label="Notifications" className="space-y-3">
      {items.map((item) => {
        const unread = item.status === "SENT" && !item.readAt;
        const busy = busyId === item.id;
        const timestamp = item.sentAt ?? item.createdAt;

        return (
          <li key={item.id}>
            <Card className={unread ? "border-primary/40 bg-primary/[0.03]" : undefined}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {unread ? <Badge>New</Badge> : <Badge variant="secondary">Read</Badge>}
                    <Badge variant="outline">{formatNotificationCategory(item.category)}</Badge>
                    <Badge variant="outline">{formatNotificationChannel(item.channel)}</Badge>
                    {item.count > 1 ? (
                      <Badge variant="secondary">
                        {formatNotificationCount(item.count, "source")}
                      </Badge>
                    ) : null}
                  </div>
                  <h2 className="text-base font-semibold tracking-tight">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{formatDateTime(timestamp, timeZone)}</span>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 rounded-md font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Open related record
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {unread ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void runAction(item.id, "read")}
                      aria-label={`Mark read: ${item.title}`}
                    >
                      <Check aria-hidden="true" className="h-4 w-4" />
                      Mark read
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void runAction(item.id, "dismiss")}
                    aria-label={`Dismiss: ${item.title}`}
                  >
                    <BellOff aria-hidden="true" className="h-4 w-4" />
                    Dismiss
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
