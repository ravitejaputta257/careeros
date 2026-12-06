"use client";

import { PageError } from "@/components/ui/page-error";

type NotificationsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function NotificationsError({ error, reset }: NotificationsErrorProps) {
  return (
    <PageError
      title="Notifications unavailable"
      description="We could not load your notifications. No reminder, revision, application, or AI record was changed."
      error={error}
      reset={reset}
    />
  );
}
