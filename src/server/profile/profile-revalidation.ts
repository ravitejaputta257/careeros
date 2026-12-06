import { revalidatePath } from "next/cache";

export function revalidateProfilePaths(): void {
  revalidatePath("/profile", "layout");
  revalidatePath("/target-roles", "layout");
  revalidatePath("/dashboard", "layout");
}
