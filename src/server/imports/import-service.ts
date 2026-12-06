import { Prisma } from "@prisma/client";
import type { ApplicationFormValues } from "@/features/applications/schemas";
import { IMPORT_PAGE_SIZE } from "@/features/imports/constants";
import {
  importDisplayTitle,
  importExcerpt,
  importSourceTypeLabel,
  importStatusLabel,
} from "@/features/imports/format";
import {
  importPayloadSchema,
  type ApplicationFromImportValues,
  type ImportDraftCreateValues,
  type ImportDraftListQueryValues,
  type ImportDraftStatusUpdateValues,
  type ImportPayload,
} from "@/features/imports/schemas";
import type {
  ImportDraftList,
  ImportDraftListItem,
  ImportDraftView,
} from "@/features/imports/types";
import { formatDateTime } from "@/lib/date";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { createApplicationRecord } from "@/server/applications/application-service";
import {
  ensurePersonalWorkspace,
  getAccessibleWorkspaces,
  type WorkspaceOwner,
} from "@/server/workspaces/workspace-service";


type ImportRow = Prisma.ExternalImportDraftGetPayload<Record<string, never>>;

async function requireImportContext(userId: string): Promise<{ tenantIds: string[] }> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  if (tenantIds.length === 0) {
    throw new ForbiddenError("No accessible workspace is available for imports.");
  }
  return { tenantIds };
}

function assertUuid(value: string, label: string): void {
  if (!isUuid(value)) {
    throw new ValidationError([{ field: "id", message: `${label} must be a UUID.` }]);
  }
}

function readPayload(payload: Prisma.JsonValue): ImportPayload {
  const parsed = importPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ConflictError("This import draft has unreadable data.");
  }
  return parsed.data;
}

function payloadJson(payload: ImportPayload): Prisma.InputJsonValue {
  return payload as unknown as Prisma.InputJsonValue;
}

function toListItem(row: ImportRow, timeZone: string): ImportDraftListItem {
  const payload = readPayload(row.payload);

  return {
    id: row.id,
    title: row.title ?? importDisplayTitle(payload.titleHint, payload.companyHint),
    company: payload.companyHint,
    status: row.status,
    statusLabel: importStatusLabel(row.status),
    sourceTypeLabel: importSourceTypeLabel(),
    charCount: payload.charCount,
    excerpt: importExcerpt(payload.text),
    createdLabel: formatDateTime(row.createdAt, timeZone),
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
    applicationId: payload.applicationId ?? null,
  };
}

function toView(row: ImportRow, timeZone: string): ImportDraftView {
  const payload = readPayload(row.payload);

  return {
    ...toListItem(row, timeZone),
    text: payload.text,
    titleHint: payload.titleHint,
    companyHint: payload.companyHint,
    sourceUrl: payload.sourceUrl,
    error: row.error,
  };
}

export async function listImports(
  userId: string,
  query: ImportDraftListQueryValues,
  timeZone: string,
): Promise<ImportDraftList> {
  const { tenantIds } = await requireImportContext(userId);
  const where: Prisma.ExternalImportDraftWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    ...(query.status === "ALL" ? {} : { status: query.status }),
    ...(query.q
      ? { title: { contains: query.q, mode: "insensitive" as const } }
      : {}),
  };
  const sortField =
    query.sort === "created" ? "createdAt" : query.sort === "title" ? "title" : "updatedAt";
  const orderBy: Prisma.ExternalImportDraftOrderByWithRelationInput[] = [
    { [sortField]: query.order },
    { id: "asc" },
  ];

  const [total, rows] = await Promise.all([
    prisma.externalImportDraft.count({ where }),
    prisma.externalImportDraft.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * IMPORT_PAGE_SIZE,
      take: IMPORT_PAGE_SIZE,
    }),
  ]);

  return {
    items: rows.map((row) => toListItem(row, timeZone)),
    total,
    page: query.page,
    pageSize: IMPORT_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / IMPORT_PAGE_SIZE)),
    status: query.status,
    q: query.q ?? null,
    sort: query.sort,
    order: query.order,
  };
}

