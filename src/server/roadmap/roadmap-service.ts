import {
  Prisma,
  RoadmapSource,
  TaskStatus,
  UserRoadmapStatus,
} from "@prisma/client";
import {
  CURATED_ROADMAPS,
  CURATED_ROADMAP_IDS,
  ROADMAP_ROLE_KEYS,
  ROADMAP_ROLE_LABELS,
  type CuratedRoadmapSeed,
  type RoadmapRoleKey,
} from "@/features/roadmap/constants";
import {
  progressPercent,
  roadmapRoleLabel,
  roadmapStatusLabel,
  roadmapStatusVariant,
  roadmapTaskTypeLabel,
  resourceTypeLabel,
  taskStatusLabel,
  taskStatusVariant,
} from "@/features/roadmap/format";
import type {
  BookmarkCreateValues,
  BookmarkUpdateValues,
  MilestoneProgressUpdateValues,
  RoadmapListQueryValues,
  RoadmapProgressUpdateValues,
  TaskProgressUpdateValues,
} from "@/features/roadmap/schemas";
import type {
  RoadmapDetail,
  RoadmapList,
  RoadmapMilestoneView,
  RoadmapProgressResult,
  RoadmapProgressSummary,
  RoadmapResourceView,
  RoadmapStatusResult,
  RoadmapTaskView,
  RoadmapView,
} from "@/features/roadmap/types";
import { formatDateOnly, formatDateTime } from "@/lib/date";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

const ROADMAP_BY_ID = new Map<string, CuratedRoadmapSeed>(
  CURATED_ROADMAPS.map((roadmap) => [roadmap.id, roadmap]),
);

const roadmapDetailInclude = {
  milestones: {
    orderBy: { sortOrder: "asc" },
    include: {
      tasks: {
        orderBy: { sortOrder: "asc" },
        include: { resources: true },
      },
    },
  },
} satisfies Prisma.RoadmapInclude;

type RoadmapDetailRow = Prisma.RoadmapGetPayload<{ include: typeof roadmapDetailInclude }>;

type UserRoadmapRow = {
  id: string;
  status: UserRoadmapStatus;
  startedAt: Date | null;
  completedAt: Date | null;
};

type ProgressStatusRow = {
  status: TaskStatus;
  notes: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
};

let curatedRoadmapsPromise: Promise<void> | null = null;

async function seedCuratedRoadmaps(): Promise<void> {
  for (const roadmap of CURATED_ROADMAPS) {
    await prisma.roadmap.upsert({
      where: { id: roadmap.id },
      create: {
        id: roadmap.id,
        roleName: roadmap.roleName,
        description: roadmap.description,
        source: RoadmapSource.CURATED,
        isCustom: false,
        isPublic: true,
        isActive: true,
      },
      update: {
        roleName: roadmap.roleName,
        description: roadmap.description,
        source: RoadmapSource.CURATED,
        isCustom: false,
        isPublic: true,
        isActive: true,
      },
    });

    for (const milestone of roadmap.milestones) {
      await prisma.roadmapMilestone.upsert({
        where: { id: milestone.id },
        create: {
          id: milestone.id,
          roadmapId: roadmap.id,
          title: milestone.title,
          description: milestone.description,
          sortOrder: milestone.sortOrder,
          estimatedDays: milestone.estimatedDays,
        },
        update: {
          roadmapId: roadmap.id,
          title: milestone.title,
          description: milestone.description,
          sortOrder: milestone.sortOrder,
          estimatedDays: milestone.estimatedDays,
        },
      });

      for (const task of milestone.tasks) {
        await prisma.roadmapTask.upsert({
          where: { id: task.id },
          create: {
            id: task.id,
            milestoneId: milestone.id,
            title: task.title,
            description: task.description,
            type: task.type,
            sortOrder: task.sortOrder,
            estimatedMinutes: task.estimatedMinutes,
            isRequired: task.isRequired,
          },
          update: {
            milestoneId: milestone.id,
            title: task.title,
            description: task.description,
            type: task.type,
            sortOrder: task.sortOrder,
            estimatedMinutes: task.estimatedMinutes,
            isRequired: task.isRequired,
          },
        });

        for (const resource of task.resources) {
          await prisma.roadmapResource.upsert({
            where: { id: resource.id },
            create: {
              id: resource.id,
              taskId: task.id,
              tenantId: null,
              userId: null,
              title: resource.title,
              url: resource.url,
              type: resource.type,
              description: resource.description,
              rating: null,
              sortOrder: resource.sortOrder,
              isPremium: false,
              isBookmark: false,
            },
            update: {
              taskId: task.id,
              tenantId: null,
              userId: null,
              title: resource.title,
              url: resource.url,
              type: resource.type,
              description: resource.description,
              rating: null,
              sortOrder: resource.sortOrder,
              isPremium: false,
              isBookmark: false,
            },
          });
        }
      }
    }
  }
}

