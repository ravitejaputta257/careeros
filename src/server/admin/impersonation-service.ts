import { randomUUID } from "node:crypto";
import { AuditAction, Prisma } from "@prisma/client";
import {
  adminLabel,
  formatAdminDate,
} from "@/features/admin/format";
import type {
  ImpersonationActiveView,
  ImpersonationRequestStatus,
  ImpersonationRequestView,
} from "@/features/admin/types";
import type {
  ImpersonationApproveValues,
  ImpersonationRequestValues,
} from "@/features/admin/schemas";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertCanApproveImpersonation,
  assertCanManageUsers,
} from "@/server/admin/admin-access";
import { createAuditEventData } from "@/server/admin/audit-writer";
import type { AdminRequestContext } from "@/server/admin/admin-service";
import {
  issueImpersonationToken,
  readActiveImpersonation,
  readImpersonationToken,
} from "@/server/admin/impersonation-session";
import type { AuthUser } from "@/server/auth/session";

const TARGET_TYPE = "IMPERSONATION_REQUEST";

type RequestEvent = {
  event: string;
  occurredAt: Date;
  context: Record<string, unknown>;
};

type RequestAggregate = {
  id: string;
  events: RequestEvent[];
};

function normalizeContext(value: Prisma.JsonValue | null): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function buildView(
  aggregate: RequestAggregate,
  users: Map<string, { name: string; email: string }>,
): ImpersonationRequestView {
  const ordered = aggregate.events.slice().sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  const first = ordered[0];
  const requestContext = first?.context ?? {};
  const approveEvent = ordered.find((event) => event.event === "APPROVED");
  const startEvent = ordered.find((event) => event.event === "STARTED");
  const stopEvent = ordered.find((event) => event.event === "STOPPED");

  const requesterId = text(requestContext.requesterId) ?? "";
  const targetUserId = text(requestContext.targetUserId) ?? "";
  const scope = text(requestContext.scope) ?? "USER_PROFILE";
  const reason = text(requestContext.reason) ?? "No reason recorded";
  const durationMinutes =
    typeof requestContext.durationMinutes === "number" ? requestContext.durationMinutes : 15;
  const expiresAt = startEvent ? text(startEvent.context.expiresAt) : null;
  const expired = expiresAt ? new Date(expiresAt).getTime() <= Date.now() : false;

  let status: ImpersonationRequestStatus = "PENDING";
  if (stopEvent) status = "STOPPED";
  else if (startEvent) status = expired ? "EXPIRED" : "ACTIVE";
  else if (approveEvent) status = "APPROVED";

  const approvedById = approveEvent ? text(approveEvent.context.approvedById) : null;
  const labelFor = (id: string | null): string => {
    if (!id) return "—";
    const user = users.get(id);
    return user ? user.name.trim() || user.email : "Unknown user";
  };

  return {
    id: aggregate.id,
    status,
    requesterId,
    requesterLabel: labelFor(requesterId),
    targetUserId,
    targetLabel: labelFor(targetUserId),
    scope,
    scopeLabel: adminLabel(scope),
    reason,
    durationMinutes,
    requestedAt: first ? first.occurredAt.toISOString() : new Date().toISOString(),
    requestedLabel: first
      ? formatAdminDate(first.occurredAt) ?? first.occurredAt.toISOString()
      : "—",
    approvedById,
    approvedByLabel: labelFor(approvedById),
    startedAt: startEvent ? startEvent.occurredAt.toISOString() : null,
    expiresAt,
    expiresLabel: expiresAt ? formatAdminDate(expiresAt) : null,
    stoppedAt: stopEvent ? stopEvent.occurredAt.toISOString() : null,
  };
}

export async function listImpersonationRequests(): Promise<ImpersonationRequestView[]> {
  const rows = await prisma.auditLog.findMany({
    where: { action: AuditAction.ADMIN_IMPERSONATION, targetType: TARGET_TYPE },
    orderBy: { occurredAt: "asc" },
    take: 500,
  });

  const aggregates = new Map<string, RequestAggregate>();
  const userIds = new Set<string>();

  for (const row of rows) {
    const context = normalizeContext(row.context);
    const id = text(context.requestId) ?? row.targetId;
    if (!id) continue;

    const aggregate = aggregates.get(id) ?? { id, events: [] };
    aggregate.events.push({ event: text(context.event) ?? "UNKNOWN", occurredAt: row.occurredAt, context });
    aggregates.set(id, aggregate);

    for (const key of ["requesterId", "targetUserId", "approvedById"]) {
      const value = text(context[key]);
      if (value) userIds.add(value);
    }
  }

  const users = await prisma.user.findMany({
    where: { id: { in: Array.from(userIds) } },
    select: { id: true, name: true, email: true },
  });
  const userMap = new Map(users.map((user) => [user.id, user]));

  return Array.from(aggregates.values())
    .map((aggregate) => buildView(aggregate, userMap))
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
}

export async function getImpersonationRequest(id: string): Promise<ImpersonationRequestView> {
  const request = (await listImpersonationRequests()).find((item) => item.id === id);
  if (!request) throw new NotFoundError("Support view request not found.");
  return request;
}

