"use client";

import { PageError } from "@/components/ui/page-error";

type ProfileErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ProfileError({ error, reset }: ProfileErrorProps) {
  return (
    <PageError
      title="Profile unavailable"
      description="We could not load your profile. Your session is still active."
      error={error}
      reset={reset}
    />
  );
}
