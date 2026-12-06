import { z } from "zod";
import {
  NOTE_CONTENT_MAX,
  NOTE_FOLDER_NAME_MAX,
  NOTE_LIST_VIEWS,
  NOTE_MAX_TAGS,
  NOTE_ORDERS,
  NOTE_SORTS,
  NOTE_TAG_NAME_MAX,
  NOTE_TARGET_TYPES,
  NOTE_TITLE_MAX,
} from "@/features/notes/constants";

const uuid = z.string().uuid("Enter a valid ID.");
const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);

export const noteListQuerySchema = z.object({
  view: z.enum(NOTE_LIST_VIEWS).default("all"),
  folderId: uuid.optional(),
  unfiled: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  tag: z.string().trim().max(NOTE_TAG_NAME_MAX).optional(),
  q: z.string().trim().max(NOTE_TITLE_MAX).optional(),
  sort: z.enum(NOTE_SORTS).default("updated"),
  order: z.enum(NOTE_ORDERS).default("desc"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export const folderCreateSchema = z.object({
  name: requiredText("Folder name", NOTE_FOLDER_NAME_MAX),
});

export const folderUpdateSchema = folderCreateSchema;

export const noteFieldsSchema = z.object({
  title: requiredText("Title", NOTE_TITLE_MAX),
  content: z
    .string()
    .trim()
    .min(1, "Note content is required")
    .max(NOTE_CONTENT_MAX, `Use ${NOTE_CONTENT_MAX} characters or fewer`),
  folderId: z
    .union([uuid, z.literal(""), z.null()])
    .optional()
    .transform((value) => (value ? value : null)),
  tags: z
    .array(z.string().trim().min(1, "Tag name is required").max(NOTE_TAG_NAME_MAX))
    .max(NOTE_MAX_TAGS, `Use at most ${NOTE_MAX_TAGS} tags`)
    .default([]),
  isPinned: z.boolean().default(false),
});

export const noteCreateSchema = noteFieldsSchema;
export const noteUpdateSchema = noteFieldsSchema;

export const noteStateUpdateSchema = z
  .object({
    isPinned: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => value.isPinned !== undefined || value.archived !== undefined, {
    message: "Choose a note state to update.",
  });

export const noteLinkCreateSchema = z.object({
  targetType: z.enum(NOTE_TARGET_TYPES),
  targetId: uuid,
  label: z.string().trim().max(255).optional(),
});

export const noteLinkTargetQuerySchema = z.object({
  type: z.enum(NOTE_TARGET_TYPES),
});

export const tagCreateSchema = z.object({
  name: requiredText("Tag name", NOTE_TAG_NAME_MAX),
});

export type NoteListQueryValues = z.infer<typeof noteListQuerySchema>;
export type FolderCreateValues = z.infer<typeof folderCreateSchema>;
export type FolderUpdateValues = z.infer<typeof folderUpdateSchema>;
export type NoteCreateValues = z.infer<typeof noteCreateSchema>;
export type NoteUpdateValues = z.infer<typeof noteUpdateSchema>;
export type NoteStateUpdateValues = z.infer<typeof noteStateUpdateSchema>;
export type NoteLinkCreateValues = z.infer<typeof noteLinkCreateSchema>;
export type NoteLinkTargetQueryValues = z.infer<typeof noteLinkTargetQuerySchema>;
export type TagCreateValues = z.infer<typeof tagCreateSchema>;
export type NoteFormInput = z.input<typeof noteCreateSchema>;
export type FolderFormInput = z.input<typeof folderCreateSchema>;
