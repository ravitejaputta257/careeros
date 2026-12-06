import { Prisma, SupportCaseStatus } from "@prisma/client";
import { isAdminRole } from "@/features/admin/constants";
import { adminLabel, formatAdminDate } from "@/features/admin/format";
import type {
  SupportCaseDetail,
  SupportCaseListItem,
  SupportMessageItem,
} from "@/features/admin/types";
import type {
  SupportCaseCreateValues,
  SupportCaseListQueryValues,
  SupportCaseUpdateValues,
  SupportMessageValues,
} from "@/features/admin/schemas";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { adminRoleOf, assertCanManageUsers } from "@/server/admin/admin-access";
import { createAdminActionData, createAuditLogData } from "@/server/admin/audit-writer";
import type { AdminRequestContext } from "@/server/admin/admin-service";
import type { AuthUser } from "@/server/auth/session";

type CaseListRow = Prisma.SupportCaseGetPayload<{
  include: {
    user: { select: { email: true } };
    assignedAdmin: { select: { email: true } };
    _count: { select: { messages: true } };
  };
}>;

function mapCaseListRow(row: CaseListRow): SupportCaseListItem {
  return {
    id: row.id,
    subject: row.subject,
    status: row.status,
    statusLabel: adminLabel(row.status),
    priority: row.priority,
    userEmail: row.user.email,
    assignedAdminEmail: row.assignedAdmin?.email ?? null,
    messageCount: row._count.messages,
    createdLabel: formatAdminDate(row.createdAt) ?? row.createdAt.toISOString(),
    updatedLabel: formatAdminDate(row.updatedAt) ?? row.updatedAt.toISOString(),
  };
}

