import {
  MembershipRole,
  MembershipStatus,
  Prisma,
  TenantStatus,
  type TenantType,
} from "@prisma/client";
import { cache } from "react";
import { ConflictError } from "@/lib/errors";
import { humanizeEnum } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export type WorkspaceSummary = {
  id: string;
  name: string;
  type: TenantType;
  typeLabel: string;
};

export type AccessibleWorkspaces = {
  tenantIds: string[];
  workspace: WorkspaceSummary | null;
  workspaceCount: number;
};

export type WorkspaceOwner = {
  id: string;
  name: string | null;
  email: string;
};

async function fetchAccessibleWorkspaces(userId: string): Promise<AccessibleWorkspaces> {
  const memberships = await prisma.membership.findMany({
    where: { userId, status: MembershipStatus.ACTIVE },
    select: {
      tenantId: true,
      tenant: {
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          deletedAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const accessible = memberships.filter(
    (membership) =>
      membership.tenant.status === TenantStatus.ACTIVE && membership.tenant.deletedAt === null,
  );

  const selected =
    accessible.find((membership) => membership.tenant.type === "PERSONAL")?.tenant ??
    accessible[0]?.tenant ??
    null;

  return {
    tenantIds: accessible.map((membership) => membership.tenantId),
    workspace: selected
      ? {
          id: selected.id,
          name: selected.name,
          type: selected.type,
          typeLabel: humanizeEnum(selected.type),
        }
      : null,
    workspaceCount: accessible.length,
  };
}

export const getAccessibleWorkspaces = cache(fetchAccessibleWorkspaces);

function slugPart(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 40) || "workspace"
  );
}

function workspaceName(owner: WorkspaceOwner): string {
  const source = owner.name?.trim() || owner.email.split("@")[0] || "Personal";
  return `${source.slice(0, 220)}'s workspace`;
}

export async function ensurePersonalWorkspace(owner: WorkspaceOwner): Promise<WorkspaceSummary> {
  const current = await fetchAccessibleWorkspaces(owner.id);
  if (current.workspace) return current.workspace;

  const slug = `personal-${slugPart(owner.name || owner.email)}-${owner.id.slice(0, 8)}`;

  try {
    const tenant = await prisma.tenant.create({
      data: {
        name: workspaceName(owner),
        slug,
        type: "PERSONAL",
        status: TenantStatus.ACTIVE,
        ownerId: owner.id,
        memberships: {
          create: {
            userId: owner.id,
            role: MembershipRole.OWNER,
            status: MembershipStatus.ACTIVE,
          },
        },
      },
      select: { id: true, name: true, type: true },
    });

    return { ...tenant, typeLabel: humanizeEnum(tenant.type) };
  } catch (error) {
    const isConflict =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!isConflict) throw error;

    const afterConflict = await fetchAccessibleWorkspaces(owner.id);
    if (afterConflict.workspace) return afterConflict.workspace;

    throw new ConflictError("Unable to create a personal workspace. Please try again.");
  }
}
