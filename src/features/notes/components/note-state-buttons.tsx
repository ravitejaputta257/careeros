"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Pin, PinOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setNoteStateAction } from "@/features/notes/notes-actions";

type NoteStateButtonsProps = {
  noteId: string;
  isPinned: boolean;
  archived: boolean;
};

export function NoteStateButtons({ noteId, isPinned, archived }: NoteStateButtonsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const update = (input: { isPinned?: boolean; archived?: boolean }, message: string) => {
    setError(null);
    startTransition(async () => {
      const result = await setNoteStateAction(noteId, input);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(message);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={isPinned ? "Unpin note" : "Pin note"}
        onClick={() => update({ isPinned: !isPinned }, isPinned ? "Note unpinned." : "Note pinned.")}
      >
        {isPinned ? <PinOff aria-hidden="true" className="h-4 w-4" /> : <Pin aria-hidden="true" className="h-4 w-4" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={archived ? "Restore note" : "Archive note"}
        onClick={() => update({ archived: !archived }, archived ? "Note restored." : "Note archived.")}
      >
        {archived ? <ArchiveRestore aria-hidden="true" className="h-4 w-4" /> : <Archive aria-hidden="true" className="h-4 w-4" />}
      </Button>
      {error ? <span role="alert" className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}
