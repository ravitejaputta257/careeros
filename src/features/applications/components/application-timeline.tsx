import { History } from "lucide-react";
import type { ApplicationTimelineItem } from "@/features/applications/types";

export function ApplicationTimeline({ events }: { events: ApplicationTimelineItem[] }) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <History aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium">No activity yet</p>
          <p className="text-sm text-muted-foreground">Stage changes and notes will appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-border pl-5">
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-medium">{event.typeLabel}</p>
              <time dateTime={event.occurredAt} className="text-xs text-muted-foreground tabular-nums">
                {event.occurredLabel}
              </time>
            </div>
            {event.fromStageLabel || event.toStageLabel ? (
              <p className="text-xs text-muted-foreground">
                {event.fromStageLabel ?? "Start"} → {event.toStageLabel ?? "Current"}
              </p>
            ) : null}
            {event.note ? <p className="whitespace-pre-wrap text-sm">{event.note}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