export function ensureCuratedRoadmaps(): Promise<void> {
  if (!curatedRoadmapsPromise) {
    curatedRoadmapsPromise = seedCuratedRoadmaps().catch((error) => {
      curatedRoadmapsPromise = null;
      throw error;
    });
  }
  return curatedRoadmapsPromise;
}

function emptyProgressSummary(totalTasks: number): RoadmapProgressSummary {
  return {
    totalTasks,
    completedTasks: 0,
    inProgressTasks: 0,
    blockedTasks: 0,
    skippedTasks: 0,
    notStartedTasks: totalTasks,
    progressPercent: 0,
  };
}

function applyProgressStatus(
  summary: {
    completedTasks: number;
    inProgressTasks: number;
    blockedTasks: number;
    skippedTasks: number;
    notStartedTasks: number;
  },
  status: TaskStatus,
): void {
  switch (status) {
    case TaskStatus.COMPLETED:
      summary.completedTasks += 1;
      break;
    case TaskStatus.IN_PROGRESS:
      summary.inProgressTasks += 1;
      break;
    case TaskStatus.BLOCKED:
      summary.blockedTasks += 1;
      break;
    case TaskStatus.SKIPPED:
      summary.skippedTasks += 1;
      break;
    default:
      summary.notStartedTasks += 1;
  }
}

async function progressSummariesByRoadmap(
  userId: string,
  tenantIds: string[],
  roadmapIds: string[],
  totalTasksByRoadmap: Map<string, number>,
): Promise<Map<string, RoadmapProgressSummary>> {
  const result = new Map<string, RoadmapProgressSummary>();
  for (const roadmapId of roadmapIds) {
    result.set(roadmapId, emptyProgressSummary(totalTasksByRoadmap.get(roadmapId) ?? 0));
  }
  if (roadmapIds.length === 0) return result;

  const rows = await prisma.userTaskProgress.findMany({
    where: {
      userId,
      userRoadmap: {
        tenantId: { in: tenantIds },
        roadmapId: { in: roadmapIds },
      },
    },
    select: {
      status: true,
      userRoadmap: { select: { roadmapId: true } },
    },
  });

  for (const row of rows) {
    const summary = result.get(row.userRoadmap.roadmapId);
    if (summary) applyProgressStatus(summary, row.status);
  }

  for (const summary of result.values()) {
    summary.notStartedTasks = Math.max(
      0,
      summary.totalTasks -
        summary.completedTasks -
        summary.inProgressTasks -
        summary.blockedTasks -
        summary.skippedTasks,
    );
    summary.progressPercent = progressPercent(summary.completedTasks, summary.totalTasks);
  }
  return result;
}

async function totalTasksByRoadmap(roadmapIds: string[]): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  if (roadmapIds.length === 0) return result;

  const tasks = await prisma.roadmapTask.findMany({
    where: { milestone: { roadmapId: { in: roadmapIds } } },
    select: { milestone: { select: { roadmapId: true } } },
  });

  for (const task of tasks) {
    const roadmapId = task.milestone.roadmapId;
    result.set(roadmapId, (result.get(roadmapId) ?? 0) + 1);
  }
  return result;
}

async function userRoadmapsByRoadmap(
  userId: string,
  tenantIds: string[],
  roadmapIds: string[],
): Promise<Map<string, UserRoadmapRow>> {
  if (roadmapIds.length === 0) return new Map();

  const rows = await prisma.userRoadmap.findMany({
    where: {
      userId,
      tenantId: { in: tenantIds },
      roadmapId: { in: roadmapIds },
    },
    select: {
      id: true,
      roadmapId: true,
      status: true,
      startedAt: true,
      completedAt: true,
    },
  });

  return new Map(
    rows.map((row) => [
      row.roadmapId,
      {
        id: row.id,
        status: row.status,
        startedAt: row.startedAt,
        completedAt: row.completedAt,
      },
    ]),
  );
}

