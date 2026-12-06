import { Prisma, type NoteTargetType } from "@prisma/client";
import { CURATED_ROADMAP_IDS } from "@/features/roadmap/constants";
import {
  NOTE_PAGE_SIZE,
  type NoteTargetTypeValue,
} from "@/features/notes/constants";
import {
  formatNoteDateTime,
  noteExcerpt,
  noteTargetTypeLabel,
} from "@/features/notes/format";
import { parseMarkdown } from "@/features/notes/markdown";
import type {
  FolderCreateValues,
  FolderUpdateValues,
  NoteCreateValues,
  NoteLinkCreateValues,
  NoteListQueryValues,
  NoteStateUpdateValues,
  NoteUpdateValues,
} from "@/features/notes/schemas";
import type {
  LinkTargetList,
  LinkTargetView,
  NoteFolderList,
  NoteFolderView,
  NoteLinkView,
  NoteList,
  NoteListItem,
  NoteTagList,
  NoteView,
} from "@/features/notes/types";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

type NoteContext = {
  tenantIds: string[];
  tenantId: string;
};

type LinkRow = {
  id: string;
  noteId: string;
  targetType: string;
  targetId: string;
  label: string | null;
  createdAt: Date;
};

type ResolvedTarget = Pick<LinkTargetView, "label" | "href">;

async function requireNoteContext(userId: string): Promise<NoteContext> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  if (!workspace || tenantIds.length === 0) {
    throw new ForbiddenError("No accessible workspace is available for notes.");
  }
  return { tenantIds, tenantId: workspace.id };
}

function assertUuid(value: string, label: string): void {
  if (!isUuid(value)) {
    throw new ValidationError([{ field: "id", message: `${label} must be a UUID.` }]);
  }
}

function contentJson(content: string): Prisma.InputJsonValue {
  return parseMarkdown(content) as unknown as Prisma.InputJsonValue;
}

async function findTargets(
  userId: string,
  tenantIds: string[],
  targetType: NoteTargetTypeValue,
  options: { id?: string; take?: number } = {},
): Promise<LinkTargetView[]> {
  const take = options.take ?? 50;

  switch (targetType) {
    case "APPLICATION": {
      const rows = await prisma.application.findMany({
        where: {
          userId,
          tenantId: { in: tenantIds },
          deletedAt: null,
          id: options.id,
        },
        select: { id: true, title: true, company: { select: { name: true } } },
        orderBy: { updatedAt: "desc" },
        take,
      });
      return rows.map((row) => ({
        id: row.id,
        targetType,
        label: `${row.company.name} — ${row.title}`,
        href: `/applications/${row.id}`,
      }));
    }
    case "RESUME_VERSION": {
      const rows = await prisma.resumeVersion.findMany({
        where: {
          id: options.id,
          resume: { userId, tenantId: { in: tenantIds }, deletedAt: null },
        },
        select: {
          id: true,
          resumeId: true,
          versionNumber: true,
          label: true,
          resume: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take,
      });
      return rows.map((row) => ({
        id: row.id,
        targetType,
        label: `${row.resume.name} · v${row.versionNumber}${row.label ? ` · ${row.label}` : ""}`,
        href: `/resumes/${row.resumeId}/preview?version=${row.id}`,
      }));
    }
    case "ROADMAP_TASK": {
      const rows = await prisma.roadmapTask.findMany({
        where: {
          id: options.id,
          milestone: { roadmapId: { in: CURATED_ROADMAP_IDS } },
        },
        select: {
          id: true,
          title: true,
          milestone: { select: { roadmapId: true } },
        },
        orderBy: { title: "asc" },
        take,
      });
      return rows.map((row) => ({
        id: row.id,
        targetType,
        label: row.title,
        href: `/roadmap/${row.milestone.roadmapId}#task-${row.id}`,
      }));
    }
    case "DSA_PROBLEM": {
      const rows = await prisma.dsaProblem.findMany({
        where: {
          id: options.id,
          userId,
          tenantId: { in: tenantIds },
          deletedAt: null,
        },
        select: { id: true, title: true },
        orderBy: { updatedAt: "desc" },
        take,
      });
      return rows.map((row) => ({
        id: row.id,
        targetType,
        label: row.title,
        href: `/dsa/${row.id}`,
      }));
    }
    case "INTERVIEW_SESSION": {
      const rows = await prisma.interviewSession.findMany({
        where: {
          id: options.id,
          userId,
          tenantId: { in: tenantIds },
        },
        select: { id: true, title: true },
        orderBy: { updatedAt: "desc" },
        take,
      });
      return rows.map((row) => ({
        id: row.id,
        targetType,
        label: row.title,
        href: `/interviews/sessions/${row.id}`,
      }));
    }
  }
}

async function resolveTarget(
  userId: string,
  tenantIds: string[],
  targetType: NoteTargetTypeValue,
  targetId: string,
): Promise<ResolvedTarget | null> {
  const targets = await findTargets(userId, tenantIds, targetType, { id: targetId, take: 1 });
  const target = targets[0];
  return target ? { label: target.label, href: target.href } : null;
}

function linkView(row: LinkRow, resolved: ResolvedTarget | null, timeZone: string): NoteLinkView {
  const targetType = row.targetType as NoteTargetTypeValue;
  return {
    id: row.id,
    noteId: row.noteId,
    targetType,
    targetTypeLabel: noteTargetTypeLabel(targetType),
    targetId: row.targetId,
    label: row.label,
    targetLabel: resolved?.label ?? "Linked record unavailable",
    href: resolved?.href ?? "#",
    createdLabel: formatNoteDateTime(row.createdAt, timeZone),
  };
}

type NoteRow = {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  archived: boolean;
  folderId: string | null;
  folder: { name: string } | null;
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>;
  createdAt: Date;
  updatedAt: Date;
};

function noteViewBase(row: NoteRow, timeZone: string) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    excerpt: noteExcerpt(row.content),
    isPinned: row.isPinned,
    archived: row.archived,
    folderId: row.folderId,
    folderName: row.folder?.name ?? null,
    tags: row.tags.map(({ tag }) => ({ id: tag.id, name: tag.name, color: tag.color })),
    createdLabel: formatNoteDateTime(row.createdAt, timeZone),
    updatedLabel: formatNoteDateTime(row.updatedAt, timeZone),
  };
}

