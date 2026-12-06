import {
  AdminActionType,
  AuditAction,
  Prisma,
} from "@prisma/client";
const SAFE_CONTEXT_KEYS = [
  "event",
  "operation",
  "action",
  "scope",
  "status",
  "key",
  "reason",
  "requesterId",
  "targetUserId",
  "approvedById",
  "targetEmail",
  "flagKey",
  "caseId",
  "durationMinutes",
  "expiresAt",
  "isInternal",
  "requestId",
] as const;

const AUDIT_ACTION_BY_ADMIN_ACTION: Record<AdminActionType, AuditAction> = {
  USER_SUSPEND: AuditAction.UPDATE,
  USER_RESTORE: AuditAction.UPDATE,
  USER_DELETE: AuditAction.DATA_DELETION,
  RESET_MFA: AuditAction.UPDATE,
  VIEW_AUDIT: AuditAction.READ,
  EXPORT_DATA: AuditAction.EXPORT,
  MANAGE_FEATURE_FLAG: AuditAction.UPDATE,
  RESOLVE_REPORT: AuditAction.UPDATE,
};

export type AdminAuditInput = {
  adminUserId: string;
  action: AdminActionType;
  reason: string;
  targetUserId?: string | null;
  tenantId?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type AuditEventInput = {
  userId: string | null;
  action: AuditAction;
  targetType: string;
  targetId?: string | null;
  tenantId?: string | null;
  context: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
};

function sanitizeContext(metadata: Record<string, unknown> | null | undefined): Prisma.InputJsonValue {
  if (!metadata) return {};

  const safe: Record<string, string | number | boolean> = {};
  for (const key of SAFE_CONTEXT_KEYS) {
    const value = metadata[key];
    if (typeof value === "string") {
      safe[key] = value.slice(0, 500);
    } else if (typeof value === "number" || typeof value === "boolean") {
      safe[key] = value;
    }
  }
  return safe as Prisma.InputJsonValue;
}

export function createAdminActionData(input: AdminAuditInput): Prisma.AdminActionUncheckedCreateInput {
  return {
    adminUserId: input.adminUserId,
    targetUserId: input.targetUserId ?? null,
    tenantId: input.tenantId ?? null,
    action: input.action,
    reason: input.reason,
    metadata: sanitizeContext(input.metadata),
  };
}

export function createAuditLogData(input: AdminAuditInput): Prisma.AuditLogUncheckedCreateInput {
  return {
    tenantId: input.tenantId ?? null,
    userId: input.adminUserId,
    action: AUDIT_ACTION_BY_ADMIN_ACTION[input.action],
    targetType: "ADMIN_ACTION",
    targetId: input.targetUserId ?? null,
    context: sanitizeContext({ ...input.metadata, action: input.action, reason: input.reason }),
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  };
}

export function createAuditEventData(input: AuditEventInput): Prisma.AuditLogUncheckedCreateInput {
  return {
    tenantId: input.tenantId ?? null,
    userId: input.userId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    context: sanitizeContext(input.context),
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  };
}

export function readRequestAuditContext(requestHeaders: Headers): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  const forwarded = requestHeaders.get("x-forwarded-for");
  const direct = requestHeaders.get("x-real-ip");
  const ipAddress = (forwarded?.split(",")[0] ?? direct ?? "").trim().slice(0, 64) || null;
  const userAgent = (requestHeaders.get("user-agent") ?? "").trim().slice(0, 500) || null;
  return { ipAddress, userAgent };
}
