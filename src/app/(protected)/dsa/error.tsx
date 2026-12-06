"use client";

import { PageError } from "@/components/ui/page-error";

type DsaErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function DsaError({ error, reset }: DsaErrorProps) {
  return (
    <PageError
      title="DSA tracker unavailable"
      description="We could not load your DSA records. No solve state, note, or revision was changed."
      error={error}
      reset={reset}
    />
  );
}
