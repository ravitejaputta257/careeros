"use server";

import { z } from "zod";
import type {
  NoteFolderView,
  NoteLinkView,
  NoteView,
} from "@/features/notes/types";
import {
  folderCreateSchema,
  folderUpdateSchema,
  noteCreateSchema,
  noteLinkCreateSchema,
  noteStateUpdateSchema,
  noteUpdateSchema,
} from "@/features/notes/schemas";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import {
  createFolder,
  createNote,
  createNoteLink,
  deleteFolder,
  deleteNote,
  deleteNoteLink,
  renameFolder,
  setNoteState,
  updateNote,
} from "@/server/notes/notes-service";
import { revalidateNotePaths } from "@/server/notes/notes-revalidation";
import type { ActionResult } from "@/types/action";

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

async function runNoteAction<T>(
  fallback: string,
  noteId: string | undefined,
  task: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await task();
    revalidateNotePaths(noteId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: readError(error, fallback) };
  }
}

export async function createFolderAction(
  input: unknown,
): Promise<ActionResult<NoteFolderView>> {
  const parsed = folderCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the folder name.");

  return runNoteAction("Unable to create the folder.", undefined, async () => {
    const user = await requireUser();
    return createFolder(user.id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function renameFolderAction(
  folderId: string,
  input: unknown,
): Promise<ActionResult<NoteFolderView>> {
  const parsed = folderUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the folder name.");

  return runNoteAction("Unable to rename the folder.", undefined, async () => {
    const user = await requireUser();
    return renameFolder(user.id, folderId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteFolderAction(folderId: string): Promise<ActionResult> {
  return runNoteAction("Unable to delete the folder.", undefined, async () => {
    const user = await requireUser();
    await deleteFolder(user.id, folderId);
    return undefined;
  });
}

export async function createNoteAction(input: unknown): Promise<ActionResult<NoteView>> {
  const parsed = noteCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the note details.");

  return runNoteAction("Unable to create the note.", undefined, async () => {
    const user = await requireUser();
    return createNote(user.id, parsed.data, user.timezone ?? "UTC");
  });
}

export async function updateNoteAction(
  noteId: string,
  input: unknown,
): Promise<ActionResult<NoteView>> {
  const parsed = noteUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the note details.");

  return runNoteAction("Unable to save the note.", noteId, async () => {
    const user = await requireUser();
    return updateNote(user.id, noteId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteNoteAction(noteId: string): Promise<ActionResult> {
  return runNoteAction("Unable to delete the note.", noteId, async () => {
    const user = await requireUser();
    await deleteNote(user.id, noteId);
    return undefined;
  });
}

export async function setNoteStateAction(
  noteId: string,
  input: unknown,
): Promise<ActionResult<NoteView>> {
  const parsed = noteStateUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Choose a note state to update.");

  return runNoteAction("Unable to update the note state.", noteId, async () => {
    const user = await requireUser();
    return setNoteState(user.id, noteId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function createNoteLinkAction(
  noteId: string,
  input: unknown,
): Promise<ActionResult<NoteLinkView>> {
  const parsed = noteLinkCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the link details.");

  return runNoteAction("Unable to add the link.", noteId, async () => {
    const user = await requireUser();
    return createNoteLink(user.id, noteId, parsed.data, user.timezone ?? "UTC");
  });
}

export async function deleteNoteLinkAction(
  noteId: string,
  linkId: string,
): Promise<ActionResult> {
  return runNoteAction("Unable to remove the link.", noteId, async () => {
    const user = await requireUser();
    await deleteNoteLink(user.id, noteId, linkId);
    return undefined;
  });
}
