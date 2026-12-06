import { revalidatePath } from "next/cache";

export function revalidateResumePaths(resumeId?: string): void {
  revalidatePath("/resumes");
  if (resumeId) revalidatePath(`/resumes/${resumeId}`);
}
