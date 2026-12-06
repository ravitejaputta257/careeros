import { revalidatePath } from "next/cache";

export function revalidateRoadmapPaths(roadmapId?: string): void {
  revalidatePath("/roadmap", "layout");
  revalidatePath("/dashboard", "layout");
  if (roadmapId) revalidatePath(`/roadmap/${roadmapId}`);
}
