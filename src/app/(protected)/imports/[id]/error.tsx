"use client";

import { PageError } from "@/components/ui/page-error";

type ImportDetailErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ImportDetailError({ error, reset }: ImportDetailErrorProps) {
  return (
    <PageError
      title="Import draft unavailable"
      description="We could not load this draft. No application or other career record was changed."
      error={error}
      reset={reset}
    />
  );
}
