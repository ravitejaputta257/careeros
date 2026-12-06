"use client";

import { PageError } from "@/components/ui/page-error";

type CalendarErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function CalendarError({ error, reset }: CalendarErrorProps) {
  return (
    <PageError
      title="Calendar unavailable"
      description="We could not load your calendar. No event, application date, or reminder was changed."
      error={error}
      reset={reset}
    />
  );
}
