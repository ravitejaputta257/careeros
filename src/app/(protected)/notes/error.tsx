"use client";

import { PageError } from "@/components/ui/page-error";

type NotesErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function NotesError({ error, reset }: NotesErrorProps) {
  return (
    <PageError
      title="Notes unavailable"
      description="We could not load your notes. No note, folder, tag, or link was changed."
      error={error}
      reset={reset}
    />
  );
}
