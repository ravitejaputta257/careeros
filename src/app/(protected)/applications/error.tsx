"use client";

import { PageError } from "@/components/ui/page-error";

type ApplicationsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ApplicationsError({ error, reset }: ApplicationsErrorProps) {
  return (
    <PageError
      title="Applications unavailable"
      description="We could not load your applications. Your session is still active."
      error={error}
      reset={reset}
    />
  );
}
