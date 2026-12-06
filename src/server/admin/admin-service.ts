import {
  PlatformRole,
  Prisma,
  SupportCaseStatus,
  UserStatus,
  type AuditAction,
} from "@prisma/client";
import {
  adminLabel,
  formatAdminDate,
  summarizeAuditContext,
} from "@/features/admin/format";
import type {
  AdminMembershipItem,
  AdminOverviewData,
  AdminSubscriptionItem,
  AdminUserDetail,
  AdminUserListItem,
  AuditListItem,
} from "@/features/admin/types";
import type {
  AuditListQueryValues,
  AdminUserListQueryValues,
  UserActionValues,
} from "@/features/admin/schemas";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { adminRoleOf, assertCanManageUsers } from "@/server/admin/admin-access";
import { createAdminActionData, createAuditLogData } from "@/server/admin/audit-writer";
import type { AuthUser } from "@/server/auth/session";
import { healthService } from "@/server/health/health-service";

export type AdminRequestContext = {
  ipAddress: string | null;
  userAgent: string | null;
};

type AuditRow = {
  id: string;
  action: AuditAction;
  targetType: string;
  targetId: string | null;
  context: Prisma.JsonValue | null;
  occurredAt: Date;
  ipAddress: string | null;
  user: { id: string; name: string; email: string } | null;
};

function mapAuditRow(row: AuditRow): AuditListItem {
  return {
    id: row.id,
    action: row.action,
    actionLabel: adminLabel(row.action),
    actorId: row.user?.id ?? null,
    actorLabel: row.user
      ? row.user.name.trim() || row.user.email || "Unknown actor"
      : "System",
    targetType: row.targetType,
    targetId: row.targetId,
    contextSummary: summarizeAuditContext(row.context),
    occurredAt: row.occurredAt.toISOString(),
    occurredLabel: formatAdminDate(row.occurredAt) ?? row.occurredAt.toISOString(),
    ipAddress: row.ipAddress,
  };
}