function toRoadmapView(
  row: { id: string; roleName: string; description: string | null; createdAt: Date; updatedAt: Date },
  userRoadmap: UserRoadmapRow | undefined,
  summary: RoadmapProgressSummary,
  timeZone: string,
): RoadmapView {
  const roleKey = ROADMAP_BY_ID.get(row.id)?.roleKey ?? "unknown";
  const status = userRoadmap?.status ?? UserRoadmapStatus.NOT_STARTED;

  return {
    id: row.id,
    roleKey,
    roleLabel: roadmapRoleLabel(roleKey),
    description: row.description ?? "",
    status,
    statusLabel: roadmapStatusLabel(status),
    statusVariant: roadmapStatusVariant(status),
    startedLabel: userRoadmap?.startedAt ? formatDateOnly(userRoadmap.startedAt) : null,
    completedLabel: userRoadmap?.completedAt ? formatDateOnly(userRoadmap.completedAt) : null,
    progress: summary,
    createdLabel: formatDateTime(row.createdAt, timeZone),
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
  };
}

async function getRoadmapView(
  userId: string,
  roadmapId: string,
  timeZone: string,
): Promise<RoadmapView> {
  await ensureCuratedRoadmaps();
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const roadmap = await prisma.roadmap.findFirst({
    where: {
      id: { equals: roadmapId, in: CURATED_ROADMAP_IDS },
      isPublic: true,
      isActive: true,
    },
    select: { id: true, roleName: true, description: true, createdAt: true, updatedAt: true },
  });
  if (!roadmap) throw new NotFoundError("Learning roadmap not found.");

  const [totals, userRoadmaps] = await Promise.all([
    totalTasksByRoadmap([roadmap.id]),
    userRoadmapsByRoadmap(userId, tenantIds, [roadmap.id]),
  ]);
  const summaries = await progressSummariesByRoadmap(
    userId,
    tenantIds,
    [roadmap.id],
    totals,
  );

  return toRoadmapView(
    roadmap,
    userRoadmaps.get(roadmap.id),
    summaries.get(roadmap.id) ?? emptyProgressSummary(0),
    timeZone,
  );
}

export async function listRoadmaps(
  userId: string,
  query: RoadmapListQueryValues,
  timeZone: string,
): Promise<RoadmapList> {
  await ensureCuratedRoadmaps();
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const roleNames =
    query.role === "ALL"
      ? undefined
      : ROADMAP_ROLE_KEYS.filter((key: RoadmapRoleKey) => key === query.role).map(
          (key) => ROADMAP_ROLE_LABELS[key],
        );

  const roadmaps = await prisma.roadmap.findMany({
    where: {
      id: { in: CURATED_ROADMAP_IDS },
      isPublic: true,
      isActive: true,
      ...(roleNames ? { roleName: { in: roleNames } } : {}),
    },
    select: { id: true, roleName: true, description: true, createdAt: true, updatedAt: true },
    orderBy: { roleName: "asc" },
  });

  const roadmapIds = roadmaps.map((roadmap) => roadmap.id);
  const [totals, userRoadmaps] = await Promise.all([
    totalTasksByRoadmap(roadmapIds),
    userRoadmapsByRoadmap(userId, tenantIds, roadmapIds),
  ]);
  const summaries = await progressSummariesByRoadmap(userId, tenantIds, roadmapIds, totals);

  return {
    items: roadmaps.map((roadmap) =>
      toRoadmapView(
        roadmap,
        userRoadmaps.get(roadmap.id),
        summaries.get(roadmap.id) ?? emptyProgressSummary(0),
        timeZone,
      ),
    ),
    role: query.role,
  };
}

function toResourceView(
  row: {
    id: string;
    taskId: string;
    title: string;
    url: string;
    type: string;
    description: string | null;
    rating: number | null;
    isBookmark: boolean;
    createdAt: Date;
  },
  timeZone: string,
): RoadmapResourceView {
  return {
    id: row.id,
    taskId: row.taskId,
    title: row.title,
    url: row.url,
    type: row.type as RoadmapResourceView["type"],
    typeLabel: resourceTypeLabel(row.type),
    description: row.description,
    rating: row.rating,
    isBookmark: row.isBookmark,
    createdLabel: formatDateTime(row.createdAt, timeZone),
  };
}

