import {
  FeatureFlagScope,
  FeatureFlagStatus,
  Prisma,
} from "@prisma/client";
import {
  ADMIN_CONSOLE_FLAG_KEY,
  GLOBAL_SCOPE_VALUE,
} from "@/features/admin/constants";
import { adminLabel, formatAdminDate } from "@/features/admin/format";
import type {
  FlagDetail,
  FlagEvaluationContext,
  FlagEvaluationItem,
  FlagListItem,
  FlagRuleItem,
} from "@/features/admin/types";
import type {
  FlagCreateValues,
  FlagRuleCreateValues,
  FlagUpdateValues,
} from "@/features/admin/schemas";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertCanManageUsers } from "@/server/admin/admin-access";
import { createAdminActionData, createAuditLogData } from "@/server/admin/audit-writer";
import type { AuthUser } from "@/server/auth/session";
import type { AdminRequestContext } from "@/server/admin/admin-service";

type FlagWithRules = Prisma.FeatureFlagGetPayload<{ include: { rules: true } }>;
type FlagListRow = Prisma.FeatureFlagGetPayload<{
  include: { _count: { select: { rules: true } } };
}>;

function mapRule(row: {
  id: string;
  scope: string;
  scopeValue: string;
  enabled: boolean;
  createdAt: Date;
}): FlagRuleItem {
  return {
    id: row.id,
    scope: row.scope,
    scopeLabel: row.scope === "USER" ? "User" : adminLabel(row.scope),
    scopeValue: row.scopeValue,
    enabled: row.enabled,
    createdLabel: formatAdminDate(row.createdAt) ?? row.createdAt.toISOString(),
  };
}

function mapFlagListRow(row: FlagListRow): FlagListItem {
  return {
    id: row.id,
    key: row.key,
    description: row.description,
    status: row.status,
    statusLabel: adminLabel(row.status),
    defaultEnabled: row.defaultEnabled,
    ruleCount: row._count.rules,
    updatedLabel: formatAdminDate(row.updatedAt) ?? row.updatedAt.toISOString(),
  };
}

function mapFlagDetail(row: FlagWithRules): FlagDetail {
  return {
    id: row.id,
    key: row.key,
    description: row.description,
    status: row.status,
    statusLabel: adminLabel(row.status),
    defaultEnabled: row.defaultEnabled,
    ruleCount: row.rules.length,
    updatedLabel: formatAdminDate(row.updatedAt) ?? row.updatedAt.toISOString(),
    rules: row.rules
      .slice()
      .sort((a, b) => a.scope.localeCompare(b.scope) || a.scopeValue.localeCompare(b.scopeValue))
      .map(mapRule),
    createdLabel: formatAdminDate(row.createdAt) ?? row.createdAt.toISOString(),
  };
}

function matchesScope(
  rule: { scope: string; scopeValue: string },
  context: FlagEvaluationContext,
): boolean {
  const value = rule.scopeValue.toLowerCase();
  switch (rule.scope) {
    case FeatureFlagScope.GLOBAL:
      return value === GLOBAL_SCOPE_VALUE;
    case FeatureFlagScope.USER:
      return context.userId.toLowerCase() === value;
    case FeatureFlagScope.TENANT:
      return context.tenantIds.some((tenantId) => tenantId.toLowerCase() === value);
    case FeatureFlagScope.PLAN:
      return context.planKeys.some((planKey) => planKey.toLowerCase() === value);
    case FeatureFlagScope.ENVIRONMENT:
      return context.environment.toLowerCase() === value;
    default:
      return false;
  }
}

function evaluateFlagRecord(
  flag: FlagWithRules,
  context: FlagEvaluationContext,
): { enabled: boolean; source: string } {
  if (flag.status !== FeatureFlagStatus.ACTIVE) {
    return { enabled: false, source: `Inactive (${adminLabel(flag.status)})` };
  }

  const precedence: FeatureFlagScope[] = [
    FeatureFlagScope.USER,
    FeatureFlagScope.TENANT,
    FeatureFlagScope.PLAN,
    FeatureFlagScope.ENVIRONMENT,
    FeatureFlagScope.GLOBAL,
  ];

  for (const scope of precedence) {
    const rule = flag.rules.find((candidate) => candidate.scope === scope && matchesScope(candidate, context));
    if (rule) {
      return { enabled: rule.enabled, source: `${adminLabel(scope)} rule` };
    }
  }

  return { enabled: flag.defaultEnabled, source: "Flag default" };
}

export async function getAdminFlagContext(userId: string): Promise<FlagEvaluationContext> {
  const [memberships, subscriptions] = await Promise.all([
    prisma.membership.findMany({ where: { userId }, select: { tenantId: true } }),
    prisma.subscription.findMany({
      where: { userId },
      select: { plan: { select: { key: true } } },
    }),
  ]);

  const environment =
    process.env.NODE_ENV === "production" || process.env.NODE_ENV === "test"
      ? process.env.NODE_ENV
      : "development";

  return {
    userId,
    tenantIds: memberships.map((membership) => membership.tenantId),
    planKeys: subscriptions.map((subscription) => subscription.plan.key),
    environment,
  };
}

export async function isAdminConsoleEnabled(context: FlagEvaluationContext): Promise<boolean> {
  const flag = await prisma.featureFlag.findUnique({
    where: { key: ADMIN_CONSOLE_FLAG_KEY },
    include: { rules: true },
  });
  if (!flag) return true;
  return evaluateFlagRecord(flag, context).enabled;
}