const auditSelect = {
  id: true,
  action: true,
  targetType: true,
  targetId: true,
  context: true,
  occurredAt: true,
  ipAddress: true,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.AuditLogSelect;

function auditDateRange(from?: string, to?: string): Prisma.DateTimeFilter {
  const range: Prisma.DateTimeFilter = {};
  if (from) {
    const start = new Date(`${from}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime())) {
      throw new ValidationError([{ field: "from", message: "Use a valid date." }]);
    }
    range.gte = start;
  }
  if (to) {
    const end = new Date(`${to}T23:59:59.999Z`);
    if (Number.isNaN(end.getTime())) {
      throw new ValidationError([{ field: "to", message: "Use a valid date." }]);
    }
    range.lte = end;
  }
  return range;
}

export async function listAuditLogs(query: AuditListQueryValues): Promise<{
  items: AuditListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  action: string;
  actorId: string | null;
  targetType: string | null;
  from: string | null;
  to: string | null;
}> {
  const dateRange = auditDateRange(query.from, query.to);
  const where: Prisma.AuditLogWhereInput = {
    ...(query.action !== "ALL" ? { action: query.action as AuditAction } : {}),
    ...(query.actorId ? { userId: query.actorId } : {}),
    ...(query.targetType ? { targetType: { contains: query.targetType, mode: "insensitive" } } : {}),
    ...(Object.keys(dateRange).length > 0 ? { occurredAt: dateRange } : {}),
  };
  const skip = (query.page - 1) * query.pageSize;

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      select: auditSelect,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip,
      take: query.pageSize,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    items: rows.map(mapAuditRow),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    action: query.action,
    actorId: query.actorId ?? null,
    targetType: query.targetType ?? null,
    from: query.from ?? null,
    to: query.to ?? null,
  };
}

export async function getAdminOverview(): Promise<AdminOverviewData> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    health,
    users,
    activeUsers,
    suspendedUsers,
    activeSubscriptions,
    openCases,
    activeFlags,
    auditLast7Days,
    groupedSubscriptions,
    recentRows,
  ] = await Promise.all([
    healthService.getReadiness(),
    prisma.user.count(),
    prisma.user.count({ where: { status: UserStatus.ACTIVE, deletedAt: null } }),
    prisma.user.count({ where: { status: UserStatus.SUSPENDED } }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.supportCase.count({
      where: { status: { in: [SupportCaseStatus.OPEN, SupportCaseStatus.IN_PROGRESS, SupportCaseStatus.WAITING] } },
    }),
    prisma.featureFlag.count({ where: { status: "ACTIVE" } }),
    prisma.auditLog.count({ where: { occurredAt: { gte: sevenDaysAgo } } }),
    prisma.subscription.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.auditLog.findMany({
      select: auditSelect,
      orderBy: { occurredAt: "desc" },
      take: 6,
    }),
  ]);

  return {
    health,
    counts: {
      users,
      activeUsers,
      suspendedUsers,
      activeSubscriptions,
      openCases,
      activeFlags,
      auditLast7Days,
    },
    subscriptions: groupedSubscriptions
      .map((group) => ({
        status: group.status,
        label: adminLabel(group.status),
        count: group._count._all,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    recentAudit: recentRows.map(mapAuditRow),
    generatedAt: new Date().toISOString(),
  };
}

type AdminUserRow = Prisma.UserGetPayload<{
  include: { subscriptions: { include: { plan: true } } };
}>;

function mapAdminUserRow(row: AdminUserRow): AdminUserListItem {
  const subscription = row.subscriptions[0];

  return {
    id: row.id,
    name: row.name.trim() || "Unnamed user",
    email: row.email,
    status: row.status,
    statusLabel: adminLabel(row.status),
    platformRole: row.platformRole,
    roleLabel: adminLabel(row.platformRole),
    createdAt: row.createdAt.toISOString(),
    createdLabel: formatAdminDate(row.createdAt) ?? row.createdAt.toISOString(),
    lastLoginLabel: formatAdminDate(row.lastLoginAt) ?? "Never",
    planKey: subscription?.plan.key ?? null,
    subscriptionStatus: subscription?.status ?? null,
    subscriptionLabel: subscription ? adminLabel(subscription.status) : null,
  };
}

export async function listAdminUsers(query: AdminUserListQueryValues): Promise<{
  items: AdminUserListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  q: string;
  status: string;
  role: string;
  sort: string;
  order: string;
}> {
  const where: Prisma.UserWhereInput = {
    ...(query.q
      ? {
          OR: [
            { email: { contains: query.q, mode: "insensitive" } },
            { name: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.status !== "ALL" ? { status: query.status as UserStatus } : {}),
    ...(query.role !== "ALL" ? { platformRole: query.role as PlatformRole } : {}),
  };
  const orderBy: Prisma.UserOrderByWithRelationInput =
    query.sort === "email"
      ? { email: query.order }
      : query.sort === "status"
        ? { status: query.order }
        : { createdAt: query.order };
  const skip = (query.page - 1) * query.pageSize;

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { subscriptions: { orderBy: { createdAt: "desc" }, take: 1, include: { plan: true } } },
      orderBy,
      skip,
      take: query.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: rows.map(mapAdminUserRow),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    q: query.q ?? "",
    status: query.status,
    role: query.role,
    sort: query.sort,
    order: query.order,
  };
}

function mapMembership(row: {
  tenant: { id: string; name: string; status: string };
  role: string;
}): AdminMembershipItem {
  return {
    tenantId: row.tenant.id,
    tenantName: row.tenant.name,
    role: row.role,
    roleLabel: adminLabel(row.role),
    status: adminLabel(row.tenant.status),
  };
}

function mapSubscription(row: {
  id: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date | null;
  plan: { key: string; name: string };
}): AdminSubscriptionItem {
  return {
    id: row.id,
    planKey: row.plan.key,
    planName: row.plan.name,
    status: row.status,
    statusLabel: adminLabel(row.status),
    currentPeriodEndLabel: row.currentPeriodEnd
      ? formatAdminDate(row.currentPeriodEnd)
      : null,
    cancelAtPeriodEnd: row.cancelAtPeriodEnd,
  };
}

export async function getAdminUserDetail(id: string): Promise<AdminUserDetail> {
  const row = await prisma.user.findUnique({
    where: { id },
    include: {
      memberships: { include: { tenant: true }, orderBy: { createdAt: "desc" } },
      subscriptions: { include: { plan: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!row) throw new NotFoundError("User not found.");

  const [auditRows, openCases] = await Promise.all([
    prisma.auditLog.findMany({
      where: { OR: [{ userId: id }, { targetId: id }] },
      select: auditSelect,
      orderBy: { occurredAt: "desc" },
      take: 8,
    }),
    prisma.supportCase.count({
      where: {
        userId: id,
        status: { in: [SupportCaseStatus.OPEN, SupportCaseStatus.IN_PROGRESS, SupportCaseStatus.WAITING] },
      },
    }),
  ]);

  return {
    ...mapAdminUserRow({
      ...row,
      subscriptions: row.subscriptions,
    }),
    memberships: row.memberships.map(mapMembership),
    subscriptions: row.subscriptions.map(mapSubscription),
    recentAudit: auditRows.map(mapAuditRow),
    openCases,
  };
}

const ACTION_TO_ADMIN_ACTION = {
  SUSPEND: "USER_SUSPEND" as const,
  RESTORE: "USER_RESTORE" as const,
  SOFT_DELETE: "USER_DELETE" as const,
};

export async function applyUserAction(
  actor: AuthUser,
  targetUserId: string,
  input: UserActionValues,
  requestContext: AdminRequestContext,
): Promise<AdminUserDetail> {
  assertCanManageUsers(actor);
  const role = adminRoleOf(actor);
  if (input.action === "SOFT_DELETE" && role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Soft deletion requires a super-admin role.");
  }
  if (actor.id === targetUserId) {
    throw new ForbiddenError("You cannot change your own admin account.");
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new NotFoundError("User not found.");

  if ((input.action === "SUSPEND" || input.action === "SOFT_DELETE") && target.platformRole === PlatformRole.SUPER_ADMIN) {
    const otherActiveSuperAdmins = await prisma.user.count({
      where: {
        id: { not: targetUserId },
        platformRole: PlatformRole.SUPER_ADMIN,
        status: UserStatus.ACTIVE,
        deletedAt: null,
      },
    });
    if (otherActiveSuperAdmins === 0) {
      throw new ConflictError("The last active super admin cannot be suspended or deleted.");
    }
  }

  if (input.action === "SUSPEND" && target.status === UserStatus.SUSPENDED) {
    throw new ConflictError("This user is already suspended.");
  }
  if (input.action === "RESTORE" && target.status === UserStatus.ACTIVE && !target.deletedAt) {
    throw new ConflictError("This user is already active.");
  }
  if (input.action === "SOFT_DELETE" && target.status === UserStatus.DELETED) {
    throw new ConflictError("This user is already deleted.");
  }

  const nextStatus =
    input.action === "SUSPEND"
      ? UserStatus.SUSPENDED
      : input.action === "RESTORE"
        ? UserStatus.ACTIVE
        : UserStatus.DELETED;
  const action = ACTION_TO_ADMIN_ACTION[input.action];

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: {
        status: nextStatus,
        ...(input.action === "RESTORE" ? { deletedAt: null } : {}),
        ...(input.action === "SOFT_DELETE" ? { deletedAt: new Date() } : {}),
      },
    });
    await tx.session.deleteMany({ where: { userId: targetUserId } });
    await tx.adminAction.create({
      data: createAdminActionData({
        adminUserId: actor.id,
        targetUserId,
        action,
        reason: input.reason,
        metadata: { operation: input.action, targetEmail: target.email },
        ipAddress: requestContext.ipAddress,
        userAgent: requestContext.userAgent,
      }),
    });
    await tx.auditLog.create({
      data: createAuditLogData({
        adminUserId: actor.id,
        targetUserId,
        action,
        reason: input.reason,
        metadata: { operation: input.action, targetEmail: target.email },
        ipAddress: requestContext.ipAddress,
        userAgent: requestContext.userAgent,
      }),
    });
  });

  return getAdminUserDetail(targetUserId);
}