export async function listSupportCases(query: SupportCaseListQueryValues): Promise<{
  items: SupportCaseListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  q: string;
  status: string;
}> {
  const where: Prisma.SupportCaseWhereInput = {
    ...(query.q
      ? {
          OR: [
            { subject: { contains: query.q, mode: "insensitive" } },
            { user: { email: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(query.status !== "ALL" ? { status: query.status as SupportCaseStatus } : {}),
  };
  const skip = (query.page - 1) * query.pageSize;

  const [rows, total] = await Promise.all([
    prisma.supportCase.findMany({
      where,
      include: {
        user: { select: { email: true } },
        assignedAdmin: { select: { email: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: "desc" },
      skip,
      take: query.pageSize,
    }),
    prisma.supportCase.count({ where }),
  ]);

  return {
    items: rows.map(mapCaseListRow),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    q: query.q ?? "",
    status: query.status,
  };
}

export async function getSupportCase(id: string): Promise<SupportCaseDetail> {
  const row = await prisma.supportCase.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true } },
      assignedAdmin: { select: { email: true } },
      messages: {
        include: { author: { select: { email: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!row) throw new NotFoundError("Support case not found.");

  const messages: SupportMessageItem[] = row.messages.map((message) => ({
    id: message.id,
    authorEmail: message.author?.email ?? null,
    body: message.body,
    isInternal: message.isInternal,
    createdLabel: formatAdminDate(message.createdAt) ?? message.createdAt.toISOString(),
  }));

  return {
    id: row.id,
    subject: row.subject,
    status: row.status,
    statusLabel: adminLabel(row.status),
    priority: row.priority,
    userEmail: row.user.email,
    assignedAdminEmail: row.assignedAdmin?.email ?? null,
    messageCount: row.messages.length,
    createdLabel: formatAdminDate(row.createdAt) ?? row.createdAt.toISOString(),
    updatedLabel: formatAdminDate(row.updatedAt) ?? row.updatedAt.toISOString(),
    description: row.description,
    userId: row.userId,
    resolvedLabel: formatAdminDate(row.resolvedAt),
    messages,
  };
}

async function writeCaseAudit(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  requestContext: AdminRequestContext,
  caseId: string,
  tenantId: string | null,
  operation: string,
  status: string,
  reason: string,
): Promise<void> {
  const metadata = { operation, caseId, status };
  await tx.adminAction.create({
    data: createAdminActionData({
      adminUserId: actor.id,
      action: "RESOLVE_REPORT",
      reason,
      tenantId,
      metadata,
      ipAddress: requestContext.ipAddress,
      userAgent: requestContext.userAgent,
    }),
  });
  await tx.auditLog.create({
    data: createAuditLogData({
      adminUserId: actor.id,
      action: "RESOLVE_REPORT",
      reason,
      tenantId,
      metadata,
      ipAddress: requestContext.ipAddress,
      userAgent: requestContext.userAgent,
    }),
  });
}

export async function createSupportCase(
  actor: AuthUser,
  input: SupportCaseCreateValues,
  requestContext: AdminRequestContext,
): Promise<SupportCaseDetail> {
  assertCanManageUsers(actor);
  const target = await prisma.user.findUnique({
    where: { id: input.userId },
    include: { memberships: { orderBy: { createdAt: "asc" }, take: 1 } },
  });
  if (!target) throw new NotFoundError("User not found.");

  const tenantId = target.memberships[0]?.tenantId ?? null;
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.supportCase.create({
      data: {
        tenantId,
        userId: input.userId,
        subject: input.subject,
        description: input.description,
        priority: input.priority,
        status: SupportCaseStatus.OPEN,
      },
    });
    await writeCaseAudit(
      tx,
      actor,
      requestContext,
      row.id,
      tenantId,
      "CASE_CREATED",
      row.status,
      input.description,
    );
    return row;
  });

  return getSupportCase(created.id);
}

export async function updateSupportCase(
  actor: AuthUser,
  id: string,
  input: SupportCaseUpdateValues,
  requestContext: AdminRequestContext,
): Promise<SupportCaseDetail> {
  assertCanManageUsers(actor);
  const existing = await prisma.supportCase.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Support case not found.");

  if (input.assignedAdminId) {
    const assigned = await prisma.user.findUnique({ where: { id: input.assignedAdminId } });
    if (!assigned || !isAdminRole(assigned.platformRole)) {
      throw new ValidationError([
        { field: "assignedAdminId", message: "Choose an active support or admin user." },
      ]);
    }
  }

  const resolved = input.status === SupportCaseStatus.RESOLVED || input.status === SupportCaseStatus.CLOSED;
  await prisma.$transaction(async (tx) => {
    await tx.supportCase.update({
      where: { id },
      data: {
        status: input.status,
        assignedAdminId: input.assignedAdminId === undefined ? undefined : input.assignedAdminId,
        resolvedAt: resolved ? (existing.resolvedAt ?? new Date()) : null,
      },
    });
    await writeCaseAudit(
      tx,
      actor,
      requestContext,
      id,
      existing.tenantId,
      "CASE_UPDATED",
      input.status,
      input.reason,
    );
  });

  return getSupportCase(id);
}

export async function addSupportMessage(
  actor: AuthUser,
  id: string,
  input: SupportMessageValues,
  requestContext: AdminRequestContext,
): Promise<SupportCaseDetail> {
  assertAdminRoleForReply(actor);
  const existing = await prisma.supportCase.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Support case not found.");

  await prisma.$transaction(async (tx) => {
    await tx.supportCaseMessage.create({
      data: {
        caseId: id,
        authorUserId: actor.id,
        body: input.body,
        isInternal: input.isInternal,
      },
    });
    await writeCaseAudit(
      tx,
      actor,
      requestContext,
      id,
      existing.tenantId,
      input.isInternal ? "INTERNAL_NOTE_ADDED" : "REPLY_ADDED",
      existing.status,
      input.reason,
    );
  });

  return getSupportCase(id);
}

function assertAdminRoleForReply(actor: AuthUser): void {
  adminRoleOf(actor);
  if (actor.status !== "ACTIVE" && actor.status !== undefined) {
    throw new ForbiddenError("An active admin account is required.");
  }
}