const noteInclude = {
  folder: { select: { name: true } },
  tags: { include: { tag: true } },
  links: true,
} satisfies Prisma.NoteInclude;

type NoteDetailRow = Prisma.NoteGetPayload<{ include: typeof noteInclude }>;

async function noteDetail(
  row: NoteDetailRow,
  userId: string,
  tenantIds: string[],
  timeZone: string,
): Promise<NoteView> {
  const links = await Promise.all(
    row.links.map(async (link) => linkView(link, await resolveTarget(userId, tenantIds, link.targetType as NoteTargetTypeValue, link.targetId), timeZone)),
  );

  return {
    ...noteViewBase(row, timeZone),
    links,
  };
}

async function findOwnedNote(userId: string, tenantIds: string[], noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    select: { id: true, tenantId: true },
  });
  if (!note) throw new NotFoundError("Note not found.");
  return note;
}

async function resolveFolder(
  tx: Prisma.TransactionClient,
  userId: string,
  tenantIds: string[],
  folderId: string | null,
): Promise<string | null> {
  if (!folderId) return null;
  const folder = await tx.noteFolder.findFirst({
    where: { id: folderId, userId, tenantId: { in: tenantIds } },
    select: { id: true },
  });
  if (!folder) throw new NotFoundError("Note folder not found.");
  return folder.id;
}

async function upsertTags(
  tx: Prisma.TransactionClient,
  tenantId: string,
  names: string[],
): Promise<string[]> {
  const uniqueNames = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  const tagIds: string[] = [];

  for (const name of uniqueNames) {
    const tag = await tx.tag.upsert({
      where: { tenantId_name: { tenantId, name } },
      create: { tenantId, name },
      update: {},
      select: { id: true },
    });
    tagIds.push(tag.id);
  }

  return tagIds;
}

export async function listNotes(
  userId: string,
  query: NoteListQueryValues,
  timeZone: string,
): Promise<NoteList> {
  const { tenantIds } = await requireNoteContext(userId);
  const where: Prisma.NoteWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
  };

  if (query.view === "pinned") {
    where.isPinned = true;
    where.archived = false;
  } else if (query.view === "archived") {
    where.archived = true;
  } else {
    where.archived = false;
  }

  if (query.folderId && !query.unfiled) where.folderId = query.folderId;
  if (query.unfiled) where.folderId = null;
  if (query.tag) where.tags = { some: { tag: { name: query.tag } } };
  if (query.q) where.title = { contains: query.q, mode: "insensitive" };

  const sortField =
    query.sort === "updated" ? "updatedAt" : query.sort === "created" ? "createdAt" : "title";
  const orderBy: Prisma.NoteOrderByWithRelationInput[] = [
    { [sortField]: query.order },
    { id: "asc" },
  ];

  const total = await prisma.note.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / NOTE_PAGE_SIZE));
  const rows = await prisma.note.findMany({
    where,
    include: {
      folder: { select: { name: true } },
      tags: { include: { tag: true } },
      _count: { select: { links: true } },
    },
    orderBy,
    skip: (query.page - 1) * NOTE_PAGE_SIZE,
    take: NOTE_PAGE_SIZE,
  });

  const items: NoteListItem[] = rows.map((row) => ({
    ...noteViewBase(row, timeZone),
    linkCount: row._count.links,
  }));

  return {
    items,
    total,
    page: query.page,
    pageSize: NOTE_PAGE_SIZE,
    totalPages,
    view: query.view,
    folderId: query.folderId ?? null,
    tag: query.tag ?? null,
    q: query.q ?? null,
    sort: query.sort,
    order: query.order,
  };
}

