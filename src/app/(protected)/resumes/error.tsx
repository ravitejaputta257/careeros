"use client";

import { PageError } from "@/components/ui/page-error";

type ResumesErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ResumesError({ error, reset }: ResumesErrorProps) {
  return (
    <PageError
      title="Resumes unavailable"
      description="We could not load your resumes. Your session is still active."
      error={error}
      reset={reset}
    />
  );
}
