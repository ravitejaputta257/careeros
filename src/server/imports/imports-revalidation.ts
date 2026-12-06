import { revalidatePath } from "next/cache";

export function revalidateImportPaths(importId?: string): void {
  revalidatePath("/imports");
  if (importId) revalidatePath(`/imports/${importId}`);
}
