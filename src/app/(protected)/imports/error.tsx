"use client";

import { PageError } from "@/components/ui/page-error";

type ImportsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ImportsError({ error, reset }: ImportsErrorProps) {
  return (
    <PageError
      title="Imports unavailable"
      description="We could not load your saved job-description drafts. No application or other career record was changed."
      error={error}
      reset={reset}
    />
  );
}
