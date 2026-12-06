"use client";

import { PageError } from "@/components/ui/page-error";

type SearchErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function SearchError({ error, reset }: SearchErrorProps) {
  return (
    <PageError
      title="Search unavailable"
      description="We could not search your workspace right now. Your session is still active."
      error={error}
      reset={reset}
    />
  );
}
