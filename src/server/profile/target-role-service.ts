import { Prisma } from "@prisma/client";
import { targetRoleSalaryLabel, parseList } from "@/features/profile/format";
import type {
  TargetRoleFormValues,
  TargetRoleUpdateValues,
} from "@/features/profile/schemas";
import type {
  TargetRoleDetail,
  TargetRoleList,
  TargetRoleListQuery,
  TargetRoleOption,
} from "@/features/profile/types";
import { formatDateTime } from "@/lib/date";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { updateProfileCompleteness } from "@/server/profile/profile-service";

function nullableText(value: string | undefined | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function decimalOrNull(value: string | undefined | null): Prisma.Decimal | null {
  const trimmed = value?.trim();
  return trimmed ? new Prisma.Decimal(trimmed) : null;
}

function integer(value: string | undefined | null, fallback = 0): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isActiveTitleConflict(error: unknown): boolean {
  // The only user-facing unique constraint touched by target-role writes is the
  // partial index that allows one active title per user. Prisma reports its
  // constraint name in different `meta.target` shapes across drivers, so match
  // on the known error code rather than on a fragile meta field.
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

async function requireOwnedTargetRole(userId: string, id: string): Promise<void> {
  if (!isUuid(id)) throw new NotFoundError("Target role not found.");

  const existing = await prisma.targetRole.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) throw new NotFoundError("Target role not found.");
}

async function replaceSkills(
  tx: Prisma.TransactionClient,
  targetRoleId: string,
  names: string[],
): Promise<void> {
  await tx.targetRoleSkill.deleteMany({ where: { targetRoleId } });

  for (const name of names) {
    const skill = await tx.skill.upsert({
      where: { name },
      create: { name },
      update: {},
      select: { id: true },
    });
    await tx.targetRoleSkill.create({ data: { targetRoleId, skillId: skill.id } });
  }
}

function targetRoleData(input: Partial<TargetRoleFormValues>): Prisma.TargetRoleUncheckedUpdateInput {
  const data: Prisma.TargetRoleUncheckedUpdateInput = {};
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.description !== undefined) data.description = nullableText(input.description);
  if (input.locationPreference !== undefined) {
    data.locationPreference = nullableText(input.locationPreference);
  }
  if (input.workMode !== undefined) data.workMode = nullableText(input.workMode);
  if (input.minSalary !== undefined) data.minSalary = decimalOrNull(input.minSalary);
  if (input.maxSalary !== undefined) data.maxSalary = decimalOrNull(input.maxSalary);
  if (input.currency !== undefined) data.currency = input.currency.trim().toUpperCase();
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.priority !== undefined) data.priority = integer(input.priority);
  return data;
}

