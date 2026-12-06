import { revalidatePath } from "next/cache";

export function revalidateInterviewPaths(sessionId?: string): void {
  revalidatePath("/interviews", "layout");
  revalidatePath("/applications", "layout");
  revalidatePath("/dashboard", "layout");
  if (sessionId) revalidatePath(`/interviews/sessions/${sessionId}`);
}
