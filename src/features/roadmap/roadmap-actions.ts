"use server";

import { z } from "zod";
import type { RoadmapResourceView } from "@/features/roadmap/types";
import {
  bookmarkCreateSchema,
  bookmarkUpdateSchema,
  milestoneProgressUpdateSchema,
  roadmapProgressUpdateSchema,
  taskProgressUpdateSchema,
} from "@/features/roadmap/schemas";
import type {
  RoadmapProgressResult,
  RoadmapStatusResult,
} from "@/features/roadmap/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import { revalidateRoadmapPaths } from "@/server/roadmap/roadmap-revalidation";
import {
  createRoadmapBookmark,
  deleteRoadmapBookmark,
  setMilestoneProgress,
  setRoadmapStatus,
  setTaskProgress,
  updateRoadmapBookmark,
} from "@/server/roadmap/roadmap-service";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runWithData<T>(
  fallback: string,
  roadmapId: string,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateRoadmapPaths(roadmapId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function setRoadmapStatusAction(
  roadmapId: string,
  input: unknown,
): Promise<ActionResult<RoadmapStatusResult>> {
  const parsed = roadmapProgressUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the roadmap status before saving.");

  return runWithData("Unable to update the roadmap status.", roadmapId, async () => {
    const user = await requireUser();
    return setRoadmapStatus(user.id, roadmapId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function setMilestoneProgressAction(
  roadmapId: string,
  milestoneId: string,
  input: unknown,
): Promise<ActionResult<RoadmapProgressResult>> {
  const parsed = milestoneProgressUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the milestone status before saving.");

  return runWithData("Unable to save milestone progress.", roadmapId, async () => {
    const user = await requireUser();
    return setMilestoneProgress(user.id, roadmapId, milestoneId, parsed.data);
  });
}

export async function setTaskProgressAction(
  roadmapId: string,
  taskId: string,
  input: unknown,
): Promise<ActionResult<RoadmapProgressResult>> {
  const parsed = taskProgressUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the task status before saving.");

  return runWithData("Unable to save task progress.", roadmapId, async () => {
    const user = await requireUser();
    return setTaskProgress(user.id, roadmapId, taskId, parsed.data);
  });
}

export async function createBookmarkAction(
  roadmapId: string,
  taskId: string,
  input: unknown,
): Promise<ActionResult<RoadmapResourceView>> {
  const parsed = bookmarkCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the bookmark details.");

  return runWithData("Unable to save the bookmark.", roadmapId, async () => {
    const user = await requireUser();
    return createRoadmapBookmark(
      user.id,
      roadmapId,
      taskId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function updateBookmarkAction(
  roadmapId: string,
  resourceId: string,
  input: unknown,
): Promise<ActionResult<RoadmapResourceView>> {
  const parsed = bookmarkUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the bookmark details.");

  return runWithData("Unable to update the bookmark.", roadmapId, async () => {
    const user = await requireUser();
    return updateRoadmapBookmark(
      user.id,
      roadmapId,
      resourceId,
      parsed.data,
      user.timezone ?? "UTC",
    );
  });
}

export async function deleteBookmarkAction(
  roadmapId: string,
  resourceId: string,
): Promise<ActionResult> {
  return runWithData("Unable to delete the bookmark.", roadmapId, async () => {
    const user = await requireUser();
    await deleteRoadmapBookmark(user.id, roadmapId, resourceId);
    return undefined;
  });
}
