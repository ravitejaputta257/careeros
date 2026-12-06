import { revalidatePath } from "next/cache";

export function revalidateNotePaths(noteId?: string): void {
  revalidatePath("/notes");
  if (noteId) revalidatePath(`/notes/${noteId}`);
}