export async function getImport(
  userId: string,
  id: string,
  timeZone: string,
): Promise<ImportDraftView> {
  assertUuid(id, "Import draft ID");
  const { tenantIds } = await requireImportContext(userId);
  const row = await prisma.externalImportDraft.findFirst({
    where: { id, userId, tenantId: { in: tenantIds } },
  });
  if (!row) throw new NotFoundError("Import draft not found.");
  return toView(row, timeZone);
}

export async function createImport(
  owner: WorkspaceOwner,
  input: ImportDraftCreateValues,
  timeZone: string,
): Promise<ImportDraftView> {
  const workspace = await ensurePersonalWorkspace(owner);
  const titleHint = input.titleHint || null;
  const companyHint = input.companyHint || null;
  const sourceUrl = input.sourceUrl || null;
  const payload: ImportPayload = {
    version: 1,
    sourceType: "JOB_DESCRIPTION",
    text: input.text,
    charCount: input.text.length,
    titleHint,
    companyHint,
    sourceUrl,
    importedAt: new Date().toISOString(),
    applicationId: null,
  };

  const row = await prisma.externalImportDraft.create({
    data: {
      tenantId: workspace.id,
      userId: owner.id,
      provider: null,
      sourceType: "JOB_DESCRIPTION",
      externalId: null,
      title: importDisplayTitle(titleHint, companyHint),
      payload: payloadJson(payload),
      status: "PENDING",
      error: null,
    },
  });

  return toView(row, timeZone);
}

export async function setImportStatus(
  userId: string,
  id: string,
  input: ImportDraftStatusUpdateValues,
  timeZone: string,
): Promise<ImportDraftView> {
  assertUuid(id, "Import draft ID");
  const { tenantIds } = await requireImportContext(userId);

  return prisma.$transaction(async (tx) => {
    const row = await tx.externalImportDraft.findFirst({
      where: { id, userId, tenantId: { in: tenantIds } },
    });
    if (!row) throw new NotFoundError("Import draft not found.");
    if (row.status !== "PENDING") {
      throw new ConflictError(`This draft is already ${importStatusLabel(row.status)}.`);
    }

    const updated = await tx.externalImportDraft.update({
      where: { id },
      data: { status: input.status },
    });
    return toView(updated, timeZone);
  });
}

function applicationInput(
  payload: ImportPayload,
  input: ApplicationFromImportValues,
): ApplicationFormValues {
  return {
    companyName: input.companyName,
    title: input.title,
    stage: "SAVED",
    source: input.source,
    appliedAt: input.appliedAt,
    location: "",
    workMode: "",
    salaryMin: "",
    salaryMax: "",
    currency: "INR",
    sourceUrl: input.sourceUrl ?? payload.sourceUrl ?? "",
    description: input.description,
    outcome: "NONE",
    priority: "0",
  };
}

export async function createApplicationFromImport(
  owner: WorkspaceOwner,
  id: string,
  input: ApplicationFromImportValues,
): Promise<string> {
  assertUuid(id, "Import draft ID");
  const { tenantIds } = await requireImportContext(owner.id);
  const row = await prisma.externalImportDraft.findFirst({
    where: { id, userId: owner.id, tenantId: { in: tenantIds } },
  });
  if (!row) throw new NotFoundError("Import draft not found.");
  if (row.status !== "REVIEW_CONFIRMED") {
    throw new ConflictError("Confirm this import draft before creating an application.");
  }

  const payload = readPayload(row.payload);
  if (payload.applicationId) {
    const existing = await prisma.application.findFirst({
      where: {
        id: payload.applicationId,
        userId: owner.id,
        tenantId: row.tenantId,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (existing) return existing.id;
  }

  return prisma.$transaction(async (tx) => {
    const applicationId = await createApplicationRecord(
      tx,
      owner,
      row.tenantId,
      applicationInput(payload, input),
    );
    const nextPayload: ImportPayload = { ...payload, applicationId };
    await tx.externalImportDraft.update({
      where: { id },
      data: { payload: payloadJson(nextPayload) },
    });
    return applicationId;
  });
}