export async function listFlagEvaluations(
  context: FlagEvaluationContext,
): Promise<FlagEvaluationItem[]> {
  const flags = await prisma.featureFlag.findMany({
    where: { status: FeatureFlagStatus.ACTIVE },
    include: { rules: true },
    orderBy: { key: "asc" },
  });

  return flags.map((flag) => {
    const result = evaluateFlagRecord(flag, context);
    return {
      key: flag.key,
      enabled: result.enabled,
      source: result.source,
      statusLabel: adminLabel(flag.status),
    };
  });
}

export async function listFlags(): Promise<FlagListItem[]> {
  const rows = await prisma.featureFlag.findMany({
    include: { _count: { select: { rules: true } } },
    orderBy: { key: "asc" },
  });
  return rows.map(mapFlagListRow);
}

export async function getFlagDetail(id: string): Promise<FlagDetail> {
  const row = await prisma.featureFlag.findUnique({
    where: { id },
    include: { rules: true },
  });
  if (!row) throw new NotFoundError("Feature flag not found.");
  return mapFlagDetail(row);
}

function writeFlagAudit(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  input: AdminRequestContext,
  metadata: Record<string, unknown>,
  reason: string,
): Promise<unknown[]> {
  return Promise.all([
    tx.adminAction.create({
      data: createAdminActionData({
        adminUserId: actor.id,
        action: "MANAGE_FEATURE_FLAG",
        reason,
        metadata,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      }),
    }),
    tx.auditLog.create({
      data: createAuditLogData({
        adminUserId: actor.id,
        action: "MANAGE_FEATURE_FLAG",
        reason,
        metadata,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      }),
    }),
  ]);
}

export async function createFlag(
  actor: AuthUser,
  input: FlagCreateValues,
  requestContext: AdminRequestContext,
): Promise<FlagDetail> {
  assertCanManageUsers(actor);

  const existing = await prisma.featureFlag.findUnique({ where: { key: input.key } });
  if (existing) throw new ConflictError("A feature flag with this key already exists.");

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.featureFlag.create({
      data: {
        key: input.key,
        description: input.description || null,
        status: input.status,
        defaultEnabled: input.defaultEnabled,
        metadata: { createdFrom: "ADMIN_CONSOLE" },
      },
    });
    await writeFlagAudit(
      tx,
      actor,
      requestContext,
      { operation: "FLAG_CREATED", flagKey: row.key, status: row.status },
      input.reason,
    );
    return row;
  });

  return getFlagDetail(created.id);
}

export async function updateFlag(
  actor: AuthUser,
  id: string,
  input: FlagUpdateValues,
  requestContext: AdminRequestContext,
): Promise<FlagDetail> {
  assertCanManageUsers(actor);
  const existing = await prisma.featureFlag.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Feature flag not found.");

  await prisma.$transaction(async (tx) => {
    await tx.featureFlag.update({
      where: { id },
      data: {
        ...(input.description !== undefined
          ? { description: input.description ? input.description : null }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.defaultEnabled !== undefined ? { defaultEnabled: input.defaultEnabled } : {}),
      },
    });
    await writeFlagAudit(
      tx,
      actor,
      requestContext,
      {
        operation: "FLAG_UPDATED",
        flagKey: existing.key,
        status: input.status ?? existing.status,
      },
      input.reason,
    );
  });

  return getFlagDetail(id);
}

export async function createFlagRule(
  actor: AuthUser,
  flagId: string,
  input: FlagRuleCreateValues,
  requestContext: AdminRequestContext,
): Promise<FlagDetail> {
  assertCanManageUsers(actor);
  const flag = await prisma.featureFlag.findUnique({ where: { id: flagId } });
  if (!flag) throw new NotFoundError("Feature flag not found.");

  const duplicate = await prisma.featureFlagRule.findUnique({
    where: { flagId_scope_scopeValue: { flagId, scope: input.scope, scopeValue: input.scopeValue } },
  });
  if (duplicate) {
    throw new ConflictError("This rule already exists for the selected scope.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.featureFlagRule.create({
      data: {
        flagId,
        scope: input.scope,
        scopeValue: input.scopeValue,
        enabled: input.enabled,
      },
    });
    await writeFlagAudit(
      tx,
      actor,
      requestContext,
      {
        operation: "FLAG_RULE_CREATED",
        flagKey: flag.key,
        scope: input.scope,
        status: input.enabled ? "ENABLED" : "DISABLED",
      },
      input.reason,
    );
  });

  return getFlagDetail(flagId);
}

export async function deleteFlagRule(
  actor: AuthUser,
  flagId: string,
  ruleId: string,
  reason: string,
  requestContext: AdminRequestContext,
): Promise<FlagDetail> {
  assertCanManageUsers(actor);
  const rule = await prisma.featureFlagRule.findFirst({ where: { id: ruleId, flagId } });
  if (!rule) throw new NotFoundError("Feature flag rule not found.");
  const flag = await prisma.featureFlag.findUnique({ where: { id: flagId } });
  if (!flag) throw new NotFoundError("Feature flag not found.");

  await prisma.$transaction(async (tx) => {
    await tx.featureFlagRule.delete({ where: { id: ruleId } });
    await writeFlagAudit(
      tx,
      actor,
      requestContext,
      {
        operation: "FLAG_RULE_DELETED",
        flagKey: flag.key,
        scope: rule.scope,
      },
      reason,
    );
  });

  return getFlagDetail(flagId);
}
