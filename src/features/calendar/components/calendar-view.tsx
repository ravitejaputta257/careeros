"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CALENDAR_FILTERS,
  CALENDAR_FILTER_LABELS,
  type CalendarFilter,
} from "@/features/calendar/constants";
import { calendarItemVariant, calendarReminderLabel } from "@/features/calendar/format";
import type { CalendarItemView, CalendarSnapshot } from "@/features/calendar/types";
import { formatDateOnly } from "@/lib/date";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type CalendarViewProps = {
  snapshot: CalendarSnapshot;
  monthLabel: string;
  prevHref: string;
  nextHref: string;
  todayHref: string;
  filterHrefs: Record<CalendarFilter, string>;
  todayKey: string;
};

function buildDays(month: string): Array<string | null> {
  const parts = month.split("-").map(Number);
  const year = parts[0] ?? 1970;
  const monthNumber = parts[1] ?? 1;
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const total = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const leading = firstDay.getUTCDay();
  const cells: Array<string | null> = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= total; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function dayLabel(key: string): string {
  return formatDateOnly(new Date(`${key}T00:00:00.000Z`));
}

function ItemLine({ item }: { item: CalendarItemView }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={calendarItemVariant(item.kind)}>{item.kindLabel}</Badge>
          {item.href ? (
            <Link
              href={item.href}
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              {item.title}
            </Link>
          ) : (
            <span className="text-sm font-medium">{item.title}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {item.startLabel}
          {item.reminder ? ` · ${calendarReminderLabel(item.reminder.minutesBefore)}` : ""}
          {item.description ? ` · ${item.description}` : ""}
        </p>
      </div>
      {item.eventId && item.isEditable ? (
        <Button asChild variant="ghost" size="sm">
          <Link href={`/calendar/events/${item.eventId}`}>
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            Edit
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

export function CalendarView({
  snapshot,
  monthLabel,
  prevHref,
  nextHref,
  todayHref,
  filterHrefs,
  todayKey,
}: CalendarViewProps) {
  const days = useMemo(() => buildDays(snapshot.month), [snapshot.month]);
  const grouped = useMemo(() => {
    const map = new Map<string, CalendarItemView[]>();
    for (const item of snapshot.items) {
      const list = map.get(item.dateKey) ?? [];
      list.push(item);
      map.set(item.dateKey, list);
    }
    return map;
  }, [snapshot.items]);

  const defaultDay =
    todayKey.startsWith(snapshot.month)
      ? todayKey
      : (snapshot.items[0]?.dateKey ?? `${snapshot.month}-01`);
  const [selected, setSelected] = useState(defaultDay);
  const selectedItems = grouped.get(selected) ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={prevHref} aria-label="Previous month">
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
              <h2 className="text-lg font-semibold">{monthLabel}</h2>
              <Button asChild variant="outline" size="sm">
                <Link href={nextHref} aria-label="Next month">
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href={todayHref}>Today</Link>
              </Button>
            </div>
            <form action="/calendar" method="get" className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="month" value={snapshot.month} />
              {snapshot.filter !== "ALL" ? (
                <input type="hidden" name="filter" value={snapshot.filter} />
              ) : null}
              <label htmlFor="calendar-search" className="sr-only">
                Search calendar events
              </label>
              <input
                id="calendar-search"
                name="q"
                defaultValue={snapshot.q ?? ""}
                maxLength={255}
                placeholder="Search events"
                className="h-9 w-48 rounded-md border border-input bg-background px-3 text-sm shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" size="sm">
                Search
              </Button>
            </form>
          </div>

          <nav aria-label="Calendar filters" className="flex flex-wrap gap-2">
            {CALENDAR_FILTERS.map((filter) => (
              <Button
                key={filter}
                asChild
                size="sm"
                variant={snapshot.filter === filter ? "default" : "outline"}
              >
                <Link
                  href={filterHrefs[filter]}
                  aria-current={snapshot.filter === filter ? "page" : undefined}
                >
                  {CALENDAR_FILTER_LABELS[filter]}
                </Link>
              </Button>
            ))}
          </nav>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>{snapshot.counts.all} total</span>
            <span>{snapshot.counts.personal} personal</span>
            <span>{snapshot.counts.application} application</span>
            <span>{snapshot.counts.interview} interviews</span>
            <span>{snapshot.counts.revision} revisions</span>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-sm">
            <caption className="sr-only">Calendar items for {monthLabel}</caption>
            <thead>
              <tr>
                {DAY_NAMES.map((day) => (
                  <th key={day} scope="col" className="border-b border-border p-2 text-left font-medium">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: days.length / 7 }, (_, week) => (
                <tr key={week}>
                  {days.slice(week * 7, week * 7 + 7).map((key, index) => {
                    if (!key) return <td key={`empty-${week}-${index}`} className="p-1" />;
                    const items = grouped.get(key) ?? [];
                    const isSelected = key === selected;
                    return (
                      <td
                        key={key}
                        className={`border-b border-border p-1 align-top ${
                          isSelected ? "bg-accent/60" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelected(key)}
                          aria-pressed={isSelected}
                          className="flex h-full w-full min-h-20 flex-col gap-1 rounded-sm p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="text-xs font-semibold">{Number(key.slice(-2))}</span>
                          <span className="sr-only">
                            {dayLabel(key)}, {items.length} item{items.length === 1 ? "" : "s"}
                          </span>
                          {items.slice(0, 2).map((item) => (
                            <span
                              key={item.id}
                              className="truncate rounded bg-muted px-1 py-0.5 text-[11px]"
                            >
                              {item.title}
                            </span>
                          ))}
                          {items.length > 2 ? (
                            <span className="text-[11px] text-muted-foreground">
                              +{items.length - 2} more
                            </span>
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dayLabel(selected)}</CardTitle>
        </CardHeader>
        <CardContent>
          {selectedItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled for this day.</p>
          ) : (
            <ul className="divide-y divide-border">
              {selectedItems.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <ItemLine item={item} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
