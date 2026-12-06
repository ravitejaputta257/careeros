"use client";

import { DeleteButton } from "@/components/ui/delete-button";
import { deleteNoteAction } from "@/features/notes/notes-actions";

type NoteDeleteButtonProps = {
  noteId: string;
  title: string;
  redirectTo?: string;
};

export function NoteDeleteButton({ noteId, title, redirectTo }: NoteDeleteButtonProps) {
  return (
    <DeleteButton
      onDelete={() => deleteNoteAction(noteId)}
      confirmMessage={`Delete “${title}”? This hides the note from your workspace.`}
      successMessage="Note deleted."
      label="Delete"
      redirectTo={redirectTo}
    />
  );
}