async function writeEvent(input: {
  requestId: string;
  userId: string | null;
  event: string;
  context: Record<string, unknown>;
  requestContext: AdminRequestContext;
}): Promise<void> {
  await prisma.auditLog.create({
    data: createAuditEventData({
      userId: input.userId,
      action: AuditAction.ADMIN_IMPERSONATION,
      targetType: TARGET_TYPE,
      targetId: input.requestId,
      context: { ...input.context, event: input.event, requestId: input.requestId },
      ipAddress: input.requestContext.ipAddress,
      userAgent: input.requestContext.userAgent,
    }),
  });
}

export async function requestImpersonation(
  actor: AuthUser,
  input: ImpersonationRequestValues,
  requestContext: AdminRequestContext,
): Promise<ImpersonationRequestView> {
  assertCanManageUsers(actor);
  if (actor.id === input.targetUserId) {
    throw new ForbiddenError("You cannot request support view of your own account.");
  }

  const target = await prisma.user.findUnique({ where: { id: input.targetUserId } });
  if (!target || target.status !== "ACTIVE" || target.deletedAt) {
    throw new NotFoundError("The target user is not available for support view.");
  }

  const requestId = randomUUID();
  await writeEvent({
    requestId,
    userId: actor.id,
    event: "REQUESTED",
    requestContext,
    context: {
      requesterId: actor.id,
      targetUserId: target.id,
      targetEmail: target.email,
      scope: input.scope,
      reason: input.reason,
      durationMinutes: input.durationMinutes,
      status: "PENDING",
    },
  });

  return getImpersonationRequest(requestId);
}

export async function approveImpersonation(
  actor: AuthUser,
  id: string,
  input: ImpersonationApproveValues,
  requestContext: AdminRequestContext,
): Promise<ImpersonationRequestView> {
  assertCanApproveImpersonation(actor);
  const request = await getImpersonationRequest(id);
  if (request.status !== "PENDING") {
    throw new ConflictError("Only a pending support view request can be approved.");
  }
  if (request.requesterId === actor.id) {
    throw new ForbiddenError("A requester cannot approve their own support view request.");
  }
  const target = await prisma.user.findUnique({ where: { id: request.targetUserId } });
  if (!target || target.status !== "ACTIVE" || target.deletedAt) {
    throw new NotFoundError("The target user is no longer available.");
  }

  await writeEvent({
    requestId: id,
    userId: actor.id,
    event: "APPROVED",
    requestContext,
    context: {
      approvedById: actor.id,
      reason: input.reason,
      status: "APPROVED",
    },
  });

  return getImpersonationRequest(id);
}

export async function startImpersonation(
  actor: AuthUser,
  id: string,
  requestContext: AdminRequestContext,
): Promise<{ token: string; view: ImpersonationRequestView }> {
  assertCanManageUsers(actor);
  const request = await getImpersonationRequest(id);
  if (request.requesterId !== actor.id) {
    throw new ForbiddenError("Only the requester can start this support view session.");
  }
  if (request.status !== "APPROVED") {
    throw new ConflictError("This support view request has not been approved.");
  }

  const existingActive = (await listImpersonationRequests()).find(
    (item) => item.requesterId === actor.id && item.status === "ACTIVE",
  );
  if (existingActive) {
    throw new ConflictError("End the active support view session before starting another.");
  }

  const target = await prisma.user.findUnique({ where: { id: request.targetUserId } });
  if (!target || target.status !== "ACTIVE" || target.deletedAt) {
    throw new NotFoundError("The target user is no longer available.");
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + request.durationMinutes * 60 * 1000);
  const token = issueImpersonationToken({
    requestId: request.id,
    adminUserId: actor.id,
    targetUserId: target.id,
    targetEmail: target.email,
    scope: request.scope as Parameters<typeof issueImpersonationToken>[0]["scope"],
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });

  await writeEvent({
    requestId: id,
    userId: actor.id,
    event: "STARTED",
    requestContext,
    context: {
      targetUserId: target.id,
      targetEmail: target.email,
      scope: request.scope,
      durationMinutes: request.durationMinutes,
      expiresAt: expiresAt.toISOString(),
      status: "ACTIVE",
    },
  });

  return { token, view: await getImpersonationRequest(id) };
}

export async function stopImpersonation(
  actor: AuthUser,
  cookieValue: string | undefined,
  requestContext: AdminRequestContext,
): Promise<void> {
  if (!cookieValue) return;
  const payload = readImpersonationToken(cookieValue);
  if (!payload) return;
  if (payload.adminUserId !== actor.id) {
    throw new ForbiddenError("Only the support-view owner can end this session.");
  }

  await writeEvent({
    requestId: payload.requestId,
    userId: actor.id,
    event: "STOPPED",
    requestContext,
    context: {
      targetUserId: payload.targetUserId,
      scope: payload.scope,
      reason: "Support view ended.",
      status: "STOPPED",
    },
  });
}

export async function getActiveImpersonation(
  cookieValue: string | undefined,
  actor: AuthUser,
): Promise<ImpersonationActiveView | null> {
  return readActiveImpersonation(cookieValue, actor.id);
}
