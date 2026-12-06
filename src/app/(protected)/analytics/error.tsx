"use client";

import { PageError } from "@/components/ui/page-error";

type AnalyticsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AnalyticsError({ error, reset }: AnalyticsErrorProps) {
  return (
    <PageError
      title="Analytics unavailable"
      description="We could not calculate your analytics. No application, profile, roadmap, or calendar record was changed."
      error={error}
      reset={reset}
    />
  );
}
