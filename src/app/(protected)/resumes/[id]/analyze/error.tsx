"use client";

import { PageError } from "@/components/ui/page-error";

type ResumeAnalysisErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ResumeAnalysisError({ error, reset }: ResumeAnalysisErrorProps) {
  return (
    <PageError
      title="Resume analysis unavailable"
      description="We could not load or run this analysis. Your resume was not changed."
      error={error}
      reset={reset}
    />
  );
}