export async function listTargetRoles(
  userId: string,
  query: TargetRoleListQuery,
  timeZone = "UTC",
): Promise<TargetRoleList> {
  const where: Prisma.TargetRoleWhereInput = {
    userId,
    ...(query.active === "all" ? {} : { isActive: query.active === "active" }),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { description: { contains: query.q, mode: "insensitive" } },
            { locationPreference: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.TargetRoleOrderByWithRelationInput[] =
    query.sort === "title"
      ? [{ title: query.order }, { updatedAt: "desc" }]
      : query.sort === "priority"
        ? [{ priority: query.order }, { updatedAt: "desc" }]
        : [{ updatedAt: query.order }];

  const [total, rows] = await Promise.all([
    prisma.targetRole.count({ where }),
    prisma.targetRole.findMany({
      where,
      select: {
        id: true,
        title: true,
        locationPreference: true,
        workMode: true,
        minSalary: true,
        maxSalary: true,
        currency: true,
        priority: true,
        isActive: true,
        updatedAt: true,
        _count: { select: { skills: true } },
      },
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      locationPreference: row.locationPreference,
      workMode: row.workMode,
      salaryLabel: targetRoleSalaryLabel(
        row.minSalary?.toString() ?? null,
        row.maxSalary?.toString() ?? null,
        row.currency,
      ),
      currency: row.currency,
      priority: row.priority,
      isActive: row.isActive,
      updatedLabel: formatDateTime(row.updatedAt, timeZone),
      skillCount: row._count.skills,
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function listTargetRoleOptions(userId: string): Promise<TargetRoleOption[]> {
  const rows = await prisma.targetRole.findMany({
    where: { userId },
    select: { id: true, title: true, isActive: true },
    orderBy: [{ isActive: "desc" }, { priority: "desc" }, { title: "asc" }],
  });
  return rows;
}

export async function getTargetRoleDetail(
  userId: string,
  id: string,
  timeZone = "UTC",
): Promise<TargetRoleDetail | null> {
  if (!isUuid(id)) return null;

  const role = await prisma.targetRole.findFirst({
    where: { id, userId },
    include: {
      skills: {
        orderBy: [{ importance: "desc" }, { createdAt: "asc" }],
        include: { skill: true },
      },
    },
  });
  if (!role) return null;

  return {
    id: role.id,
    title: role.title,
    description: role.description ?? "",
    locationPreference: role.locationPreference ?? "",
    workMode: role.workMode ?? "",
    salaryMin: role.minSalary?.toString() ?? "",
    salaryMax: role.maxSalary?.toString() ?? "",
    currency: role.currency,
    salaryLabel: targetRoleSalaryLabel(
      role.minSalary?.toString() ?? null,
      role.maxSalary?.toString() ?? null,
      role.currency,
    ),
    isActive: role.isActive,
    priority: role.priority,
    skills: role.skills.map((item) => ({
      skillId: item.skillId,
      name: item.skill.name,
      category: item.skill.category,
      importance: item.importance,
    })),
    createdLabel: formatDateTime(role.createdAt, timeZone),
    updatedLabel: formatDateTime(role.updatedAt, timeZone),
  };
}

export async function createTargetRole(
  userId: string,
  input: TargetRoleFormValues,
): Promise<string> {
  try {
    const id = await prisma.$transaction(async (tx) => {
      const role = await tx.targetRole.create({
        data: {
          userId,
          title: input.title.trim(),
          description: nullableText(input.description),
          locationPreference: nullableText(input.locationPreference),
          workMode: nullableText(input.workMode),
          minSalary: decimalOrNull(input.minSalary),
          maxSalary: decimalOrNull(input.maxSalary),
          currency: input.currency.trim().toUpperCase(),
          isActive: input.isActive,
          priority: integer(input.priority),
        },
        select: { id: true },
      });

      await replaceSkills(tx, role.id, parseList(input.skills));
      return role.id;
    });

    await updateProfileCompleteness(userId);
    return id;
  } catch (error) {
    if (isActiveTitleConflict(error)) {
      throw new ConflictError("An active target role with this title already exists.");
    }
    throw error;
  }
}

export async function updateTargetRole(
  userId: string,
  id: string,
  input: TargetRoleUpdateValues,
): Promise<string> {
  await requireOwnedTargetRole(userId, id);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.targetRole.update({
        where: { id },
        data: targetRoleData(input),
      });

      if (input.skills !== undefined) {
        await replaceSkills(tx, id, parseList(input.skills));
      }
    });

    await updateProfileCompleteness(userId);
    return id;
  } catch (error) {
    if (isActiveTitleConflict(error)) {
      throw new ConflictError("An active target role with this title already exists.");
    }
    throw error;
  }
}

export async function setTargetRoleActive(
  userId: string,
  id: string,
  isActive: boolean,
): Promise<string> {
  await requireOwnedTargetRole(userId, id);

  try {
    await prisma.targetRole.update({ where: { id }, data: { isActive } });
    await updateProfileCompleteness(userId);
    return id;
  } catch (error) {
    if (isActiveTitleConflict(error)) {
      throw new ConflictError("An active target role with this title already exists.");
    }
    throw error;
  }
}

export async function deleteTargetRole(userId: string, id: string): Promise<void> {
  await requireOwnedTargetRole(userId, id);
  await prisma.targetRole.delete({ where: { id } });
  await updateProfileCompleteness(userId);
}
