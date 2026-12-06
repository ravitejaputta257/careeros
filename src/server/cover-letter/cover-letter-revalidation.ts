import { revalidatePath } from "next/cache";

export function revalidateCoverLetterPaths(coverLetterId?: string): void {
  revalidatePath("/cover-letters", "layout");
  revalidatePath("/applications", "layout");
  revalidatePath("/dashboard", "layout");
  if (coverLetterId) revalidatePath(`/cover-letters/${coverLetterId}`);
}
