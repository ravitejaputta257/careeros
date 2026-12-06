import {
  ApplicationEventType,
  ApplicationStage,
  Prisma,
  type ApplicationOutcome,
  type ApplicationSource,
} from "@prisma/client";
import {
  eventLabel,
  salaryDisplay,
  sourceLabel,
  stageLabel,
} from "@/features/applications/format";
import type { ApplicationStageValue } from "@/features/applications/constants";
import type {
  ApplicationFormValues,
  ApplicationUpdateValues,
} from "@/features/applications/schemas";
import type {
  ApplicationDetail,
  ApplicationList,
  ApplicationListQuery,
  ApplicationListItem,
} from "@/features/applications/types";
import { dateKey, formatDateOnly, formatDateTime } from "@/lib/date";
import { NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import {
  ensurePersonalWorkspace,
  getAccessibleWorkspaces,
  type WorkspaceOwner,
} from "@/server/workspaces/workspace-service";

export type ApplicationOwner = WorkspaceOwner;

function nullableText(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function decimalOrNull(value: string | undefined | null): Prisma.Decimal | null {
  const trimmed = value?.trim();
  return trimmed ? new Prisma.Decimal(trimmed) : null;
}

function dateOnlyOrNull(value: string | undefined | null): Date | null {
  const trimmed = value?.trim();
  return trimmed ? new Date(`${trimmed}T00:00:00.000Z`) : null;
}

function priorityNumber(value: string | undefined | null): number {
  const parsed = Number(value ?? "0");
  return Number.isFinite(parsed) ? parsed : 0;
}

async function findOwnedApplication(
  ownerId: string,
  tenantIds: string[],
  id: string,
  select: Prisma.ApplicationSelect,
) {
  if (!isUuid(id)) return null;

  return prisma.application.findFirst({
    where: { id, userId: ownerId, tenantId: { in: tenantIds }, deletedAt: null },
    select,
  });
}

export async function listApplications(
  userId: string,
  query: ApplicationListQuery,
): Promise<ApplicationList> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const skip = (query.page - 1) * query.pageSize;

  const where: Prisma.ApplicationWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    ...(query.view === "all" ? {} : { archived: query.view === "archived" }),
    ...(query.stage === "ALL" ? {} : { stage: query.stage as ApplicationStage }),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { company: { name: { contains: query.q, mode: "insensitive" } } },
            { location: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.ApplicationOrderByWithRelationInput[] = (() => {
    switch (query.sort) {
      case "applied":
        return [{ appliedAt: query.order }, { updatedAt: "desc" }];
      case "company":
        return [{ company: { name: query.order } }, { updatedAt: "desc" }];
      case "title":
        return [{ title: query.order }, { updatedAt: "desc" }];
      default:
        return [{ updatedAt: query.order }];
    }
  })();

  const [total, rows] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      select: {
        id: true,
        title: true,
        stage: true,
        source: true,
        location: true,
        appliedAt: true,
        updatedAt: true,
        archived: true,
        salaryMin: true,
        salaryMax: true,
        currency: true,
        company: { select: { name: true } },
      },
      orderBy,
      skip,
      take: query.pageSize,
    }),
  ]);

  const items: ApplicationListItem[] = rows.map((row) => ({
    id: row.id,
    company: row.company.name,
    title: row.title,
    stage: row.stage,
    stageLabel: stageLabel(row.stage),
    sourceLabel: sourceLabel(row.source),
    location: row.location,
    appliedLabel: row.appliedAt ? formatDateOnly(row.appliedAt) : "Not applied",
    updatedLabel: formatDateOnly(row.updatedAt),
    salaryLabel: salaryDisplay(
      row.salaryMin?.toString() ?? null,
      row.salaryMax?.toString() ?? null,
      row.currency,
    ),
    archived: row.archived,
  }));

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function createApplicationRecord(
  tx: Prisma.TransactionClient,
  owner: { id: string },
  tenantId: string,
  input: ApplicationFormValues,
): Promise<string> {
  const companyName = input.companyName.trim();
  const stage = input.stage as ApplicationStage;

  const company = await tx.company.upsert({
    where: { tenantId_name: { tenantId, name: companyName } },
    create: { tenantId, name: companyName },
    update: {},
    select: { id: true },
  });

  const application = await tx.application.create({
    data: {
      tenantId,
      userId: owner.id,
      companyId: company.id,
      title: input.title.trim(),
      source: input.source as ApplicationSource,
      sourceUrl: nullableText(input.sourceUrl),
      location: nullableText(input.location),
      workMode: nullableText(input.workMode),
      salaryMin: decimalOrNull(input.salaryMin),
      salaryMax: decimalOrNull(input.salaryMax),
      currency: input.currency.trim().toUpperCase(),
      description: nullableText(input.description),
      appliedAt: dateOnlyOrNull(input.appliedAt),
      stage,
      outcome: input.outcome as ApplicationOutcome,
      priority: priorityNumber(input.priority),
    },
    select: { id: true },
  });

  await tx.applicationEvent.create({
    data: {
      applicationId: application.id,
      type: ApplicationEventType.CREATED,
      toStage: stage,
    },
  });

  return application.id;
}

export async function createApplication(
  owner: ApplicationOwner,
  input: ApplicationFormValues,
): Promise<string> {
  const workspace = await ensurePersonalWorkspace(owner);
  return prisma.$transaction((tx) => createApplicationRecord(tx, owner, workspace.id, input));
}

