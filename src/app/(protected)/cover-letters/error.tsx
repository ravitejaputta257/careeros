"use client";

import { PageError } from "@/components/ui/page-error";

type CoverLettersErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function CoverLettersError({ error, reset }: CoverLettersErrorProps) {
  return (
    <PageError
      title="Cover letters unavailable"
      description="We could not load this draft. No letter was sent or changed."
      error={error}
      reset={reset}
    />
  );
}