function progressCounts(rows: ProgressStatus[]) {
  const counts = {
    totalTasks: rows.length,
    completedTasks: 0,
    inProgressTasks: 0,
    blockedTasks: 0,
    skippedTasks: 0,
    notStartedTasks: 0,
  };

  for (const row of rows) applyProgressStatus(counts, row.status);
  return counts;
}

type ProgressStatus = { status: TaskStatus };

function progressResult(
  row: ProgressStatusRow & { id: string },
  roadmapId: string,
): RoadmapProgressResult {
  return {
    id: row.id,
    roadmapId,
    status: row.status,
    statusLabel: taskStatusLabel(row.status),
    statusVariant: taskStatusVariant(row.status),
    notes: row.notes ?? "",
    completedAtIso: row.completedAt?.toISOString() ?? null,
  };
}

export async function getRoadmapDetail(
  userId: string,
  roadmapId: string,
  timeZone: string,
): Promise<RoadmapDetail> {
  if (!isUuid(roadmapId)) throw new NotFoundError("Learning roadmap not found.");
  await ensureCuratedRoadmaps();
  const { tenantIds } = await getAccessibleWorkspaces(userId);

  const row = await prisma.roadmap.findFirst({
    where: {
      id: { equals: roadmapId, in: CURATED_ROADMAP_IDS },
      isPublic: true,
      isActive: true,
    },
    include: roadmapDetailInclude,
  });
  if (!row) throw new NotFoundError("Learning roadmap not found.");

  const userRoadmap = await prisma.userRoadmap.findFirst({
    where: { userId, tenantId: { in: tenantIds }, roadmapId },
    select: {
      id: true,
      status: true,
      startedAt: true,
      completedAt: true,
    },
  });

  const [milestoneRows, taskRows] = await Promise.all([
    userRoadmap
      ? prisma.userMilestoneProgress.findMany({
          where: { userId, userRoadmapId: userRoadmap.id },
          select: { milestoneId: true, status: true, notes: true, completedAt: true },
        })
      : Promise.resolve([]),
    userRoadmap
      ? prisma.userTaskProgress.findMany({
          where: { userId, userRoadmapId: userRoadmap.id },
          select: { taskId: true, status: true, notes: true, completedAt: true },
        })
      : Promise.resolve([]),
  ]);

  const milestoneMap = new Map(
    milestoneRows.map((progress) => [progress.milestoneId, progress]),
  );
  const taskMap = new Map(taskRows.map((progress) => [progress.taskId, progress]));

  const milestones: RoadmapMilestoneView[] = row.milestones.map((milestone) => {
    const milestoneStatus =
      milestoneMap.get(milestone.id)?.status ?? TaskStatus.NOT_STARTED;
    const tasks: RoadmapTaskView[] = milestone.tasks.map((task) => {
      const taskProgress = taskMap.get(task.id);
      const taskStatus = taskProgress?.status ?? TaskStatus.NOT_STARTED;
      const resources = task.resources
        .filter(
          (resource) =>
            (!resource.isBookmark && resource.userId === null) ||
            (resource.isBookmark &&
              resource.userId === userId &&
              resource.tenantId !== null &&
              tenantIds.includes(resource.tenantId)),
        )
        .sort((left, right) => {
          if (left.isBookmark !== right.isBookmark) return left.isBookmark ? 1 : -1;
          return left.sortOrder - right.sortOrder || left.createdAt.getTime() - right.createdAt.getTime();
        })
        .map((resource) => toResourceView(resource, timeZone));

      return {
        id: task.id,
        milestoneId: milestone.id,
        title: task.title,
        description: task.description,
        type: task.type,
        typeLabel: roadmapTaskTypeLabel(task.type),
        sortOrder: task.sortOrder,
        estimatedMinutes: task.estimatedMinutes,
        isRequired: task.isRequired,
        status: taskStatus,
        statusLabel: taskStatusLabel(taskStatus),
        statusVariant: taskStatusVariant(taskStatus),
        notes: taskProgress?.notes ?? "",
        resources,
      };
    });

    return {
      id: milestone.id,
      roadmapId: row.id,
      title: milestone.title,
      description: milestone.description,
      sortOrder: milestone.sortOrder,
      estimatedDays: milestone.estimatedDays,
      status: milestoneStatus,
      statusLabel: taskStatusLabel(milestoneStatus),
      statusVariant: taskStatusVariant(milestoneStatus),
      notes: milestoneMap.get(milestone.id)?.notes ?? "",
      taskCounts: progressCounts(tasks),
      tasks,
    };
  });

  const allTasks = milestones.flatMap((milestone) => milestone.tasks);
  const summary: RoadmapProgressSummary = {
    ...progressCounts(allTasks),
    progressPercent: progressPercent(
      allTasks.filter((task) => task.status === TaskStatus.COMPLETED).length,
      allTasks.length,
    ),
  };

  return {
    ...toRoadmapView(
      row,
      userRoadmap
        ? {
            id: userRoadmap.id,
            status: userRoadmap.status,
            startedAt: userRoadmap.startedAt,
            completedAt: userRoadmap.completedAt,
          }
        : undefined,
      summary,
      timeZone,
    ),
    milestones,
  };
}

