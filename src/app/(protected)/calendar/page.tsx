import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationDateForm } from "@/features/calendar/components/application-date-form";
import { CalendarView } from "@/features/calendar/components/calendar-view";
import { CALENDAR_FILTERS, CALENDAR_NOTICE } from "@/features/calendar/constants";
import { calendarQueryHref, parseCalendarQuery } from "@/features/calendar/query";
import {
  currentMonth,
  dateKeyInTimeZone,
  formatMonthLabel,
  shiftMonth,
} from "@/features/calendar/time";
import { requireUser } from "@/server/auth/session";
import {
  listApplicationDates,
  listApplicationTargets,
  listCalendar,
} from "@/server/calendar/calendar-service";

export const metadata: Metadata = {
  title: "Calendar",
  description: "Interviews, follow-ups, deadlines, and revisions in one place.",
};

type CalendarPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";
  const query = parseCalendarQuery(await searchParams, timeZone);
  const month = query.month ?? currentMonth(timeZone);
  const search = query.q ?? null;

  const [snapshot, targets, dates] = await Promise.all([
    listCalendar(user.id, query, timeZone),
    listApplicationTargets(user.id),
    listApplicationDates(user.id, undefined, timeZone),
  ]);

  const filterHrefs = Object.fromEntries(
    CALENDAR_FILTERS.map((filter) => [
      filter,
      calendarQueryHref({ month, filter, q: search }),
    ]),
  ) as Record<(typeof CALENDAR_FILTERS)[number], string>;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Interviews, follow-ups, deadlines, roadmap due dates, and DSA revisions together.
          </p>
        </div>
        <Button asChild>
          <Link href="/calendar/events/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            New event
          </Link>
        </Button>
      </header>

      <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        {CALENDAR_NOTICE}
      </p>

      <CalendarView
        key={`${month}-${query.filter}-${search ?? ""}`}
        snapshot={snapshot}
        monthLabel={formatMonthLabel(month)}
        prevHref={calendarQueryHref({
          month: shiftMonth(month, -1),
          filter: query.filter,
          q: search,
        })}
        nextHref={calendarQueryHref({
          month: shiftMonth(month, 1),
          filter: query.filter,
          q: search,
        })}
        todayHref={calendarQueryHref({
          month: currentMonth(timeZone),
          filter: query.filter,
          q: search,
        })}
        filterHrefs={filterHrefs}
        todayKey={dateKeyInTimeZone(new Date(), timeZone)}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Schedule an application date</CardTitle>
          <CardDescription>
            Setting an interview or follow-up date updates one linked calendar event.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApplicationDateForm
            applications={targets}
            dates={dates.items}
            timeZone={timeZone}
          />
        </CardContent>
      </Card>
    </div>
  );
}