export async function updateApplication(
  owner: ApplicationOwner,
  id: string,
  input: ApplicationUpdateValues,
): Promise<string> {
  const { tenantIds } = await getAccessibleWorkspaces(owner.id);
  const existing = await findOwnedApplication(owner.id, tenantIds, id, {
    id: true,
    tenantId: true,
    stage: true,
  });

  if (!existing) throw new NotFoundError("Application not found.");

  return prisma.$transaction(async (tx) => {
    const data: Prisma.ApplicationUncheckedUpdateInput = {};

    if (input.companyName !== undefined) {
      const companyName = input.companyName.trim();
      const company = await tx.company.upsert({
        where: { tenantId_name: { tenantId: existing.tenantId, name: companyName } },
        create: { tenantId: existing.tenantId, name: companyName },
        update: {},
        select: { id: true },
      });
      data.companyId = company.id;
    }

    if (input.title !== undefined) data.title = input.title.trim();
    if (input.source !== undefined) data.source = input.source as ApplicationSource;
    if (input.sourceUrl !== undefined) data.sourceUrl = nullableText(input.sourceUrl);
    if (input.location !== undefined) data.location = nullableText(input.location);
    if (input.workMode !== undefined) data.workMode = nullableText(input.workMode);
    if (input.salaryMin !== undefined) data.salaryMin = decimalOrNull(input.salaryMin);
    if (input.salaryMax !== undefined) data.salaryMax = decimalOrNull(input.salaryMax);
    if (input.currency !== undefined) data.currency = input.currency.trim().toUpperCase();
    if (input.description !== undefined) data.description = nullableText(input.description);
    if (input.appliedAt !== undefined) data.appliedAt = dateOnlyOrNull(input.appliedAt);
    if (input.stage !== undefined) data.stage = input.stage as ApplicationStage;
    if (input.outcome !== undefined) data.outcome = input.outcome as ApplicationOutcome;
    if (input.priority !== undefined) data.priority = priorityNumber(input.priority);
    if (input.archived !== undefined) data.archived = input.archived;

    await tx.application.update({ where: { id }, data });

    if (input.stage !== undefined && input.stage !== existing.stage) {
      await tx.applicationEvent.create({
        data: {
          applicationId: id,
          type: ApplicationEventType.STAGE_CHANGED,
          fromStage: existing.stage,
          toStage: input.stage as ApplicationStage,
        },
      });
    }

    return id;
  });
}

export async function changeApplicationStage(
  owner: ApplicationOwner,
  id: string,
  stage: ApplicationStageValue,
): Promise<string> {
  return updateApplication(owner, id, { stage });
}

export async function addApplicationNote(
  owner: ApplicationOwner,
  id: string,
  note: string,
): Promise<string> {
  const { tenantIds } = await getAccessibleWorkspaces(owner.id);
  const existing = await findOwnedApplication(owner.id, tenantIds, id, { id: true });

  if (!existing) throw new NotFoundError("Application not found.");

  const event = await prisma.applicationEvent.create({
    data: {
      applicationId: id,
      type: ApplicationEventType.NOTE_ADDED,
      note: note.trim(),
    },
    select: { id: true },
  });

  return event.id;
}

export async function softDeleteApplication(owner: ApplicationOwner, id: string): Promise<void> {
  const { tenantIds } = await getAccessibleWorkspaces(owner.id);
  const existing = await findOwnedApplication(owner.id, tenantIds, id, { id: true });

  if (!existing) throw new NotFoundError("Application not found.");

  await prisma.application.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function getApplicationDetail(
  ownerId: string,
  id: string,
  timeZone = "UTC",
): Promise<ApplicationDetail | null> {
  const { tenantIds } = await getAccessibleWorkspaces(ownerId);
  const application = await findOwnedApplication(ownerId, tenantIds, id, {
    id: true,
    title: true,
    stage: true,
    outcome: true,
    source: true,
    sourceUrl: true,
    location: true,
    workMode: true,
    salaryMin: true,
    salaryMax: true,
    currency: true,
    description: true,
    appliedAt: true,
    priority: true,
    archived: true,
    createdAt: true,
    updatedAt: true,
    company: { select: { name: true } },
    events: { orderBy: { occurredAt: "desc" }, take: 50 },
  });

  if (!application) return null;

  const salaryMin = application.salaryMin?.toString() ?? null;
  const salaryMax = application.salaryMax?.toString() ?? null;

  return {
    id: application.id,
    companyName: application.company.name,
    title: application.title,
    stage: application.stage,
    stageLabel: stageLabel(application.stage),
    outcome: application.outcome,
    outcomeLabel: stageLabel(application.outcome),
    source: application.source,
    sourceLabel: sourceLabel(application.source),
    sourceUrl: application.sourceUrl,
    location: application.location,
    workMode: application.workMode,
    salaryMin,
    salaryMax,
    currency: application.currency,
    salaryLabel: salaryDisplay(salaryMin, salaryMax, application.currency),
    description: application.description,
    appliedAt: application.appliedAt ? dateKey(application.appliedAt) : null,
    appliedLabel: application.appliedAt ? formatDateOnly(application.appliedAt) : "Not applied",
    priority: application.priority,
    archived: application.archived,
    createdLabel: formatDateTime(application.createdAt, timeZone),
    updatedLabel: formatDateTime(application.updatedAt, timeZone),
    timeline: application.events.map((event) => ({
      id: event.id,
      type: event.type,
      typeLabel: eventLabel(event.type),
      fromStageLabel: event.fromStage ? stageLabel(event.fromStage) : null,
      toStageLabel: event.toStage ? stageLabel(event.toStage) : null,
      note: event.note,
      occurredAt: event.occurredAt.toISOString(),
      occurredLabel: formatDateTime(event.occurredAt, timeZone),
    })),
  };
}
