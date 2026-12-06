import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarEventDeleteButton } from "@/features/calendar/components/calendar-event-delete-button";
import { CalendarEventForm } from "@/features/calendar/components/calendar-event-form";
import { calendarReminderLabel } from "@/features/calendar/format";
import { utcToLocalDateTime } from "@/features/calendar/time";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getCalendarEvent } from "@/server/calendar/calendar-service";

export const metadata: Metadata = {
  title: "Calendar event",
  description: "Review, edit, or delete a CareerOS calendar event.",
};

type CalendarEventDetailPageProps = { params: Promise<{ id: string }> };

export default async function CalendarEventDetailPage({ params }: CalendarEventDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  let event;
  try {
    event = await getCalendarEvent(user.id, id, timeZone);
  } catch (error) {
    if (!(error instanceof NotFoundError) && !(error instanceof ValidationError)) throw error;
  }
  if (!event) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/calendar">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to calendar
        </Link>
      </Button>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{event.kindLabel}</Badge>
          <Badge variant="secondary">{event.statusLabel}</Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
            {event.startLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{event.timezone}</span>
          <span aria-hidden="true">·</span>
          <span>{calendarReminderLabel(event.reminder?.minutesBefore ?? null)}</span>
        </div>
      </div>

      {event.kind === "MANUAL" ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Edit event</CardTitle>
              <CardDescription>
                Changes are saved only when you select Save event.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CalendarEventForm
                timeZone={timeZone}
                event={event}
                defaultLocalDateTime={utcToLocalDateTime(event.startAt, timeZone)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Danger zone</CardTitle>
              <CardDescription>
                Deleting hides the event and cancels its in-app reminder.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CalendarEventDeleteButton eventId={event.id} title={event.title} />
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Application-derived event</CardTitle>
            <CardDescription>
              This event is managed from its application. Update the date there to move it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {event.href ? (
              <Button asChild>
                <Link href={event.href}>Open application</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
