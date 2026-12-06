import { revalidatePath } from "next/cache";

export function revalidateDsaPaths(problemId?: string): void {
  revalidatePath("/dsa", "layout");
  revalidatePath("/dashboard", "layout");
  if (problemId) revalidatePath(`/dsa/${problemId}`);
}
