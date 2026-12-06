"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { formatPracticeDuration } from "@/features/interview/format";

export function InterviewTimer({
  startedAtIso,
  durationSec,
  active,
}: {
  startedAtIso: string | null;
  durationSec: number;
  active: boolean;
}) {
  const [remaining, setRemaining] = useState(durationSec);

  useEffect(() => {
    if (!startedAtIso || !active) {
      setRemaining(durationSec);
      return;
    }

    const startedAt = new Date(startedAtIso).getTime();
    const update = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      setRemaining(Math.max(0, durationSec - elapsed));
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [active, durationSec, startedAtIso]);

  const expired = Boolean(startedAtIso) && active && remaining === 0;
  const label = !startedAtIso ? "Not started" : active ? formatPracticeDuration(remaining) : "Session closed";

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={!startedAtIso ? "Practice timer not started" : active ? "Remaining practice time" : "Practice timer session closed"}
      className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"
    >
      <Clock3 aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
      <span className="text-muted-foreground">{active ? "Remaining" : "Status"}</span>
      <span className="font-medium tabular-nums">{label}</span>
      {expired ? (
        <span className="text-xs text-muted-foreground">Save your answer when ready.</span>
      ) : null}
    </div>
  );
}
