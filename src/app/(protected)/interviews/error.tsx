"use client";

import { PageError } from "@/components/ui/page-error";

type InterviewsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function InterviewsError({ error, reset }: InterviewsErrorProps) {
  return (
    <PageError
      title="Interview practice unavailable"
      description="We could not load this practice view. No answer or assessment was changed."
      error={error}
      reset={reset}
    />
  );
}