export async function getNote(
  userId: string,
  noteId: string,
  timeZone: string,
): Promise<NoteView> {
  assertUuid(noteId, "Note ID");
  const { tenantIds } = await requireNoteContext(userId);
  const row = await prisma.note.findFirst({
    where: { id: noteId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    include: noteInclude,
  });
  if (!row) throw new NotFoundError("Note not found.");
  return noteDetail(row, userId, tenantIds, timeZone);
}

export async function listFolders(
  userId: string,
  timeZone: string,
): Promise<NoteFolderList> {
  const { tenantIds } = await requireNoteContext(userId);
  const folders = await prisma.noteFolder.findMany({
    where: { userId, tenantId: { in: tenantIds } },
    select: { id: true, name: true, createdAt: true, updatedAt: true },
    orderBy: { name: "asc" },
  });
  const counts = await prisma.note.groupBy({
    by: ["folderId"],
    where: { userId, tenantId: { in: tenantIds }, deletedAt: null, archived: false },
    _count: { _all: true },
  });
  const countByFolder = new Map(counts.map((count) => [count.folderId, count._count._all]));

  const items: NoteFolderView[] = folders.map((folder) => ({
    id: folder.id,
    name: folder.name,
    noteCount: countByFolder.get(folder.id) ?? 0,
    createdLabel: formatNoteDateTime(folder.createdAt, timeZone),
    updatedLabel: formatNoteDateTime(folder.updatedAt, timeZone),
  }));

  return { items };
}

export async function createFolder(
  userId: string,
  input: FolderCreateValues,
  timeZone: string,
): Promise<NoteFolderView> {
  const { tenantIds, tenantId } = await requireNoteContext(userId);
  const existing = await prisma.noteFolder.findFirst({
    where: { userId, tenantId: { in: tenantIds }, parentFolderId: null, name: input.name },
    select: { id: true },
  });
  if (existing) throw new ConflictError("A folder with this name already exists.");

  const folder = await prisma.noteFolder.create({
    data: { tenantId, userId, name: input.name },
    select: { id: true, name: true, createdAt: true, updatedAt: true },
  });

  return {
    id: folder.id,
    name: folder.name,
    noteCount: 0,
    createdLabel: formatNoteDateTime(folder.createdAt, timeZone),
    updatedLabel: formatNoteDateTime(folder.updatedAt, timeZone),
  };
}

export async function renameFolder(
  userId: string,
  folderId: string,
  input: FolderUpdateValues,
  timeZone: string,
): Promise<NoteFolderView> {
  assertUuid(folderId, "Folder ID");
  const { tenantIds } = await requireNoteContext(userId);
  const folder = await prisma.noteFolder.findFirst({
    where: { id: folderId, userId, tenantId: { in: tenantIds } },
    select: { id: true },
  });
  if (!folder) throw new NotFoundError("Note folder not found.");

  const duplicate = await prisma.noteFolder.findFirst({
    where: {
      userId,
      tenantId: { in: tenantIds },
      parentFolderId: null,
      name: input.name,
      id: { not: folderId },
    },
    select: { id: true },
  });
  if (duplicate) throw new ConflictError("A folder with this name already exists.");

  const updated = await prisma.noteFolder.update({
    where: { id: folderId },
    data: { name: input.name },
    select: { id: true, name: true, createdAt: true, updatedAt: true },
  });
  const noteCount = await prisma.note.count({
    where: { folderId, userId, tenantId: { in: tenantIds }, deletedAt: null, archived: false },
  });

  return {
    id: updated.id,
    name: updated.name,
    noteCount,
    createdLabel: formatNoteDateTime(updated.createdAt, timeZone),
    updatedLabel: formatNoteDateTime(updated.updatedAt, timeZone),
  };
}

export async function deleteFolder(userId: string, folderId: string): Promise<void> {
  assertUuid(folderId, "Folder ID");
  const { tenantIds } = await requireNoteContext(userId);
  const folder = await prisma.noteFolder.findFirst({
    where: { id: folderId, userId, tenantId: { in: tenantIds } },
    select: { id: true },
  });
  if (!folder) throw new NotFoundError("Note folder not found.");
  await prisma.noteFolder.delete({ where: { id: folderId } });
}

export async function listTags(userId: string): Promise<NoteTagList> {
  const { tenantIds } = await requireNoteContext(userId);
  const tags = await prisma.tag.findMany({
    where: { tenantId: { in: tenantIds } },
    select: { id: true, name: true, color: true },
    orderBy: { name: "asc" },
  });
  const counts = await prisma.noteTag.groupBy({
    by: ["tagId"],
    where: { note: { userId, tenantId: { in: tenantIds }, deletedAt: null } },
    _count: { _all: true },
  });
  const countByTag = new Map(counts.map((count) => [count.tagId, count._count._all]));

  return {
    items: tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      noteCount: countByTag.get(tag.id) ?? 0,
    })),
  };
}