type WriteContext = {
  tenantId: string;
  tenantIds: string[];
  roadmapId: string;
};

async function requireWriteContext(userId: string, roadmapId: string): Promise<WriteContext> {
  if (!isUuid(roadmapId)) {
    throw new ValidationError([{ field: "id", message: "Roadmap ID must be a UUID." }]);
  }
  await ensureCuratedRoadmaps();
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  if (!workspace) {
    throw new ForbiddenError("No accessible workspace is available for roadmap progress.");
  }

  const roadmap = await prisma.roadmap.findFirst({
    where: {
      id: { equals: roadmapId, in: CURATED_ROADMAP_IDS },
      isPublic: true,
      isActive: true,
    },
    select: { id: true },
  });
  if (!roadmap) throw new NotFoundError("Learning roadmap not found.");

  return { tenantId: workspace.id, tenantIds, roadmapId };
}

async function ensureUserRoadmapRow(
  tx: Prisma.TransactionClient,
  userId: string,
  tenantId: string,
  roadmapId: string,
  initialStatus: UserRoadmapStatus = UserRoadmapStatus.ACTIVE,
): Promise<UserRoadmapRow> {
  const existing = await tx.userRoadmap.findFirst({
    where: { userId, tenantId, roadmapId },
    select: { id: true, status: true, startedAt: true, completedAt: true },
  });
  if (existing) return existing;

  const now = new Date();
  try {
    return await tx.userRoadmap.create({
      data: {
        userId,
        tenantId,
        roadmapId,
        status: initialStatus,
        startedAt:
          initialStatus === UserRoadmapStatus.ACTIVE ||
          initialStatus === UserRoadmapStatus.COMPLETED
            ? now
            : null,
        completedAt: initialStatus === UserRoadmapStatus.COMPLETED ? now : null,
      },
      select: { id: true, status: true, startedAt: true, completedAt: true },
    });
  } catch (error) {
    const isConflict =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!isConflict) throw error;

    const afterConflict = await tx.userRoadmap.findFirst({
      where: { userId, tenantId, roadmapId },
      select: { id: true, status: true, startedAt: true, completedAt: true },
    });
    if (!afterConflict) throw error;
    return afterConflict;
  }
}

function roadmapTimestamps(status: UserRoadmapStatus, existing: UserRoadmapRow) {
  const now = new Date();
  switch (status) {
    case UserRoadmapStatus.NOT_STARTED:
      return { startedAt: null, completedAt: null };
    case UserRoadmapStatus.ACTIVE:
      return { startedAt: existing.startedAt ?? now, completedAt: null };
    case UserRoadmapStatus.COMPLETED:
      return { startedAt: existing.startedAt ?? now, completedAt: now };
    default:
      return { startedAt: existing.startedAt, completedAt: existing.completedAt };
  }
}

