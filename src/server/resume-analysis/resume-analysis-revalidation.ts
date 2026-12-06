import { revalidatePath } from "next/cache";

export function revalidateResumeAnalysisPaths(resumeId: string | undefined): void {
  if (!resumeId) return;
  revalidatePath(`/resumes/${resumeId}`);
  revalidatePath(`/resumes/${resumeId}/analyze`);
}
