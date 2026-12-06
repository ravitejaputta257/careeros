"use client";

import { PageError } from "@/components/ui/page-error";

type TargetRolesErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function TargetRolesError({ error, reset }: TargetRolesErrorProps) {
  return (
    <PageError
      title="Target roles unavailable"
      description="We could not load your target roles. Your session is still active."
      error={error}
      reset={reset}
    />
  );
}
