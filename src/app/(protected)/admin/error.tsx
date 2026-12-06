"use client";

import { PageError } from "@/components/ui/page-error";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageError
      title="Admin console unavailable"
      description="This view could not be loaded. Your session is still active; try again."
      error={error}
      reset={reset}
    />
  );
}
