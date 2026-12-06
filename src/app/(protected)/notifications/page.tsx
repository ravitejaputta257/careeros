import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NotificationFilters } from "@/features/notifications/components/notification-filters";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { NotificationPreferences } from "@/features/notifications/components/notification-preferences";
import { NOTIFICATION_NOTICE } from "@/features/notifications/constants";
import { parseNotificationQuery } from "@/features/notifications/query";
import { formatDateTime } from "@/lib/date";
import { requireUser } from "@/server/auth/session";
import { getNotificationSnapshot } from "@/server/notifications/notification-service";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Private in-app updates and notification preferences.",
};

type NotificationsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NotificationsPage({ searchParams }: NotificationsPageProps) {
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";
  const filters = parseNotificationQuery(await searchParams);
  const snapshot = await getNotificationSnapshot(user.id, filters, timeZone);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={snapshot.workspace ? "default" : "outline"}>
              {snapshot.workspace?.name ?? "No active workspace"}
            </Badge>
            <Badge variant="secondary">{snapshot.unreadCount} unread</Badge>
            <Badge variant={snapshot.emailConfigured ? "default" : "outline"}>
              {snapshot.emailConfigured ? "Email configured" : "Email unavailable"}
            </Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Notifications</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review grouped updates derived only from records you saved in CareerOS.
          </p>
        </div>
        <p className="text-xs text-muted-foreground sm:text-right">
          Updated {formatDateTime(snapshot.generatedAt, timeZone)}
        </p>
      </header>

      <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        {NOTIFICATION_NOTICE}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs text-muted-foreground">Unread in-app</p>
            <p className="text-2xl font-semibold">{snapshot.unreadCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs text-muted-foreground">Items in this view</p>
            <p className="text-2xl font-semibold">{snapshot.items.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs text-muted-foreground">Email delivered</p>
            <p className="text-2xl font-semibold">{snapshot.deliveries.sent}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-xs text-muted-foreground">Email suppressed</p>
            <p className="text-2xl font-semibold">{snapshot.deliveries.suppressed}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>
            Unread is the default. Choose All to review read and dismissed groups.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NotificationFilters values={filters} />
        </CardContent>
      </Card>

      <section aria-labelledby="notification-list-heading" className="space-y-4">
        <div>
          <h2 id="notification-list-heading" className="text-lg font-semibold tracking-tight">
            In-app notifications
          </h2>
          <p className="text-sm text-muted-foreground">
            Mark read or dismiss items you have reviewed. Dismissed groups are not recreated from the same source records.
          </p>
        </div>
        <NotificationList items={snapshot.items} timeZone={timeZone} />
      </section>

      <NotificationPreferences
        key={snapshot.generatedAt}
        preferences={snapshot.preferences}
        emailConfigured={snapshot.emailConfigured}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How notifications work</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {snapshot.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
