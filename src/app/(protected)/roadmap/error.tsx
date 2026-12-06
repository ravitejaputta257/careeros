"use client";

import { PageError } from "@/components/ui/page-error";

type RoadmapErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function RoadmapError({ error, reset }: RoadmapErrorProps) {
  return (
    <PageError
      title="Learning roadmap unavailable"
      description="We could not load the curated roadmap. No task progress or bookmark was changed."
      error={error}
      reset={reset}
    />
  );
}