export async function setRoadmapStatus(
  userId: string,
  roadmapId: string,
  input: RoadmapProgressUpdateValues,
  timeZone: string,
): Promise<RoadmapStatusResult> {
  const context = await requireWriteContext(userId, roadmapId);

  await prisma.$transaction(async (tx) => {
    const existing = await ensureUserRoadmapRow(
      tx,
      userId,
      context.tenantId,
      roadmapId,
      UserRoadmapStatus.NOT_STARTED,
    );
    const timestamps = roadmapTimestamps(input.status, existing);
    await tx.userRoadmap.update({
      where: { id: existing.id },
      data: { status: input.status, ...timestamps },
    });
  });

  return getRoadmapView(userId, roadmapId, timeZone);
}

function progressTimestamps(status: TaskStatus, existing: ProgressStatusRow | undefined) {
  const now = new Date();
  if (status === TaskStatus.NOT_STARTED) {
    return { startedAt: null, completedAt: null };
  }

  const startedAt =
    existing?.startedAt ??
    (status === TaskStatus.IN_PROGRESS || status === TaskStatus.COMPLETED ? now : null);
  return {
    startedAt,
    completedAt: status === TaskStatus.COMPLETED ? now : null,
  };
}

function progressNotes(value: string | undefined, existingNotes: string | null): string | null {
  if (value === undefined) return existingNotes;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export async function setTaskProgress(
  userId: string,
  roadmapId: string,
  taskId: string,
  input: TaskProgressUpdateValues,
): Promise<RoadmapProgressResult> {
  const context = await requireWriteContext(userId, roadmapId);
  if (!isUuid(taskId)) {
    throw new ValidationError([{ field: "taskId", message: "Task ID must be a UUID." }]);
  }

  const task = await prisma.roadmapTask.findFirst({
    where: { id: taskId, milestone: { roadmapId } },
    select: { id: true },
  });
  if (!task) throw new NotFoundError("Roadmap task not found.");

  return prisma.$transaction(async (tx) => {
    const userRoadmap = await ensureUserRoadmapRow(tx, userId, context.tenantId, roadmapId);
    const existing = await tx.userTaskProgress.findFirst({
      where: { userRoadmapId: userRoadmap.id, taskId },
      select: { id: true, status: true, notes: true, startedAt: true, completedAt: true },
    });
    const timestamps = progressTimestamps(input.status, existing ?? undefined);
    const notes = progressNotes(input.notes, existing?.notes ?? null);

    const saved = await tx.userTaskProgress.upsert({
      where: {
        userRoadmapId_taskId: { userRoadmapId: userRoadmap.id, taskId },
      },
      create: {
        userId,
        userRoadmapId: userRoadmap.id,
        taskId,
        status: input.status,
        notes,
        ...timestamps,
      },
      update: {
        status: input.status,
        notes,
        ...timestamps,
      },
      select: { id: true, status: true, notes: true, startedAt: true, completedAt: true },
    });

    return progressResult(saved, roadmapId);
  });
}

export async function setMilestoneProgress(
  userId: string,
  roadmapId: string,
  milestoneId: string,
  input: MilestoneProgressUpdateValues,
): Promise<RoadmapProgressResult> {
  const context = await requireWriteContext(userId, roadmapId);
  if (!isUuid(milestoneId)) {
    throw new ValidationError([
      { field: "milestoneId", message: "Milestone ID must be a UUID." },
    ]);
  }

  const milestone = await prisma.roadmapMilestone.findFirst({
    where: { id: milestoneId, roadmapId },
    select: { id: true },
  });
  if (!milestone) throw new NotFoundError("Roadmap milestone not found.");

  return prisma.$transaction(async (tx) => {
    const userRoadmap = await ensureUserRoadmapRow(tx, userId, context.tenantId, roadmapId);
    const existing = await tx.userMilestoneProgress.findFirst({
      where: { userRoadmapId: userRoadmap.id, milestoneId },
      select: { id: true, status: true, notes: true, startedAt: true, completedAt: true },
    });
    const timestamps = progressTimestamps(input.status, existing ?? undefined);
    const notes = progressNotes(input.notes, existing?.notes ?? null);

    const saved = await tx.userMilestoneProgress.upsert({
      where: {
        userRoadmapId_milestoneId: { userRoadmapId: userRoadmap.id, milestoneId },
      },
      create: {
        userId,
        userRoadmapId: userRoadmap.id,
        milestoneId,
        status: input.status,
        notes,
        ...timestamps,
      },
      update: {
        status: input.status,
        notes,
        ...timestamps,
      },
      select: { id: true, status: true, notes: true, startedAt: true, completedAt: true },
    });

    return progressResult(saved, roadmapId);
  });
}

async function requireTask(context: WriteContext, taskId: string) {
  if (!isUuid(taskId)) {
    throw new ValidationError([{ field: "taskId", message: "Task ID must be a UUID." }]);
  }
  const task = await prisma.roadmapTask.findFirst({
    where: { id: taskId, milestone: { roadmapId: context.roadmapId } },
    select: { id: true },
  });
  if (!task) throw new NotFoundError("Roadmap task not found.");
  return task;
}

export async function listRoadmapResources(
  userId: string,
  roadmapId: string,
  taskId: string,
  timeZone: string,
): Promise<RoadmapResourceView[]> {
  const context = await requireWriteContext(userId, roadmapId);
  await requireTask(context, taskId);

  const rows = await prisma.roadmapResource.findMany({
    where: {
      taskId,
      OR: [
        { isBookmark: false, userId: null },
        { isBookmark: true, userId, tenantId: { in: context.tenantIds } },
      ],
    },
    orderBy: [{ isBookmark: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map((row) => toResourceView(row, timeZone));
}

async function findOwnedBookmark(
  context: WriteContext,
  userId: string,
  resourceId: string,
) {
  if (!isUuid(resourceId)) {
    throw new ValidationError([
      { field: "resourceId", message: "Resource ID must be a UUID." },
    ]);
  }

  return prisma.roadmapResource.findFirst({
    where: {
      id: resourceId,
      isBookmark: true,
      userId,
      tenantId: context.tenantId,
      task: { milestone: { roadmapId: context.roadmapId } },
    },
    select: { id: true },
  });
}

export async function createRoadmapBookmark(
  userId: string,
  roadmapId: string,
  taskId: string,
  input: BookmarkCreateValues,
  timeZone: string,
): Promise<RoadmapResourceView> {
  const context = await requireWriteContext(userId, roadmapId);
  await requireTask(context, taskId);

  const duplicate = await prisma.roadmapResource.findFirst({
    where: {
      taskId,
      userId,
      tenantId: context.tenantId,
      isBookmark: true,
      url: input.url,
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new ConflictError("This URL is already bookmarked for this task.");
  }

  const resource = await prisma.roadmapResource.create({
    data: {
      taskId,
      tenantId: context.tenantId,
      userId,
      title: input.title,
      url: input.url,
      type: input.type,
      rating: input.rating,
      sortOrder: 0,
      isPremium: false,
      isBookmark: true,
      description: null,
    },
  });

  return toResourceView(resource, timeZone);
}

export async function updateRoadmapBookmark(
  userId: string,
  roadmapId: string,
  resourceId: string,
  input: BookmarkUpdateValues,
  timeZone: string,
): Promise<RoadmapResourceView> {
  const context = await requireWriteContext(userId, roadmapId);
  const owned = await findOwnedBookmark(context, userId, resourceId);
  if (!owned) throw new NotFoundError("Roadmap bookmark not found.");

  const existing = await prisma.roadmapResource.findUniqueOrThrow({
    where: { id: resourceId },
    select: { taskId: true },
  });
  const duplicate = await prisma.roadmapResource.findFirst({
    where: {
      taskId: existing.taskId,
      userId,
      tenantId: context.tenantId,
      isBookmark: true,
      url: input.url,
      id: { not: resourceId },
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new ConflictError("This URL is already bookmarked for this task.");
  }

  const resource = await prisma.roadmapResource.update({
    where: { id: resourceId },
    data: {
      title: input.title,
      url: input.url,
      type: input.type,
      rating: input.rating,
    },
  });

  return toResourceView(resource, timeZone);
}

export async function deleteRoadmapBookmark(
  userId: string,
  roadmapId: string,
  resourceId: string,
): Promise<void> {
  const context = await requireWriteContext(userId, roadmapId);
  const owned = await findOwnedBookmark(context, userId, resourceId);
  if (!owned) throw new NotFoundError("Roadmap bookmark not found.");
  await prisma.roadmapResource.delete({ where: { id: resourceId } });
}