export async function createNote(
  userId: string,
  input: NoteCreateValues,
  timeZone: string,
): Promise<NoteView> {
  const { tenantIds, tenantId } = await requireNoteContext(userId);
  const note = await prisma.$transaction(async (tx) => {
    const folderId = await resolveFolder(tx, userId, tenantIds, input.folderId);
    const tagIds = await upsertTags(tx, tenantId, input.tags);
    return tx.note.create({
      data: {
        tenantId,
        userId,
        title: input.title,
        content: input.content,
        contentJson: contentJson(input.content),
        folderId,
        isPinned: input.isPinned,
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
      },
      select: { id: true },
    });
  });

  return getNote(userId, note.id, timeZone);
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: NoteUpdateValues,
  timeZone: string,
): Promise<NoteView> {
  assertUuid(noteId, "Note ID");
  const { tenantIds } = await requireNoteContext(userId);
  const existing = await findOwnedNote(userId, tenantIds, noteId);

  await prisma.$transaction(async (tx) => {
    const folderId = await resolveFolder(tx, userId, tenantIds, input.folderId);
    const tagIds = await upsertTags(tx, existing.tenantId, input.tags);
    await tx.noteTag.deleteMany({ where: { noteId } });
    await tx.note.update({
      where: { id: noteId },
      data: {
        title: input.title,
        content: input.content,
        contentJson: contentJson(input.content),
        folderId,
        isPinned: input.isPinned,
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
      },
    });
  });

  return getNote(userId, noteId, timeZone);
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  assertUuid(noteId, "Note ID");
  const { tenantIds } = await requireNoteContext(userId);
  const result = await prisma.note.updateMany({
    where: { id: noteId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (result.count === 0) throw new NotFoundError("Note not found.");
}

export async function setNoteState(
  userId: string,
  noteId: string,
  input: NoteStateUpdateValues,
  timeZone: string,
): Promise<NoteView> {
  assertUuid(noteId, "Note ID");
  const { tenantIds } = await requireNoteContext(userId);
  const result = await prisma.note.updateMany({
    where: { id: noteId, userId, tenantId: { in: tenantIds }, deletedAt: null },
    data: {
      ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
      ...(input.archived !== undefined ? { archived: input.archived } : {}),
    },
  });
  if (result.count === 0) throw new NotFoundError("Note not found.");
  return getNote(userId, noteId, timeZone);
}

export async function listLinkTargets(
  userId: string,
  targetType: NoteTargetTypeValue,
): Promise<LinkTargetList> {
  const { tenantIds } = await requireNoteContext(userId);
  return { items: await findTargets(userId, tenantIds, targetType) };
}

export async function createNoteLink(
  userId: string,
  noteId: string,
  input: NoteLinkCreateValues,
  timeZone: string,
): Promise<NoteLinkView> {
  assertUuid(noteId, "Note ID");
  const { tenantIds } = await requireNoteContext(userId);
  await findOwnedNote(userId, tenantIds, noteId);

  const target = await resolveTarget(userId, tenantIds, input.targetType, input.targetId);
  if (!target) {
    throw new ValidationError([
      { field: "targetId", message: "Choose a linked record you can access." },
    ]);
  }

  const duplicate = await prisma.noteLink.findFirst({
    where: {
      noteId,
      targetType: input.targetType as NoteTargetType,
      targetId: input.targetId,
    },
    select: { id: true },
  });
  if (duplicate) throw new ConflictError("This record is already linked to the note.");

  const link = await prisma.noteLink.create({
    data: {
      noteId,
      targetType: input.targetType as NoteTargetType,
      targetId: input.targetId,
      label: input.label?.trim() || null,
    },
  });

  return linkView(link, target, timeZone);
}

export async function deleteNoteLink(
  userId: string,
  noteId: string,
  linkId: string,
): Promise<void> {
  assertUuid(noteId, "Note ID");
  assertUuid(linkId, "Link ID");
  const { tenantIds } = await requireNoteContext(userId);
  const link = await prisma.noteLink.findFirst({
    where: {
      id: linkId,
      noteId,
      note: { userId, tenantId: { in: tenantIds }, deletedAt: null },
    },
    select: { id: true },
  });
  if (!link) throw new NotFoundError("Note link not found.");
  await prisma.noteLink.delete({ where: { id: linkId } });
}
