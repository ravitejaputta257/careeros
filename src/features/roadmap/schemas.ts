import { z } from "zod";
import {
  RESOURCE_TYPES,
  ROADMAP_ROLE_FILTERS,
  ROADMAP_STATUSES,
  TASK_STATUSES,
} from "@/features/roadmap/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);

export const roadmapListQuerySchema = z.object({
  role: z.enum(ROADMAP_ROLE_FILTERS).default("ALL"),
});

export const roadmapProgressUpdateSchema = z.object({
  status: z.enum(ROADMAP_STATUSES),
});

export const taskProgressUpdateSchema = z.object({
  status: z.enum(TASK_STATUSES),
  notes: z.string().trim().max(1000).optional(),
});

export const milestoneProgressUpdateSchema = taskProgressUpdateSchema;

const bookmarkFields = z.object({
  title: requiredText("Title", 255),
  url: z.string().trim().url("Enter a valid URL").max(2048),
  type: z.enum(RESOURCE_TYPES).default("OTHER"),
  rating: z
    .union([z.string().trim().regex(/^\d+$/, "Choose a rating from 1 to 5"), z.number()])
    .transform(Number)
    .pipe(z.number().int().min(1, "Choose a rating from 1 to 5").max(5)),
});

export const bookmarkCreateSchema = bookmarkFields;
export const bookmarkUpdateSchema = bookmarkFields;

export type RoadmapListQueryValues = z.infer<typeof roadmapListQuerySchema>;
export type RoadmapProgressUpdateValues = z.infer<typeof roadmapProgressUpdateSchema>;
export type TaskProgressUpdateValues = z.infer<typeof taskProgressUpdateSchema>;
export type MilestoneProgressUpdateValues = z.infer<typeof milestoneProgressUpdateSchema>;
export type BookmarkCreateValues = z.infer<typeof bookmarkCreateSchema>;
export type BookmarkUpdateValues = z.infer<typeof bookmarkUpdateSchema>;
export type BookmarkFormInput = z.input<typeof bookmarkCreateSchema>;
